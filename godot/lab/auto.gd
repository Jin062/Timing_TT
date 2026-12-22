extends Node
# developer tool: "-- shots" takes pictures of each stage, "-- play" lets a bot play a whole match quickly and prints the result
var main
var gaps = null        # how far the ball was from the racket at each stroke
var due := {}
func pic(n: String) -> void:
	for i in 2: await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_jpg("/tmp/ath/g_%s.jpg" % n, 0.9)
func _ready() -> void:
	var a := OS.get_cmdline_user_args()
	for x in a:
		if x.begins_with("q="): main.set_.quality = int(x.substr(2)); main.apply_quality()
	if a.has("perf"): perf()
	elif a.has("close"): close()
	elif a.has("cost"): cost()
	elif a.has("look"): look()
	elif a.has("shots"): shots()
	elif a.has("story"): story()
	elif a.has("strip"): strip()
	elif a.has("hold"): hold()
	elif a.has("listen"): listen()
	elif a.has("tour"): tour(a)
	elif a.has("places"): places()
	elif a.has("locker"): locker()
	elif a.has("play"): play(a)
func adv(secs: float) -> void:   # run the game logic without drawing every frame
	main.set_process(false)
	var n := int(secs * 60)
	for i in n:
		bot()
		var was := [main.rally.pl[0].racket_centre(), main.rally.pl[1].racket_centre()] if gaps != null else []
		main._process(1.0 / 60)
		if gaps != null and not due.is_empty():
			var c: Vector3 = due.p; var k: int = due.k
			gaps.append([c.distance_to(Geometry3D.get_closest_point_to_segment(c, was[k], main.rally.pl[k].racket_centre())), due.n, k]); due = {}
func bot() -> void:
	var r = main.rally
	if main.mode != "play" or not r.human[0]: return
	if r.state == "wait" and r.server == 0 and r.clk - r.t_state > 0.6: r.press(0, ["drive", "cut"].pick_random())
	elif r.state == "toss" and r.server == 0 and r.clk >= r.t_hit - 0.03: r.press(0, "drive")
	elif r.state == "rally" and r.to_side == 0 and not r.pressed and r.t_hit > 0 and r.clk >= r.t_hit + get_meta("e", 0.0):
		r.aim = [-1, 0, 1].pick_random(); r.depth = [0, 1].pick_random()
		r.press(0, "power" if r.chance else "cut" if r.top_in() < -0.35 and randf() < 0.5 else "drive")
		set_meta("e", randfn(0.0, get_meta("sd", 0.05)))
func until(f: Callable, lim := 20.0) -> void:
	var t := 0.0
	while not f.call() and t < lim: adv(1.0 / 60); t += 1.0 / 60
func shots() -> void:
	main.bot = true; adv(1.0); await pic("menu")
	main.start_match(); adv(1.0); await pic("intro1"); adv(1.2); await pic("intro2"); adv(1.3); await pic("intro3"); adv(1.2)
	adv(0.5); await pic("serve")
	var r = main.rally
	until(func(): return r.state == "rally" and r.to_side == 0 and r.count >= 3 and r.t_hit - r.clk < 0.22 and r.t_hit > 0); await pic("wind")
	until(func(): return r.to_side == 1 and r.clk - r.f_t0 > 0.02 and r.count >= 3); await pic("hit")
	adv(0.12); await pic("follow")
	until(func(): return r.state == "dead"); main.after_point.close = true; main.after_point.replay = true; adv(1.0); await pic("close")
	until(func(): return main.mode == "replay"); adv(1.3); await pic("replay")
	r.score = [11, 5]; main.finish(0); adv(1.2); await pic("result")
	get_tree().quit()
func play(a: PackedStringArray) -> void:
	main.bot = true; main.set_.replay = false
	var g := 1; var sd := 0.05; var n := 6
	for x in a:
		if x.begins_with("l="): g = int(x.substr(2))
		if x.begins_with("sd="): sd = float(x.substr(3))
		if x == "dbg": set_meta("dbg", 1)
		if x.begins_with("n="): n = int(x.substr(2))
	var ge: Array = {0: [0, 0, 0], 1: [6, 2, 4], 2: [9, 11, 12], 3: [13, 17, 16]}[Gear.tier(g - 10) if g >= 10 else 1]
	for x in a:
		if x.begins_with("gear="): ge = Array(x.substr(5).split(",")).map(func(v): return int(v))
	main.set_.blade = ge[0]; main.set_.fh = ge[1]; main.set_.bh = ge[2]; main.wear()
	set_meta("sd", sd); main.set_.level = mini(g, 2); main.set_.points = 11; main.stage = g - 10 if g >= 10 else -1
	gaps = []; if a.has("half"): main.set_.quality = 0; main.apply_quality()
	main.rally.hit.connect(func(k, i): var w = main.rally.pl[k].brain.swing; due = {"p": i.p, "k": k, "n": ("you " if k == 0 else "cpu ") + (w.stroke + " " + w.kind) if w != null else "none"}; if a.has("why"): var b = main.rally.pl[k].brain; print("why ", due.n, " tc %.3f late %.3f" % [w.tc, main.rally.clk - w.t0 - w.tc], " c-now ", (w.c.v - i.p).snapped(Vector3.ONE * .01), " feet from place ", (b.standFor(w.c, w.stroke).v - b.pos.v).snapped(Vector3.ONE * .01), " bat ", (main.rally.pl[k].racket_centre() - i.p).snapped(Vector3.ONE * .01), " reach ", snappedf(main.rally.reach_v, .1), " pw ", w.power, " moving ", b.move != null))
	var why := {}; var ral := []; var wins := 0; var pts := [0, 0]
	main.rally.point.connect(func(w, k, y): why[str(w) + y] = why.get(str(w) + y, 0) + 1; ral.append(k); if k == 1 and has_meta("dbg"): var r = main.rally; print("ACE ", w, y, " srv ", r.server, " kind ", r.serve_kind, " v ", r.flight.vel[0], " th ", r.t_hit - r.f_t0, " hit ", r.hit_pos, " at ", r.pl[r.server].position, " lp ", r.pl[r.server].goal, " pressed ", r.pressed, " ev ", r.flight.events.slice(0, 4).map(func(e): return str(e.type, e.p.snapped(Vector3.ONE * .01)))))
	for i in n:
		main.start_match()
		until(func(): return main.mode == "result", 900.0)
		if main.stage >= 0: main.stage = g - 10
		wins += int(main.rally.score[0] > main.rally.score[1]); pts[0] += main.rally.score[0]; pts[1] += main.rally.score[1]
	ral.sort()
	var by := {}
	for x in gaps: by[x[1]] = by.get(x[1], []) + [x[0]]
	for k in by: var q: Array = by[k]; q.sort(); print("gap %-16s n %3d median %.3f p90 %.3f max %.3f" % [k, q.size(), q[q.size() / 2], q[int(q.size() * .9)], q[-1]])
	print("level ", g, " sd ", sd, " wins ", wins, "/", n, " pts ", pts, " rally median ", ral[ral.size() / 2], " p90 ", ral[int(ral.size() * .9)], " max ", ral[-1], " aces ", ral.count(1), " ", why)
	get_tree().quit()
func look() -> void:           # one match view, then the same with pieces switched off
	main.bot = true; main.start_match(); adv(0.1); main.begin_play()
	var r = main.rally
	until(func(): return r.state == "rally" and r.to_side == 0 and r.count >= 1 and r.t_hit - r.clk < 0.2 and r.t_hit > 0)
	main.hud.big = {}
	await pic("a")
	main.venue.sun.shadow_enabled = false; await pic("b"); main.venue.sun.shadow_enabled = true
	for m in main.venue.floor_mats: m.set_shader_parameter("mirror_on", 0.0)
	await pic("c")
	get_tree().quit()
func perf() -> void:           # frame cost of each quality level in the match view
	for x in OS.get_cmdline_user_args():
		if x.begins_with("at="): main.set_.place = x.substr(3)
	main.bot = true; main.stage = -1; main.start_match(); adv(0.1); main.begin_play(); adv(1.0)
	for q in [0, 1, 2]:
		main.set_.quality = q; main.apply_quality()
		for i in 6: await RenderingServer.frame_post_draw
		var t := Time.get_ticks_usec()
		for i in 25: await RenderingServer.frame_post_draw
		var ms := (Time.get_ticks_usec() - t) / 25000.0
		var u := Time.get_ticks_usec()
		adv(1.0)
		print("quality ", q, " frame ms ", snappedf(ms, 0.1), " tris ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), " draws ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " video MB ", int(RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED) / 1048576.0), " logic ms per frame ", snappedf((Time.get_ticks_usec() - u) / 60000.0, 0.01))
	get_tree().quit()
func story() -> void:          # the story screens and two opponents
	main.bot = true; main.hud.ko = true; main.set_.story = 5; adv(0.6)
	main.show_story(); await pic("st1"); main.show_stage(1); await pic("st2"); main.show_settings("menu"); await pic("st3")
	for i in [1, 15]:
		main.stage = i; main.start_match(); adv(3.6); await pic("st4_%d" % i); main.begin_play()
		var r = main.rally
		until(func(): return r.state == "rally" and r.count >= 2 and r.to_side == 0 and r.t_hit - r.clk < 0.25 and r.t_hit > 0); main.hud.big = {}; await pic("st5_%d" % i)
	main.rally.score = [11, 4]; main.finish(0); adv(1.0); await pic("st6")
	get_tree().quit()
func strip() -> void:          # frame-by-frame look at one stroke of the far player and one serve
	main.bot = true; main.start_match(); adv(0.1); main.begin_play()
	var r = main.rally
	var cam := Camera3D.new(); main.add_child(cam); cam.fov = 30
	main.hud.visible = false
	var n := 0
	for what in ["serve", "stroke"]:
		if what == "serve": until(func(): return r.state == "toss" and r.server == 1, 60.0)
		else: until(func(): return r.state == "rally" and r.to_side == 1 and r.count >= 3 and r.t_hit > 0, 60.0)
		for i in 6:
			var side := 1
			var at: float = r.t_hit + [-0.30, -0.12, -0.03, 0.06, 0.16, 0.34][i]
			until(func(): return r.clk >= at, 2.0)
			var p: Vector3 = r.pl[side].position
			r.pl[0].visible = false; cam.position = p + Vector3(-2.7, 1.35, 2.5); cam.look_at(p + Vector3(0.0, 0.92, 0.1)); cam.make_current()
			await pic("m%02d" % n); n += 1
	get_tree().quit()
func hold() -> void:           # holding a key through the ball's flight and letting go in time must give a power stroke
	main.bot = true; main.start_match(); adv(0.1); main.begin_play(); main.set_.replay = false
	var r = main.rally; var seen := {}
	r.hit.connect(func(s, i): if s == 0 and not i.get("serve", false): seen[i.kind] = seen.get(i.kind, 0) + 1)
	main.set_process(false)
	for i in 60 * 60:
		if r.state == "wait" and r.server == 0 and r.clk - r.t_state > 0.6: main.act("knuckle")
		elif r.state == "rally" and r.to_side == 0 and not r.pressed and r.t_hit > 0:
			if r.charge.is_empty() and r.clk < r.t_hit - 0.4: main.act("drive")
			elif r.clk >= r.t_hit: main.let_go("drive")
		main._process(1.0 / 60)
		if main.mode == "result": break
	print("held strokes ", seen, " score ", r.score)
	get_tree().quit()
func listen() -> void:         # records what the speakers would get: 6 s of the menu, then 16 s of a match, in real time
	main.bot = true
	var rec := AudioEffectRecord.new(); AudioServer.add_bus_effect(0, rec)
	for part in [["menu", 6.0], ["match", 16.0]]:
		if part[0] == "match": main.start_match(); main.begin_play()
		rec.set_recording_active(true)
		var t0 := Time.get_ticks_msec()
		while Time.get_ticks_msec() - t0 < part[1] * 1000.0:
			await get_tree().process_frame
			bot()
		rec.set_recording_active(false)
		rec.get_recording().save_to_wav("/tmp/ath/au_%s.wav" % part[0])
	print("listened, score ", main.rally.score)
	get_tree().quit()
func tour(a: PackedStringArray) -> void:      # every story opponent in their venue: a portrait and a rally view; "tour from to"
	main.bot = true; main.hud.ko = true; main.set_.replay = false
	var i0 := int(a[1]); var i1 := int(a[2])
	for i in range(i0, i1):
		main.stage = i; main.start_match(); adv(3.7); await pic("t%d_a" % i); main.begin_play()
		var r = main.rally
		until(func(): return r.state == "rally" and r.count >= 2 and r.to_side == 1 and r.t_hit - r.clk < 0.05 and r.t_hit > 0); main.hud.big = {}; await pic("t%d_b" % i)
	get_tree().quit()
func places() -> void:
	main.bot = true; main.hud.ko = true
	for p in Venue.PLACES:
		main.set_.place = p; main.stage = -1; main.start_match(); adv(0.8); main.hud.big = {}; await pic("p_%s_a" % p); main.begin_play()
		var r = main.rally
		until(func(): return r.state == "rally" and r.count >= 1 and r.to_side == 0 and r.t_hit - r.clk < 0.2 and r.t_hit > 0); main.hud.big = {}; await pic("p_%s_b" % p)
	get_tree().quit()
func locker() -> void:
	main.bot = true; main.hud.ko = true; main.set_.story = 9
	main.show_menu(); adv(0.5); await pic("k0"); main.show_free(); adv(0.3); await pic("k1")
	main.set_.kit = "storm"; main.wear(); main.show_kits(); adv(1.2); await pic("k2"); adv(4.5); await pic("k3")
	main.set_.blade = 9; main.set_.fh = 11; main.set_.bh = 6; main.wear(); main.show_gear("fh"); adv(1.5); await pic("k4"); main.show_gear("blade"); adv(0.5); await pic("k5")
	main.to_menu(); adv(1.0); await pic("k6")
	get_tree().quit()
func close() -> void:          # faces and stands from near by
	main.bot = true; main.start_match(); adv(0.1); main.begin_play(); main.hud.visible = false
	adv(1.0)
	var cam := Camera3D.new(); main.add_child(cam); cam.current = true
	for i in 2:
		var a = main.rally.pl[i]; var h: Vector3 = a.body.global_transform * a.P[a.id["head"]]
		var f: Vector3 = Vector3(0, 0, -1.0 if i == 0 else 1.0)
		cam.fov = 22
		for v in [["f", 0.15], ["s", 0.9]]:
			cam.position = h + Vector3(0, 0.05, 0) + (f.rotated(Vector3.UP, v[1])) * 1.25; cam.look_at(h + Vector3(0, 0.05, 0)); cam.make_current(); await pic("c%d%s" % [i, v[0]])
	cam.fov = 30; main.venue.excite = 0.15; main.venue.excite_to = 0.15
	cam.position = Vector3(1.0, 2.4, 0); cam.look_at(Vector3(-8, 2.4, -1.5)); cam.make_current(); await pic("crowd0")
	main.venue.thrill(1.0); adv(0.6); cam.make_current(); await pic("crowd1")
	cam.fov = 40; cam.position = Vector3(-3.4, 1.5, 4.4); cam.look_at(Vector3(0.6, 1.0, -0.8)); cam.make_current(); await pic("tv")
	get_tree().quit()
func cost() -> void:           # what each part of the picture costs in the match view, measured by switching it off
	main.bot = true; main.stage = -1; main.start_match(); adv(0.1); main.begin_play(); adv(1.0)
	var v = main.venue
	var q := 0
	for x in OS.get_cmdline_user_args(): if x.begins_with("at_q="): q = int(x.substr(5))
	main.set_.quality = q; main.apply_quality()
	var ms := func() -> float:
		for i in 4: await RenderingServer.frame_post_draw
		var t := Time.get_ticks_usec()
		for i in 20: await RenderingServer.frame_post_draw
		return (Time.get_ticks_usec() - t) / 20000.0
	print("cost all ", await ms.call())
	v.env.tonemap_mode = Environment.TONE_MAPPER_FILMIC; print("cost filmic ", await ms.call()); v.env.tonemap_mode = Environment.TONE_MAPPER_AGX
	var on := []
	for c in v.crowd: if c.visible: on.append(c); c.visible = false
	print("cost no crowd ", await ms.call())
	for c in on: c.visible = true
	for c in v.set_.get_children(): if c is MultiMeshInstance3D and not v.crowd.has(c) and c != v.flashes: c.visible = false
	print("cost no seats ", await ms.call())
	for b in main.rally.pl: b.visible = false
	print("cost no seats or players ", await ms.call())
	get_tree().quit()
