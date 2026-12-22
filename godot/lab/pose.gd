extends Node3D
# developer view: renders a contact sheet of the stroke poses
func _ready() -> void:
	var env := WorldEnvironment.new(); env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR; env.environment.background_color = Color(0.25, 0.28, 0.34)
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; env.environment.ambient_light_color = Color(0.55, 0.6, 0.75); env.environment.ambient_light_energy = 0.7
	env.environment.tonemap_mode = Environment.TONE_MAPPER_ACES
	add_child(env)
	var l := DirectionalLight3D.new(); l.rotation_degrees = Vector3(-55, 35, 0); l.shadow_enabled = true; l.light_energy = 1.3; add_child(l)
	var fl := MeshInstance3D.new(); fl.mesh = PlaneMesh.new(); (fl.mesh as PlaneMesh).size = Vector2(40, 40); add_child(fl)
	var kits := [{"shirt": load("res://art/kits/blue.png"), "shorts": Color(0.02, 0.03, 0.07), "trim": Color(0.05, 0.6, 0.8), "shoe": Color(0.9, 0.9, 0.95)},
		{"shirt": load("res://art/kits/coral.png"), "shorts": Color(0.05, 0.02, 0.025), "trim": Color(1, 0.8, 0.6), "shoe": Color(0.08, 0.08, 0.1)}]
	var list := [["", 0.0], ["fh_drive", -0.3], ["fh_drive", 0.0], ["fh_drive", 0.3], ["bh_drive", -0.3], ["bh_drive", 0.0], ["bh_drive", 0.3], ["fh_smash", -0.3], ["fh_smash", 0.3], ["fh_cut", 0.0], ["bh_cut", 0.0], ["serve", -0.3], ["win", 0.6], ["champ", 0.6]]
	var i := 0
	for it in list:
		var a := Athlete.new(); add_child(a)
		a.setup(load("res://art/athletes/%s.glb" % ("jun" if i % 2 == 0 else "kai")), load("res://art/gear/racket.glb"), kits[i % 2])
		a.place(Vector3((i % 7) * 1.55 - 4.65, 0, (i / 7) * -2.6), 0.35)
		a.look = a.to_global(Vector3(0, 1.0, 3))
		if it[0] in ["win", "champ"]: a.set_mood(it[0])
		elif it[0] != "":
			var K: Vector3 = a.serve_clip.c if it[0] == "serve" else Athlete.pick(it[0], 0.95).c
			a.now_t = 8.0
			a.swing(it[0], a.to_global(Vector3(-K.x, K.y, K.z)), 10.0)
		if it[0] == "serve": a.tossing = true; a.free_hand = a.to_global(Vector3(0.2, 1.1, 0.5))
		for n in 90: a.tick(10.0 + it[1] - (89 - n) * 0.01, 0.01)
		i += 1
	var c := Camera3D.new(); add_child(c); c.fov = 26
	(fl.mesh as PlaneMesh).material = StandardMaterial3D.new()
	((fl.mesh as PlaneMesh).material as StandardMaterial3D).albedo_color = Color(0.3, 0.05, 0.06)
	l.light_energy = 0.9
	var shots := [[Vector3(-3.1, 1.9, 6.6), Vector3(-3.1, 0.95, 0), 40], [Vector3(2.4, 1.9, 6.6), Vector3(2.4, 0.95, 0), 40],
		[Vector3(-4.35, 1.62, 1.0), Vector3(-4.62, 1.40, 0), 34], [Vector3(-3.1, 1.6, -5.6), Vector3(-3.1, 1.0, 0), 40]]
	var sheet := Image.create(1920, 1080, false, Image.FORMAT_RGB8)
	for q in 4:
		c.position = shots[q][0]; c.look_at(shots[q][1]); c.fov = shots[q][2]
		for k in get_children():
			if k is Athlete: (k as Athlete).visible = (k.position.z > -1.0)
		for n in 3: await RenderingServer.frame_post_draw
		var im := get_viewport().get_texture().get_image(); im.convert(Image.FORMAT_RGB8); im.resize(960, 540)
		sheet.blit_rect(im, Rect2i(0, 0, 960, 540), Vector2i((q % 2) * 960, (q / 2) * 540))
	sheet.save_jpg("/tmp/ath/pose.jpg", 0.9)
	get_tree().quit()
