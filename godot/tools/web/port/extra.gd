static func smooth(k: float) -> float:
	return k * k * (3.0 - 2.0 * k)

static func easein(k: float) -> float:
	return k * k

static func easeout(k: float) -> float:
	return 1.0 - pow(1.0 - k, 3.0)

static func rotY(p, a: float):
	var c := cos(a)
	var s := sin(a)
	return V3.new(p.v.x * c + p.v.z * s, p.v.y, -p.v.x * s + p.v.z * c)

static func bag(d: Dictionary) -> Dictionary:       # every optional field exists and is empty until someone fills it
	d.merge(BAG)
	return d

func qlog(q1, q2):                                   # the turn from q2 to q1 as an axis times an angle
	var d: Quaternion = q1.q * q2.q.inverse()
	if d.w < 0.0:
		d = -d
	var an := 2.0 * acos(clampf(d.w, -1.0, 1.0))
	var l := Vector3(d.x, d.y, d.z).length()
	return V3.new(d.x * an / l, d.y * an / l, d.z * an / l) if l > 1e-9 else V3.new()

var fixed_random = null                             # tests repeat a recorded match with this

func rnd() -> float:
	return randf() if fixed_random == null else fixed_random

static func at_(o, k):                              # an entry of a table or a list; null where there is none
	if o is Dictionary:
		return o.get(k)
	return o[int(k)] if k != null else null

static func ix_(k):
	return k if k is String else int(k)


func begin(side_: int, left := false, at_ = null, turn = null) -> void:     # stands ready, nothing going on (the original's constructor)
	side = side_
	var yaw_ := (PI if side_ == 0 else 0.0) if turn == null else float(turn)
	f = V3.new(sin(yaw_), 0.0, cos(yaw_))
	r = V3.new(-f.v.z, 0.0, f.v.x)
	ax = -f.v.z
	pos = V3.new(0.0, 0.0, HOME_Z[side_]) if at_ == null else V3.new(at_.x, 0.0, at_.z)
	for k in ["vel", "acc", "handV", "palm", "lag", "lagV", "headLag"]:
		set(k, V3.new())
	for k in ["yaw", "yawV", "hip", "hipV", "hV", "leanV", "shift", "shiftV", "shTilt", "shTiltV", "_splitWide", "dip", "supportV", "charge", "fwd", "fwdV", "stance", "_rx"]:
		set(k, 0.0)
	for k in ["swing", "prep", "serve", "react", "celeO", "move", "pendMove", "jump", "ballInHand", "bends", "bendW", "_af", "_afw", "_gazeLock", "_tf", "shR", "_hq", "_hoff", "svHL", "_inr", "_gBend", "_np", "receiving", "_gph", "_swE", "_wph", "_qin", "hL", "hLV", "hv", "prevHT", "_ck", "_setT", "_arrT"]:
		set(k, null)
	h = 0.8
	lean = 0.17
	support = 0.5
	_stompAt = -9.0
	_sqT = -9.0
	wasAir = false
	hpW = 0.12
	armK = 1.0
	legK = 1.0
	torsoX = 1.12
	lefty = false
	hand = local_(0.15, 0.92, 0.5)
	headDir = dirL(0.05, 0.5, 0.86)
	normal = dirL(0.5, 0.05, 0.85)
	lookAt = V3.new(pos.v.x + f.v.x * 3.0, 1.2, pos.v.z + f.v.z * 3.0)
	feet = [bag({"p": local_(-0.34, 0.0, 0.09), "step": null, "yaw": null}), bag({"p": local_(0.34, 0.0, -0.15), "step": null, "yaw": null})]
	m = {"torso": Node3.new(), "head": Node3.new()}
	m.head.scale.put(1.08, 1.08, 1.08)
	paddle = Node3.new()
	joints = {}
	for k in ["hiR", "hiL", "shR", "shL", "elR", "elL", "haR", "haL", "knR", "knL"]:
		joints[k] = Node3.new()
	gripIn = GRIP_IN
	setGearHand(left)
