class_name Venue
extends Node3D
## The championship hall: baked meshes, the crowd, the boards, and the mirror under the players' feet.

var mirror: SubViewport
var mirror_cam: Camera3D
var floor_mats: Array[ShaderMaterial] = []
var crowd: Array[MultiMeshInstance3D] = []
var beams: Array[Node3D] = []
var flashes: MultiMeshInstance3D
var sun: DirectionalLight3D
var env: Environment
var board: SubViewport
var board_l: Label
var board_r: Label
var board_t: Label
var excite := 0.0
var excite_to := 0.0
var quality := 2


func _ready() -> void:
	var we := WorldEnvironment.new()
	env = Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color(0.008, 0.01, 0.018)
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.62, 0.70, 0.95)
	env.ambient_light_energy = 0.62
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_white = 1.6
	env.glow_enabled = true
	env.glow_intensity = 0.55
	env.glow_bloom = 0.04
	env.glow_hdr_threshold = 0.92
	env.adjustment_enabled = true
	env.adjustment_contrast = 1.06
	env.adjustment_saturation = 1.04
	we.environment = env
	add_child(we)
	sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-64, 24, 0)
	sun.light_color = Color(1.0, 0.955, 0.89)
	sun.light_energy = 1.05
	sun.shadow_enabled = true
	sun.shadow_blur = 1.6
	sun.shadow_bias = 0.03
	sun.shadow_normal_bias = 1.0
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = 16.0
	add_child(sun)
	build_hall()
	build_crowd()
	build_boards()
	build_beams()
	build_mirror()


func build_hall() -> void:
	var hall: Node3D = load("res://art/arena/arena.glb").instantiate()
	add_child(hall)
	for mi: MeshInstance3D in hall.find_children("*", "MeshInstance3D", true, false):
		var n := String(mi.name).to_lower()
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if n == "lamps":
			var lm := StandardMaterial3D.new()
			lm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
			lm.albedo_color = Color(1.0, 0.97, 0.92)
			mi.material_override = lm
			continue
		var m := ShaderMaterial.new()
		m.shader = load("res://shaders/floor.gdshader" if n in ["floor", "mat"] else "res://shaders/baked.gdshader")
		m.set_shader_parameter("baked", load("res://art/arena/arena_%s.png" % n))
		if n in ["floor", "mat"]:
			m.set_shader_parameter("gloss", 0.85 if n == "floor" else 0.30)
			m.set_shader_parameter("gain", 1.6 if n == "floor" else 0.50)
			m.set_shader_parameter("rich", 0.0 if n == "floor" else 1.0)
			floor_mats.append(m)
		elif n == "props":
			m.set_shader_parameter("gain", 0.62)
		elif n != "walls":
			m.set_shader_parameter("shade", 0.0)
			m.set_shader_parameter("gain", 1.15)
		mi.material_override = m


func build_crowd() -> void:
	var seats: Array = JSON.parse_string(FileAccess.get_file_as_string("res://art/arena/seats.json"))
	var lib: Node3D = load("res://art/gear/fans.glb").instantiate()
	var rng := RandomNumberGenerator.new()
	rng.seed = 11
	var xf: Array[Transform3D] = []
	var taken: Array[Transform3D] = []
	for s in seats:
		var yaw: float = (-s[4] * PI / 2.0) if s[3] == 0 else (0.0 if s[4] > 0 else PI)
		var t := Transform3D(Basis(Vector3.UP, yaw), Vector3(s[0], s[1], s[2]))
		xf.append(t)
		if rng.randf() < 0.88:
			taken.append(Transform3D(Basis(Vector3.UP, yaw + rng.randf_range(-0.2, 0.2)) * Basis.from_scale(Vector3.ONE * rng.randf_range(0.92, 1.05)), t.origin + t.basis.z * 0.02))
	var seat_mm := MultiMesh.new()
	seat_mm.transform_format = MultiMesh.TRANSFORM_3D
	seat_mm.mesh = (lib.find_child("Seat", true, false) as MeshInstance3D).mesh
	seat_mm.instance_count = xf.size()
	for i in xf.size():
		seat_mm.set_instance_transform(i, xf[i])
	var si := MultiMeshInstance3D.new()
	si.multimesh = seat_mm
	si.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(si)
	var custom: Array[Color] = []
	for t in taken:
		custom.append(Color(rng.randf(), rng.randf_range(0.12, 0.95), rng.randf(), rng.randf()))
	var names := ["FanSit", "FanUp", "FanClap"]
	for lod in ["", "Lo"]:
		for p in 3:
			var mm := MultiMesh.new()
			mm.transform_format = MultiMesh.TRANSFORM_3D
			mm.use_colors = true             # without it the Compatibility renderer blacks out the vertex colours
			mm.use_custom_data = true
			mm.mesh = (lib.find_child(names[p] + lod, true, false) as MeshInstance3D).mesh
			mm.instance_count = taken.size()
			for i in taken.size():
				mm.set_instance_transform(i, taken[i])
				mm.set_instance_color(i, Color.WHITE)
				mm.set_instance_custom_data(i, custom[i])
			var mi := MultiMeshInstance3D.new()
			mi.multimesh = mm
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			var m := ShaderMaterial.new()
			m.shader = load("res://shaders/crowd.gdshader")
			m.set_shader_parameter("pose", p)
			mi.material_override = m
			mi.set_meta("lo", lod == "Lo")
			add_child(mi)
			crowd.append(mi)
	# camera flashes in the stands after a big point
	var fm := MultiMesh.new()
	fm.transform_format = MultiMesh.TRANSFORM_3D
	fm.use_custom_data = true
	var q := QuadMesh.new()
	q.size = Vector2(0.7, 0.7)
	fm.mesh = q
	fm.instance_count = 60
	for i in 60:
		var t: Transform3D = taken[rng.randi() % taken.size()]
		fm.set_instance_transform(i, Transform3D(Basis.IDENTITY, t.origin + Vector3(0, 1.25, 0) + t.basis.z * 0.3))
		fm.set_instance_custom_data(i, Color(rng.randf(), rng.randf(), 0, 0))
	flashes = MultiMeshInstance3D.new()
	flashes.multimesh = fm
	flashes.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	var sh := Shader.new()
	sh.code = "shader_type spatial; render_mode unshaded, blend_add, depth_draw_never, cull_disabled; uniform sampler2D soft; global uniform float excite; varying float k;
void vertex(){ float t=TIME*0.9+INSTANCE_CUSTOM.x*7.0; float c=floor(t); float on=step(0.55,fract(sin((c+INSTANCE_CUSTOM.y*91.0)*12.98)*4375.5)); k=on*exp(-fract(t)*22.0)*smoothstep(0.45,0.8,excite);
 MODELVIEW_MATRIX=VIEW_MATRIX*mat4(vec4(INV_VIEW_MATRIX[0].xyz,0.0),vec4(INV_VIEW_MATRIX[1].xyz,0.0),vec4(INV_VIEW_MATRIX[2].xyz,0.0),MODEL_MATRIX[3]); if(k<0.02) VERTEX=vec3(0.0); }
void fragment(){ float a=texture(soft,UV).a; ALBEDO=vec3(0.8,0.9,1.0)*a*a*k*2.0; }"
	var fmat := ShaderMaterial.new()
	fmat.shader = sh
	fmat.set_shader_parameter("soft", load("res://art/gear/soft.png"))
	flashes.material_override = fmat
	add_child(flashes)
	lib.free()


func led(size: Vector2, xf: Transform3D, back: Color, ink: Color, speed: float, length: float, power := 1.0) -> void:
	var q := QuadMesh.new()
	q.size = size
	var mi := MeshInstance3D.new()
	mi.mesh = q
	mi.transform = xf
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mi.layers = 1 | 4
	var m := ShaderMaterial.new()
	m.shader = load("res://shaders/led.gdshader")
	m.set_shader_parameter("strip", load("res://art/arena/led.png"))
	m.set_shader_parameter("size", size.x)
	m.set_shader_parameter("len", length)
	m.set_shader_parameter("back", back)
	m.set_shader_parameter("ink", ink)
	m.set_shader_parameter("speed", speed)
	m.set_shader_parameter("power", power)
	mi.material_override = m
	add_child(mi)


func build_boards() -> void:
	var navy := Color(0.02, 0.06, 0.30)
	var pale := Color(0.72, 0.88, 1.0)
	for s in [-1, 1]:
		# courtside boards on the barriers, then a ribbon along the stands
		led(Vector2(14.4, 0.56), Transform3D(Basis(Vector3.UP, -s * PI / 2), Vector3(s * 3.85, 0.40, 0)), navy, pale, 0.0, 7.2, 0.55)
		led(Vector2(6.2, 0.56), Transform3D(Basis(Vector3.UP, 0.0 if s < 0 else PI), Vector3(0, 0.40, s * 7.45)), navy, pale, 0.0, 6.2, 0.55)
		led(Vector2(19.0, 0.44), Transform3D(Basis(Vector3.UP, -s * PI / 2), Vector3(s * 5.86, 1.08, 0)), Color(0.03, 0.10, 0.42), Color(1, 1, 1), 0.5 * s, 7.0, 0.8)
	led(Vector2(11.2, 0.44), Transform3D(Basis.IDENTITY, Vector3(0, 1.08, -10.24)), Color(0.03, 0.10, 0.42), Color(1, 1, 1), 0.5, 7.0, 0.8)
	led(Vector2(11.2, 0.44), Transform3D(Basis(Vector3.UP, PI), Vector3(0, 1.08, 11.24)), Color(0.03, 0.10, 0.42), Color(1, 1, 1), 0.5, 7.0, 0.8)
	# the cube over the table shows the live score
	board = SubViewport.new()
	board.size = Vector2i(512, 256)
	board.render_target_update_mode = SubViewport.UPDATE_ONCE
	board.disable_3d = true
	add_child(board)
	var bg := ColorRect.new()
	bg.color = Color(0.01, 0.025, 0.10)
	bg.size = Vector2(512, 256)
	board.add_child(bg)
	board_t = mk_label("TIMING TT", 34, Rect2(0, 8, 512, 50), Color(0.55, 0.8, 1))
	board_l = mk_label("0", 170, Rect2(0, 40, 250, 216), Color(0.45, 0.85, 1))
	board_r = mk_label("0", 170, Rect2(262, 40, 250, 216), Color(1, 0.5, 0.42))
	for k in 4:
		var q := QuadMesh.new()
		q.size = Vector2(3.4, 1.62)
		var mi := MeshInstance3D.new()
		mi.mesh = q
		mi.transform = Transform3D(Basis(Vector3.UP, k * PI / 2), Basis(Vector3.UP, k * PI / 2) * Vector3(0, 8.75, 1.77))
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		var m := StandardMaterial3D.new()
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.albedo_texture = board.get_texture()
		mi.material_override = m
		add_child(mi)


func mk_label(t: String, size: int, r: Rect2, c: Color) -> Label:
	var l := Label.new()
	l.text = t
	l.position = r.position
	l.size = r.size
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.add_theme_font_override("font", load("res://art/fonts/Pretendard-Black.otf"))
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", c)
	board.add_child(l)
	return l


func show_score(a: int, b: int, title: String) -> void:
	board_l.text = str(a)
	board_r.text = str(b)
	board_t.text = title
	board.render_target_update_mode = SubViewport.UPDATE_ONCE


func build_beams() -> void:
	var lamps: Array = JSON.parse_string(FileAccess.get_file_as_string("res://art/arena/lamps.json"))
	for i in range(0, 14, 2):
		for k in 2:
			var p: Array = lamps[i + k]
			var c := CylinderMesh.new()
			c.top_radius = 0.24
			c.bottom_radius = 1.5
			c.height = 7.0
			c.radial_segments = 20
			c.rings = 1
			c.cap_top = false
			c.cap_bottom = false
			var mi := MeshInstance3D.new()
			mi.mesh = c
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			var m := ShaderMaterial.new()
			m.shader = load("res://shaders/beam.gdshader")
			mi.material_override = m
			var from := Vector3(p[0], p[1], p[2])
			var dir := (Vector3(p[0] * 0.28, 0, p[2] * 0.72) - from).normalized()
			var y := -dir
			var x := y.cross(Vector3.BACK).normalized()
			mi.transform = Transform3D(Basis(x, y, x.cross(y)), from + dir * 3.5)
			add_child(mi)
			beams.append(mi)


func build_mirror() -> void:
	mirror = SubViewport.new()
	mirror.transparent_bg = true
	mirror.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	mirror.size = Vector2i(640, 360)
	mirror.msaa_3d = Viewport.MSAA_DISABLED
	add_child(mirror)
	mirror_cam = Camera3D.new()
	mirror_cam.cull_mask = 4
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color(0, 0, 0, 0)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.62, 0.70, 0.95)
	e.ambient_light_energy = 0.8
	mirror_cam.environment = e
	mirror.add_child(mirror_cam)
	for m in floor_mats:
		m.set_shader_parameter("mirror", mirror.get_texture())


func set_quality(q: int) -> void:
	quality = q
	for c in crowd:
		c.visible = c.get_meta("lo") == (q < 2)
		c.multimesh.visible_instance_count = -1 if q > 0 else int(c.multimesh.instance_count * 0.6)
	for b in beams:
		b.visible = q > 0
	flashes.visible = q > 0
	env.glow_enabled = q > 0
	env.adjustment_enabled = q > 0
	sun.shadow_enabled = q > 0
	RenderingServer.directional_shadow_atlas_set_size(2048 if q == 2 else 1024, true)
	mirror.render_target_update_mode = SubViewport.UPDATE_ALWAYS if q == 2 else SubViewport.UPDATE_DISABLED
	for m in floor_mats:
		m.set_shader_parameter("mirror_on", 1.0 if q == 2 else 0.0)


func thrill(k: float) -> void:
	excite_to = maxf(excite_to, k)


func _process(dt: float) -> void:
	excite = lerpf(excite, excite_to, 1.0 - exp(-dt * (7.0 if excite_to > excite else 1.3)))
	excite_to = maxf(0.0, excite_to - dt * 0.42)
	RenderingServer.global_shader_parameter_set("excite", excite)
	if quality == 2:
		var cam := get_viewport().get_camera_3d()
		if cam:
			var s := get_viewport().get_visible_rect().size
			var want := Vector2i(int(s.x * 0.5), int(s.y * 0.5))
			if mirror.size != want:
				mirror.size = want
			var t := cam.global_transform
			var f := func(v: Vector3) -> Vector3: return Vector3(v.x, -v.y, v.z)
			mirror_cam.global_transform = Transform3D(Basis(f.call(t.basis.x), -f.call(t.basis.y), f.call(t.basis.z)), f.call(t.origin))
			mirror_cam.fov = cam.fov
			mirror_cam.near = 0.3
			mirror_cam.far = 30.0
