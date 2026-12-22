extends Node3D
## Puts the pieces together: menu, input, cameras, slow-motion replays, effects and quality settings.

var venue: Venue
var rally: Rally
var hud: Hud
var sfx: Sfx
var cam: Camera3D
var ui: Control
var fill: OmniLight3D          # a soft light beside the lens, so faces read in close-ups
var ball: MeshInstance3D
var ghost: MeshInstance3D
var ball_mat: StandardMaterial3D
var ball_shadow: MeshInstance3D
var blobs: Array[MeshInstance3D] = []
var trail: MeshInstance3D
var trail_pts: Array[Vector3] = []
var trail_col := Color.WHITE
var rings: Array[Dictionary] = []
var land: MeshInstance3D

var mode := "menu"            # menu, intro, play, replay, result
var paused := false
var t_mode := 0.0
var clock := 0.0
var shake := 0.0
var freeze := 0.0
var slow := 1.0
var tape: Array[Dictionary] = []      # the last seconds, for replays
var play_i := 0.0
var play_end := 0
var play_cam := 0
var after_point := {}
var cam_pos := Vector3(0, 2.7, 5.6)
var cam_look := Vector3(0, 0.8, -0.4)
var cam_fov := 38.0
var set_ := {"quality": 1, "volume": 0.8, "replay": true, "level": 1, "points": 11, "lang": "", "music": 0.6, "song": 0, "match_music": false, "serve": 0, "story": 0, "kit": "red", "blade": 0, "fh": 0, "bh": 0, "place": "champ"}
var stage := -1                       # story stage being played, -1 in a free match
var fps_t := 0.0
var fps_n := 0
var res_scale := 1.0
var bot := false                      # developer autoplay
var kits := []
var shirts: Array = []                # the player's jerseys: one more opens with every story win
var table: Node3D
var bat: Node3D                       # the racket on show in the equipment menu
var stone: Node3D                     # the park table's concrete legs
var held := {}
const SAVE := "user://settings.json"


func L(k: String, e: String) -> String:
	return k if hud.ko else e


func _ready() -> void:
	randomize()
	load_settings()
	venue = Venue.new()
	add_child(venue)
	rally = Rally.new()
	add_child(rally)
	shirts = JSON.parse_string(FileAccess.get_file_as_string("res://art/kits/player.json"))
	kits = [my_kit(),
		{"shirt": load("res://art/kits/coral.png"), "shorts": Color(0.06, 0.025, 0.03), "trim": Color(1.0, 0.72, 0.4), "shoe": Color(0.09, 0.09, 0.11)}]
	for k in 2:
		var a := Athlete.new()
		rally.add_child(a)
		a.setup(load("res://art/athletes/%s.glb" % ["jun", "kai"][k]), load("res://art/gear/racket.glb"), kits[k])
		a.stepped.connect(on_step)
		rally.pl.append(a)
	for r: Node in [rally.pl[0].racket, rally.pl[1].racket]:
		for mi: MeshInstance3D in r.find_children("*", "MeshInstance3D", true, false):
			mi.layers = 1 | 4
	build_table()
	build_ball()
	to_place("champ")
	wear()
	cam = Camera3D.new()
	cam.near = 0.1
	cam.far = 95
	add_child(cam)
	cam.make_current()
	fill = OmniLight3D.new()
	fill.omni_range = 9.0
	fill.omni_attenuation = 0.7
	fill.light_color = Color(1.0, 0.93, 0.86)
	fill.light_specular = 0.25
	fill.position = Vector3(0.7, 0.35, 0)
	cam.add_child(fill)
	sfx = Sfx.new()
	add_child(sfx)
	sfx.volume = set_.volume
	sfx.song_vol = set_.music
	var layer := CanvasLayer.new()
	add_child(layer)
	hud = Hud.new()
	hud.rally = rally
	hud.cam = cam
	hud.ko = (set_.lang if set_.lang != "" else OS.get_locale_language()) == "ko"
	hud.touch = DisplayServer.is_touchscreen_available()
	if hud.touch:
		get_window().content_scale_factor = 1.25       # bigger menus on phones
	layer.add_child(hud)
	ui = Control.new()
	ui.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	ui.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(ui)
	rally.hit.connect(on_hit)
	rally.bounced.connect(on_bounce)
	rally.point.connect(on_point)
	rally.said.connect(on_said)
	apply_quality()
	rally.missed.connect(func(_s): sfx.play("whiff"))
	to_menu()
	if OS.get_cmdline_user_args().size() > 0:
		var lab := "res://lab/auto.gd"
		if ResourceLoader.exists(lab):
			var n := Node.new()
			n.set_script(load(lab))
			n.set("main", self)
			add_child(n)


# ---------------------------------------------------------------- set dressing

func build_table() -> void:
	table = load("res://art/gear/table.glb").instantiate()
	add_child(table)
	stone = Node3D.new()
	add_child(stone)
	for z in [-0.72, 0.72]:
		for part: Array in [[Vector3(0.95, 0.66, 0.20), 0.37], [Vector3(1.15, 0.06, 0.42), 0.03]]:
			var bm := BoxMesh.new()
			bm.size = part[0]
			var bi := MeshInstance3D.new()
			bi.mesh = bm
			bi.position = Vector3(0, part[1], z)
			var sm := StandardMaterial3D.new()
			sm.albedo_color = Color(0.42, 0.42, 0.40)
			sm.roughness = 1.0
			bi.material_override = sm
			stone.add_child(bi)
	for mi: MeshInstance3D in table.find_children("*", "MeshInstance3D", true, false):
		mi.layers = 1 | 4
		if mi.name == "NetMesh":
			var m := StandardMaterial3D.new()
			m.albedo_texture = load("res://art/gear/net.png")
			m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			m.cull_mode = BaseMaterial3D.CULL_DISABLED
			m.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
			m.uv1_scale = Vector3(1, 1, 1)
			mi.material_override = m
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			continue
		for i in mi.mesh.get_surface_count():
			var src := mi.mesh.surface_get_material(i)
			if src and src.resource_name == "TableTop":
				var m := ShaderMaterial.new()
				m.shader = load("res://shaders/table.gdshader")
				mi.set_surface_override_material(i, m)
				table.set_meta("top", m)


func to_place(where: String) -> void:
	venue.go(where)
	var top: ShaderMaterial = table.get_meta("top")
	top.set_shader_parameter("paint", venue.look.table)
	top.set_shader_parameter("glint", venue.look.glint)
	var park: bool = venue.look.legs == "stone"
	stone.visible = park
	for mi: MeshInstance3D in table.find_children("*", "MeshInstance3D", true, false):
		for i in mi.mesh.get_surface_count():
			var src := mi.mesh.surface_get_material(i)
			if src and src.resource_name in ["Leg", "Rubber"]:
				var hide_ := StandardMaterial3D.new()
				hide_.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
				hide_.albedo_color = Color(0, 0, 0, 0)
				mi.set_surface_override_material(i, hide_ if park else null)


func my_kit() -> Dictionary:
	var k: Dictionary = shirts[0]
	for q in shirts:
		if q.id == set_.kit:
			k = q
	var c := func(n: String) -> Color: return Color(k[n]).srgb_to_linear()
	return {"shirt": load("res://art/kits/p_%s.png" % k.id), "shorts": c.call("shorts"), "trim": c.call("trim"), "band": c.call("band"), "shoe": Color(0.85, 0.88, 0.95)}


func wear() -> void:                   # puts the chosen shirt and racket on the player
	kits[0] = my_kit()
	rally.pl[0].dress(kits[0])
	if bat == null:
		bat = load("res://art/gear/racket.glb").instantiate()
		bat.visible = false
		add_child(bat)
	for r: Node3D in [rally.pl[0].racket, bat]:
		Gear.paint(r, int(set_.blade), int(set_.fh), int(set_.bh))
	rally.gear = {"fh": Gear.combo(int(set_.blade), int(set_.fh)), "bh": Gear.combo(int(set_.blade), int(set_.bh))}
	for mi: MeshInstance3D in rally.pl[0].racket.find_children("*", "MeshInstance3D", true, false):
		mi.layers = 1 | 4


func soft_quad(size_: float, c: Color, add := false) -> MeshInstance3D:
	var q := PlaneMesh.new()
	q.size = Vector2(size_, size_)
	var mi := MeshInstance3D.new()
	mi.mesh = q
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.albedo_texture = load("res://art/gear/soft.png")
	m.albedo_color = c
	if add:
		m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	mi.material_override = m
	add_child(mi)
	return mi


func build_ball() -> void:
	ball = MeshInstance3D.new()
	var s := SphereMesh.new()
	s.radius = 0.0255
	s.height = 0.051
	s.radial_segments = 20
	s.rings = 10
	ball.mesh = s
	ball.layers = 1 | 4
	ball_mat = StandardMaterial3D.new()
	ball_mat.albedo_color = Color(1, 1, 0.98)
	ball_mat.emission_enabled = true
	ball_mat.emission = Color(0.55, 0.55, 0.52)
	ball.material_override = ball_mat
	ball.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(ball)
	ghost = MeshInstance3D.new()          # the ball stays readable when the near player's body is in front of it
	ghost.mesh = s
	ghost.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var gm := StandardMaterial3D.new()
	gm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	gm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	gm.albedo_color = Color(1, 1, 1, 0.8)
	gm.no_depth_test = true
	ghost.material_override = gm
	add_child(ghost)
	ball_shadow = soft_quad(0.16, Color(0, 0, 0, 0.75))
	for k in 2:
		blobs.append(soft_quad(1.25, Color(0, 0, 0, 0.55)))
	land = MeshInstance3D.new()
	var tm := TorusMesh.new()
	tm.inner_radius = 0.052
	tm.outer_radius = 0.062
	tm.rings = 32
	tm.ring_segments = 4
	land.mesh = tm
	land.scale = Vector3(1, 0.05, 1)
	land.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var lm := StandardMaterial3D.new()
	lm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	lm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	lm.albedo_color = Color(1, 1, 1, 0.55)
	land.material_override = lm
	add_child(land)
	trail = MeshInstance3D.new()
	trail.mesh = ImmediateMesh.new()
	trail.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.vertex_color_use_as_albedo = true
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	trail.material_override = m
	add_child(trail)
	for i in 4:
		var r := soft_quad(0.5, Color(1, 1, 1, 0), true)
		(r.mesh as PlaneMesh).orientation = PlaneMesh.FACE_Z
		(r.material_override as StandardMaterial3D).billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
		r.visible = false
		rings.append({"n": r, "t": 1.0, "s": 1.0})


func burst(p: Vector3, s: float, c := Color(1, 1, 1)) -> void:
	var r: Dictionary = rings.reduce(func(a, b): return a if a.t >= b.t else b)
	r.t = 0.0
	r.s = s
	r.c = c
	r.n.position = p
	r.n.visible = true


func update_fx(dt: float) -> void:
	ball.position = rally.ball
	var v := rally.ball_v.length()
	var over: bool = absf(rally.ball.x) < Flight.HALF_W and absf(rally.ball.z) < Flight.HALF_L and rally.ball.y > Flight.TABLE_Y
	var gy := Flight.TABLE_Y + 0.0015 if over else 0.012
	ball_shadow.position = Vector3(rally.ball.x, gy, rally.ball.z)
	var h := clampf((rally.ball.y - gy) / 0.9, 0, 1)
	ball_shadow.scale = Vector3.ONE * lerpf(0.5, 1.4, h)
	(ball_shadow.material_override as StandardMaterial3D).albedo_color.a = lerpf(0.85, 0.18, h)
	ball.visible = mode != "result"
	ball_shadow.visible = ball.visible
	ghost.position = rally.ball
	ghost.visible = mode == "play" and rally.state in ["toss", "rally"] and rally.ball.y > Flight.TABLE_Y
	for k in 2:
		blobs[k].position = Vector3(rally.pl[k].position.x, 0.010, rally.pl[k].position.z)
		(blobs[k].material_override as StandardMaterial3D).albedo_color.a = 0.62 if set_.quality == 0 else 0.34
	trail_pts.push_front(rally.ball)
	if trail_pts.size() > 13 or v < 1.0:
		trail_pts.resize(mini(trail_pts.size(), 13 if v >= 1.0 else 1))
	var im := trail.mesh as ImmediateMesh
	im.clear_surfaces()
	if trail_pts.size() > 3 and v > 3.0:
		im.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
		for i in trail_pts.size():
			var a := trail_pts[maxi(0, i - 1)] - trail_pts[mini(trail_pts.size() - 1, i + 1)]
			var s := a.cross(cam.global_position - trail_pts[i]).normalized()
			var k := 1.0 - float(i) / (trail_pts.size() - 1)
			im.surface_set_color(Color(trail_col, 0.5 * k * k * clampf((v - 3.0) / 6.0, 0.25, 1)))
			im.surface_add_vertex(trail_pts[i] + s * 0.022 * k)
			im.surface_set_color(Color(trail_col, 0.5 * k * k * clampf((v - 3.0) / 6.0, 0.25, 1)))
			im.surface_add_vertex(trail_pts[i] - s * 0.022 * k)
		im.surface_end()
	for r in rings:
		if r.t < 1.0:
			r.t = minf(1.0, r.t + dt / 0.16)
			r.n.scale = Vector3.ONE * r.s * lerpf(0.35, 1.0, 1.0 - pow(1.0 - r.t, 3))
			(r.n.material_override as StandardMaterial3D).albedo_color = Color(r.c, (1.0 - r.t) * 0.7)
			r.n.visible = r.t < 1.0
	land.visible = false
	if mode == "play" and rally.state == "rally" and rally.to_side == 0 and rally.human[0]:
		for e in rally.flight.events:
			if e.type == "table" and e.p.z > 0 and rally.f_t0 + e.t > rally.clk:
				land.visible = true
				land.position = Vector3(e.p.x, Flight.TABLE_Y + 0.002, e.p.z)
				break


# ---------------------------------------------------------------- what the match reports

func on_hit(side: int, i: Dictionary) -> void:
	var hard: bool = i.smash or i.kind == "power"
	if mode == "play":
		var far := "_n" if side == 0 else "_f"
		sfx.play("smash" + far if i.smash else "power_n" if hard and side == 0 else "cut" + far if i.kind == "cut" else "perfect" if i.perfect and side == 0 else "drive" + far)
	trail_col = Color(1.0, 0.62, 0.30) if i.top > 0 else Color(0.45, 0.82, 1.0)
	if hard:
		trail_col = Color(1, 1, 1)
	trail_pts.clear()
	burst(i.p, 0.75 if hard else 0.42 if i.perfect else 0.24)
	if mode != "play":
		return
	if hard or i.perfect:
		freeze = 0.055 if i.smash else 0.03 if i.human else 0.0
		shake = maxf(shake, 0.028 if i.smash else 0.012 if i.human else 0.006)
	if i.human and not i.get("serve", false):
		if i.popped:
			on_said(side, "popped", "bad")
		elif i.perfect:
			on_said(side, "perfect", "good")
	if i.smash:
		venue.thrill(0.35)


func on_bounce(type: String, p: Vector3, speed: float) -> void:
	if mode == "play":
		sfx.play({"table": "bounce_n" if p.z > 0 else "bounce_f", "floor": "floor", "net": "net", "tape": "tape"}[type], clampf(speed / 6.0, 0.15, 1.0))
	if type == "table" and speed > 7.0:
		burst(p + Vector3(0, 0.01, 0), 0.2, Color(0.7, 0.85, 1))


func on_step(p: Vector3, strength: float) -> void:
	if mode == "play" and strength > 0.5 and randf() < 0.4:
		sfx.play("squeak", 0.5 + strength * 0.5)


func on_said(side: int, what: String, tone: String) -> void:
	if mode != "play":
		return
	var t: String = {"perfect": L("퍼펙트", "PERFECT"), "good": L("좋아요", "GOOD"), "weak": L("약한 서브", "WEAK"), "early": L("빨라요", "EARLY"), "late": L("늦었어요", "LATE"), "popped": L("떴어요", "POPPED UP")}[what]
	hud.call_out(side, t, Color(1, 0.86, 0.45) if what == "perfect" else Color(1, 0.5, 0.45) if tone == "bad" else Color(0.8, 0.95, 1))


func on_point(w: int, n: int, why: String) -> void:
	hud.bump[w] = 1.0
	var big := n >= 7 or rally.finished() >= 0
	venue.show_score(rally.score[0], rally.score[1], "TIMING TT")
	venue.thrill(1.0 if rally.finished() >= 0 else clampf(0.35 + n * 0.06, 0.35, 0.95))
	if mode != "play":
		return
	if venue.look.crowd > 0.0:
		sfx.applause(n)
	if w == 1 and why != "winner":
		hud.call_out(0, L("네트", "NET") if why == "net" else L("아웃", "OUT"), Color(1, 0.6, 0.5))
	after_point = {"t": 0.0, "w": w, "replay": big and set_.replay and why == "winner", "close": big, "n": n}


# ---------------------------------------------------------------- flow

func to_menu() -> void:
	bat.visible = false
	for a in rally.pl:
		a.visible = true
	mode = "menu"
	paused = false
	hud.live = false
	hud.tag = ""
	sfx.music(Sfx.SONGS[int(set_.song)])
	to_place("champ")
	rally.begin(Rally.LEVELS[1], 999, true)
	venue.show_score(0, 0, "TIMING TT")
	show_menu()


func start_match() -> void:
	clear_ui()
	mode = "intro"
	t_mode = 0.0
	after_point = {}
	tape.clear()
	sfx.music(Sfx.SONGS[int(set_.song)] if set_.match_music else "", 0.35)
	rally.my_serve = SERVES[int(set_.serve)][0]
	to_place(Story.STAGES[stage].venue if stage >= 0 else set_.place)
	var them := opponent()
	rally.begin(them.skill, them.points, false)
	rally.state = "idle"
	venue.show_score(0, 0, "GRAND FINAL")
	venue.thrill(0.8)
	if venue.look.crowd > 0.0:
		sfx.applause(8)
	hud.names = [L("나", "YOU"), them.name]
	hud.banner(them.title, them.sub, 3.4)


const SERVES := [["pend", "펜듈럼", "Pendulum"], ["rpend", "역 펜듈럼", "Reverse pendulum"], ["hook", "훅", "Hook"], ["tomahawk", "토마호크", "Tomahawk"], ["rtomahawk", "역 토마호크", "Reverse tomahawk"],
	["bhserve", "백핸드", "Backhand"], ["chopdown", "내려찍기", "Chop-down"], ["kicker", "빠른 롱서브", "Fast long"], ["std", "기본", "Standard"]]


func opponent() -> Dictionary:            # who is on the other side: a story opponent, or KAI in a free match
	if stage < 0:
		recast("kai", kits[1], "", false, 1)
		return {"skill": Rally.LEVELS[set_.level], "points": int(set_.points), "name": "KAI", "title": L("나  vs  KAI", "YOU  vs  KAI"), "sub": L("%d점 1게임" % set_.points, "First to %d" % set_.points)}
	var s: Dictionary = Story.STAGES[stage]
	var t: Array = s.ko if hud.ko else s.en
	recast(s.body, {"shirt": load("res://art/kits/%s.png" % s.kit), "shorts": Color(s.shorts).srgb_to_linear(), "trim": Color(s.trim).srgb_to_linear(), "shoe": Color(0.75, 0.77, 0.8)}, s.hair, s.get("left", false), Gear.tier(stage))
	return {"skill": Story.skill(stage), "points": s.target, "name": t[3], "title": t[2], "sub": "%s   %s" % [t[0], t[1]]}


func recast(body: String, kit: Dictionary, hair: String, left: bool, tier: int) -> void:
	var old := rally.pl[1]
	var a := Athlete.new()
	rally.add_child(a)
	a.setup(load("res://art/athletes/%s.glb" % body), load("res://art/gear/racket.glb"), kit, left)
	Gear.paint(a.racket, [0, 6, 9, 13][tier], [0, 2, 11, 16][tier], [0, 2, 12, 16][tier])
	if hair != "" and a.materials.has("Hair"):
		a.materials["Hair"].set_shader_parameter("tint", Color(hair).srgb_to_linear())
	a.stepped.connect(on_step)
	for mi: MeshInstance3D in a.racket.find_children("*", "MeshInstance3D", true, false):
		mi.layers = 1 | 4
	a.place(old.position, old.facing)
	a.half_rate = set_.quality == 0
	a.detail(set_.quality == 2)
	rally.pl[1] = a
	old.queue_free()


func begin_play() -> void:
	mode = "play"
	hud.live = true
	hud.tag = ""
	hud.big = {}
	rally.next_serve()
	hud.banner(L("내 서브", "YOUR SERVE") if rally.server == 0 else L("상대 서브", "THEIR SERVE"), "", 1.1)


func _process(dt: float) -> void:
	dt = minf(dt, 0.05)
	clock += dt
	t_mode += dt
	governor(dt)
	if paused:
		return
	match mode:
		"menu":
			rally.tick(dt)
			for a in rally.pl:
				a.tick(rally.clk, dt)
			if rally.state == "dead" and rally.clk - rally.t_state > 1.6:
				rally.next_serve()
			camera_menu(dt)
			update_fx(dt)
		"intro":
			for a in rally.pl:
				a.look = Vector3(0, 1.2, 0)
				a.tick(rally.clk, dt)
			rally.ball = rally.pl[rally.server].palm()
			camera_intro()
			update_fx(dt)
			if t_mode > 4.2:
				begin_play()
		"play":
			step_play(dt)
		"replay":
			step_replay(dt)
		"locker":
			rally.clk += dt
			bat.visible = get_meta("show") != "kit"
			for a in rally.pl:
				a.visible = not bat.visible
			var me := rally.pl[0]
			me.look = cam.position
			for a in rally.pl:
				a.tick(rally.clk, dt)
			rally.ball = Vector3(0, -1, 0)
			camera_locker(dt)
			update_fx(dt)
		"result":
			for a in rally.pl:
				a.tick(rally.clk, dt)
			camera_result(dt)
			update_fx(dt)


func step_play(dt: float) -> void:
	if freeze > 0.0:
		freeze -= dt
		dt *= 0.08
	poll_aim()
	rally.tick(dt)
	for a in rally.pl:
		a.tick(rally.clk, dt)
	record()
	update_fx(dt)
	camera_play(dt)
	hud.hint = ""
	if rally.state == "wait" and rally.server == 0:
		hud.hint = L("A 드라이브 서브   S 커트 서브   F 너클 서브   방향키 코스", "A topspin serve   S backspin serve   F no-spin serve   arrows aim")
	elif rally.count < 3 and rally.score[0] + rally.score[1] < 3:
		hud.hint = L("원이 겹칠 때  A 드라이브   S 커트   길게 눌렀다 떼면 강하게", "When the rings meet:  A drive   S cut   hold and release for power")
	if not after_point.is_empty():
		after_point.t += dt
		if after_point.t > (1.0 if not after_point.close else 1.9):
			var ap := after_point
			after_point = {}
			if ap.replay and tape.size() > 40:
				start_replay()
			else:
				go_on()


func go_on() -> void:
	mode = "play"
	hud.tag = ""
	hud.live = true
	tape.clear()
	var w := rally.finished()
	if w >= 0:
		finish(w)
		return
	var was := rally.server
	rally.next_serve()
	if rally.server != was:
		hud.banner(L("내 서브", "YOUR SERVE") if rally.server == 0 else L("상대 서브", "THEIR SERVE"), "", 0.9)


func finish(w: int) -> void:
	hud.tag = ""
	after_point = {}
	mode = "result"
	t_mode = 0.0
	rally.state = "idle"
	hud.live = false
	if w == 0 and stage >= 0 and stage == int(set_.story):
		set_.story = stage + 1
		save_settings()
	rally.tell()
	rally.pl[w].place(rally.pl[w].position, 0.0)
	rally.pl[w].set_mood("champ")
	rally.pl[1 - w].set_mood("lose")
	venue.thrill(1.0)
	if venue.look.crowd > 0.0:
		sfx.applause(20)
	show_result(w)


# ---------------------------------------------------------------- replay

func snap() -> Dictionary:
	var d := {"t": rally.clk, "ball": rally.ball, "v": rally.ball_v, "a": []}
	for a in rally.pl:
		d.a.append({"x": a.transform, "P": a.P.duplicate(), "D": a.D.duplicate(), "r": a.racket.transform})
	return d


func record() -> void:
	if not set_.replay:
		return
	tape.append(snap())
	while tape.size() > 2 and tape[-1].t - tape[0].t > 5.0:
		tape.pop_front()


func start_replay() -> void:
	mode = "replay"
	hud.live = false
	hud.tag = L("다시 보기", "REPLAY")
	t_mode = 0.0
	play_cam = randi() % 3
	# from about two strokes before the end of the rally until just after the point
	var t_end: float = rally.t_state + 0.35
	play_i = 0.0
	play_end = tape.size() - 2
	for i in tape.size():
		if tape[i].t < t_end - 1.9:
			play_i = i
		if tape[i].t < t_end:
			play_end = i
	trail_pts.clear()


func step_replay(dt: float) -> void:
	var i := int(play_i)
	if i >= play_end or i + 1 >= tape.size():
		go_on()
		return
	var a := tape[i]
	var b := tape[i + 1]
	play_i += dt * 0.42 / maxf(0.004, b.t - a.t)
	var k := play_i - i
	if k > 1.0:
		k = 1.0
	rally.ball = a.ball.lerp(b.ball, k)
	rally.ball_v = a.v
	for n in 2:
		var p := rally.pl[n]
		var qa: Dictionary = a.a[n]
		var qb: Dictionary = b.a[n]
		p.transform = qa.x.interpolate_with(qb.x, k)
		for j in p.P.size():
			p.P[j] = qa.P[j].lerp(qb.P[j], k)
			p.D[j] = qa.D[j] if k < 0.02 else Basis(Quaternion(qa.D[j].orthonormalized()).slerp(Quaternion(qb.D[j].orthonormalized()), k))
		p.write()
		p.racket.transform = qa.r.interpolate_with(qb.r, k)
	update_fx(dt)
	var B := rally.ball
	match play_cam:
		0:
			view(Vector3(3.1, 1.25, 1.2), Vector3(B.x * 0.4, 1.0, clampf(B.z * 0.55, -1.2, 1.2)), 44, dt, 5.0, t_mode < 0.1)
		1:
			view(Vector3(-2.6, 0.95, -2.6), Vector3(B.x * 0.4, 1.02, clampf(B.z * 0.6, -1.0, 1.6)), 46, dt, 5.0, t_mode < 0.1)
		2:
			view(Vector3(1.5 + sin(t_mode * 0.3), 1.7, -4.3), Vector3(B.x * 0.3, 0.95, 0.3), 42, dt, 5.0, t_mode < 0.1)


# ---------------------------------------------------------------- cameras

func view(p: Vector3, look: Vector3, fov: float, dt: float, stiff: float, cut := false) -> void:
	var k := 1.0 if cut else 1.0 - exp(-dt * stiff)
	cam_pos = cam_pos.lerp(p, k)
	cam_look = cam_look.lerp(look, k)
	cam_fov = lerpf(cam_fov, fov, k)
	var j := Vector3.ZERO
	if shake > 0.0005:
		j = Vector3(sin(clock * 91.0), sin(clock * 73.0 + 1.0), 0) * shake
		shake *= exp(-dt * 16.0)
	cam.position = cam_pos + j
	fill.light_energy = 0.35 if mode == "play" and after_point.is_empty() else 0.45 if mode == "locker" else 0.75
	cam.look_at(cam_look)
	var s := get_viewport().get_visible_rect().size
	var asp := s.x / maxf(1.0, s.y)
	cam.keep_aspect = Camera3D.KEEP_HEIGHT
	cam.fov = clampf(rad_to_deg(2.0 * atan(tan(deg_to_rad(cam_fov) / 2.0) * maxf(1.0, 1.45 / asp))), 10, 100)


func camera_play(dt: float) -> void:
	if not after_point.is_empty() and after_point.close and after_point.t > 0.45:
		var a := rally.pl[after_point.w]
		var s := rally.fz(after_point.w)
		view(a.position + Vector3(1.0, a.eyes() + 0.17, -s * 2.0), a.position + Vector3(0, a.eyes() - 0.06, 0), 34, dt, 4.0, after_point.t - dt <= 0.45)
		return
	var x := rally.pl[0].position.x
	view(Vector3(x * 0.40, 3.05, 5.35), Vector3(x * 0.20, 0.80, -0.42), 37, dt, 5.0, after_point.is_empty() and cam_pos.z < 0)


func camera_menu(dt: float) -> void:
	var a := 0.62 + sin(clock * 0.10) * 0.55
	var s := get_viewport().get_visible_rect().size
	var off := 1.05 if s.x > s.y * 1.2 else 0.0
	var p := Vector3(sin(a) * 5.4, 1.75 + sin(clock * 0.13) * 0.25, cos(a) * 5.4)
	var side := Vector3(cos(a), 0, -sin(a))
	view(p, Vector3(0, 0.98, 0) - side * off, 38, dt, 3.0, t_mode < 0.1)


func camera_intro() -> void:
	var t := t_mode
	if t < 1.5:
		var k := smoothstep(0, 1, t / 1.5)
		view((venue.look.cam[0] as Vector3).lerp(venue.look.cam[1], k), Vector3(0, 1.6, -1.0), 52, 1, 99, true)
	elif t < 2.7:
		var k := (t - 1.5) / 1.2
		view(rally.pl[0].position + Vector3(-1.0 + 0.35 * k, rally.pl[0].eyes() + 0.04, -1.55), rally.pl[0].position + Vector3(0.1, rally.pl[0].eyes() - 0.09, 0), 34, 1, 99, true)
	else:
		var k := (t - 2.7) / 1.5
		view(rally.pl[1].position + Vector3(1.0 - 0.35 * k, rally.pl[1].eyes() + 0.04, 1.55), rally.pl[1].position + Vector3(-0.1, rally.pl[1].eyes() - 0.09, 0), 34, 1, 99, true)


func camera_locker(dt: float) -> void:
	var a := rally.pl[0]
	var wide := get_viewport().get_visible_rect().size
	var off := 0.55 if wide.x > wide.y * 1.2 else 0.0
	if get_meta("show") == "kit":
		var ang := clock * 0.55
		view(a.position + Vector3(sin(ang) * 2.9 - 0.0, 1.35, cos(ang) * 2.9), a.position + Vector3(0, 1.05, 0) - Vector3(cos(ang), 0, -sin(ang)) * off, 40, dt, 6.0)
	else:                                  # the racket turns to the side being chosen
		var part: String = get_meta("show")
		var turn: float = {"fh": -0.35 + sin(clock * 0.8) * 0.25, "bh": PI + 0.35 + sin(clock * 0.8) * 0.25, "blade": clock * 0.9}[part]
		bat.position = Vector3(0, 1.45, 3.6)
		bat.rotation = Vector3(0.10, lerp_angle(bat.rotation.y, turn, 1.0 - exp(-dt * 7.0)), -0.18)
		view(bat.position + Vector3(-0.10 if off > 0 else 0.0, 0.07, 0.62), bat.position + Vector3(-0.10 if off > 0 else 0.0, 0.03, 0), 38, dt, 9.0)


func camera_result(dt: float) -> void:
	var w := rally.finished()
	var a := rally.pl[maxi(0, w)]
	var ang := 0.35 + t_mode * 0.10
	view(a.position + Vector3(sin(ang) * 2.7, 1.15, cos(ang) * 2.7), a.position + Vector3(-0.62, 1.28, 0), 40, dt, 4.0, t_mode < 0.1)


# ---------------------------------------------------------------- input

func poll_aim() -> void:
	var x := 0
	var y := 0
	if Input.is_key_pressed(KEY_LEFT) or held.has("left"):
		x -= 1
	if Input.is_key_pressed(KEY_RIGHT) or held.has("right"):
		x += 1
	if Input.is_key_pressed(KEY_UP) or held.has("long"):
		y += 1
	if Input.is_key_pressed(KEY_DOWN) or held.has("short"):
		y -= 1
	if not bot:
		rally.aim = x
		rally.depth = y


func act(kind: String) -> void:
	if mode == "play" and not paused:
		rally.down(0, kind)
	elif mode == "replay" and t_mode > 0.25:
		go_on()
	elif mode == "intro" and t_mode > 0.4:
		begin_play()


func let_go(kind: String) -> void:
	if mode == "play" and not paused:
		rally.up(0, kind)


func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventKey and not e.pressed:
		match e.physical_keycode:
			KEY_A, KEY_SPACE:
				let_go("drive")
			KEY_S:
				let_go("cut")
	elif e is InputEventKey and e.pressed and not e.echo:
		match e.physical_keycode:
			KEY_A, KEY_SPACE:
				act("drive")
			KEY_S:
				act("cut")
			KEY_F:
				act("knuckle")
			KEY_ESCAPE:
				if mode == "play":
					toggle_pause()
	elif e is InputEventScreenTouch:
		hud.touch = true
		var was = held.find_key(e.index)
		held.erase(was)
		if was in ["drive", "cut"]:
			let_go(was)
		if e.pressed:
			var p: Vector2 = e.position
			if mode == "play" and not paused and hud.pause_pad().grow(10).has_point(p):
				toggle_pause()
				return
			var best := ""
			var bd := 1.25
			var R := hud.pads()
			for k in R:
				var d: float = p.distance_to(R[k].get_center()) / (R[k].size.x * 0.5)
				if d < bd:
					bd = d
					best = k
			if best in ["left", "right", "long", "short"]:
				held[best] = e.index
			elif best != "":
				held[best] = e.index
				act(best)
			elif mode != "play":
				act("drive")
	elif e is InputEventMouseButton and e.pressed and mode in ["intro", "replay"]:
		act("drive")


func toggle_pause() -> void:
	paused = not paused
	hud.live = not paused
	clear_ui()
	if paused:
		show_pause()


# ---------------------------------------------------------------- menus

func clear_ui() -> void:
	for c in ui.get_children():
		c.queue_free()


func style(bg: Color, edge := Color.TRANSPARENT) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = bg
	s.set_corner_radius_all(4)
	s.border_color = edge
	s.border_width_left = 5 if edge.a > 0 else 0
	s.content_margin_left = 22
	s.content_margin_right = 22
	s.content_margin_top = 10
	s.content_margin_bottom = 10
	return s


func button(t: String, f: Callable, main_ := false) -> Button:
	var b := Button.new()
	b.text = t
	b.alignment = HORIZONTAL_ALIGNMENT_LEFT
	b.custom_minimum_size = Vector2(330, 62 if main_ else 50)
	b.add_theme_font_override("font", load("res://art/fonts/Pretendard-Black.otf" if main_ else "res://art/fonts/Pretendard-Bold.otf"))
	b.add_theme_font_size_override("font_size", 27 if main_ else 20)
	var base := Color(0.10, 0.52, 0.98) if main_ else Color(0.03, 0.05, 0.12, 0.82)
	b.add_theme_stylebox_override("normal", style(base, Color(0.35, 0.8, 1) if not main_ else Color.TRANSPARENT))
	b.add_theme_stylebox_override("hover", style(base.lightened(0.14), Color(0.6, 0.92, 1)))
	b.add_theme_stylebox_override("pressed", style(base.darkened(0.2), Color(0.6, 0.92, 1)))
	b.add_theme_stylebox_override("focus", style(Color(1, 1, 1, 0.08), Color(1, 1, 1)))
	b.add_theme_color_override("font_color", Color(0.97, 0.99, 1))
	b.pressed.connect(func(): sfx.play("ui_go" if main_ else "ui_tap"); f.call())
	return b


func label(t: String, s: int, c := Color(0.97, 0.99, 1), black := false) -> Label:
	var l := Label.new()
	l.text = t
	l.add_theme_font_override("font", load("res://art/fonts/Pretendard-Black.otf" if black else "res://art/fonts/Pretendard-Medium.otf"))
	l.add_theme_font_size_override("font_size", s)
	l.add_theme_color_override("font_color", c)
	l.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.55))
	l.add_theme_constant_override("shadow_offset_y", 2)
	return l


func column() -> VBoxContainer:
	clear_ui()
	var shade := TextureRect.new()
	var g := GradientTexture2D.new()
	g.gradient = Gradient.new()
	g.gradient.set_color(0, Color(0.005, 0.01, 0.03, 0.88))
	g.gradient.set_color(1, Color(0.005, 0.01, 0.03, 0.0))
	shade.texture = g
	shade.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	shade.anchor_right = 0.62
	shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui.add_child(shade)
	var v := VBoxContainer.new()
	v.anchor_top = 0.0
	v.anchor_bottom = 1.0
	v.offset_left = 64
	v.offset_top = 26
	v.offset_bottom = -26
	v.offset_right = 410
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_theme_constant_override("separation", 10)
	ui.add_child(v)
	return v


func gap(v: Control, h: float) -> void:
	var c := Control.new()
	c.custom_minimum_size = Vector2(0, h)
	v.add_child(c)


func show_menu() -> void:
	var v := column()
	v.add_child(label(L("타이밍 탁구", "TIMING TT"), 62, Color(1, 1, 1), true))
	v.add_child(label(L("원이 겹치는 순간, 치세요", "Strike when the rings meet"), 20, Color(0.7, 0.86, 1)))
	gap(v, 18)
	var b := button(L("스토리", "STORY"), show_story, true)
	v.add_child(b)
	v.add_child(button(L("자유 경기", "Free match"), show_free))
	v.add_child(button(L("라켓", "Racket"), show_gear.bind("blade")))
	v.add_child(button(L("유니폼", "Uniform"), show_kits))
	v.add_child(button(L("설정", "Settings"), show_settings.bind("menu")))
	if not OS.has_feature("web"):
		v.add_child(button(L("끝내기", "Quit"), func(): get_tree().quit()))
	b.grab_focus()


func show_free() -> void:
	var v := column()
	v.add_child(label(L("자유 경기", "Free match"), 44, Color(1, 1, 1), true))
	gap(v, 8)
	var lv: Array = [L("쉬움", "Easy"), L("보통", "Normal"), L("어려움", "Hard")]
	v.add_child(button(L("난이도   ", "Level   ") + lv[set_.level], func(): set_.level = (int(set_.level) + 1) % 3; save_settings(); show_free()))
	v.add_child(button(L("점수   ", "Points   ") + str(int(set_.points)), func(): set_.points = {5: 7, 7: 11, 11: 5}[int(set_.points)]; save_settings(); show_free()))
	var ids: Array = Venue.PLACES.keys()
	v.add_child(button(L("경기장   ", "Venue   ") + Venue.PLACES[set_.place]["ko" if hud.ko else "en"], func(): set_.place = ids[(ids.find(set_.place) + 1) % ids.size()]; to_place(set_.place); save_settings(); show_free()))
	gap(v, 8)
	var b := button(L("경기 시작", "PLAY"), func(): stage = -1; start_match(), true)
	v.add_child(b)
	v.add_child(button(L("돌아가기", "Back"), to_menu))
	b.grab_focus()


func shelf(v: VBoxContainer) -> VBoxContainer:      # a scrolling list
	var sc := ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.follow_focus = true
	v.add_child(sc)
	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list.add_theme_constant_override("separation", 6)
	sc.add_child(list)
	return list


func pose_for(what: String) -> void:       # the player steps forward to show the shirt or the racket
	mode = "locker"
	set_meta("show", what)
	rally.state = "idle"
	rally.tell()
	rally.pl[0].place(rally.pl[0].position, 0.0)
	rally.pl[0].set_mood("champ" if what == "kit" else "")


func show_kits(page_focus := "") -> void:
	var v := column()
	pose_for("kit")
	var won := int(set_.story)
	v.add_child(label(L("유니폼", "Uniform"), 44, Color(1, 1, 1), true))
	v.add_child(label(L("스토리에서 이길 때마다 한 벌씩 열려요", "Every story win opens one more"), 18, Color(0.7, 0.86, 1)))
	var list := shelf(v)
	var now: Button
	for i in shirts.size():
		var k: Dictionary = shirts[i]
		var open := i < won + 2
		var b := button((k.ko if hud.ko else k.en) if open else L("스토리 %d단계 승리" % (i - 1), "Win story stage %d" % (i - 1)), func(): set_.kit = k.id; wear(); save_settings(); show_kits(), k.id == set_.kit)
		lock(b, not open)
		var sw := ColorRect.new()
		sw.color = Color(k.trim) if open else Color(0.3, 0.34, 0.42)
		sw.size = Vector2(26, 26)
		sw.position = Vector2(286, 18 if k.id == set_.kit else 12)
		sw.mouse_filter = Control.MOUSE_FILTER_IGNORE
		b.add_child(sw)
		list.add_child(b)
		if k.id == set_.kit:
			now = b
	v.add_child(button(L("돌아가기", "Back"), to_menu))
	reveal(now)


func reveal(b: Button) -> void:            # scrolls to the chosen row once the list has its size
	await get_tree().process_frame
	await get_tree().process_frame
	if is_instance_valid(b) and b.is_inside_tree():
		b.grab_focus()
		(b.get_parent().get_parent() as ScrollContainer).ensure_control_visible(b)


func lock(b: Button, off: bool) -> void:
	b.disabled = off
	b.add_theme_stylebox_override("disabled", style(Color(0.03, 0.05, 0.12, 0.5)))
	b.add_theme_color_override("font_disabled_color", Color(0.6, 0.68, 0.8, 0.6))


func show_gear(part: String) -> void:      # part: blade, fh, bh
	var v := column()
	pose_for(part)
	v.add_child(label(L("라켓", "Racket"), 44, Color(1, 1, 1), true))
	var tabs := HBoxContainer.new()
	tabs.add_theme_constant_override("separation", 6)
	v.add_child(tabs)
	for t: Array in [["blade", L("블레이드", "Blade")], ["fh", L("포핸드", "Forehand")], ["bh", L("백핸드", "Backhand")]]:
		var tb := button(t[1], show_gear.bind(t[0]))
		tb.custom_minimum_size = Vector2(111, 46)
		tb.alignment = HORIZONTAL_ALIGNMENT_CENTER
		tb.add_theme_font_size_override("font_size", 17)
		var sb := style(Color(0.10, 0.52, 0.98) if part == t[0] else Color(0.03, 0.05, 0.12, 0.82))
		sb.content_margin_left = 6
		sb.content_margin_right = 6
		tb.add_theme_stylebox_override("normal", sb)
		tabs.add_child(tb)
	var list := shelf(v)
	var items: Array = Gear.BLADES if part == "blade" else Gear.RUBBERS
	var won := int(set_.story)
	var now: Button
	for i in items.size():
		var it: Array = items[i]
		var need := Gear.opens_at(it[-1])
		var on: bool = i == int(set_[part])
		var open := won >= need
		var b := button("%s\n%s" % [it[0], Gear.KIND[it[1]][0 if hud.ko else 1]] if open else "%s\n%s" % [it[0], L("스토리 %d단계 승리" % need, "Win story stage %d" % need)], func(): set_[part] = i; wear(); save_settings(); show_gear(part), on)
		b.add_theme_font_size_override("font_size", 18)
		lock(b, not open)
		list.add_child(b)
		if on:
			now = b
	v.add_child(button(L("돌아가기", "Back"), to_menu))
	gear_card()
	reveal(now)


func gear_card() -> void:                  # what this racket does, wing by wing
	var box := VBoxContainer.new()
	box.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	box.offset_left = -400
	box.offset_right = -40
	box.offset_top = -250
	box.offset_bottom = -30
	box.alignment = BoxContainer.ALIGNMENT_END
	box.add_theme_constant_override("separation", 5)
	ui.add_child(box)
	for w: Array in [["fh", L("포핸드", "Forehand")], ["bh", L("백핸드", "Backhand")]]:
		var g: Dictionary = rally.gear[w[0]]
		box.add_child(label("%s   %s" % [w[1], Gear.RUBBERS[int(set_[w[0]])][0]], 18, Color(1, 1, 1), true))
		for r: Array in [[L("속도", "Speed"), g.speed], [L("회전", "Spin"), g.spin], [L("안정", "Control"), g.ctrl]]:
			var h := HBoxContainer.new()
			var l := label(r[0], 16, Color(0.75, 0.88, 1))
			l.custom_minimum_size = Vector2(76, 0)
			h.add_child(l)
			var p := ProgressBar.new()
			p.max_value = 10
			p.value = r[1]
			p.step = 0.01
			p.show_percentage = false
			p.custom_minimum_size = Vector2(230, 10)
			p.size_flags_vertical = Control.SIZE_SHRINK_CENTER
			p.add_theme_stylebox_override("background", bar(Color(0.02, 0.04, 0.10, 0.8)))
			p.add_theme_stylebox_override("fill", bar(Color(0.25, 0.70, 1.0)))
			h.add_child(p)
			h.add_child(label("%.1f" % r[1], 16))
			box.add_child(h)


func bar(c: Color) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = c
	s.set_corner_radius_all(3)
	return s


func show_story() -> void:
	var v := column()
	var done := int(set_.story)
	v.add_child(label(L("스토리", "Story"), 44, Color(1, 1, 1), true))
	v.add_child(label(L("탁구장 첫날부터 프로리그까지   %d / %d" % [done, Story.STAGES.size()], "From the first day to the pro league   %d / %d" % [done, Story.STAGES.size()]), 18, Color(0.7, 0.86, 1)))
	gap(v, 6)
	var sc := ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.follow_focus = true
	v.add_child(sc)
	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list.add_theme_constant_override("separation", 6)
	sc.add_child(list)
	var now: Button
	for i in Story.STAGES.size():
		var t: Array = Story.STAGES[i].ko if hud.ko else Story.STAGES[i].en
		var b := button("%d   %s" % [i + 1, t[1]] if i <= done else L("%d   잠김" % (i + 1), "%d   Locked" % (i + 1)), show_stage.bind(i), i == done)
		b.disabled = i > done
		b.add_theme_stylebox_override("disabled", style(Color(0.03, 0.05, 0.12, 0.5)))
		b.add_theme_color_override("font_disabled_color", Color(0.6, 0.68, 0.8, 0.6))
		list.add_child(b)
		if i == mini(done, Story.STAGES.size() - 1):
			now = b
	v.add_child(button(L("돌아가기", "Back"), show_menu))
	now.grab_focus()


func show_stage(i: int) -> void:
	var s: Dictionary = Story.STAGES[i]
	var t: Array = s.ko if hud.ko else s.en
	var v := column()
	v.add_child(label(t[0], 20, Color(0.55, 0.85, 1)))
	v.add_child(label(t[1], 40, Color(1, 1, 1), true))
	v.add_child(label(L("상대   ", "Opponent   ") + t[2], 22))
	var tip := label(t[4], 19, Color(0.82, 0.9, 1))
	tip.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	tip.custom_minimum_size = Vector2(330, 0)
	v.add_child(tip)
	v.add_child(label(L("%d점 먼저 내면 승리" % s.target, "First to %d wins" % s.target), 18, Color(0.7, 0.86, 1)))
	gap(v, 12)
	var b := button(L("경기 시작", "PLAY"), func(): stage = i; start_match(), true)
	v.add_child(b)
	v.add_child(button(L("돌아가기", "Back"), show_story))
	b.grab_focus()


func show_settings(back: String) -> void:
	var v := column()
	v.add_child(label(L("설정", "Settings"), 44, Color(1, 1, 1), true))
	gap(v, 8)
	var again := show_settings.bind(back)
	var q: Array = [L("낮음", "Low"), L("보통", "Medium"), L("높음", "High")]
	v.add_child(button(L("그래픽   ", "Graphics   ") + q[set_.quality], func(): set_.quality = (int(set_.quality) + 1) % 3; apply_quality(); save_settings(); again.call()))
	v.add_child(button(L("내 서브 동작   ", "My serve   ") + SERVES[int(set_.serve)][1 if hud.ko else 2], func():
		set_.serve = (int(set_.serve) + 1) % SERVES.size()
		rally.my_serve = SERVES[int(set_.serve)][0]
		save_settings()
		again.call()))
	v.add_child(button(L("효과음   ", "Sound   ") + str(int(round(set_.volume * 100))) + "%", func():
		set_.volume = fmod(snappedf(set_.volume + 0.2, 0.2), 1.2)
		sfx.volume = set_.volume
		save_settings()
		again.call()))
	var tune := func():
		sfx.song_vol = set_.music
		sfx.music(Sfx.SONGS[int(set_.song)] if back == "menu" or set_.match_music else "", 1.0 if back == "menu" else 0.35)
		save_settings()
		again.call()
	v.add_child(button(L("음악   ", "Music   ") + str(int(round(set_.music * 100))) + "%", func(): set_.music = fmod(snappedf(set_.music + 0.2, 0.2), 1.2); tune.call()))
	v.add_child(button(L("음악 곡   ", "Track   ") + str(int(set_.song) + 1), func(): set_.song = (int(set_.song) + 1) % 2; tune.call()))
	v.add_child(button(L("경기 중 음악   ", "Music in matches   ") + (L("켬", "On") if set_.match_music else L("끔", "Off")), func(): set_.match_music = not set_.match_music; tune.call()))
	v.add_child(button(L("다시 보기   ", "Replays   ") + (L("켬", "On") if set_.replay else L("끔", "Off")), func(): set_.replay = not set_.replay; save_settings(); again.call()))
	v.add_child(button("한국어 / English", func(): hud.ko = not hud.ko; set_.lang = "ko" if hud.ko else "en"; save_settings(); again.call()))
	gap(v, 8)
	v.add_child(button(L("돌아가기", "Back"), func(): show_menu() if back == "menu" else show_pause(), true))


func show_pause() -> void:
	var v := column()
	v.add_child(label(L("일시정지", "Paused"), 48, Color(1, 1, 1), true))
	gap(v, 10)
	v.add_child(button(L("계속하기", "Resume"), toggle_pause, true))
	v.add_child(button(L("다시 시작", "Restart"), func(): paused = false; start_match()))
	v.add_child(button(L("설정", "Settings"), show_settings.bind("pause")))
	v.add_child(button(L("메뉴로", "Main menu"), to_menu))


func show_result(w: int) -> void:
	var v := column()
	v.add_child(label(L("승리!", "YOU WIN") if w == 0 else L("아쉽게 졌어요", "YOU LOSE"), 58, Color(1, 1, 1), true))
	v.add_child(label("%d : %d" % [rally.score[0], rally.score[1]], 44, Color(0.6, 0.88, 1), true))
	gap(v, 6)
	var s := rally.stats
	var pc := int(round(100.0 * s.perfect / maxf(1.0, s.hits)))
	v.add_child(label(L("퍼펙트 %d%%   최장 랠리 %d   결정타 %d" % [pc, s.best, s.winners], "Perfect %d%%   Longest rally %d   Winners %d" % [pc, s.best, s.winners]), 20, Color(0.85, 0.92, 1)))
	gap(v, 14)
	var on := w == 0 and stage >= 0 and stage + 1 < Story.STAGES.size()
	var b := button(L("다음 상대", "Next opponent"), func(): show_stage(stage + 1), true) if on else button(L("다시 하기", "Play again"), start_match, true)
	v.add_child(b)
	if on:
		v.add_child(button(L("다시 하기", "Play again"), start_match))
	v.add_child(button(L("메뉴로", "Main menu"), to_menu))
	b.grab_focus()


# ---------------------------------------------------------------- settings and speed

func load_settings() -> void:
	set_.quality = 1 if OS.has_feature("mobile") or OS.has_feature("web") else 2
	if FileAccess.file_exists(SAVE):
		var d = JSON.parse_string(FileAccess.get_file_as_string(SAVE))
		if d is Dictionary:
			for k in d:
				if set_.has(k):
					set_[k] = d[k]
	set_.quality = clampi(int(set_.quality), 0, 2)
	set_.level = clampi(int(set_.level), 0, 2)
	set_.serve = clampi(int(set_.serve), 0, SERVES.size() - 1)
	set_.song = clampi(int(set_.song), 0, 1)
	set_.story = clampi(int(set_.story), 0, Story.STAGES.size())
	set_.blade = clampi(int(set_.blade), 0, Gear.BLADES.size() - 1)
	set_.fh = clampi(int(set_.fh), 0, Gear.RUBBERS.size() - 1)
	set_.bh = clampi(int(set_.bh), 0, Gear.RUBBERS.size() - 1)
	if not Venue.PLACES.has(set_.place):
		set_.place = "champ"
	set_.points = int(set_.points) if int(set_.points) in [5, 7, 11] else 11


func save_settings() -> void:
	var f := FileAccess.open(SAVE, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(set_))


func apply_quality() -> void:
	venue.set_quality(set_.quality)
	res_scale = [0.75, 0.9, 1.0][set_.quality]
	var vp := get_viewport()
	vp.scaling_3d_scale = res_scale
	vp.msaa_3d = [Viewport.MSAA_DISABLED, Viewport.MSAA_2X, Viewport.MSAA_4X][set_.quality]
	vp.mesh_lod_threshold = [6.0, 2.0, 1.0][set_.quality]
	for a in rally.pl:
		a.half_rate = set_.quality == 0
		a.detail(set_.quality == 2)


func governor(dt: float) -> void:       # keeps slow devices smooth by lowering the 3D resolution, never the game speed
	fps_t += dt
	fps_n += 1
	if fps_t < 1.5:
		return
	var ms := fps_t / fps_n * 1000.0
	fps_t = 0.0
	fps_n = 0
	var top: float = [0.75, 0.9, 1.0][set_.quality]
	if ms > 20.0 and res_scale > 0.5:
		res_scale = maxf(0.5, res_scale - 0.1)
		get_viewport().scaling_3d_scale = res_scale
	elif ms > 28.0 and set_.quality > 0 and not bot:     # still too slow at half resolution: drop a quality level, for this session only
		set_.quality = int(set_.quality) - 1
		apply_quality()
	elif ms < 15.5 and res_scale < top:
		res_scale = minf(top, res_scale + 0.05)
		get_viewport().scaling_3d_scale = res_scale
