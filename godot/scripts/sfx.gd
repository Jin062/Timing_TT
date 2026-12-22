class_name Sfx
extends Node
## Every sound is synthesised at start-up, so there is nothing to license and almost nothing to download.

const RATE := 22050
var bank := {}
var pool: Array[AudioStreamPlayer] = []
var crowd: AudioStreamPlayer
var roar: AudioStreamPlayer
var volume := 0.8
var next := 0


func _ready() -> void:
	bank["racket"] = make(0.09, func(t, _n): return (sin(t * 6283.0 * 1.18) * 0.5 + sin(t * 6283.0 * 2.31) * 0.28) * exp(-t * 75.0) + randf_range(-1, 1) * 0.5 * exp(-t * 420.0))
	bank["hard"] = make(0.14, func(t, _n): return (sin(t * 6283.0 * 0.82) * 0.65 + sin(t * 6283.0 * 1.72) * 0.35) * exp(-t * 48.0) + randf_range(-1, 1) * 0.8 * exp(-t * 260.0))
	bank["brush"] = make(0.10, func(t, _n): return randf_range(-1, 1) * 0.30 * exp(-t * 60.0) * smoothstep(0.0, 0.006, t) + sin(t * 6283.0 * 0.95) * 0.35 * exp(-t * 70.0))
	bank["table"] = make(0.08, func(t, _n): return (sin(t * 6283.0 * 1.52) * 0.6 + sin(t * 6283.0 * 3.35) * 0.2) * exp(-t * 95.0) + randf_range(-1, 1) * 0.25 * exp(-t * 600.0))
	bank["net"] = make(0.16, func(t, _n): return randf_range(-1, 1) * 0.35 * exp(-t * 32.0) + sin(t * 6283.0 * 0.16) * 0.4 * exp(-t * 40.0))
	bank["floor"] = make(0.08, func(t, _n): return (sin(t * 6283.0 * 0.78) * 0.45 + sin(t * 6283.0 * 1.9) * 0.15) * exp(-t * 80.0))
	bank["step"] = make(0.09, func(t, _n): return sin(t * 6283.0 * (1.35 + 0.5 * sin(t * 300.0))) * 0.10 * exp(-t * 42.0) + randf_range(-1, 1) * 0.10 * exp(-t * 90.0))
	bank["ui"] = make(0.05, func(t, _n): return sin(t * 6283.0 * 0.62) * 0.3 * exp(-t * 90.0))
	bank["whoosh"] = make(0.22, func(t, _n): return randf_range(-1, 1) * 0.16 * sin(clampf(t / 0.22, 0, 1) * PI))
	for i in 14:
		var p := AudioStreamPlayer.new()
		add_child(p)
		pool.append(p)
	crowd = AudioStreamPlayer.new()
	crowd.stream = murmur(3.0, 0.10, 520.0, 0.0)
	add_child(crowd)
	roar = AudioStreamPlayer.new()
	roar.stream = murmur(2.6, 0.42, 1100.0, 1.0)
	add_child(roar)


func make(secs: float, f: Callable) -> AudioStreamWAV:
	var n := int(secs * RATE)
	var b := PackedByteArray()
	b.resize(n * 2)
	for i in n:
		b.encode_s16(i * 2, int(clampf(f.call(float(i) / RATE, i), -1, 1) * 32000))
	var w := AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS
	w.mix_rate = RATE
	w.data = b
	return w


func murmur(secs: float, amp: float, cut: float, cheer: float) -> AudioStreamWAV:
	var n := int(secs * RATE)
	var d := PackedFloat32Array()
	d.resize(n)
	var lp := 0.0
	var lp2 := 0.0
	var k := 1.0 - exp(-TAU * cut / RATE)
	for i in n:
		var t := float(i) / RATE
		lp += (randf_range(-1, 1) - lp) * k
		lp2 += (lp - lp2) * k
		var v := lp2 * 5.0 * (0.8 + 0.2 * sin(t * 3.1) * sin(t * 7.3))
		if cheer > 0.0:
			var env := smoothstep(0.0, 0.18, t) * (1.0 - smoothstep(0.9, secs, t))
			var clap := randf_range(-1, 1) * (1.0 if randf() < 0.012 else 0.0) * 1.6
			v = (v + clap) * env
		d[i] = v * amp
	if cheer <= 0.0:          # cross-fade the ends so that the loop has no seam
		var m := int(0.3 * RATE)
		for i in m:
			var q := float(i) / m
			d[i] = d[i] * q + d[n - m + i] * (1.0 - q)
		n -= m
	var b := PackedByteArray()
	b.resize(n * 2)
	for i in n:
		b.encode_s16(i * 2, int(clampf(d[i], -1, 1) * 32000))
	var w := AudioStreamWAV.new()
	w.format = AudioStreamWAV.FORMAT_16_BITS
	w.mix_rate = RATE
	w.data = b
	if cheer <= 0.0:
		w.loop_mode = AudioStreamWAV.LOOP_FORWARD
		w.loop_end = n
	return w


func play(n: String, vol := 1.0, pitch := 1.0) -> void:
	if volume <= 0.01:
		return
	var p := pool[next]
	next = (next + 1) % pool.size()
	p.stream = bank[n]
	p.volume_db = linear_to_db(maxf(0.001, vol * volume))
	p.pitch_scale = pitch * randf_range(0.97, 1.03)
	p.play()


func ambience(on: bool) -> void:
	crowd.volume_db = linear_to_db(maxf(0.001, 0.55 * volume))
	if on and volume > 0.01:
		if not crowd.playing:
			crowd.play()
	else:
		crowd.stop()


func cheer(k: float) -> void:
	if volume > 0.01:
		roar.volume_db = linear_to_db(maxf(0.001, k * volume))
		roar.pitch_scale = randf_range(0.94, 1.06)
		roar.play()
