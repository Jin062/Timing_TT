func torsoDepth(a, pt, lr):
	return a.depth(pt.v, lr)


static var girth := {}                               # the trunk's outline: heights and radii


func depth(p: Vector3, lr: float) -> float:          # how deep a point of an arm is inside the trunk
	if _tf == null:
		return 0.0
	var d: Vector3 = p - _tf.o.v
	var sy: float = _tf.sy
	var y: float = d.dot(_tf.ay.v) / sy + 0.5
	if y < 0.04 or y > 0.93:
		return 0.0
	return _in(d, y, lr, _tf.ax.v, _tf.az.v, _tf.sx, _tf.sz)


func _in(d: Vector3, y: float, lr: float, X: Vector3, Z: Vector3, sx: float, sz: float) -> float:
	var sex := "F" if fem else "M"
	if not girth.has(sex):
		var hs := PackedFloat32Array()
		var rs := PackedFloat32Array()
		for e in ARMP[sex]:
			hs.append(e[0])
			rs.append(e[1])
		girth[sex] = [hs, rs]
	var H: PackedFloat32Array = girth[sex][0]
	var R: PackedFloat32Array = girth[sex][1]
	var i := 1
	while y > H[i]:
		i += 1
	var rad := R[i - 1] + (R[i] - R[i - 1]) * (y - H[i - 1]) / (H[i] - H[i - 1])
	var u := d.dot(X) / (rad * sx)
	var w := d.dot(Z) / (rad * sz)
	return (1.0 - sqrt(u * u + w * w)) * rad * minf(sx, sz) + lr


func armIn(S: Vector3, e: Vector3, w: Vector3, k: float) -> float:      # the deepest point of a bent arm: shoulder, elbow, wrist
	var o: Vector3 = _tf.o.v
	var Y: Vector3 = _tf.ay.v / float(_tf.sy)
	var X: Vector3 = _tf.ax.v
	var Z: Vector3 = _tf.az.v
	var sx: float = _tf.sx
	var sz: float = _tf.sz
	var far: float = 0.19 * maxf(sx, sz) + 0.04 * k     # nothing that far from the axis can be inside
	far *= far
	var best := 0.0
	for i in 11:
		var d := (S.lerp(e, 0.62 + 0.095 * i) if i < 5 else e.lerp(w, 0.164 * (i - 5))) - o
		var y := d.dot(Y) + 0.5
		if y < 0.04 or y > 0.93:
			continue
		var u := d.dot(X)
		var v := d.dot(Z)
		if u * u + v * v > far:
			continue
		best = maxf(best, _in(d, y, (0.036 if i < 5 else 0.038) * k, X, Z, sx, sz))
	return best


func armFree(a, key, S0, mid, end, dt = null):       # turns the elbow round the shoulder-wrist line until the arm is clear of the trunk
	if a._tf == null:
		return
	var k: float = a.armK if a.armK else 1.0
	var S: Vector3 = S0.v
	var W: Vector3 = end.v
	var u := W - S
	var L := u.length()
	if L < 0.0001:
		return
	u /= L
	var c: Vector3 = S + u * (mid.v - S).dot(u)
	var v0: Vector3 = mid.v - c
	if v0.length_squared() < 1e-8:
		return
	if a._af == null:
		a._af = bag({})
	if a._afw == null:
		a._afw = bag({})
	var cur: float = a._af[key] if a._af.get(key) else 0.0
	var pm0: float = a.armIn(S, mid.v, W, k)
	var pc: float = a.armIn(S, c + v0.rotated(u, cur), W, k) if absf(cur) > 0.0001 else pm0
	var pw_ = a._afw.get(key)
	var want := 0.0
	if pm0 > 0.002 and pw_ != null and absf(pw_) > 0.001 and a.armIn(S, c + v0.rotated(u, pw_), W, k) < 0.006:
		want = pw_
	elif pm0 > 0.006:
		var best := cur
		var bs := 1e9
		var bp := pc
		var mid_y := (S.y + W.y) * 0.5
		for j in range(-12, 13):
			var ph := j * PI / 12.0
			var at: Vector3 = c + v0.rotated(u, ph)
			var q: float = a.armIn(S, at, W, k) if j != 0 else pm0
			if q < 0.005:
				var sc := absf(ph - cur) + 0.35 * absf(ph) + 8.0 * maxf(0.0, at.y - mid_y)
				if bp <= 0.0 and sc >= bs:
					continue                        # already worse without looking at the way there
				var d1 := fposmod(ph - cur + PI, TAU) - PI
				var pm := 9.0
				for d2: float in [d1, d1 - (signf(d1) if d1 != 0.0 else 1.0) * TAU]:
					var w_ := 0.0
					for i in range(1, 6):
						w_ = maxf(w_, a.armIn(S, c + v0.rotated(u, cur + d2 * i / 6.0), W, k))
					pm = minf(pm, w_)
				sc += 12.0 * maxf(0.0, pm - 0.005)
				if bp > 0.0 or sc < bs:
					bs = sc
					best = ph
					bp = 0.0
			elif bp > 0.0 and q < bp - 0.002:
				bp = q
				best = ph
		if bp == 0.0 and absf(best) > 0.001:
			var lo := 0.0
			var hi := best
			for i in 4:
				var md := (lo + hi) * 0.5
				if a.armIn(S, c + v0.rotated(u, md), W, k) < 0.004:
					hi = md
				else:
					lo = md
			best = hi
		want = best
	a._afw[key] = want
	var dd := want - cur
	if absf(dd) > 0.4:
		var alt := dd - signf(dd) * TAU
		var w2 := [0.0, 0.0]
		for s in 2:
			var x: float = alt if s == 0 else dd
			var n := maxi(4, ceili(absf(x) / 0.25))
			for i in range(1, n + 1):
				w2[s] = maxf(w2[s], a.armIn(S, c + v0.rotated(u, cur + x * i / n), W, k))
		if w2[0] + 0.004 < w2[1]:
			dd = alt
	var dta: float = dt if dt else 0.016
	var step_ := 1.0 - exp(-dta * (8.0 + 60.0 * pc))
	var mx := minf(14.0, 9.0 + 110.0 * pc) * dta
	var ph3 := fposmod(cur + clampf(dd * step_, -mx, mx) + PI, TAU) - PI
	a._af[key] = ph3
	if absf(ph3) > 0.0001:
		mid.v = c + v0.rotated(u, ph3)


func ik(a, target, l1, l2, pole):
	var A: Vector3 = a.v
	var dir: Vector3 = target.v - A
	var dist := dir.length()
	dir = dir / dist if dist > 0.0 else dir
	var la: float = l1
	var lb: float = l2
	dist = clampf(dist, 0.05, la + lb - 0.002)
	var along := (la * la - lb * lb + dist * dist) / (2.0 * dist)
	var pd: Vector3 = pole.v - A
	pd -= dir * pd.dot(dir)
	pd = pd.normalized() if pd.length_squared() >= 0.000001 else Vector3.DOWN
	return {"mid": V3.of(A + dir * along + pd * sqrt(maxf(0.0, la * la - along * along))), "end": V3.of(A + dir * dist)}
