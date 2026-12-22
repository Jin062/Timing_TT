class_name Rally
extends Node3D
## The match itself: serve, flight, timing, the computer opponent, points and games. Knows nothing about menus or cameras.

const V3 := preload("res://scripts/motion/v3.gd")

signal said(side: int, text: String, tone: String)       # short call-outs over a player
signal hit(side: int, info: Dictionary)
signal missed(side: int)
signal bounced(type: String, p: Vector3, speed: float)
signal point(winner: int, rally: int, why: String)
signal game_over(winner: int)
signal turn(side: int)                                    # whose serve

const LEVELS := [
	{"slip": 0.13, "press": 1.5, "perfect": 0.10, "win": [0.062, 0.155], "pace": 1.12, "corner": 0.35, "attack": 0.30},
	{"slip": 0.07, "press": 1.0, "perfect": 0.28, "win": [0.052, 0.125], "pace": 1.03, "corner": 0.55, "attack": 0.50},
	{"slip": 0.035, "press": 0.62, "perfect": 0.50, "win": [0.044, 0.105], "pace": 0.95, "corner": 0.80, "attack": 0.75}]

var pl: Array[Athlete] = []
var human := [true, false]
var skill: Dictionary = LEVELS[1]
var my_serve := "pend"
var gear := {}                 # the human's racket, per wing: {fh, bh} from Gear.combo; empty means neutral
var charge := {}               # {kind, t}: a stroke key held down, winding up
var target := 11
var score := [0, 0]
var first := 0
var server := 0
var state := "idle"          # idle, wait, toss, rally, dead
var clk := 0.0
var t_state := 0.0
var flight: Flight
var f_t0 := 0.0
var from_side := 0
var to_side := 1
var count := 0
var t_hit := 0.0             # when the receiver should strike
var hit_pos := Vector3.ZERO
var stroke := "fh"
var pressed := false
var plan := {}
var pending := {}
var event_i := 0
var ball := Vector3(0, 1, 0)
var ball_v := Vector3.ZERO
var serve_kind := "drive"
var serve_style := "pend"
var toss_quality := 0.0
var chance := false
var aim := 0
var depth := 0
var stats := {}
var auto := false            # both sides played by the computer (menu backdrop, tests)
var last_why := ""
var G := {}                 # what the players' motion code wants to know about the match, in the original's words
var toss_ := {}              # the serve in progress: from, to, start time, length, height, moment of the hit
var ask := ""                # a serve asked for before the server stood ready
var reach_v := 0.0          # how fast the receiver has to run, m/s
var jam := 0.0              # 1: the ball comes straight at the body
var heat := 0.0              # how awkward the ball in the air is to return, 0 to about 1


func begin(sk: Dictionary, points: int, both_cpu: bool) -> void:
	skill = sk
	charge = {}
	target = points
	auto = both_cpu
	human = [not both_cpu, false]
	score = [0, 0]
	first = randi() % 2
	stats = {"perfect": 0, "hits": 0, "best": 0, "winners": 0, "misses": 0}
	flight = null
	for k in 2:
		pl[k].place(Vector3(0, 0, 2.05 if k == 0 else -2.05), PI if k == 0 else 0.0)
	tell()
	next_serve()


const PHASE := {"idle": "pause", "wait": "serveWait", "toss": "toss", "rally": "flight", "dead": "pause"}


func tell() -> void:                # keeps both players' motion code up to date
	G.phase = PHASE[state]
	G.server = server
	G.receiver = to_side
	G.speed = 1.0
	G.tut = false
	for key: String in ["inInfo", "cpuPlan"]:
		G[key] = G.get(key)
	G.chop = [false, false] if human[1] or skill.get("cut", 0.1) < 0.6 else [false, true]
	var held = {"kind": charge.kind} if not charge.is_empty() else null
	for k in 2:
		var b := pl[k].brain
		b.G = G
		b.CHARGE = [held, null]
		b.mates = [pl[0].brain, pl[1].brain]
		b.in_match = state != "idle"
		b.clock = clk
	if human[0]:
		pl[0].brain.charge = charged()


func ax(side: int) -> float:
	return 1.0 if side == 0 else -1.0


func hx(side: int) -> float:       # +1 along x is this player's playing hand side
	return ax(side) * pl[side].hand_


func kit_of(side: int) -> Dictionary:      # what the racket does to this stroke
	return gear.get(stroke, {}) if human[side] else {}


func fz(side: int) -> float:       # +1: this player's half is z > 0
	return 1.0 if side == 0 else -1.0


func current_server() -> int:
	var n: int = score[0] + score[1]
	if score[0] >= target - 1 and score[1] >= target - 1:
		return (first + n) % 2
	return (first + n / 2) % 2


func next_serve() -> void:
	server = current_server()
	count = 0
	state = "wait"
	t_state = clk
	flight = null
	plan = {}
	pending = {}
	pressed = false
	chance = false
	var r := 1 - server
	for k in 2:
		pl[k].set_mood("")
	G.inInfo = null
	G.cpuPlan = null
	toss_ = {}
	ask = ""
	tell()
	var st: String = my_serve if human[server] else skill.get("serves", ["pend", "std", "hook"]).pick_random()
	serve_style = "" if st == "std" else st
	var S := pl[server].brain
	S.prep = null
	S.swing = null
	S.serve = Athlete.Motion.bag({"kind": null, "t0": 0.0})
	var spot := Vector3(hx(server) * -0.55, 0, fz(server) * 2.07)     # the original's backhand corner
	pl[server].walk_to(spot, clk, maxf(0.8, pl[server].position.distance_to(spot) / 0.9))
	var o := pl[r].brain
	o.prep = null
	o.swing = null
	o.serve = null
	o.receiving = true
	pl[r].walk_to(Vector3(hx(r) * -0.1, 0, fz(r) * 1.92), clk)
	turn.emit(server)


## The toss as in the original: from the open palm, a little in towards the body, and down to where this serve meets it.
func toss(kind: String) -> void:
	if state != "wait":
		return
	var S := pl[server].brain
	if not S._svReady or S.move != null:       # still walking to the spot: the toss waits
		ask = kind
		return
	ask = ""
	serve_kind = kind
	state = "toss"
	t_state = clk
	pressed = false
	flight = null
	event_i = 99
	var long := 0.62
	var tall := 0.34
	var hit_k := 0.9
	var high: bool = not human[server] and randf() < 0.18
	if high:
		long = 1.28
		tall = 1.9
		hit_k = 0.975
	elif serve_style in ["tomahawk", "rtomahawk"]:
		long = 0.74
		tall = 0.5
	var pre := 0.40 if human[server] else 0.0        # time to get ready for the second press
	var from := pl[server].palm()
	var start := from
	var right := Vector3(hx(server), 0, 0)
	if serve_style == "bhserve":              # carried across to the backhand side first
		from += right * (0.14 - (from - pl[server].position).dot(right))
		pre = maxf(pre, 0.4)
	var to := from.lerp(Vector3(pl[server].position.x, from.y, pl[server].position.z), 0.14 if serve_style == "bhserve" else 0.34)
	to += right * (-0.04 if serve_style == "rpend" else 0.02 if serve_style == "pend" else 0.0)
	to.y = maxf(0.81, from.y - (0.055 if high else 0.03))
	toss_ = {"start": start, "from": from, "to": to, "t0": clk + pre, "T": long, "H": tall, "at": clk, "swung": false}
	t_hit = clk + pre + long * hit_k
	hit_pos = toss_pos(t_hit)
	for key: String in ["kind", "t0", "style", "aim", "T", "high", "squat"]:
		S.serve[key] = {"kind": "cut" if kind == "cut" else kind, "t0": toss_.t0, "style": serve_style if serve_style != "" else null, "aim": aim * ax(server) if human[server] else 0.0,
			"T": long, "high": high, "squat": serve_style in ["tomahawk", "rtomahawk", "hook"]}[key]
	if not human[server]:
		plan = {"serve_q": randf_range(0.0, clampf(0.15 + skill.slip * 5.5, 0.15, 0.9))}


func toss_pos(t: float) -> Vector3:
	if t < toss_.t0:
		return toss_.start.lerp(toss_.from, smoothstep(0.0, 1.0, (t - toss_.at) / maxf(0.05, toss_.t0 - toss_.at)))
	var k := clampf((t - toss_.t0) / toss_.T, 0.0, 1.0)
	return toss_.from.lerp(toss_.to, k) + Vector3(0, toss_.H * 4.0 * k * (1.0 - k), 0)


## The original controls: a tap in time is an ordinary stroke; holding the key while the ball is on its way winds up, and
## letting go in time hits harder the longer it was held (full after CHARGE seconds).
const CHARGE := 0.38


func charged() -> float:
	return clampf((clk - charge.t - 0.1) / (CHARGE - 0.1), 0.0, 1.0) if not charge.is_empty() else 0.0


func down(side: int, kind: String) -> void:
	if state == "rally" and human[side] and charge.is_empty() and kind != "knuckle":
		if side != to_side or (not pressed and t_hit > 0 and clk < t_hit - float(windows(kind)[1]) - 0.04):
			charge = {"kind": kind, "t": clk}
			return
	press(side, kind)


func up(side: int, kind: String) -> void:
	if charge.is_empty() or charge.kind != kind:
		return
	var pw := charged()
	charge = {}
	if state == "rally" and to_side == side:
		press(side, kind, pw)


func press(side: int, kind: String, pw := 0.0) -> void:      # kind: drive, cut, knuckle (serve only), power
	if not human[side]:
		return
	if state == "wait" and server == side and clk - t_state > 0.35:
		toss(kind if kind in ["cut", "knuckle"] else "drive")
		return
	if state == "toss" and server == side and not pressed:
		if clk > toss_.t0 + 0.05:
			pressed = true
			toss_quality = clampf(absf(clk - t_hit) / 0.16, 0.0, 1.0)
			said.emit(side, "perfect" if toss_quality < 0.35 else "good" if toss_quality < 1.0 else "weak", "good")
		return
	if kind == "knuckle":
		return
	if kind == "drive" and pw > 0.35:
		kind = "power"
	if state != "rally" or to_side != side or pressed or not pending.is_empty():
		return
	var dt := clk - t_hit
	if dt < -0.40:
		return
	pressed = true
	strike(side, kind, dt, pw)


func windows(kind: String) -> Array:
	var w: Array = skill.win.duplicate()
	var g := kit_of(0)
	if not g.is_empty():         # a steady racket forgives more; pips and anti care less about the spin coming in
		var care: float = 1.0 - clampf(absf(top_in()), 0.0, 1.0) * (float(g.numb) - 1.0) * 0.22
		w = [w[0] * g.perfect * care, w[1] * g.ok * care]
	if kind == "power":
		w = [w[0] * 0.75, w[1] * 0.72]
	if chance:
		w = [w[0] * 1.8, w[1] * 1.5]
	else:                       # long rallies get tighter
		var k := 1.0 - minf(0.25, count * 0.010)
		w = [w[0] * k, w[1] * k]
	return w


func strike(side: int, kind: String, dt: float, pw := 0.0) -> void:
	var w := windows(kind)
	var late: bool = absf(dt) > w[1]
	# an early press starts a slightly longer swing, a late one a quicker one, so the ball is met near the best spot
	var ct := clk + Athlete.LAG
	if late and dt > 0.0:
		ct = clk + 0.055
	elif not late and not chance:
		var off := absf(dt) * (0.45 if dt < 0.0 else 0.3)
		if kind == "cut" and dt > 0.0:
			off = minf(off, 0.03)
		ct = maxf(clk + 0.035, t_hit + Athlete.LAG + signf(dt) * off)
	var cp := flight.at(ct - f_t0)
	var tz := ""
	if not late and absf(dt) > w[0] and not chance:      # a little early: short and compact; a little late: a full, high loop
		tz = "rise" if dt < 0.0 else "heavy"
	var how := {"power": pw if kind != "power" else maxf(pw, 0.7), "aim": aim * hx(side)}
	if tz != "":
		how["tz"] = tz
		how["tzZ"] = 0.35 + 0.65 * clampf((absf(dt) - w[0]) / maxf(0.01, w[1] - w[0]), 0.0, 1.0)
	if late:
		stats.misses += 1
		var aim_at := hit_pos + Vector3(0, 0.03, 0) if dt < 0.0 else (hit_pos - Vector3(0, 0.06, 0)).lerp(cp, 0.25)
		show_swing(side, kind, aim_at, ct, how)
		said.emit(side, "early" if dt < 0 else "late", "bad")
		missed.emit(side)
		return
	var err := clampf(dt / w[1], -1, 1)
	pending = {"t": ct, "side": side, "kind": kind, "err": err, "perfect": absf(dt) <= w[0], "aim": aim, "depth": depth, "pw": pw}
	show_swing(side, kind, cp, ct, how)


func show_swing(side: int, kind: String, cp: Vector3, ct: float, how: Dictionary) -> void:
	var n := stroke_name(kind, cp)
	if how.get("tz") == "rise":
		if n in ["cut", "chop"]:
			n = "push"
		elif n == "drive" and absf(cp.z) < Flight.HALF_L + 0.45:
			n = "banana" if stroke == "bh" else "flick"
	if n == "smash":
		how.aim = 0.0
	how["jam"] = jam
	how["stretch"] = clampf((reach_v - 1.55) / 1.1, 0.0, 1.0)
	pl[side].swing(n, stroke, cp, clk, ct - clk, how)


func stroke_name(kind: String, cp: Vector3) -> String:      # which of the original's strokes answers this ball
	var dz := absf(cp.z) - Flight.HALF_L
	if kind == "cut":
		if top_in() > 0.3 and not chance and dz < 0.62 and cp.y < 1.25:
			return "chopBlock"
		return "chop" if dz > 0.7 and cp.y < 1.3 else "push" if dz < 0.45 and cp.y < 1.12 else "cut"
	if cp.y > 1.5:
		return "smash"
	if not chance and cp.y < 1.12 and dz < 0.22:
		return "banana" if stroke == "bh" else "flick"
	return "drive"


func top_in() -> float:           # +1 heavy topspin, -1 heavy backspin, seen from the ball's own travel
	if flight == null:
		return 0.0
	var v := flight.vel_at(clk - f_t0)
	var d := Vector3(v.x, 0, v.z).normalized()
	return clampf(flight.spin.dot(Vector3.UP.cross(d)) / 330.0, -1.3, 1.6)


func shoot(q: Dictionary) -> void:
	var side: int = q.side
	var kind: String = q.kind
	var c := flight.at(clk - f_t0)
	var spin_was := top_in()
	var e: float = q.err
	var mis := absf(e) if not q.perfect else 0.0
	var z := -fz(side)
	var tx: float = q.aim * (0.60 if q.perfect else 0.48) + randfn(0, 0.05)
	if q.aim == 0:
		tx += randfn(0, 0.08)
	if mis > 0.0:        # early goes across the body, late goes down the line
		tx += -signf(e) * mis * 0.20 * hx(side) * (1.0 if stroke == "fh" else -1.0)
	var tz: float = 1.02 + 0.20 * q.depth if q.depth >= 0 else 0.50
	if kind == "power":
		tz = maxf(tz, 1.08)
	var to := Vector3(clampf(tx, -0.68, 0.68), 0, z * clampf(tz + randfn(0, 0.04), 0.35, 1.27))
	var time := 0.0
	var top := 0.0
	var smash: bool = (kind == "power" and c.y > 1.10) or (chance and kind != "cut")
	match kind:
		"cut":
			top = (-270.0 - (70.0 if q.perfect else 0.0)) * (1.0 + 0.30 * q.get("pw", 0.0))
			time = 0.60
		"power":
			top = 300.0
			time = 0.345 if q.perfect else 0.38
		_:
			top = (330.0 + (130.0 if q.perfect else 0.0)) * (1.0 if human[side] else skill.get("spin", 1.0))
			time = 0.435 if q.perfect else 0.48
	if smash:
		top = 120.0
		time = 0.255 if kind == "power" else 0.29
	var gap := absf(c.z - to.z)
	time *= clampf(gap / 2.75, 0.75, 1.5) * (1.0 - minf(0.14, count * 0.012)) * skill.pace
	var g := kit_of(side)
	if not g.is_empty():
		time *= g.time
		top *= g.top
		if g.turn > 0.0:         # long pips, anti: the spin that came in goes back the other way round
			top = lerpf(top, -spin_was * 300.0, g.turn)
			if kind == "drive" and top < 0.0:
				time *= 1.18
	var side_spin: float = q.aim * -70.0 * z if kind != "cut" else 0.0
	var spin := Flight.spin_for(to - c, top, side_spin)
	var popped := false
	var fault := ""
	if not smash and kind != "cut" and spin_was < -0.35 and mis > 0.50:
		fault = "net"        # drove a backspin ball without the timing for it
	elif kind == "cut" and spin_was > 0.55 and mis > 0.42:
		popped = true
		time = 0.98
		top = -60.0
		spin = Flight.spin_for(to - c, top)
	elif kind == "cut" and count == 1 and serve_kind == "knuckle" and mis > 0.38:
		popped = true            # cutting under a ball that has no spin sends it up
		time = 0.98
		top = -60.0
		spin = Flight.spin_for(to - c, top)
	elif mis > 0.86 and randf() < 0.55:
		fault = "long" if e < 0 else "net"
	if q.has("fault"):
		fault = q.fault
		popped = fault == "pop"
		if popped:
			fault = ""
			smash = false
			time = 0.98
			top = -60.0
			to = Vector3(randf_range(-0.35, 0.35), 0, z * 0.95)
			spin = Flight.spin_for(to - c, top)
	var v := Flight.solve(c, to, spin, time)
	if fault == "net":
		v = Vector3(v.x, v.y - 1.0 - 0.10 * absf(v.z), v.z)
	elif fault == "long":
		v = Vector3(v.x * 1.1, v.y + 0.7, v.z * 1.22)
	chance = popped
	heat = 0.0 if popped else (0.75 if smash else 0.0) + (0.22 if q.perfect else 0.0) + absf(to.x) * 0.45 + (0.18 if kind == "power" else 0.0) + minf(0.45, count * 0.022)
	if not g.is_empty() and not popped:           # a quick or heavy ball is harder to return, a slow light one easier
		heat = maxf(0.0, heat + (1.0 / g.time - 1.0) * 1.5 + (g.top - 1.0) * 0.8)
	G.inInfo = Athlete.Motion.bag({"kind": "cut" if kind == "cut" else "drive", "smash": smash, "chance": popped, "lob": false, "top": clampf(top / 330.0, -1.0, 1.0), "sx": 0.0})
	launch(side, c, v, spin)
	count += 1
	if human[side]:
		stats.hits += 1
		if q.perfect:
			stats.perfect += 1
	hit.emit(side, {"p": c, "kind": kind, "smash": smash, "perfect": q.perfect, "speed": v.length(), "err": e, "human": human[side], "popped": popped, "top": top})


func launch(side: int, c: Vector3, v: Vector3, spin: Vector3) -> void:
	flight = Flight.run(c, v, spin, 3.2)
	f_t0 = clk
	from_side = side
	to_side = 1 - side
	event_i = 0
	pressed = false
	plan = {}
	pending = {}
	state = "rally"
	var rs := fz(to_side)
	var legal: bool = flight.landed_in(rs) if count > 0 else serve_ok()
	var th := flight.find_hit(rs) if legal else -1.0
	t_hit = f_t0 + th if th > 0 else -1.0
	var me := pl[side].brain        # back to the ready place once the follow-through is mostly done
	var ready = V3.of(Vector3(hx(side) * -0.1, 0, fz(side) * (1.92 + minf(0.7, count * 0.08))))
	if chance:
		pl[side].run_to(ready.v + Vector3(0, 0, fz(side) * [0.12, 0.65, 1.2].pick_random()), clk, 0.72)
	elif G.chop[side]:
		pl[side].run_to(ready.v + Vector3(0, 0, fz(side) * 1.15), clk, 0.72)
	else:
		me.pendMove = {"p": ready, "at": clk + 0.06, "dur": 0.40}
	G.cpuPlan = null
	tell()
	if th > 0:
		hit_pos = flight.at(th)
		approach()


func serve_ok() -> bool:
	return flight.events.size() > 1 and flight.events[0].type == "table" and flight.events[1].type == "table" and signf(flight.events[1].p.z) == fz(to_side)


func approach() -> void:           # the receiver runs to where the contact suits the stroke
	var r := pl[to_side]
	var rel := (hit_pos.x - r.position.x) * hx(to_side)
	stroke = "fh" if hit_pos.x * hx(to_side) * 0.6 + rel * 0.4 > -0.06 else "bh"
	var left := t_hit - clk
	var spot := r.stand_for(flight.at(t_hit + Athlete.LAG - f_t0), stroke)
	reach_v = Vector2(spot.x - r.position.x, spot.z - r.position.z).length() / maxf(0.3, left)
	jam = 1.0 if absf(hit_pos.x - r.position.x) < 0.13 and not chance else 0.0
	r.brain.receiving = false
	r.run_to(spot, clk, clampf(left * 0.70, 0.20, 0.55))
	r.wind_up(hit_pos, stroke, t_hit, clk)
	r.brain.dip = 0.055                       # the split step as the opponent strikes
	r.brain.prep.jam = jam
	r.brain.prep.stretch = clampf((reach_v - 1.62) / 1.1, 0.0, 1.0) if not chance else 0.0
	if not human[to_side]:
		think()


func think() -> void:
	var L: Dictionary = skill if not auto else {"slip": 0.03, "press": 0.5, "perfect": 0.5, "corner": 0.6, "attack": 0.6}
	var bad: float = L.slip + heat * heat * 0.42 * L.press
	if chance:
		bad = L.slip * 0.4
	var spin_in := top_in()
	var kind := "drive"
	if chance or (hit_pos.y > 1.14 and randf() < L.attack):
		kind = "power"
	elif spin_in < -0.35:
		kind = "cut" if randf() < maxf(0.45, L.get("cut", 0.0)) else "drive"
	elif randf() < L.get("cut", 0.10):
		kind = "cut"
	elif randf() < L.attack * 0.22:
		kind = "power"
	var slip := ""
	if randf() < bad:            # beaten outright, forced into a weak high ball, or a plain mistake
		var d := randf()
		slip = "whiff" if d < 0.15 + heat * 0.6 else "pop" if d < 0.72 else "net" if d < 0.87 else "long"
	G.cpuPlan = Athlete.Motion.bag({"kind": {"cut": "cut", "power": "drive"}.get(kind, "drive"), "power": 0.8 if kind == "power" else 0.0})
	plan = {"t": t_hit + Athlete.LAG - Athlete.PLAN, "kind": kind, "slip": slip,
		"aim": (1 if randf() < 0.5 else -1) if randf() < L.corner else 0, "depth": 1 if randf() < 0.5 else 0, "perfect": randf() < L.perfect}


func tick(dt: float) -> void:
	clk += dt
	match state:
		"wait":
			ball = pl[server].palm()
			ball_v = Vector3.ZERO
			if not human[server] and ask == "" and clk - t_state > 1.25:
				ask = "knuckle" if randf() < skill.get("knuckle", 0.08) else "cut" if randf() < 0.55 else "drive"
			if ask != "":
				toss(ask)
		"toss":
			ball = toss_pos(clk)
			if clk < toss_.t0 + 0.05:
				ball = pl[server].palm().lerp(ball, smoothstep(0.0, 1.0, (clk - toss_.t0 + 0.05) / 0.10))
			pl[server].brain.ballInHand = V3.of(toss_pos(clk)) if clk - toss_.t0 < 0.12 else null
			if not toss_.swung and clk >= t_hit - Athlete.SERVE_LEAD:
				toss_.swung = true
				pl[server].swing(serve_style if serve_style != "" else "cut" if serve_kind != "drive" else "drive", "fh", hit_pos, clk, t_hit - clk, {"pre": true})
			if clk >= t_hit:
				do_serve()
		"rally":
			fly()
			if state == "rally":
				if not plan.is_empty() and plan.has("t") and clk >= plan.t:
					var q := plan
					plan = {}
					ai_strike(q)
				if not pending.is_empty() and clk >= pending.t:
					var q2 := pending
					pending = {}
					shoot(q2)
		"dead":
			fly()
	for k in 2:
		pl[k].look = ball if state != "dead" else pl[k].position + Vector3(sin(pl[k].facing) * 2.2, 1.48, cos(pl[k].facing) * 2.2)
	tell()


func ai_strike(q: Dictionary) -> void:
	pressed = true
	var ct := clk + Athlete.PLAN
	var cp := flight.at(ct - f_t0)
	var how := {"pre": true, "power": 0.8 if q.kind == "power" else 0.0, "aim": q.aim * hx(to_side)}
	if q.slip == "whiff":
		show_swing(to_side, q.kind, cp + Vector3(0.16, 0.08, 0), ct, how)
		return
	var p := {"t": ct, "side": to_side, "kind": q.kind, "err": randf_range(-0.4, 0.4), "perfect": q.perfect and q.slip == "", "aim": q.aim, "depth": q.depth}
	if q.slip != "":
		p["fault"] = q.slip
	pending = p
	show_swing(to_side, q.kind, cp, ct, how)


func do_serve() -> void:
	var c := hit_pos              # not where the ball fell to since: a slow frame must not spoil the serve
	var q: float = toss_quality if pressed else (0.8 if human[server] else plan.get("serve_q", 0.3))
	var z := -fz(server)
	var a: float = aim if human[server] else [-1, 0, 1].pick_random()
	var fast := serve_kind == "drive"
	var tz: float = (1.12 if fast else 0.62) + (0.12 * depth if human[server] else randf_range(-0.12, 0.12))
	var to := Vector3(clampf(a * 0.46 + randfn(0, 0.04), -0.62, 0.62), 0, z * clampf(tz, 0.42, 1.24))
	var g: Dictionary = gear.get("fh", {}) if human[server] else {}
	var top := (240.0 if fast else -25.0 if serve_kind == "knuckle" else -290.0) * (1.0 - 0.45 * q) * float(g.get("top", 1.0))
	var spin := Vector3.ZERO
	var v := Vector3.ZERO
	for attempt in 4:             # some wide, short, heavy serves cannot clear the net: ease off until one does
		spin = Flight.spin_for(to - c, top, a * -110.0 * z)
		v = Flight.solve_serve(c, to, spin, (0.85 + 0.35 * q if fast else 1.15 + 0.2 * q) * (1.0 + attempt * 0.08))
		if v != Vector3.ZERO:
			break
		top *= 0.7
		to = Vector3(to.x * 0.7, 0, z * minf(1.1, absf(to.z) + 0.16))
	count = 0
	chance = false
	heat = 0.35 * (1.0 - q)
	G.inInfo = Athlete.Motion.bag({"kind": "drive" if fast else "knuckle" if serve_kind == "knuckle" else "cut", "smash": false, "chance": false, "lob": false, "top": clampf(top / 330.0, -1.0, 1.0), "sx": absf(a) * 0.4})
	var s := server
	launch(s, c, v, spin)
	hit.emit(s, {"p": c, "kind": "cut" if not fast else "drive", "smash": false, "perfect": q < 0.35, "speed": v.length(), "err": 0.0, "human": human[s], "popped": false, "top": top, "serve": true})
	count = 1


func fly() -> void:
	if flight == null:
		return
	var t := clk - f_t0
	ball = flight.at(t)
	ball_v = flight.vel_at(t)
	while event_i < flight.events.size() and flight.events[event_i].t <= t:
		var e: Dictionary = flight.events[event_i]
		event_i += 1
		bounced.emit(e.type, e.p, e.v.length())
		if state != "rally":
			continue
		var tables := 0
		for i in event_i:
			if flight.events[i].type == "table":
				tables += 1
		var need := 2 if count <= 1 and from_side == server else 1
		match e.type:
			"table":
				var mine := signf(e.p.z) == fz(from_side)
				if mine and not (need == 2 and tables == 1):
					award(1 - from_side, "net")
				elif tables > need:
					award(from_side, "winner")
			"floor":
				if tables >= need:
					award(from_side, "winner")
				else:
					var netted := false
					for i in event_i:
						if flight.events[i].type in ["net", "tape"]:
							netted = true
					award(1 - from_side, "net" if netted else "out")
	if state == "rally" and t > 3.0:
		award(1 - from_side if t_hit < 0 else from_side, "out")


func award(w: int, why: String) -> void:
	state = "dead"
	t_state = clk
	last_why = why
	score[w] += 1
	stats.best = maxi(stats.best, count)
	if w == 0 and why == "winner":
		stats.winners += 1
	for a in pl:
		a.brain.prep = null
	pl[w].set_mood("win")
	pl[1 - w].set_mood("lose")
	G.cpuPlan = null
	tell()
	pending = {}
	charge = {}
	plan = {}
	point.emit(w, count, why)


func finished() -> int:           # -1 while the game goes on
	for k in 2:
		if score[k] >= target and score[k] - score[1 - k] >= 2:
			return k
	return -1
