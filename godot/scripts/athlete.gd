class_name Athlete
extends Node3D
## A player: the skinned model, moved by the motion code of the original web game. "brain" (scripts/motion/motion.gd) is
## that code carried over line by line: it decides how the player walks, steps, winds up, swings, serves and reacts, and
## says where the joints, the racket and the shoes are. solve() puts this model's own bones into that position.

const Motion := preload("res://scripts/motion/motion.gd")
const V3 := preload("res://scripts/motion/v3.gd")
const Node3 := preload("res://scripts/motion/node3.gd")
const LAG := 0.06             # from the key press to the ball leaving the racket, as in the original
const PLAN := 0.14            # a computer player starts the forward swing this long before contact
const SERVE_LEAD := 0.2       # and a server this long
const LEG := 0.861            # leg and arm length of the original players
const ARM := 0.573
const JOINTS := ["hiR", "hiL", "shR", "shL", "elR", "elL", "haR", "haL", "knR", "knL"]
enum {HIP_R, HIP_L, SH_R, SH_L, EL_R, EL_L, HA_R, HA_L, KN_R, KN_L, BAT, BAT_Y, BAT_Z, HEAD_Y, HEAD_Z, FREE, FREE_D, FREE_N,
	FOOT_L, FOOT_R, TOE_L, TOE_R, MISC, BODY, N}      # what one frame of the body holds, all in world space

var brain: Motion
var skel: Skeleton3D
var racket: Node3D
var id := {}
var rest: Array[Transform3D] = []
var parent := PackedInt32Array()
var D: Array[Basis] = []            # rotation of each bone away from its rest pose, in model space
var P := PackedVector3Array()       # posed joint positions
var fingers := {}
var facing := 0.0
var look := Vector3(0, 1, 0)
var pose := PackedVector3Array()    # the frame shown now
var last := PackedVector3Array()    # the two newest frames of the brain, when it runs slower than the picture
var next := PackedVector3Array()
var owed := 0.0
var half_rate := false              # weak devices: think 30 times a second, draw in between
var mood := ""                      # "win", "lose", "champ" or "": between points
var fine := true
var aside := Vector3.ZERO          # from where the motion is worked out to where the player is shown
var met := {}                       # the stroke being played: when and where it meets the ball
var stepping := [false, false]
var give := Vector3.ZERO             # how far the hips move towards the ball because this body's arms are short
var holding := 0.0                  # 1 while the free hand carries the ball
var materials := {}
var surfaces: Array[ShaderMaterial] = []
var hand_ := 1.0                    # -1: left-handed
var body: Node3D                   # holds skeleton and racket; mirrored for a left-hander
signal stepped(pos: Vector3, strength: float)


func setup(model: PackedScene, bat: PackedScene, kit: Dictionary, left := false) -> void:
	hand_ = -1.0 if left else 1.0
	body = Node3D.new()
	body.scale.x = hand_
	add_child(body)
	var m := model.instantiate()
	body.add_child(m)
	skel = m.find_children("*", "Skeleton3D", true, false)[0]
	for i in skel.get_bone_count():
		id[skel.get_bone_name(i)] = i
		rest.append(skel.get_bone_global_rest(i))
		parent.append(skel.get_bone_parent(i))
		D.append(Basis.IDENTITY)
		P.append(rest[i].origin)
	racket = bat.instantiate()
	body.add_child(racket)
	dress(kit)
	brain = Motion.new()
	brain.begin(0, left)
	for s in ["r", "l"]:
		var f: Vector3 = (jr("middle_01_" + s) - jr("hand_" + s)).normalized()
		var th: Vector3 = jr("index_01_" + s) - jr("pinky_01_" + s)
		th = (th - f * th.dot(f)).normalized()
		var palm := f.cross(th) * (-1.0 if s == "r" else 1.0)
		fingers[s] = [f, th, palm]


func jr(n: String) -> Vector3:
	return rest[id[n]].origin


func eyes() -> float:                      # height of the face when standing ready, for the cameras
	return jr("head").y - 0.10


func detail(yes: bool) -> void:            # strands, knit and gleams, or the lighter surface for slower devices
	fine = yes
	for m: ShaderMaterial in surfaces:
		m.shader = preload("res://shaders/body.gdshader") if fine else preload("res://shaders/body_lite.gdshader")


func dress(kit: Dictionary) -> void:
	surfaces.clear()
	for mi: MeshInstance3D in find_children("*", "MeshInstance3D", true, false):
		mi.layers = 1 | 4
		mi.extra_cull_margin = 1.0
		for i in mi.mesh.get_surface_count():
			var src := mi.mesh.surface_get_material(i) as BaseMaterial3D
			if src == null:
				continue
			var n := src.resource_name
			var m := ShaderMaterial.new()
			m.shader = preload("res://shaders/body.gdshader") if fine else preload("res://shaders/body_lite.gdshader")
			m.set_shader_parameter("tint", src.albedo_color)
			m.set_shader_parameter("rough", src.roughness)
			if src.albedo_texture:
				m.set_shader_parameter("albedo_tex", src.albedo_texture)
				m.set_shader_parameter("use_tex", true)
			m.set_shader_parameter("mirrored", hand_ < 0.0)
			match n:
				"Skin":
					m.set_shader_parameter("skin", 1.0)
				"Jersey":
					m.set_shader_parameter("albedo_tex", kit.shirt)
					m.set_shader_parameter("use_tex", true)
					m.set_shader_parameter("tint", Color.WHITE)
					m.set_shader_parameter("flip", hand_ < 0.0)     # lettering must still read the right way round
					m.set_shader_parameter("cloth", 1.0)
				"Shorts":
					m.set_shader_parameter("tint", kit.shorts)
					m.set_shader_parameter("cloth", 1.0)
				"Band":
					m.set_shader_parameter("tint", kit.get("band", kit.trim))
					m.set_shader_parameter("cloth", 1.0)
				"Trim", "Upper":
					m.set_shader_parameter("tint", kit.trim if n == "Trim" else kit.shoe)
				"Hair":
					m.set_shader_parameter("hair", 1.0)
				"Eyes":
					m.set_shader_parameter("eye", 1.0)
			mi.set_surface_override_material(i, m)
			materials[n] = m
			surfaces.append(m)


# ---------------------------------------------------------------- what the match asks for

func place(p: Vector3, yaw: float) -> void:        # put down somewhere, standing ready
	facing = yaw
	mood = ""
	# The motion always expects the table ahead. Someone facing away from it is worked out at the other end and shown here.
	var away := p.z * cos(yaw) > 0.0
	aside = Vector3(0, 0, p.z * 2.0) if away else Vector3.ZERO
	brain.begin(0 if cos(yaw) < 0.0 else 1, hand_ < 0.0, Vector3(p.x, 0, p.z) - aside, yaw)
	last = PackedVector3Array()
	met = {}
	owed = 0.0 if cos(yaw) < 0.0 else 1.0 / 60.0       # at half rate the two players take turns
	put_node()


func walk_to(p: Vector3, now: float, secs := 0.7) -> void:
	brain.moveTo(V3.of(p), now, secs, true)


func run_to(p: Vector3, now: float, secs: float) -> void:
	brain.moveTo(V3.of(p), now, secs)


func stand_for(ball: Vector3, stroke: String) -> Vector3:
	return brain.standFor(V3.of(ball), stroke).v


func wind_up(contact: Vector3, stroke: String, at_time: float, now: float) -> void:
	brain.startPrep(V3.of(contact), stroke, at_time, now)


## kind: drive, hookIn, hookOut, flick, banana, strawberry, cut, chop, push, chopBlock, smash, counter, block
func swing(kind: String, stroke: String, contact: Vector3, now: float, lead: float, extra := {}) -> void:
	brain.startSwing(kind, stroke, V3.of(contact), now, lead, extra.get("pre", false))
	for k: String in extra:
		brain.swing[k] = extra[k]


func set_mood(m: String) -> void:
	if m != mood:
		mood = m
		var t: float = brain.clock
		var dir: float = [1.0, -1.0].pick_random()
		match m:
			"win":
				brain.react = Motion.bag({"kind": "win", "style": ["fistUp", "cho", "cho", "nodWalk"].pick_random(), "t0": t, "dir": dir})
			"lose":
				brain.react = Motion.bag({"kind": "lose", "style": ["sighUp", "headShake", "briefReset"].pick_random(), "t0": t, "dir": dir})
			_:
				brain.react = null


# ---------------------------------------------------------------- per frame

func put_node() -> void:
	position = Vector3(brain.pos.v.x, 0, brain.pos.v.z) + aside
	rotation.y = facing


func tick(now: float, dt: float) -> void:
	if dt <= 0.0:
		return
	if mood == "champ" and brain.react == null:          # the winner goes on celebrating
		brain.react = Motion.bag({"kind": "cele", "id": ["point", "fist", "cho"].pick_random(), "t0": now, "dir": 1.0})
	var gap := 1.0 / 30.0 if half_rate else 0.0
	owed += dt
	if last.is_empty() or owed >= gap:
		var span := owed
		owed = fmod(owed, gap) if gap > 0.0 else 0.0
		span -= owed
		if last.is_empty():
			span = maxf(span, 0.001)
		var n := ceili(span * (32.0 if half_rate else 60.0) - 0.05)
		for k in range(1, maxi(n, 1) + 1):
			think(now - owed - span + span * k / maxi(n, 1), span / maxi(n, 1))
		last = next if not next.is_empty() else read()
		next = read()
	pose = next
	if half_rate:
		var k := clampf(owed / gap, 0.0, 1.0)
		pose = PackedVector3Array()
		pose.resize(N)
		for i in N:
			pose[i] = last[i].lerp(next[i], k)
	meet_ball(now)
	put_node()
	position = Vector3(pose[BODY].x, 0, pose[BODY].z) + aside
	solve(dt)


## A key press leaves 0.06 s for the forward swing, and the original's arm often had not arrived by then. The racket is led
## to the ball so that it is there at the moment of contact, and let go again during the follow-through.
func meet_ball(now: float) -> void:
	var s = brain.swing
	if s != null and s.t0 != met.get("t0"):
		met = {"t0": s.t0, "at": s.t0 + s.tc, "c": s.c.v, "tc": maxf(s.tc, 0.02), "off": Vector3.ZERO}
	if met.is_empty():
		return
	var left: float = met.at - now
	var off: Vector3 = met.off
	if left > 0.0:
		var bat := pose[BAT] + pose[BAT_Y] * 0.165
		off = (met.c - bat) * smoothstep(0.0, 1.0, 1.0 - left / met.tc)
	elif not met.has("hit"):
		var bat := pose[BAT] + pose[BAT_Y] * 0.165
		met["hit"] = true
		off = (met.c - bat).limit_length(0.6)
	else:
		off *= 1.0 - smoothstep(0.0, 0.16, -left)
	if left > 0.0 or not met.has("shown"):
		met.off = off
		if left <= 0.0:
			met["shown"] = true
	if off.length_squared() < 1e-6:
		return
	if pose == next:
		pose = pose.duplicate()
	pose[BAT] += off
	pose[HA_R] += off
	pose[EL_R] += off * 0.5


func think(t: float, dt: float) -> void:
	brain.clock = t
	brain.lookAt.v = brain.lookAt.v.lerp(look - aside, 1.0 - pow(0.7, dt * 60.0))
	brain.update(t, dt)
	for k in 2:
		var on: bool = brain.feet[k].step != null
		if stepping[k] and not on:
			stepped.emit(brain.feet[k].p.v, clampf(brain.vel.v.length() / 3.0, 0.0, 1.0))
		stepping[k] = on


func read() -> PackedVector3Array:
	var b := brain
	var o := PackedVector3Array()
	o.resize(N)
	for i in JOINTS.size():
		o[i] = b.joints[JOINTS[i]].position.v
	var q: Quaternion = b.paddle.quaternion.q
	o[BAT] = b.paddle.position.v
	o[BAT_Y] = q * Vector3.UP
	o[BAT_Z] = q * Vector3.BACK
	q = b.m.head.quaternion.q
	o[HEAD_Y] = q * Vector3.UP
	o[HEAD_Z] = q * Vector3.BACK
	var h: Dictionary = b.freeHand
	o[FREE] = h.e.v
	o[FREE_D] = h.d.v
	o[FREE_N] = h.n.v
	for k in 2:
		o[FOOT_L + k] = b.shoes.p[k].v
		o[TOE_L + k] = Vector3(sin(b.shoes.yaw[k]), b.shoes.pitch[k], cos(b.shoes.yaw[k]))
	var held := 1.0 if b.serve != null else 0.0
	holding += (held - holding) * 0.15
	o[MISC] = Vector3(h.curl, 1.0 if h.fist else 0.0, holding)
	o[BODY] = b.pos.v
	return o


# ---------------------------------------------------------------- the solver

static func frame(a: Vector3, n: Vector3) -> Basis:   # x = a, z = the part of n across a
	var x := a.normalized()
	var z := (n - x * n.dot(x))
	z = z.normalized() if z.length() > 1e-5 else x.cross(Vector3(0.3, 0.8, 0.5)).normalized()
	return Basis(x, z.cross(x), z)


func fk(n: String) -> void:                 # joint position from the parent's pose
	var i: int = id[n]
	var p := parent[i]
	P[i] = P[p] + D[p] * (rest[i].origin - rest[p].origin)


func limb(a: String, b: String, c: String, target: Vector3, pole: Vector3) -> void:
	var A := P[id[a]]
	var l1 := (jr(b) - jr(a)).length()
	var l2 := (jr(c) - jr(b)).length()
	var d := target - A
	var L := clampf(d.length(), absf(l1 - l2) + 0.02, (l1 + l2) * 0.998)
	d = d.normalized()
	var x := (l1 * l1 - l2 * l2 + L * L) / (2.0 * L)
	var h := sqrt(maxf(0.0, l1 * l1 - x * x))
	var q := pole - d * pole.dot(d)
	q = q.normalized() if q.length() > 1e-4 else Vector3.FORWARD
	var B := A + d * x + q * h
	var C := A + d * L
	var n1 := q.cross(d)
	var r1 := jr(b) - jr(a)
	var r2 := jr(c) - jr(b)
	var n0 := r1.cross(r2)
	if a.begins_with("thigh"):
		n0 = Vector3.RIGHT
	D[id[a]] = frame(B - A, n1) * frame(r1, n0).transposed()
	D[id[b]] = frame(C - B, n1) * frame(r2, n0).transposed()
	P[id[b]] = B
	P[id[c]] = C


func solve(dt: float) -> void:
	var inv := body.global_transform.affine_inverse()
	var q := PackedVector3Array()             # the frame in model space: +x is the side of the free hand, +z ahead
	q.resize(N)
	for i in N:
		q[i] = inv.basis * pose[i] if i in [BAT_Y, BAT_Z, HEAD_Y, HEAD_Z, FREE_D, FREE_N] else inv * (pose[i] + aside)
	# pelvis and chest: heights scaled to these legs, directions as in the original
	var leg := (jr("calf_r") - jr("thigh_r")).length() + (jr("foot_r") - jr("calf_r")).length()
	var hips := (q[HIP_R] + q[HIP_L]) * 0.5
	var chst := (q[SH_R] + q[SH_L]) * 0.5
	var pel: int = id["pelvis"]
	D[id["Root"]] = Basis.IDENTITY
	P[id["Root"]] = jr("Root")
	var hv := q[HIP_L] - q[HIP_R]
	var hy := atan2(-hv.z, hv.x)
	var up := (chst - hips).normalized()
	var right0 := (jr("upperarm_l") - jr("upperarm_r")).normalized()
	var up0 := ((jr("upperarm_l") + jr("upperarm_r")) * 0.5 - (jr("thigh_l") + jr("thigh_r")) * 0.5).normalized()
	var chest := frame(up, q[SH_L] - q[SH_R]) * frame(up0, right0).transposed()
	var ln := Vector2(up.x, up.z).length()
	D[pel] = Basis(Vector3.UP, hy) * Basis(Vector3.RIGHT, ln * 0.45) * Basis(Vector3.BACK, clampf(asin(clampf(hv.normalized().y, -1, 1)), -0.3, 0.3))
	var ratio := leg / LEG           # long legs bend a little more in the crouch, so the trunk stays low over the table
	ratio = lerpf(minf(1.0, ratio), ratio, smoothstep(0.68, 0.90, hips.y))
	var y := (hips.y - 0.05) * ratio + jr("foot_r").y
	var hip_mid := Vector3(hips.x, minf(y, jr("thigh_r").y - 0.015), hips.z)
	var qa := Quaternion(D[pel].orthonormalized())
	var qb := Quaternion(chest.orthonormalized())
	var bends := {"spine_01": 0.45, "spine_02": 0.80, "spine_03": 1.0}
	# the racket is where the original has it; the shoulders go over the same spot, and closer if these arms are shorter
	var ax := q[BAT_Y].normalized()
	var nn := (q[BAT_Z] - ax * q[BAT_Z].dot(ax)).normalized()
	var centre := q[BAT] + ax * 0.165
	var arm_len := (jr("lowerarm_r") - jr("upperarm_r")).length() + (jr("hand_r") - jr("lowerarm_r")).length()
	for pass_ in 2:
		P[pel] = hip_mid + D[pel] * (jr("pelvis") - (jr("thigh_l") + jr("thigh_r")) * 0.5)
		for n: String in bends:
			fk(n)
			D[id[n]] = Basis(qa.slerp(qb, bends[n]))
		if pass_ == 0:
			var s3 := P[id["spine_03"]]
			var mid := s3 + chest * ((jr("upperarm_l") + jr("upperarm_r")) * 0.5 - jr("spine_03"))
			var off := chst - mid
			off.y = -short_legs(q, hip_mid + Vector3(off.x, 0, off.z), leg * 0.985)
			var sh_r := s3 + chest * (jr("upperarm_r") - jr("spine_03")) + off
			var w: Vector3 = centre - ax * 0.118 - bat_hand(ax, nn) * (fingers["r"][0] * 0.070 + fingers["r"][2] * 0.026)
			var to: Vector3 = w - sh_r
			var over: float = to.length() - arm_len * 0.97
			hip_mid += off
			var want := Vector3.ZERO
			if over > 0.0:
				want = to.normalized() * minf(over, 0.32)
			give = give.lerp(want, 1.0 - exp(-dt * 70.0))
			hip_mid += give
	fk("neck_01")
	var hz := q[HEAD_Z].normalized()
	var hx := q[HEAD_Y].cross(hz).normalized()
	var hb := Basis(hx, hz.cross(hx), hz)
	D[id["neck_01"]] = Basis(Quaternion(chest.orthonormalized()).slerp(Quaternion(hb), 0.45))
	fk("head")
	D[id["head"]] = hb
	arm("r", centre, ax, nn, q[EL_R] - (q[SH_R] + q[HA_R]) * 0.5)
	# free arm: the original's gesture from this body's own shoulder; exactly the original's place while it holds the ball
	var grow := ((jr("lowerarm_l") - jr("upperarm_l")).length() + (jr("hand_l") - jr("lowerarm_l")).length()) / ARM
	var sh := P[id["spine_03"]] + chest * (jr("upperarm_l") - jr("spine_03"))
	var lt := (sh + (q[FREE] - q[SH_L]) * grow).lerp(q[FREE], pose[MISC].z)
	hand("l", lt, q[FREE_D], q[FREE_N], q[EL_L] - (q[SH_L] + q[HA_L]) * 0.5, pose[MISC].x, pose[MISC].y)
	# legs
	for k in 2:
		var s := "l" if k == 0 else "r"
		var fp := q[FOOT_L + k]
		var t := pose[TOE_L + k]
		var td := (inv.basis * Vector3(t.x, 0, t.z)).normalized()
		var toe := Basis(Vector3.UP, atan2(td.x, td.z))
		fk("thigh_" + s)
		var Df := toe * Basis(Vector3.RIGHT, t.y)
		var ball_r := jr("ball_" + s)
		var ank_r := jr("foot_" + s)
		var pivot := Vector3(ball_r.x, 0, ball_r.z) if t.y >= 0.0 else Vector3(ank_r.x, 0, ank_r.z)     # heel up turns on the ball of the foot, toe up on the heel
		var ank := fp + toe * (pivot - Vector3(ank_r.x, 0, ank_r.z)) + Df * (ank_r - pivot)
		var kn := q[KN_L if k == 0 else KN_R] - (q[HIP_L if k == 0 else HIP_R] + fp) * 0.5
		limb("thigh_" + s, "calf_" + s, "foot_" + s, ank, kn.normalized() + toe * Vector3(0, 0, 0.25))
		D[id["foot_" + s]] = Df
		fk("ball_" + s)
		D[id["ball_" + s]] = toe if t.y >= 0.0 else Df
	write()


func short_legs(q: PackedVector3Array, hip: Vector3, reach_: float) -> float:   # how much lower the hips must be for both feet to stay down
	var d := 0.0
	for k in 2:
		var h := hip + (jr("thigh_l") - jr("thigh_r")) * (0.5 if k == 0 else -0.5)
		var a := q[FOOT_L + k] + Vector3(0, jr("foot_l").y, 0)
		var flat := Vector2(h.x - a.x, h.z - a.z).length()
		d = maxf(d, h.y - a.y - sqrt(maxf(0.04, reach_ * reach_ - flat * flat)))
	return minf(d, 0.14)


func bat_hand(ax: Vector3, nn: Vector3) -> Basis:       # how the hand sits round the handle
	var f: Array = fingers["r"]
	return frame(ax, nn) * frame((f[0] * 0.62 + f[1] * 0.78).normalized(), f[2]).transposed()


func arm(s: String, centre: Vector3, ax: Vector3, nn: Vector3, pole: Vector3) -> void:
	var f: Array = fingers[s]
	var Dh := bat_hand(ax, nn)
	var wrist: Vector3 = centre - ax * 0.118 - Dh * (f[0] * 0.070 + f[2] * 0.026)
	reach(s, wrist, Dh, pole)
	# if the arm was too short the racket goes where the hand really is
	var c: Vector3 = P[id["hand_" + s]] + Dh * (f[0] * 0.070 + f[2] * 0.026) + ax * 0.118
	racket.transform = Transform3D(Basis(ax.cross(nn), ax, nn), c)
	curl(s, Dh, [[0.35, 0.30, 0.20], [0.95, 1.15, 0.7], [1.05, 1.2, 0.75], [1.1, 1.2, 0.8]], 0.55)


func hand(s: String, wrist: Vector3, dir: Vector3, palm_n: Vector3, pole: Vector3, bend: float, fist: float) -> void:
	var f: Array = fingers[s]
	var Dh := frame(dir, palm_n) * frame(f[0], f[2]).transposed()
	reach(s, wrist, Dh, pole)
	var g := lerpf(clampf(bend * 0.62, 0.06, 1.1), 1.45, fist)
	curl(s, Dh, [[g * 0.8, g, g * 0.7], [g, g, g * 0.7], [g * 1.05, g, g * 0.7], [g * 1.1, g, g * 0.7]], lerpf(0.2, 1.5, fist))


func reach(s: String, wrist: Vector3, Dh: Basis, pole: Vector3) -> void:
	var sg := -1.0 if s == "r" else 1.0
	fk("clavicle_" + s)
	var chest: Basis = D[id["spine_03"]]
	var sh := P[id["clavicle_" + s]] + chest * (jr("upperarm_" + s) - jr("clavicle_" + s))
	var to := (chest.inverse() * (wrist - sh)).normalized()
	D[id["clavicle_" + s]] = chest * Basis(Vector3.UP, clampf(-sg * to.z * 0.16 if to.x * sg < 0.6 else 0.0, -0.2, 0.2)) * Basis(Vector3.BACK, sg * clampf(to.y * 0.35 + 0.12, 0.0, 0.38))
	fk("upperarm_" + s)
	limb("upperarm_" + s, "lowerarm_" + s, "hand_" + s, wrist, pole.normalized() + chest * Vector3(sg * 0.10, -0.12, -0.06))
	# half of the wrist's roll belongs to the forearm
	var i: int = id["lowerarm_" + s]
	var ax := (P[id["hand_" + s]] - P[i]).normalized()
	var q := Quaternion((Dh * D[i].inverse()).orthonormalized())
	var tw := 2.0 * atan2(Vector3(q.x, q.y, q.z).dot(ax), q.w)
	D[i] = Basis(ax, wrapf(tw, -PI, PI) * 0.5) * D[i]
	D[id["hand_" + s]] = Dh


func curl(s: String, Dh: Basis, amounts: Array, thumb: float) -> void:
	var f: Array = fingers[s]
	var hinge: Vector3 = f[0].cross(f[2]).normalized()
	var names := ["index", "middle", "ring", "pinky"]
	for j in 4:
		var a := 0.0
		for n in 3:
			var b := "%s_0%d_%s" % [names[j], n + 1, s]
			a += amounts[j][n]
			fk(b)
			D[id[b]] = Dh * Basis(hinge, a)
	var a2 := 0.0
	for n in 3:
		var b := "thumb_0%d_%s" % [n + 1, s]
		a2 += thumb * 0.5
		fk(b)
		D[id[b]] = Dh * Basis(hinge, a2 * 0.6) * Basis(f[0], a2 * (0.5 if s == "r" else -0.5))


func write() -> void:
	for i in rest.size():
		var p := parent[i]
		var g := (D[i] * rest[i].basis).orthonormalized()
		if p < 0:
			skel.set_bone_pose_position(i, P[i])
			skel.set_bone_pose_rotation(i, g.get_rotation_quaternion())
		else:
			var pg := (D[p] * rest[p].basis).orthonormalized()
			skel.set_bone_pose_position(i, pg.inverse() * (P[i] - P[p]))
			skel.set_bone_pose_rotation(i, (pg.inverse() * g).get_rotation_quaternion())


func racket_centre() -> Vector3:
	return racket.global_position


func palm() -> Vector3:
	var h: int = id["hand_l"]
	var f: Array = fingers["l"]
	return body.to_global(P[h] + D[h] * (f[0] * 0.085 + f[2] * 0.045))
