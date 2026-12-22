extends Node
# developer tool: "-- shots" takes pictures of each stage, "-- play" lets a bot play a whole match quickly and prints the result
var main
func pic(n: String) -> void:
	for i in 2: await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_jpg("/tmp/ath/g_%s.jpg" % n, 0.9)
func _ready() -> void:
	var a := OS.get_cmdline_user_args()
	for x in a:
		if x.begins_with("q="): main.set_.quality = int(x.substr(2)); main.apply_quality()
	if a.has("perf"): perf()
	elif a.has("look"): look()
	elif a.has("shots"): shots()
	elif a.has("play"): play(a)
func adv(secs: float) -> void:   # run the game logic without drawing every frame
	main.set_process(false)
	var n := int(secs * 60)
	for i in n: bot(); main._process(1.0 / 60)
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
	set_meta("sd", sd); main.set_.level = g; main.set_.points = 11
	var why := {}; var ral := []; var wins := 0; var pts := [0, 0]
	main.rally.point.connect(func(w, k, y): why[str(w) + y] = why.get(str(w) + y, 0) + 1; ral.append(k); if k == 1 and has_meta("dbg"): var r = main.rally; print("ACE ", w, y, " srv ", r.server, " kind ", r.serve_kind, " v ", r.flight.vel[0], " th ", r.t_hit - r.f_t0, " hit ", r.hit_pos, " pressed ", r.pressed, " ev ", r.flight.events.slice(0, 4).map(func(e): return str(e.type, e.p.snapped(Vector3.ONE * .01)))))
	for i in n:
		main.start_match()
		until(func(): return main.mode == "result", 900.0)
		wins += int(main.rally.score[0] > main.rally.score[1]); pts[0] += main.rally.score[0]; pts[1] += main.rally.score[1]
	ral.sort()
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
	main.bot = true; main.start_match(); adv(0.1); main.begin_play(); adv(1.0)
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
