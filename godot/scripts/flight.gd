class_name Flight
## A table-tennis ball in the air: gravity, drag, Magnus force and a bounce where friction trades spin for speed.
## Shots are solved, not faked: we search for the launch velocity that lands where the player aimed.

const TABLE_Y := 0.76
const HALF_W := 0.7625
const HALF_L := 1.37
const NET_H := 0.1525
const R := 0.02
const GRAV := 9.81
const DRAG := 0.118
const MAGNUS := 0.0017
const DT := 1.0 / 240.0

var pts := PackedVector3Array()       # one position every DT
var vel := PackedVector3Array()
var events: Array[Dictionary] = []    # {t, type: table/net/floor/tape, p, v}
var spin := Vector3.ZERO              # at launch
var spin_after := Vector3.ZERO        # after the last table bounce
var t_hit := -1.0                     # when the receiver should meet it


static func spin_for(dir: Vector3, top: float, side := 0.0) -> Vector3:
	var d := Vector3(dir.x, 0, dir.z).normalized()
	return Vector3.UP.cross(d) * top + Vector3.UP * side


static func accel(v: Vector3, w: Vector3) -> Vector3:
	return Vector3(0, -GRAV, 0) - v * v.length() * DRAG + w.cross(v) * MAGNUS


static func bounce(v: Vector3, w: Vector3, e: float, mu: float) -> Array:
	var r := Vector3(0, -R, 0)
	var slip := Vector3(v.x, 0, v.z) + Vector3(w.cross(r).x, 0, w.cross(r).z)
	var dv := slip * -0.4
	var cap := mu * (1.0 + e) * absf(v.y)
	if dv.length() > cap:
		dv = dv.normalized() * cap
	var nw := w + r.cross(dv) * (1.5 / (R * R))
	return [Vector3(v.x + dv.x, -v.y * e, v.z + dv.z), nw * 0.96]


## Plays the ball forward. stop_after: number of table bounces after which the caller has seen enough (-1: until it dies).
static func run(p: Vector3, v: Vector3, w: Vector3, dur := 3.0, stop_after := -1, with_net := true, dt := DT) -> Flight:
	var f := Flight.new()
	f.spin = w
	f.spin_after = w
	var t := 0.0
	var tables := 0
	var netted := false
	while t < dur:
		f.pts.append(p)
		f.vel.append(v)
		var a := accel(v, w)
		var np := p + v * dt + a * (0.5 * dt * dt)
		var nv := v + a * dt
		if with_net and not netted and signf(np.z) != signf(p.z) and absf(np.x) < 0.915 and absf(p.z) > 1e-6:
			var y := lerpf(p.y, np.y, absf(p.z) / maxf(1e-6, absf(np.z - p.z)))
			var top := TABLE_Y + NET_H
			if y < top + R and y > TABLE_Y:
				netted = true
				if y > top - 0.008:      # clips the tape and tumbles over
					f.events.append({"t": t, "type": "tape", "p": np, "v": v})
					nv = Vector3(nv.x * 0.55, maxf(0.7, absf(nv.y) * 0.4), nv.z * 0.42)
					w *= 0.3
				else:
					f.events.append({"t": t, "type": "net", "p": p, "v": v})
					np = p
					nv = Vector3(nv.x * 0.12, minf(nv.y * 0.2, 0.0), -nv.z * 0.07)
					w *= 0.1
		if np.y < TABLE_Y + R and p.y >= TABLE_Y + R - 0.004 and nv.y < 0 and absf(np.x) < HALF_W + 0.006 and absf(np.z) < HALF_L + 0.006:
			var sp := absf(nv.y)
			np.y = TABLE_Y + R
			f.events.append({"t": t, "type": "table", "p": np, "v": nv})
			var b := bounce(nv, w, clampf(0.93 - 0.012 * sp, 0.80, 0.93), 0.24)
			nv = b[0]
			w = b[1]
			f.spin_after = w
			tables += 1
			if stop_after > 0 and tables >= stop_after:
				f.pts.append(np)
				f.vel.append(nv)
				return f
		elif np.y < R and nv.y < 0:
			f.events.append({"t": t, "type": "floor", "p": np, "v": nv})
			np.y = R
			var b2 := bounce(nv, w, 0.72 if absf(nv.y) > 0.4 else 0.0, 0.4)
			nv = b2[0] * 0.92
			w = b2[1]
		p = np
		v = nv
		t += dt
	return f


## Launch velocity that lands on `to` after `time` seconds; slower if the net is in the way.
static func solve(from: Vector3, to: Vector3, w: Vector3, time: float, clear := 0.03) -> Vector3:
	var target := Vector3(to.x, TABLE_Y + R, to.z)
	var best := Vector3.ZERO
	for attempt in 14:
		var d := target - from
		var v := Vector3(d.x / time, d.y / time + 0.5 * GRAV * time, d.z / time)
		for i in 9:
			var p := from
			var q := v
			var t := 0.0
			var dt := 1.0 / 120.0
			while t < time * 2.2:
				var a := accel(q, w)
				var np := p + q * dt + a * (0.5 * dt * dt)
				q += a * dt
				if np.y < target.y and q.y < 0.0:
					var k := (p.y - target.y) / maxf(1e-6, p.y - np.y)
					p = p.lerp(np, clampf(k, 0, 1))
					t += dt * clampf(k, 0, 1)
					break
				p = np
				t += dt
			if absf(target.x - p.x) + absf(target.z - p.z) < 0.004 and absf(time - t) < 0.004:
				break
			v += Vector3((target.x - p.x) / time, (time - t) * GRAV * 0.55, (target.z - p.z) / time)
		best = v
		if signf(from.z) == signf(to.z) or height_at_net(from, v, w) > TABLE_Y + NET_H + R + clear:
			return v
		time *= 1.07
	return best


static func height_at_net(p: Vector3, v: Vector3, w: Vector3) -> float:
	var dt := 1.0 / 120.0
	for i in 240:
		var a := accel(v, w)
		var np := p + v * dt + a * (0.5 * dt * dt)
		v += a * dt
		if signf(np.z) != signf(p.z):
			return lerpf(p.y, np.y, absf(p.z) / maxf(1e-6, absf(np.z - p.z)))
		p = np
	return 9.0


## A serve must touch the server's half first. Searches first-bounce depth and pace for the wanted second landing.
static func solve_serve(from: Vector3, to: Vector3, w: Vector3, quick: float) -> Vector3:
	var side := signf(from.z)
	var found := []
	for i in 7:
		var z1 := side * lerpf(0.45, 1.22, i / 6.0)
		for j in 6:
			var time := lerpf(0.10, 0.28, j / 5.0) * quick
			var first := Vector3(lerpf(from.x, to.x, absf(from.z - z1) / absf(from.z - to.z)), 0, z1)
			var v := solve(from, first, w, time)
			var f := run(from, v, w, 1.6, 2, true, 1.0 / 120.0)
			if not good_serve(f, side):
				continue
			var p: Vector3 = f.events[1].p
			var low := 0.0        # a ball that only just clears the net may clip it in the finer simulation
			for k in range(1, f.pts.size()):
				if signf(f.pts[k].z) != signf(f.pts[k - 1].z):
					low = maxf(0.0, TABLE_Y + NET_H + R + 0.018 - f.pts[k].y)
					break
			found.append({"v": v, "e": Vector2(p.x - to.x, p.z - to.z).length() + low * 40.0})
	found.sort_custom(func(m, n): return m.e < n.e)
	for c in found:
		if good_serve(run(from, c.v, w, 1.6, 2), side):
			return c.v
	return Vector3.ZERO if found.is_empty() else found[0].v


static func good_serve(f: Flight, side: float) -> bool:
	return f.events.size() > 1 and f.events[0].type == "table" and f.events[1].type == "table" and signf(f.events[0].p.z) == side and signf(f.events[1].p.z) != side


func at(t: float) -> Vector3:
	if pts.is_empty():
		return Vector3.ZERO
	var k := clampf(t / DT, 0, pts.size() - 1.001)
	var i := int(k)
	return pts[i].lerp(pts[mini(i + 1, pts.size() - 1)], k - i)


func vel_at(t: float) -> Vector3:
	return vel[clampi(int(t / DT), 0, vel.size() - 1)]


## The comfortable contact: a bit behind the end line, near the top of the bounce, never after a second bounce.
func find_hit(side: float) -> float:
	var i0 := -1
	var t_end := 99.0
	for e in events:
		if e.type == "table" and signf(e.p.z) == side:
			if i0 < 0:
				i0 = int(e.t / DT) + 14
			else:
				t_end = minf(t_end, e.t)
		elif e.type == "floor":
			t_end = minf(t_end, e.t)
	if i0 < 0:
		return -1.0
	var best := -1.0
	var bs := 1e9
	for i in range(i0, mini(pts.size(), int(t_end / DT) - 8), 2):
		var p := pts[i]
		var s := absf(absf(p.z) - (HALF_L + 0.34)) + absf(p.y - 0.99) * 1.5 + maxf(0.0, 0.90 - p.y) * 5.0
		if s < bs:
			bs = s
			best = i * DT
	t_hit = best
	return best


func landed_in(side: float) -> bool:   # legal rally shot: first contact is the opponent's half
	for e in events:
		if e.type == "table":
			return signf(e.p.z) == side
		if e.type == "floor" or e.type == "net":
			return false
	return false
