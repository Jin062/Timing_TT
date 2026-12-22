extends Node3D
# developer check: replays a recorded match of the web game through the motion code onto the new models. Prints how far the
# models' joints are from the original's and, with "n1,n2", takes pictures of those frames with the camera of shotpair.cjs
const Check = preload("res://lab/motion_check.gd")
func _ready() -> void:
	var a := OS.get_cmdline_user_args()
	var F: Array = JSON.parse_string(FileAccess.get_file_as_string(a[0]))
	var want: Array = Array(a[1].split(",")).map(func(x): return int(x)) if a.size() > 1 and a[1] != "-" else []
	var who: PackedStringArray = (a[2] if a.size() > 2 else "jun,kai").split(",")
	var P: Array = []
	if not want.is_empty():
		var env := WorldEnvironment.new(); env.environment = Environment.new()
		env.environment.background_mode = Environment.BG_COLOR; env.environment.background_color = Color(0.25, 0.28, 0.34)
		env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.environment.ambient_light_color = Color(0.7, 0.75, 0.85); env.environment.ambient_light_energy = 0.8
		add_child(env)
		var l := DirectionalLight3D.new(); l.rotation_degrees = Vector3(-55, 25, 0); l.light_energy = 0.8; add_child(l)
		l = DirectionalLight3D.new(); l.rotation_degrees = Vector3(-55, 205, 0); l.light_energy = 0.8; add_child(l)
		var fl := MeshInstance3D.new(); fl.mesh = PlaneMesh.new(); (fl.mesh as PlaneMesh).size = Vector2(40, 40); add_child(fl)
		var mt := StandardMaterial3D.new(); mt.albedo_color = Color(0.35, 0.08, 0.08); fl.material_override = mt
		add_child((load("res://art/gear/table.glb") as PackedScene).instantiate())
	var kits := [{"shirt": load("res://art/kits/blue.png"), "shorts": Color(0.02, 0.03, 0.07), "trim": Color(0.05, 0.6, 0.8), "shoe": Color(0.9, 0.9, 0.95)},
		{"shirt": load("res://art/kits/coral.png"), "shorts": Color(0.05, 0.02, 0.025), "trim": Color(1, 0.8, 0.6), "shoe": Color(0.08, 0.08, 0.1)}]
	for k in 2:
		var x := Athlete.new(); add_child(x)
		var left := false
		for i in 4:
			if int(F[i].i) == k and F[i].inn.get("lefty") == true: left = true
		x.setup(load("res://art/athletes/%s.glb" % who[k]), load("res://art/gear/racket.glb"), kits[k], left)
		x.brain = Athlete.Motion.new(); x.facing = PI if k == 0 else 0.0
		P.append(x)
	for x in P: x.brain.mates = [P[0].brain, P[1].brain]; x.brain.fixed_random = 0.5
	var cam := Camera3D.new(); add_child(cam); cam.fov = 30; cam.near = 0.05
	var sum := {}; var mx := {}; var at := {}; var n := 0; var prev := [{}, {}]; var jerk := {}
	for fr in F:
		n += 1
		var x: Athlete = P[int(fr.i)]
		Check.feed(x.brain, fr)
		x.pose = x.read(); x.put_node(); x.solve(1.0 / 60)
		var o: Array = fr.o
		var J := {"bat": x.racket.global_position}
		var q := Quaternion(o[36], o[37], o[38], o[39]).normalized()
		var W := {"bat": Vector3(o[33], o[34], o[35]) + q * Vector3(0, 0.165, 0)}
		var bones := {"hiR": "thigh_r", "hiL": "thigh_l", "shR": "upperarm_r", "shL": "upperarm_l", "elR": "lowerarm_r", "elL": "lowerarm_l", "haR": "hand_r", "haL": "hand_l", "knR": "calf_r", "knL": "calf_l"}
		for j in 10:
			var nm: String = Athlete.JOINTS[j]
			J[nm] = x.body.global_transform * x.P[x.id[bones[nm]]]; W[nm] = Vector3(o[j * 3], o[j * 3 + 1], o[j * 3 + 2])
		J["ftR"] = x.body.global_transform * x.P[x.id["foot_r"]]; W["ftR"] = x.pose[Athlete.FOOT_R] + Vector3(0, x.jr("foot_r").y, 0)
		J["ftL"] = x.body.global_transform * x.P[x.id["foot_l"]]; W["ftL"] = x.pose[Athlete.FOOT_L] + Vector3(0, x.jr("foot_l").y, 0)
		for k in J:
			var e: float = (J[k] - W[k]).length()
			sum[k] = sum.get(k, 0.0) + e
			if e > mx.get(k, 0.0): mx[k] = e; at[k] = n
			var pv: Dictionary = prev[int(fr.i)]       # jumps between two frames that the original does not have
			if pv.has(k):
				var jm: float = absf((J[k] - pv[k][0]).length() - (W[k] - pv[k][1]).length())
				if jm > jerk.get(k, [0.0])[0]: jerk[k] = [jm, n]
			pv[k] = [J[k], W[k]]
		if n in want:
			var f := Vector3(sin(x.facing), 0, cos(x.facing)); var b := x.position
			cam.position = Vector3(b.x + f.x * 2.9 - f.z * 1.7, 1.55, b.z + f.z * 2.9); cam.look_at(Vector3(b.x, 0.92, b.z))
			for i in 2: await RenderingServer.frame_post_draw
			var im := get_viewport().get_texture().get_image(); var s := im.get_height(); im = im.get_region(Rect2i((im.get_width() - s) / 2, 0, s, s)); im.convert(Image.FORMAT_RGB8); im.resize(420, 420)
			im.save_jpg("/tmp/ath/n_%s_%d.jpg" % [a[3], n], 0.9)
	for k in sum: print("%-4s mean %.4f max %.3f at %d   jump %.3f at %d" % [k, sum[k] / n, mx[k], at[k], jerk[k][0], jerk[k][1]])
	get_tree().quit()
