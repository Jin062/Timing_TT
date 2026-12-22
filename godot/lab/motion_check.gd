extends SceneTree
# developer check: feeds the motion code the exact inputs of a recorded match of the web game and compares every frame
const Motion = preload("res://scripts/motion/motion.gd")
const V3 = preload("res://scripts/motion/v3.gd")
const Q3 = preload("res://scripts/motion/q3.gd")
const N3 = preload("res://scripts/motion/node3.gd")
const JN := ["hiR", "hiL", "shR", "shL", "elR", "elL", "haR", "haL", "knR", "knL"]

static func de(x):
	if x is Array:
		return x.map(de)
	if x is Dictionary:
		if x.has("V"): return V3.new(x.V[0], x.V[1], x.V[2])
		if x.has("Q"):
			var q = Q3.new(); q.q = Quaternion(x.Q[0], x.Q[1], x.Q[2], x.Q[3]).normalized(); return q
		if x.has("N"):
			var n = N3.new(); n.position = de(x.N[0]); n.quaternion = de(x.N[1]); n.scale = de(x.N[2]); return n
		var d := {}
		if x.D.has("sx") and x.D.has("o"):          # the trunk's frame has other letters here
			for k in ["x", "y", "z"]: x.D["a" + k] = x.D[k]
		for k in x.D: d[k] = de(x.D[k])
		return Motion.bag(d)
	return x

func v3(o: Array, i: int) -> Vector3: return Vector3(o[i], o[i + 1], o[i + 2])

static func feed(m: Motion, fr: Dictionary) -> void:        # one recorded frame in, one step of the motion code
	for k: String in fr.inn:
		var nv = de(fr.inn[k])
		if k in ["bends", "bendW", "_af", "_afw", "joints", "m"] and nv != null:
			for q in Motion.BAG:
				if nv.has(q) and nv[q] == null: nv.erase(q)
		var cur = m.get(k)
		
		if nv is Dictionary and not k in ["m", "joints", "bends", "bendW"]:
			if cur is Dictionary and cur.has("t0") and nv.has("t0") and absf(float(cur.t0) - float(nv.t0)) < 1e-4:
				for q in nv: cur[q] = nv[q]
				continue
			nv = Motion.bag(nv)
		m.set(k, nv)
	var g: Dictionary = fr.g
	if g.inInfo: g.inInfo.merge(Motion.BAG)
	m.G = g; m.CHARGE = [({"kind": g.ck[0]} if g.ck[0] else null), ({"kind": g.ck[1]} if g.ck[1] else null)]
	m.focus = fr.focus; m.clock = fr.now
	m.update(fr.t, fr.dt)

func _init() -> void:
	var a := OS.get_cmdline_user_args()
	var F: Array = JSON.parse_string(FileAccess.get_file_as_string(a[0]))
	var M := [Motion.new(), Motion.new()]
	for m in M: m.mates = M; m.fixed_random = 0.5
	var sum := {}; var mx := {}; var n := 0; var t0 := Time.get_ticks_usec(); var used := 0; var shown := 0
	for fr in F:
		var m: Motion = M[int(fr.i)]
		var u := Time.get_ticks_usec()
		feed(m, fr)
		used += Time.get_ticks_usec() - u
		n += 1
		var o: Array = fr.o; var e := {}
		for j in 10: e[JN[j]] = m.joints[JN[j]].position.v.distance_to(v3(o, j * 3))
		e["hand"] = m.hand.v.distance_to(v3(o, 30))
		e["paddle"] = m.paddle.position.v.distance_to(v3(o, 33))
		var q := Quaternion(o[36], o[37], o[38], o[39]).normalized()
		e["paddle_deg"] = rad_to_deg(m.paddle.quaternion.q.normalized().angle_to(q))
		e["head"] = m.m.head.position.v.distance_to(v3(o, 40))
		e["head_deg"] = rad_to_deg(m.m.head.quaternion.q.normalized().angle_to(Quaternion(o[43], o[44], o[45], o[46]).normalized()))
		e["h"] = absf(m.h - o[47]); e["yaw"] = absf(m.yaw - o[48])
		for k in e:
			sum[k] = sum.get(k, 0.0) + e[k]; mx[k] = maxf(mx.get(k, 0.0), e[k])
		if shown < 6 and (e.hand > 0.003 or e.elR > 0.005 or e.knL > 0.005 or e.paddle_deg > 1.5):
			shown += 1
			print("frame ", n, " side ", fr.i, " t ", fr.t, " ", fr.g.phase, " swing ", (m.swing.kind if m.swing else "-"), " prep ", (m.prep.stroke if m.prep else "-"), " ", e)
	print("frames ", n, " us per update ", used / n)
	for k in sum: print("%-10s mean %.5f max %.4f" % [k, sum[k] / n, mx[k]])
	quit()
