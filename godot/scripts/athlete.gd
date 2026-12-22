class_name Athlete
extends Node3D
## A player: the skinned model plus a small full-body solver. Every frame it is told where the racket should be; the
## trunk turns, the arm follows by inverse kinematics, and the feet step on their own when the body moves away from them.
## "Player space" is (right, up, forward), so one stroke table serves both ends of the table.

const STROKES := {
	# name: [seconds before contact the swing starts, seconds of follow-through, keys]
	# key: racket centre, blade axis, forehand-face normal, trunk turn (deg, + = left), lean (deg), crouch, weight (right +)
	"fh_drive": [0.17, 0.42, [
		[Vector3(0.62, 0.70, -0.12), Vector3(0.80, -0.45, -0.10), Vector3(0.25, -0.45, 0.85), -58, 24, 0.17, 0.10],
		[Vector3(0.42, 0.98, 0.46), Vector3(0.93, 0.05, 0.36), Vector3(-0.28, -0.38, 0.88), 6, 20, 0.12, 0.0],
		[Vector3(-0.10, 1.42, 0.44), Vector3(-0.25, 0.85, 0.46), Vector3(-0.72, -0.38, 0.40), 44, 14, 0.09, -0.09]]],
	"fh_smash": [0.20, 0.45, [
		[Vector3(0.66, 1.18, -0.20), Vector3(0.72, 0.62, -0.25), Vector3(0.35, -0.12, 0.92), -70, 10, 0.10, 0.12],
		[Vector3(0.44, 1.18, 0.50), Vector3(0.86, 0.28, 0.42), Vector3(-0.30, -0.36, 0.88), 8, 20, 0.08, 0.0],
		[Vector3(-0.28, 0.98, 0.46), Vector3(-0.72, -0.05, 0.62), Vector3(-0.42, -0.70, 0.30), 58, 26, 0.12, -0.12]]],
	"bh_drive": [0.16, 0.38, [
		[Vector3(-0.12, 0.80, 0.24), Vector3(-0.90, -0.30, 0.05), Vector3(-0.10, 0.55, -0.82), 26, 26, 0.17, -0.04],
		[Vector3(-0.10, 1.00, 0.52), Vector3(-0.80, 0.28, 0.50), Vector3(0.34, 0.38, -0.86), 2, 20, 0.12, 0.0],
		[Vector3(0.40, 1.26, 0.56), Vector3(0.38, 0.62, 0.66), Vector3(0.72, 0.18, -0.62), -14, 14, 0.09, 0.03]]],
	"fh_cut": [0.15, 0.34, [
		[Vector3(0.44, 1.20, 0.10), Vector3(0.72, 0.62, 0.20), Vector3(-0.30, 0.42, 0.85), -34, 16, 0.12, 0.05],
		[Vector3(0.34, 0.95, 0.50), Vector3(0.86, 0.10, 0.46), Vector3(-0.20, 0.66, 0.72), -8, 22, 0.16, 0.0],
		[Vector3(0.16, 0.82, 0.74), Vector3(0.70, -0.10, 0.70), Vector3(-0.10, 0.86, 0.48), 10, 28, 0.18, -0.03]]],
	"bh_cut": [0.15, 0.34, [
		[Vector3(-0.16, 1.18, 0.20), Vector3(-0.74, 0.62, 0.18), Vector3(0.12, -0.42, -0.88), 24, 16, 0.12, -0.04],
		[Vector3(-0.10, 0.95, 0.52), Vector3(-0.86, 0.14, 0.46), Vector3(0.14, -0.68, -0.70), 8, 22, 0.16, 0.0],
		[Vector3(0.06, 0.82, 0.74), Vector3(-0.64, -0.06, 0.76), Vector3(0.10, -0.86, -0.46), -4, 28, 0.18, 0.02]]],
	"serve": [0.24, 0.40, [
		[Vector3(0.52, 1.16, -0.16), Vector3(0.40, 0.72, -0.55), Vector3(-0.10, 0.50, 0.80), -56, 20, 0.09, 0.07],
		[Vector3(0.18, 0.98, 0.34), Vector3(0.84, -0.22, 0.45), Vector3(-0.22, 0.52, 0.80), -18, 30, 0.15, 0.0],
		[Vector3(-0.08, 0.90, 0.56), Vector3(0.52, 0.10, 0.82), Vector3(-0.50, 0.72, 0.30), 14, 26, 0.13, -0.04]]],
}
const READY := [Vector3(0.10, 0.97, 0.46), Vector3(-0.10, 0.62, 0.76), Vector3(-0.92, 0.10, -0.10), 0, 24, 0.15, 0.0]
const FH_WAIT := [Vector3(0.40, 0.92, 0.30), Vector3(0.62, 0.30, 0.66), Vector3(-0.40, 0.10, 0.85), -22, 24, 0.16, 0.03]
const REST := [Vector3(0.28, 0.80, 0.16), Vector3(0.10, -0.45, 0.88), Vector3(-0.95, 0.05, 0.10), 0, 3, 0.015, 0.0]
const TOSS := [Vector3(0.36, 1.08, 0.12), Vector3(0.30, 0.55, 0.70), Vector3(-0.35, 0.70, 0.50), -30, 22, 0.10, 0.04]

var skel: Skeleton3D
var racket: Node3D
var id := {}
var rest: Array[Transform3D] = []
var parent := PackedInt32Array()
var D: Array[Basis] = []            # rotation of each bone away from its rest pose, in model space
var P := PackedVector3Array()       # posed joint positions
var fingers := {}

var home := Vector3.ZERO
var goal := Vector3.ZERO
var speed := 0.0
var facing := 0.0
var look := Vector3(0, 1, 0)
var pose := []                      # smoothed key the body is in now
var stroke := ""
var s_t0 := 0.0                     # time of contact
var s_point := Vector3.ZERO         # contact point, world
var s_from := []
var power := 0.0
var mood := ""                      # "win", "lose", "" ; played between points
var mood_t := 0.0
var tossing := false
var free_hand := Vector3.ZERO       # world target of the free hand while tossing
var idle_seed := 0.0
var feet := [Vector3.ZERO, Vector3.ZERO]
var foot_from := [Vector3.ZERO, Vector3.ZERO]
var foot_t := [1.0, 1.0]
var foot_len := 0.17
var hop := 0.0
var clock := 0.0
var materials := {}
signal stepped(pos: Vector3, strength: float)


func setup(model: PackedScene, bat: PackedScene, kit: Dictionary) -> void:
	var m := model.instantiate()
	add_child(m)
	skel = m.find_children("*", "Skeleton3D", true, false)[0]
	for i in skel.get_bone_count():
		id[skel.get_bone_name(i)] = i
		rest.append(skel.get_bone_global_rest(i))
		parent.append(skel.get_bone_parent(i))
		D.append(Basis.IDENTITY)
		P.append(rest[i].origin)
	racket = bat.instantiate()
	add_child(racket)
	dress(kit)
	pose = READY.duplicate()
	idle_seed = randf() * 9.0
	for s in ["r", "l"]:
		var f: Vector3 = (jr("middle_01_" + s) - jr("hand_" + s)).normalized()
		var th: Vector3 = jr("index_01_" + s) - jr("pinky_01_" + s)
		th = (th - f * th.dot(f)).normalized()
		var palm := f.cross(th) * (-1.0 if s == "r" else 1.0)
		fingers[s] = [f, th, palm]


func jr(n: String) -> Vector3:
	return rest[id[n]].origin


func dress(kit: Dictionary) -> void:
	for mi: MeshInstance3D in find_children("*", "MeshInstance3D", true, false):
		mi.layers = 1 | 4
		mi.extra_cull_margin = 1.0
		for i in mi.mesh.get_surface_count():
			var src := mi.mesh.surface_get_material(i) as BaseMaterial3D
			if src == null:
				continue
			var n := src.resource_name
			var m := ShaderMaterial.new()
			m.shader = preload("res://shaders/body.gdshader")
			m.set_shader_parameter("tint", src.albedo_color)
			m.set_shader_parameter("rough", src.roughness)
			if src.albedo_texture:
				m.set_shader_parameter("albedo_tex", src.albedo_texture)
				m.set_shader_parameter("use_tex", true)
			match n:
				"Skin":
					m.set_shader_parameter("skin", 1.0)
				"Jersey":
					m.set_shader_parameter("albedo_tex", kit.shirt)
					m.set_shader_parameter("use_tex", true)
					m.set_shader_parameter("tint", Color.WHITE)
					m.set_shader_parameter("cloth", 1.0)
				"Shorts":
					m.set_shader_parameter("tint", kit.shorts)
					m.set_shader_parameter("cloth", 1.0)
				"Trim", "Upper":
					m.set_shader_parameter("tint", kit.trim if n == "Trim" else kit.shoe)
				"Hair":
					m.set_shader_parameter("hair", 1.0)
				"Eyes":
					m.set_shader_parameter("eye", 1.0)
			mi.set_surface_override_material(i, m)
			materials[n] = m


# ---------------------------------------------------------------- what the match asks for

func place(p: Vector3, yaw: float) -> void:
	position = p
	home = p
	goal = p
	facing = yaw
	rotation.y = yaw
	for k in 2:
		feet[k] = foot_home(k)
		foot_t[k] = 1.0


func move_to(p: Vector3, secs: float) -> void:
	goal = p
	speed = clampf((p - position).length() / maxf(secs, 0.08), 0.6, 6.5)


func swing(kind: String, contact: Vector3, at_time: float, pw := 0.0) -> void:
	stroke = kind
	s_t0 = at_time
	s_point = contact
	s_from = pose.duplicate()
	power = pw


func hop_now() -> void:
	hop = 1.0


func set_mood(m: String) -> void:
	mood = m
	mood_t = 0.0


# ---------------------------------------------------------------- per frame

func to_player(world: Vector3) -> Vector3:    # world -> (right, up, forward)
	var q := to_local(world)
	return Vector3(-q.x, q.y, q.z)


static func mix_key(a: Array, b: Array, k: float) -> Array:
	return [a[0].lerp(b[0], k), a[1].lerp(b[1], k), a[2].lerp(b[2], k), lerpf(a[3], b[3], k), lerpf(a[4], b[4], k), lerpf(a[5], b[5], k), lerpf(a[6], b[6], k)]


func target_key(now: float) -> Array:
	if stroke != "":
		var S: Array = STROKES[stroke]
		var keys: Array = S[2]
		var t := now - s_t0
		var c: Array = keys[1].duplicate()
		var local := to_player(s_point)
		c[0] = local
		var off: Vector3 = local - keys[1][0]
		var a: Array = keys[0].duplicate()
		a[0] += off * 0.55
		a[3] *= 1.0 + 0.25 * power
		var b: Array = keys[2].duplicate()
		b[0] += off * Vector3(0.3, 0.25, 0.3)
		if t < -S[0]:
			return a
		if t < 0.0:
			var k: float = (t + S[0]) / S[0]
			k = k * k * (1.6 - 0.6 * k)      # accelerates into the ball
			var r := mix_key(a, c, k)
			r[0] += Vector3(0.10, -0.05, 0.0) * sin(k * PI) * (1 if keys[0][0].x > 0.2 else -1)
			return r
		if t < S[1] * 0.45:
			var k: float = t / (S[1] * 0.45)
			k = 1.0 - pow(1.0 - k, 2.2)
			var r := mix_key(c, b, k)
			r[0] += Vector3(0.0, 0.0, 0.14) * sin(k * PI)
			return r
		if t < S[1]:
			return b
		stroke = ""
	if tossing:
		return TOSS
	if mood != "":
		return mood_key()
	return READY


func mood_key() -> Array:
	var t := mood_t
	match mood:
		"win":    # clenched fist, a shout, then an easy walk
			var k := smoothstep(0.0, 0.18, t) * (1.0 - smoothstep(1.1, 1.6, t))
			return mix_key(REST, [Vector3(0.34, 1.00, 0.30), Vector3(0.2, 0.75, 0.55), Vector3(-0.95, 0, 0.2), 10, 12, 0.10, 0.0], k)
		"lose":
			return mix_key(REST, [Vector3(0.24, 0.70, 0.20), Vector3(0.05, -0.75, 0.6), Vector3(-0.95, 0.05, 0.1), 0, 22, 0.03, 0.0], smoothstep(0.1, 0.6, t))
		"champ":
			var w := sin(t * 7.0) * 0.05
			return [Vector3(0.40, 1.98 + w, 0.10), Vector3(0.15, 0.95, 0.1), Vector3(-0.2, 0.0, 0.95), 0, -8, 0.01, 0.0]
	return REST


func tick(now: float, dt: float) -> void:
	clock += dt
	mood_t += dt
	# body travel
	var d := goal - position
	d.y = 0
	var step := speed * dt
	var before := position
	if d.length() > 0.002:
		position += d.normalized() * minf(step, d.length())
	var v := (position - before) / maxf(dt, 1e-4)
	rotation.y = lerp_angle(rotation.y, facing, 1.0 - exp(-dt * 8.0))
	hop = maxf(0.0, hop - dt * 4.2)
	# upper body: eased towards the key, stiff during a stroke
	var want := target_key(now)
	var stiff := 60.0 if stroke != "" and now > s_t0 - STROKES[stroke][0] else 13.0
	if mood == "champ" or mood == "win":
		stiff = 12.0
	var k := 1.0 - exp(-dt * stiff)
	pose = mix_key(pose, want, k)
	if stroke != "" and absf(now - s_t0) < 0.012:
		pose = want.duplicate()
	solve(v, dt)


func foot_home(k: int) -> Vector3:          # 0 right, 1 left
	var s := -1.0 if k == 0 else 1.0
	var wide := 0.31 if mood == "" else 0.17
	var stag := (0.10 if k == 1 else -0.08) if mood == "" else 0.0
	return position + Basis(Vector3.UP, rotation.y) * Vector3(s * wide, 0, stag)


func step_feet(v: Vector3, dt: float) -> void:
	var fast := clampf(v.length() / 3.0, 0, 1)
	foot_len = lerpf(0.21, 0.12, fast)
	for k in 2:
		if foot_t[k] < 1.0:
			foot_t[k] = minf(1.0, foot_t[k] + dt / foot_len)
			if foot_t[k] >= 1.0:
				stepped.emit(feet[k], fast)
	for k in 2:
		var o := 1 - k
		var h := foot_home(k) + v * 0.10
		var err: float = Vector2(h.x - feet[k].x, h.z - feet[k].z).length()
		if foot_t[k] >= 1.0 and foot_t[o] >= 0.75 and err > lerpf(0.09, 0.13, fast):
			var eo: float = (foot_home(o) + v * 0.10 - feet[o]).length()
			if err >= eo or foot_t[o] < 1.0:
				foot_from[k] = feet[k]
				feet[k] = h
				foot_t[k] = 0.0


func foot_pos(k: int) -> Vector3:
	var t := smoothstep(0.0, 1.0, foot_t[k])
	var p: Vector3 = foot_from[k].lerp(feet[k], t) if foot_t[k] < 1.0 else feet[k]
	p.y = sin(foot_t[k] * PI) * 0.055 if foot_t[k] < 1.0 else 0.0
	return p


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


func solve(v: Vector3, dt: float) -> void:
	var inv := global_transform.affine_inverse()
	var key := pose
	var breathe := sin(clock * 1.9 + idle_seed) * 0.006
	var bob := absf(sin(clock * 5.2 + idle_seed)) * 0.012 if mood == "" and stroke == "" else 0.0
	step_feet(v, dt)
	var crouch: float = key[5] + bob - sin(hop * PI) * 0.045
	var tw := deg_to_rad(key[3])
	var ln := deg_to_rad(key[4])
	var lv := inv.basis * v
	# pelvis sits between the feet, drops with the crouch and slides with the weight
	var fr := inv * foot_pos(0)
	var fl := inv * foot_pos(1)
	var mid := (fr + fl) * 0.5
	var pel: int = id["pelvis"]
	D[id["Root"]] = Basis.IDENTITY
	P[id["Root"]] = jr("Root")
	P[pel] = jr("pelvis") + Vector3(mid.x * 0.55 - key[6] , -crouch - 0.012, mid.z * 0.55 - ln * 0.24)
	var side := clampf(-lv.x * 0.045, -0.16, 0.16)
	D[pel] = Basis(Vector3.UP, tw * 0.42) * Basis(Vector3.RIGHT, ln * 0.55) * Basis(Vector3.BACK, side * 0.4)
	var parts := [["spine_01", 0.60, 0.75], ["spine_02", 0.80, 0.92], ["spine_03", 1.0, 1.05]]
	for q in parts:
		fk(q[0])
		D[id[q[0]]] = Basis(Vector3.UP, tw * q[1]) * Basis(Vector3.RIGHT, ln * q[2] + breathe * 2.0) * Basis(Vector3.BACK, side * q[1])
	fk("neck_01")
	# head: looks at the ball, within what a neck can do
	var chest: Basis = D[id["spine_03"]]
	var hp := P[id["neck_01"]] + chest * Vector3(0, 0.12, 0.02)
	var lk := (inv * look - hp).normalized()
	if mood == "lose":
		lk = Vector3(0.05, -0.62, 0.8).normalized()
	elif mood == "champ":
		lk = Vector3(0.0, 0.35, 0.9).normalized()
	var yaw := clampf(wrapf(atan2(lk.x, lk.z) - tw, -PI, PI), -1.05, 1.05) + tw
	var pit := clampf(-asin(clampf(lk.y, -1, 1)), -0.55, 0.62)
	var hb := Basis(Vector3.UP, yaw) * Basis(Vector3.RIGHT, pit)
	var prev: Basis = get_meta("hb", hb)
	hb = Basis(Quaternion(prev).slerp(Quaternion(hb), 1.0 - exp(-dt * 14.0)))
	set_meta("hb", hb)
	D[id["neck_01"]] = Basis(Quaternion(chest).slerp(Quaternion(hb), 0.45))
	fk("head")
	D[id["head"]] = hb
	# racket and its arm
	var R3 := Vector3(-key[0].x, key[0].y, key[0].z)
	var ax := Vector3(-key[1].x, key[1].y, key[1].z).normalized()
	var nn := Vector3(-key[2].x, key[2].y, key[2].z)
	nn = (nn - ax * nn.dot(ax)).normalized()
	arm("r", R3, ax, nn)
	# free arm: balances the stroke, holds the ball before a serve
	var lt: Vector3
	var la := Vector3(-0.25, 0.10, 0.95)
	var ln2 := Vector3(-0.75, -0.55, 0.1)
	if tossing:
		lt = inv * free_hand
		la = Vector3(-0.35, 0.05, 0.93)
		ln2 = Vector3(0, 1, 0)
	elif mood == "champ":
		lt = Vector3(0.42, 1.95 + sin(clock * 7.0) * 0.05, 0.1)
		la = Vector3(0.2, 0.95, 0.1)
		ln2 = Vector3(-0.2, 0, 0.95)
	elif mood == "win":
		lt = Vector3(0.24, 1.18, 0.34).lerp(Vector3(0.30, 0.80, 0.12), smoothstep(1.1, 1.6, mood_t))
		la = Vector3(-0.1, 0.9, 0.3).lerp(Vector3(0, -0.9, 0.35), smoothstep(1.1, 1.6, mood_t))
		ln2 = Vector3(-0.8, 0, -0.5)
	elif mood == "lose":
		lt = Vector3(0.27, 0.78, 0.10)
		la = Vector3(0, -0.95, 0.2)
		ln2 = Vector3(-1, 0, 0)
	else:
		lt = Basis(Vector3.UP, tw * 0.75) * Vector3(0.33, 1.02 - crouch * 0.5 + ln * 0.1, 0.40)
	hand("l", lt, la, ln2)
	# legs
	for k in 2:
		var s := "r" if k == 0 else "l"
		var sg := -1.0 if k == 0 else 1.0
		fk("thigh_" + s)
		var fp := fr if k == 0 else fl
		var lift := fp.y
		var toe := Basis(Vector3.UP, sg * 0.30 + tw * 0.16)
		var heel := 0.0
		if mood == "":
			heel = 0.14 + (0.25 if foot_t[k] < 1.0 else 0.0) + (0.22 if (tw > 0.35 and k == 0) or (tw < -0.45 and k == 1) else 0.0)
		var Df := toe * Basis(Vector3.RIGHT, heel)
		var ball_r := jr("ball_" + s)
		var ank_r := jr("foot_" + s)
		var ground := Vector3(ball_r.x, 0, ball_r.z)
		var sole := Vector3(fp.x, lift, fp.z) + toe * Vector3(0, 0, 0.07)
		var ank := sole + Df * (ank_r - ground) + Vector3(0, 0.0, 0)
		limb("thigh_" + s, "calf_" + s, "foot_" + s, ank, toe * Vector3(sg * 0.22, 0, 1.0))
		D[id["foot_" + s]] = Df
		fk("ball_" + s)
		D[id["ball_" + s]] = toe
	write()


func arm(s: String, centre: Vector3, ax: Vector3, nn: Vector3) -> void:
	var f: Array = fingers[s]
	var a0: Vector3 = (f[0] * 0.62 + f[1] * 0.78).normalized()
	var Dh := frame(ax, nn) * frame(a0, f[2]).transposed()
	var wrist: Vector3 = centre - ax * 0.118 - Dh * (f[0] * 0.070 + f[2] * 0.026)
	reach(s, wrist, Dh)
	# if the arm was too short the racket goes where the hand really is
	var c: Vector3 = P[id["hand_" + s]] + Dh * (f[0] * 0.070 + f[2] * 0.026) + ax * 0.118
	racket.transform = Transform3D(Basis(ax.cross(nn), ax, nn), c)
	curl(s, Dh, [[0.35, 0.30, 0.20], [0.95, 1.15, 0.7], [1.05, 1.2, 0.75], [1.1, 1.2, 0.8]], 0.55)


func hand(s: String, wrist: Vector3, dir: Vector3, palm: Vector3) -> void:
	var f: Array = fingers[s]
	var Dh := frame(dir, palm) * frame(f[0], f[2]).transposed()
	reach(s, wrist, Dh)
	var g := 1.15 if mood == "win" else 0.10 if tossing else 0.32
	curl(s, Dh, [[g * 0.8, g, g * 0.7], [g, g, g * 0.7], [g * 1.05, g, g * 0.7], [g * 1.1, g, g * 0.7]], 0.2 if mood != "win" else 0.7)


func reach(s: String, wrist: Vector3, Dh: Basis) -> void:
	var sg := -1.0 if s == "r" else 1.0
	fk("clavicle_" + s)
	var chest: Basis = D[id["spine_03"]]
	var sh := P[id["clavicle_" + s]] + chest * (jr("upperarm_" + s) - jr("clavicle_" + s))
	var to := (chest.inverse() * (wrist - sh)).normalized()
	D[id["clavicle_" + s]] = chest * Basis(Vector3.UP, clampf(-sg * to.z * 0.16 if to.x * sg < 0.6 else 0.0, -0.2, 0.2)) * Basis(Vector3.BACK, sg * clampf(to.y * 0.35 + 0.12, 0.0, 0.38))
	fk("upperarm_" + s)
	limb("upperarm_" + s, "lowerarm_" + s, "hand_" + s, wrist, chest * Vector3(sg * 0.75, -0.85, -0.45))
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
	return to_global(P[h] + D[h] * (f[0] * 0.085 + f[2] * 0.045))
