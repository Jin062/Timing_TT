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
	if a.has("shots"): shots()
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
	main.bot = true; main.set_.replay = true
	for g in 3:
		main.set_.level = g; set_meta("sd", 0.05); main.start_match()
		var tot := 0; var why := {}; var ral := []
		var cb := func(_w, n, y): why[y] = why.get(y, 0) + 1; ral.append(n)
		main.rally.point.connect(cb)
		until(func(): return main.mode == "result", 900.0); main.rally.point.disconnect(cb)
		print("level ", g, " score ", main.rally.score, " why ", why, " rallies ", ral, " stats ", main.rally.stats)
	get_tree().quit()
