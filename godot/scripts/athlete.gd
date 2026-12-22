class_name Athlete
extends Node3D
## A player: the skinned model plus a small full-body solver. Every frame it is told where the racket should be; the
## trunk turns, the arm follows by inverse kinematics, and the feet step on their own when the body moves away from them.
## "Player space" is (right, up, forward), so one stroke table serves both ends of the table.

## Every stroke, serve and celebration is a recording of the original web game's players (art/motion/clips.json,
## 60 frames a second). A frame is 55 numbers: 14 points as (right, up, forward) - hips, shoulders, elbows, hands, knees
## and feet (right one first), head, racket - then the blade axis, the forehand face's normal, where the head points,
## and trunk yaw, hip yaw, pelvis height, lean.

const N := 55
const LAG := 0.06             # from the key press to the ball leaving the racket, as in the original
const HOLD := -0.10           # a wind-up waits here for the key
const LEG := 0.861            # leg and arm length of the recorded players
const ARM := 0.573
static var clips := {}        # stroke -> [{a: first frame, n: frames, f: numbers, c: contact point}]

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
var pose := PackedFloat32Array()    # the frame the body is in now
var stroke := ""
var s_t0 := 0.0                     # time of contact
var s_point := Vector3.ZERO         # contact point, world
var s_from := PackedFloat32Array()   # the frame being blended away from
var s_t := 0.0                      # place in the clip, seconds from contact
var s_clip := {}
var s_live := false                 # true once the key was pressed; before that the wind-up waits
var s_off := Vector3.ZERO           # how far the ball is from where the recorded player met it
var blend := 1.0
var blend_len := 0.12
var now_t := 0.0
var serve_clip := {}
var power := 0.0
var mood := ""                      # "win", "lose", "" ; played between points
var mood_t := 0.0
var cele := "fist"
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
	load_clips()
	pose = clips["ready"][0].f.duplicate()
	set_serve("pend")
	idle_seed = randf() * 9.0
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


static func load_clips() -> void:
	if not clips.is_empty():
		return
	var raw: Dictionary = (load("res://art/motion/clips.json") as JSON).data
	for k: String in raw:
		var f := PackedFloat32Array(raw[k].f)
		var c := {"a": int(raw[k].a), "n": f.size() / N, "f": f}
		c["c"] = racket_in(frame_at(c, 0.0))
		var n := k.get_slice("#", 0)
		if not clips.has(n):
			clips[n] = []
		clips[n].append(c)


static func vec(f: PackedFloat32Array, i: int) -> Vector3:
	return Vector3(f[i * 3], f[i * 3 + 1], f[i * 3 + 2])


static func racket_in(f: PackedFloat32Array) -> Vector3:      # centre of the blade
	return vec(f, 13) + vec(f, 14).normalized() * 0.165


static func frame_at(c: Dictionary, t: float) -> PackedFloat32Array:
	var x := clampf(t * 60.0 - c.a, 0.0, c.n - 1.0)
	var i := int(x)
	var j := mini(i + 1, c.n - 1)
	return mix(c.f.slice(i * N, i * N + N), c.f.slice(j * N, j * N + N), x - i)


static func mix(a: PackedFloat32Array, b: PackedFloat32Array, k: float) -> PackedFloat32Array:
	var r := PackedFloat32Array()
	r.resize(N)
	for i in N:
		r[i] = a[i] + (b[i] - a[i]) * k
	return r


static func pick(kind: String, height: float) -> Dictionary:  # the recorded take whose contact was nearest in height
	load_clips()
	var best: Dictionary = clips[kind][0]
	for c: Dictionary in clips[kind]:
		if absf(c.c.y - height) < absf(best.c.y - height):
			best = c
	return best


func set_serve(style: String) -> void:
	serve_clip = clips["serve_" + style][0]


func ready_for(kind: String, contact: Vector3, at_time: float) -> void:   # wind up and wait for the key
	swing(kind, contact, at_time)
	s_live = false


func swing(kind: String, contact: Vector3, at_time: float, pw := 0.0) -> void:
	var clip: Dictionary = serve_clip if kind == "serve" else pick(kind, contact.y)
	if stroke != kind or s_live:
		s_clip = clip
		start_blend(clampf((at_time - now_t) * 0.8, 0.03, 0.14))
		s_t = maxf(now_t - at_time, -0.10) if at_time - now_t < 0.12 else now_t - at_time
	stroke = kind
	s_t0 = at_time
	s_point = contact
	s_live = true
	power = pw


func start_blend(secs: float) -> void:
	s_from = pose.duplicate()
	blend = 0.0
	blend_len = secs


func hop_now() -> void:
	hop = 1.0


func set_mood(m: String) -> void:
	if m != mood:
		start_blend(0.18)
	mood = m
	mood_t = 0.0
	cele = ["fist", "cho", "tap", "nod"].pick_random()


# ---------------------------------------------------------------- per frame

func to_player(world: Vector3) -> Vector3:    # world -> (right, up, forward)
	var q := to_local(world)
	return Vector3(-q.x * hand_, q.y, q.z)


func target_frame(now: float, dt: float) -> PackedFloat32Array:
	if stroke != "":
		var left := s_t0 - now
		if not s_live:
			s_t = minf(-left, HOLD)
			if left < -0.30:                    # the ball went by
				stroke = ""
				start_blend(0.25)
		elif left > dt and s_t < 0.0:
			s_t += -s_t * dt / (left + dt)      # whatever is left of the forward swing fits the time left
		else:
			s_t = maxf(s_t + dt, now - s_t0)
		if stroke != "" and s_t > (s_clip.n - 1 + s_clip.a) / 60.0:
			stroke = ""
			start_blend(0.22)
		if stroke != "":
			var f := frame_at(s_clip, s_t)
			if s_t <= 0.0:
				s_off = to_player(s_point) - s_clip.c
				s_off = s_off.limit_length(0.45)
			var w := exp(-s_t * s_t * (14.0 if s_t < 0.0 else 9.0))
			for i in 3:
				f[39 + i] += s_off[i] * w
				f[21 - 3 + i] += s_off[i] * w               # the hand and half of the elbow follow the racket
				f[12 + i] += s_off[i] * w * 0.5
			var give := s_off * w * Vector3(0.22, 0.40, 0.22)  # the body helps: it leans and bends towards the ball
			for j in 4:
				for i in 3:
					f[j * 3 + i] += give[i]
			return f
	if tossing:
		return frame_at(serve_clip, -10.0)
	match mood:
		"win":
			return frame_at(clips["cele_" + cele][0], minf(mood_t, 1.45))
		"lose":
			return frame_at(clips["cele_nod"][0], 0.80)
		"champ":
			return frame_at(clips["cele_point"][0], minf(mood_t, 0.62 + 0.10 * sin(mood_t * 5.0)))
	return clips["ready"][0].f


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
	now_t = now
	var want := target_frame(now, dt)
	blend = minf(1.0, blend + dt / blend_len)
	pose = mix(s_from, want, smoothstep(0.0, 1.0, blend)) if blend < 1.0 else want
	solve(v, dt)


func foot_home(k: int) -> Vector3:          # 0 right, 1 left
	var s := Vector3(-0.35 if k == 0 else 0.35, 0, -0.08 if k == 0 else 0.10)
	var c := {}
	var t := 0.0
	if stroke != "" and s_t > -0.45:
		c = s_clip
	elif tossing or stroke == "serve":
		c = serve_clip
		t = -10.0
	if not c.is_empty():
		var p := vec(frame_at(c, t), 10 + k)
		s = Vector3(-p.x, 0, p.z)
	elif mood != "":
		s = Vector3(signf(s.x) * 0.22, 0, s.z * 0.4)
	s.x *= hand_
	return position + Basis(Vector3.UP, rotation.y) * s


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


func at(i: int) -> Vector3:                 # a point of the current frame in model space
	return Vector3(-pose[i * 3], pose[i * 3 + 1], pose[i * 3 + 2])


func solve(v: Vector3, dt: float) -> void:
	var inv := body.global_transform.affine_inverse()
	var breathe := sin(clock * 1.9 + idle_seed) * 0.006
	var bob := absf(sin(clock * 5.2 + idle_seed)) * 0.014 if mood == "" and stroke == "" else 0.0
	step_feet(v, dt)
	var fr := inv * foot_pos(0)
	var fl := inv * foot_pos(1)
	# pelvis and chest: heights scaled to these legs, directions taken as recorded
	var leg := (jr("calf_r") - jr("thigh_r")).length() + (jr("foot_r") - jr("calf_r")).length()
	var hips := (at(0) + at(1)) * 0.5
	var chst := (at(2) + at(3)) * 0.5
	var pel: int = id["pelvis"]
	D[id["Root"]] = Basis.IDENTITY
	P[id["Root"]] = jr("Root")
	var hv := at(1) - at(0)
	var hy := atan2(-hv.z, hv.x)
	var up := (chst - hips).normalized()
	var right0 := (jr("upperarm_l") - jr("upperarm_r")).normalized()
	var up0 := ((jr("upperarm_l") + jr("upperarm_r")) * 0.5 - (jr("thigh_l") + jr("thigh_r")) * 0.5).normalized()
	var side := clampf(-(inv.basis * v).x * 0.045, -0.16, 0.16)
	var chest := frame(up, at(3) - at(2)) * frame(up0, right0).transposed() * Basis(Vector3.BACK, side) * Basis(Vector3.RIGHT, breathe * 2.0)
	var tw := atan2(-chest.x.z, chest.x.x)
	var ln := Vector2(up.x, up.z).length()
	D[pel] = Basis(Vector3.UP, hy) * Basis(Vector3.RIGHT, ln * 0.45) * Basis(Vector3.BACK, side * 0.4)
	var y := (hips.y - 0.05) * (leg / LEG) + jr("foot_r").y - bob + sin(hop * PI) * 0.045
	var hip_mid := Vector3(hips.x, minf(y, jr("thigh_r").y - 0.015), hips.z)
	P[pel] = hip_mid + D[pel] * (jr("pelvis") - (jr("thigh_l") + jr("thigh_r")) * 0.5)
	var qa := Quaternion(D[pel].orthonormalized())
	var qb := Quaternion(chest.orthonormalized())
	var bends := {"spine_01": 0.45, "spine_02": 0.80, "spine_03": 1.0}
	for n: String in bends:
		fk(n)
		D[id[n]] = Basis(qa.slerp(qb, bends[n]))
	fk("neck_01")
	# head: looks at the ball, within what a neck can do
	var hp := P[id["neck_01"]] + chest * Vector3(0, 0.12, 0.02)
	var lk := (inv * look - hp).normalized()
	if mood == "lose":
		lk = Vector3(0.05, -0.55, 0.8).normalized()
	elif mood != "":
		lk = at(16).normalized()
	var yaw := clampf(wrapf(atan2(lk.x, lk.z) - tw, -PI, PI), -1.05, 1.05) + tw
	var pit := clampf(-asin(clampf(lk.y, -1, 1)), -0.55, 0.62)
	var hb := Basis(Vector3.UP, yaw) * Basis(Vector3.RIGHT, pit)
	var prev: Basis = get_meta("hb", hb)
	hb = Basis(Quaternion(prev).slerp(Quaternion(hb), 1.0 - exp(-dt * 14.0)))
	set_meta("hb", hb)
	D[id["neck_01"]] = Basis(Quaternion(chest.orthonormalized()).slerp(Quaternion(hb), 0.45))
	fk("head")
	D[id["head"]] = hb
	# racket and its arm
	var ax := at(14).normalized()
	var nn := at(15)
	nn = (nn - ax * nn.dot(ax)).normalized()
	arm("r", at(13) + ax * 0.165, ax, nn, at(4) - (at(2) + at(6)) * 0.5)
	# free arm, from this body's own shoulder
	var grow := ((jr("lowerarm_l") - jr("upperarm_l")).length() + (jr("hand_l") - jr("lowerarm_l")).length()) / ARM
	var sh := P[id["spine_03"]] + chest * (jr("upperarm_l") - jr("spine_03"))
	var lt := sh + (at(7) - at(3)) * grow
	var la := (at(7) - at(5)).normalized()
	var ln2 := Vector3(-0.75, -0.55, 0.1)
	if tossing:
		lt = inv * free_hand
		la = Vector3(-0.35, 0.05, 0.93)
		ln2 = Vector3(0, 1, 0)
	elif absf(la.dot(ln2.normalized())) > 0.85:
		ln2 = Vector3(-0.3, 0.1, -0.9)
	hand("l", lt, la, ln2, at(5) - (at(3) + at(7)) * 0.5)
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


func arm(s: String, centre: Vector3, ax: Vector3, nn: Vector3, pole: Vector3) -> void:
	var f: Array = fingers[s]
	var a0: Vector3 = (f[0] * 0.62 + f[1] * 0.78).normalized()
	var Dh := frame(ax, nn) * frame(a0, f[2]).transposed()
	var wrist: Vector3 = centre - ax * 0.118 - Dh * (f[0] * 0.070 + f[2] * 0.026)
	reach(s, wrist, Dh, pole)
	# if the arm was too short the racket goes where the hand really is
	var c: Vector3 = P[id["hand_" + s]] + Dh * (f[0] * 0.070 + f[2] * 0.026) + ax * 0.118
	racket.transform = Transform3D(Basis(ax.cross(nn), ax, nn), c)
	curl(s, Dh, [[0.35, 0.30, 0.20], [0.95, 1.15, 0.7], [1.05, 1.2, 0.75], [1.1, 1.2, 0.8]], 0.55)


func hand(s: String, wrist: Vector3, dir: Vector3, palm: Vector3, pole: Vector3) -> void:
	var f: Array = fingers[s]
	var Dh := frame(dir, palm) * frame(f[0], f[2]).transposed()
	reach(s, wrist, Dh, pole)
	var g := 1.45 if (mood == "win" and cele != "nod") or mood == "champ" else 0.10 if tossing else 0.32
	curl(s, Dh, [[g * 0.8, g, g * 0.7], [g, g, g * 0.7], [g * 1.05, g, g * 0.7], [g * 1.1, g, g * 0.7]], 0.2 if g < 1.0 else 1.5)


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
