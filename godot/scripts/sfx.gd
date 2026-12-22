class_name Sfx
extends Node
## The original game's sounds: its own sound engine was recorded take by take (tools/web/record_sound.cjs), so rackets,
## bounces and shoes sound the way they always did. Music is the original lobby music; applause is the original clip.

const SONGS := ["lobby-1", "lobby-2"]
var bank := {}                       # name -> takes
var last := {}
var pool: Array[AudioStreamPlayer] = []
var next := 0
var volume := 0.8
var claps: AudioStreamPlayer
var clap_tw: Tween
var song: AudioStreamPlayer
var song_name := ""
var song_vol := 0.6
var song_tw: Tween


func _ready() -> void:
	for n: String in ["drive_n", "drive_f", "perfect", "power_n", "smash_n", "smash_f", "cut_n", "cut_f", "bounce_n", "bounce_f", "floor", "net", "tape",
			"whiff", "squeak", "stomp", "clutch", "ui_go", "ui_back", "ui_tap", "ui_pad"]:
		bank[n] = []
		for i in 5:
			var p := "res://art/audio/%s_%d.wav" % [n, i]
			if ResourceLoader.exists(p):
				bank[n].append(load(p))
		if bank[n].is_empty():
			push_error("no sound for " + n)
	for i in 16:
		var p := AudioStreamPlayer.new()
		add_child(p)
		pool.append(p)
	claps = AudioStreamPlayer.new()
	claps.stream = load("res://art/audio/applause.mp3")
	add_child(claps)
	song = AudioStreamPlayer.new()
	add_child(song)


func play(n: String, vol := 1.0, pitch := 1.0) -> void:
	var takes: Array = bank[n]
	if volume <= 0.01 or takes.is_empty():
		return
	var i := randi() % takes.size()
	if takes.size() > 1 and i == last.get(n, -1):      # never the same take twice in a row
		i = (i + 1) % takes.size()
	last[n] = i
	var p := pool[next]
	next = (next + 1) % pool.size()
	p.stream = takes[i]
	p.volume_db = linear_to_db(maxf(0.001, vol * volume))
	p.pitch_scale = pitch
	p.play()


func applause(rally: int) -> void:   # longer rallies get longer, fuller applause, then it thins out
	if volume <= 0.01:
		return
	var r := minf(rally, 20.0) / 20.0
	var secs := minf(claps.stream.get_length() - 0.05, 1.3 + 1.5 * r)
	if clap_tw:
		clap_tw.kill()
	claps.volume_db = -40.0
	claps.pitch_scale = randf_range(0.97, 1.03)
	claps.play(randf() * maxf(0.0, claps.stream.get_length() - secs - 0.05))
	var top := linear_to_db(0.34 * (0.8 + 0.4 * r) * volume)
	clap_tw = create_tween()
	clap_tw.tween_property(claps, "volume_db", top, 0.07)
	clap_tw.tween_interval(secs * 0.35)
	clap_tw.tween_property(claps, "volume_db", top - 7.0, secs * 0.35)
	clap_tw.tween_property(claps, "volume_db", -50.0, secs * 0.3)
	clap_tw.tween_callback(claps.stop)


func music(n: String, level := 1.0) -> void:       # "" fades the music out
	if song_tw:
		song_tw.kill()
	song_tw = create_tween()
	if n == "" or song_vol <= 0.01:
		song_tw.tween_property(song, "volume_db", -50.0, 0.7)
		song_tw.tween_callback(song.stop)
		song_name = ""
		return
	if n != song_name or not song.playing:
		var s: AudioStreamMP3 = load("res://art/audio/%s.mp3" % n)
		s.loop = true
		song.stream = s
		song.volume_db = -30.0
		song.play()
		song_name = n
	song_tw.tween_property(song, "volume_db", linear_to_db(maxf(0.001, song_vol * level)), 0.6)
