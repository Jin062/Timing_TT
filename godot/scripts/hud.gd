class_name Hud
extends Control
## Broadcast-style score bug, the timing ring, call-outs and the touch buttons. Drawn in code, so it is sharp on any screen.

var rally: Rally
var cam: Camera3D
var ko := true
var live := false
var names := ["JUN", "KAI"]
var calls := []                  # {side, text, col, t}
var big := {}                    # {text, sub, t, life}
var bump := [0.0, 0.0]
var tag := ""
var touch := false
var hint := ""
var last := {}
var F: Font = load("res://art/fonts/Pretendard-Black.otf")
var B: Font = load("res://art/fonts/Pretendard-Bold.otf")
var M: Font = load("res://art/fonts/Pretendard-Medium.otf")
const BLUE := Color(0.20, 0.72, 1.0)
const RED := Color(1.0, 0.36, 0.32)
const INK := Color(0.96, 0.98, 1.0)
const PANEL := Color(0.02, 0.035, 0.085, 0.86)


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func tr2(k: String, e: String) -> String:
	return k if ko else e


func call_out(side: int, text: String, col: Color) -> void:
	calls.append({"side": side, "text": text, "col": col, "t": 0.0})
	if calls.size() > 4:
		calls.pop_front()


func banner(text: String, sub := "", life := 1.6) -> void:
	big = {"text": text, "sub": sub, "t": 0.0, "life": life}


func _process(dt: float) -> void:
	for c in calls:
		c.t += dt
	calls = calls.filter(func(c): return c.t < 0.9)
	if not big.is_empty():
		big.t += dt
		if big.t > big.life:
			big = {}
	for k in 2:
		bump[k] = maxf(0.0, bump[k] - dt * 2.5)
	queue_redraw()


func slab(r: Rect2, c: Color, skew := 0.0) -> void:
	draw_colored_polygon(PackedVector2Array([r.position + Vector2(skew, 0), Vector2(r.end.x + skew, r.position.y), r.end, Vector2(r.position.x, r.end.y)]), c)


func text(p: Vector2, s: String, size_: int, c: Color, f: Font = B, w := -1.0, al := HORIZONTAL_ALIGNMENT_LEFT) -> void:
	draw_string(f, p, s, al, w, size_, c)


func pads() -> Dictionary:        # touch areas; main.gd asks for the same rectangles
	var u := minf(size.y * 0.17, size.x * 0.17)
	var m := u * 0.18
	var r := size.x - m
	var b := size.y - m
	var d := {"drive": Rect2(r - u * 1.15, b - u * 1.15, u * 1.15, u * 1.15), "cut": Rect2(r - u * 2.25, b - u, u, u),
		"left": Rect2(m, b - u * 1.5, u * 0.95, u * 0.95), "right": Rect2(m + u * 1.95, b - u * 1.5, u * 0.95, u * 0.95),
		"long": Rect2(m + u * 0.97, b - u * 2.05, u * 0.95, u * 0.95), "short": Rect2(m + u * 0.97, b - u * 0.95, u * 0.95, u * 0.95)}
	if rally.state == "wait" and rally.server == 0:
		d["knuckle"] = Rect2(r - u, b - u * 2.25, u, u)
	return d


func pause_pad() -> Rect2:
	var u := minf(size.y * 0.115, 64.0)
	return Rect2(size.x - u * 1.25, u * 0.25, u, u)


func _draw() -> void:
	if rally == null or cam == null or size.y < 10.0:
		return
	if live:
		draw_ring()
		draw_score()
		draw_calls()
		if touch:
			draw_pads()
		elif hint != "" and big.is_empty():
			var w := B.get_string_size(hint, HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x
			slab(Rect2(size.x / 2 - w / 2 - 22, size.y - 58, w + 44, 38), PANEL, 8)
			text(Vector2(size.x / 2 - w / 2 + 4, size.y - 32), hint, 19, INK)
	if tag != "":
		slab(Rect2(28, 26, 150, 38), Color(0.9, 0.12, 0.16), 10)
		text(Vector2(28, 53), tag, 23, INK, F, 160, HORIZONTAL_ALIGNMENT_CENTER)
	if not big.is_empty():
		draw_big()


func draw_score() -> void:
	var k := clampf(minf(size.y / 720.0, size.x / 900.0), 0.6, 1.4) * 1.2
	draw_set_transform(Vector2(24, 20) * k, 0, Vector2(k, k))
	for i in 2:
		var y := i * 42.0
		var c: Color = BLUE if i == 0 else RED
		slab(Rect2(0, y, 176, 40), PANEL, 0)
		draw_rect(Rect2(0, y, 6, 40), c)
		text(Vector2(20, y + 28), names[i], 22, INK)
		if rally.server == i:
			draw_circle(Vector2(156, y + 20), 5.5, INK)
		draw_rect(Rect2(178, y, 58, 40), c.lerp(Color.WHITE, bump[i] * 0.8))
		text(Vector2(178, y + 31), str(rally.score[i]), 30, Color(0.01, 0.02, 0.05), F, 58, HORIZONTAL_ALIGNMENT_CENTER)
	if rally.state == "rally" and rally.count > 3:
		slab(Rect2(0, 88, 112, 27), Color(0.02, 0.035, 0.085, 0.7), 0)
		text(Vector2(12, 107), tr2("랠리 ", "Rally ") + str(rally.count), 16, Color(0.75, 0.85, 1))
	elif match_tag() != "":
		slab(Rect2(0, 88, 138, 27), Color(0.95, 0.72, 0.12), 0)
		text(Vector2(0, 107), match_tag(), 16, Color(0.05, 0.03, 0), F, 138, HORIZONTAL_ALIGNMENT_CENTER)
	draw_set_transform(Vector2.ZERO)


func match_tag() -> String:
	var a: int = rally.score[0]
	var b: int = rally.score[1]
	if a >= rally.target - 1 and a == b:
		return tr2("듀스", "DEUCE")
	if maxi(a, b) >= rally.target - 1 and a != b and rally.finished() < 0:
		return tr2("매치 포인트", "MATCH POINT")
	return ""


func draw_ring() -> void:         # closes on the ball exactly when it should be struck
	var human_turn: bool = (rally.state == "rally" and rally.to_side == 0 and rally.human[0] and not rally.pressed and rally.t_hit > 0) or (rally.state == "toss" and rally.server == 0 and rally.human[0] and not rally.pressed)
	if not human_turn:
		return
	var left := rally.t_hit - rally.clk
	if left > 0.75 or left < -0.16:
		return
	var p := cam.unproject_position(rally.hit_pos)
	var q := cam.unproject_position(rally.hit_pos + cam.global_transform.basis.x * 0.075)
	var r := maxf(15.0, p.distance_to(q))
	var top := rally.top_in() if rally.state == "rally" else 0.0
	var c := Color(1.0, 0.52, 0.16) if top > 0.2 else Color(0.35, 0.80, 1.0) if top < -0.2 else INK
	var w := rally.windows("drive")
	var ready_: bool = absf(left) <= float(w[0])
	draw_arc(p, r, 0, TAU, 40, Color(c, 0.95), 3.5 if not ready_ else 6.0, true)
	if not rally.charge.is_empty():      # how far the held stroke is wound up
		draw_arc(p, r + 9, -PI / 2, -PI / 2 + TAU * rally.charged(), 48, Color(1.0, 0.36, 0.30), 6.0, true)
	if left > 0:
		var a := clampf(1.0 - left / 0.75, 0, 1)
		draw_arc(p, r + r * 4.2 * (left / 0.75), 0, TAU, 56, Color(c, a * 0.85), 3.0, true)
	if ready_:
		draw_circle(p, r, Color(c, 0.28))
	if rally.aim != 0 or rally.depth != 0:
		var d := Vector2(rally.aim, -rally.depth).normalized()
		var o := p + d * (r + 16)
		var s := d.orthogonal() * 9
		draw_colored_polygon(PackedVector2Array([o + d * 15, o + s, o - s]), INK)


func draw_calls() -> void:
	for c in calls:
		var h: Vector3 = rally.pl[c.side].position + Vector3(0, 2.02 if c.side == 1 else 1.86, 0)
		var p := cam.unproject_position(h) + Vector2(0, -34.0 * (1.0 - pow(1.0 - minf(1.0, c.t * 4.0), 3.0)))
		p.y = clampf(p.y, 90, size.y - 90)
		var a := 1.0 - smoothstep(0.55, 0.9, c.t)
		var w := F.get_string_size(c.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 27).x
		draw_string_outline(F, p - Vector2(w / 2, 0), c.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 27, 9, Color(0.01, 0.015, 0.04, a * 0.9))
		text(p - Vector2(w / 2, 0), c.text, 27, Color(c.col, a), F)


func draw_big() -> void:
	var t: float = big.t
	var a := smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(big.life - 0.25, big.life, t))
	var s := int(minf(size.y * 0.085, size.x * 0.065))
	var y := size.y * 0.84
	var x := (1.0 - pow(minf(1.0, t / 0.22), 0.5)) * -60.0
	slab(Rect2(-40, y - s * 1.05, size.x + 80, s * (1.5 if big.sub == "" else 2.05)), Color(0.01, 0.02, 0.06, 0.66 * a), 0)
	text(Vector2(x, y), big.text, s, Color(INK, a), F, size.x, HORIZONTAL_ALIGNMENT_CENTER)
	if big.sub != "":
		text(Vector2(-x, y + s * 0.66), big.sub, int(s * 0.38), Color(0.65, 0.85, 1, a), B, size.x, HORIZONTAL_ALIGNMENT_CENTER)


func draw_pads() -> void:
	var pp := pause_pad()
	draw_circle(pp.get_center(), pp.size.x * 0.5, Color(0.6, 0.75, 1.0, 0.2))
	for dx in [-0.17, 0.05]:
		draw_rect(Rect2(pp.get_center() + Vector2(dx, -0.2) * pp.size.x, Vector2(0.12, 0.4) * pp.size.x), Color(INK, 0.9))
	var lab := {"drive": tr2("드라이브", "Drive"), "cut": tr2("커트", "Cut"), "knuckle": tr2("너클", "No spin")}
	var col := {"drive": Color(1.0, 0.45, 0.14), "cut": Color(0.2, 0.62, 1.0), "knuckle": Color(0.62, 0.66, 0.76)}
	var R := pads()
	for k in R:
		var r: Rect2 = R[k]
		var c := r.get_center()
		var rad := r.size.x * 0.5
		if lab.has(k):
			draw_circle(c, rad, Color(col[k], 0.42))
			draw_arc(c, rad, 0, TAU, 48, Color(col[k].lerp(Color.WHITE, 0.4), 0.9), 3.0, true)
			var fs := int(rad * 0.40)
			text(Vector2(r.position.x, c.y + fs * 0.36), lab[k], fs, INK, F, r.size.x, HORIZONTAL_ALIGNMENT_CENTER)
		else:
			var d := {"left": Vector2.LEFT, "right": Vector2.RIGHT, "long": Vector2.UP, "short": Vector2.DOWN}[k] as Vector2
			var on: bool = (k == "left" and rally.aim < 0) or (k == "right" and rally.aim > 0) or (k == "long" and rally.depth > 0) or (k == "short" and rally.depth < 0)
			draw_circle(c, rad, Color(0.6, 0.75, 1.0, 0.45 if on else 0.16))
			var s := d.orthogonal() * rad * 0.42
			draw_colored_polygon(PackedVector2Array([c + d * rad * 0.5, c - d * rad * 0.25 + s, c - d * rad * 0.25 - s]), Color(INK, 0.9))
