class_name Motion
extends RefCounted
## How a player moves: the web game's own motion code, carried over line by line by tools/web/port/gd.cjs.
## Generated file: change the converter or its input, not this.

const V3 = preload("res://scripts/motion/v3.gd")
const Q3 = preload("res://scripts/motion/q3.gd")
const Node3 = preload("res://scripts/motion/node3.gd")
signal snd(name)
const HALF := 1.37
const TW := 1.525
const TL := 2.74
const TH := 0.76
const TOSS_T := 0.62
const TOSS_HIT := 0.9
const SERVE_TC := 0.2
const SERVE_YAW := -1.05
const CONTACT_LAG := 0.06
const GRIP_IN := 0.05
const LEAN_ADD := 0.0
const STAND_UP := 0.11
const BK_EXT := 0.52
const HC := {"sh": {"fist": [[-0.001, -0.004, 0.0], [0.026, 0.042, 0.023]], "share": 0.5, "fistQ": 0.5, "wrist": 0.042, "th": [[0.0, 0.022, 0.013], [0.32, 0.95, 0.0], 0.05, 0.0092, 0.18], "ix": [[-0.019, 0.024, -0.014], [0.92, 0.38, -0.03], 0.058, 0.0088, -0.1], "wrap": [-0.002, 0.004, 0.0128, -0.018, 0.0095, 0.027]}, "pen": {"fist": [[0.0, -0.006, -0.006], [0.027, 0.038, 0.024]], "share": 0.55, "fistQ": 0.6, "wrist": 0.04, "th": [[0.016, 0.006, 0.011], [0.5, 0.86, 0.0], 0.056, 0.009, 0.95], "ix": [[-0.016, 0.006, 0.011], [-0.5, 0.86, 0.0], 0.06, 0.0086, -0.95], "wrap": [0.0, 0.03, 0.012, -0.017, 0.0095, 0.027]}}
const GRIP := {"on": true, "beta": 0.7, "fw": 0.6, "V": [-0.019, 0.092], "tp": 0.013, "hx": 0.0155, "hz": 0.0115, "pole": 0.7, "dev": 0.35, "SK": {"M": {"th": [0.0395, 0.0355, 0.0346, 0.0338, 0.0411], "ix": [0.0326, 0.0279, 0.0241, 0.1174, 0.0406], "md": [0.0375, 0.0301, 0.0305, 0.1154, 0.0151], "rg": [0.036, 0.0283, 0.0291, 0.1094, -0.0124], "pk": [0.0316, 0.0274, 0.0215, 0.0985, -0.0346]}, "F": {"th": [0.0358, 0.0356, 0.0313, 0.03, 0.03], "ix": [0.0317, 0.0271, 0.0235, 0.0888, 0.0348], "md": [0.0364, 0.0293, 0.0296, 0.0865, 0.0093], "rg": [0.035, 0.0276, 0.0283, 0.0802, -0.0151], "pk": [0.0308, 0.0266, 0.0209, 0.0694, -0.0351]}}, "R": {"th": [0.0174, 0.0118, 0.0104], "ix": [0.0099, 0.0091, 0.0083], "md": [0.0103, 0.0094, 0.0085], "rg": [0.0098, 0.009, 0.0081], "pk": [0.0089, 0.0081, 0.0074]}, "thRoot": [-0.047, 0.05, 0.006], "thT": [[-0.024, 0.08, 0.017], [-0.004, 0.091, 0.021], [0.01, 0.098, 0.017]], "thK": 0.78, "ix": {"d": [[0.95, 0.2, 0.26], [0.98, 0.17, 0.04], [0.97, 0.15, 0.02]]}, "palm": [0.54, 0.0152, 0.68, 0.0065], "wristR": 0.0252, "folMax": 0.5, "preMax": 1.15, "turnE": 4.0, "poleBh": 0.2, "free": {"curl": 0.72, "j": [0.5, 0.66, 0.42], "palmK": 0.92}, "pen": {"dy": 0.0, "ix": [[0.03, 0.055, -0.03], [0.034, 0.085, -0.008], [0.018, 0.1, 0.014], [-0.004, 0.099, 0.013]], "th": [[-0.03, 0.0, -0.02], [-0.034, 0.05, -0.004], [-0.022, 0.085, 0.016], [-0.006, 0.097, 0.014]], "back": [0.012, -0.004, -0.019], "csBack": [[0.05, -0.042], [0.088, -0.04], [0.11, -0.02], [0.098, -0.01]], "jpBack": [[0.06, -0.035], [0.1, -0.02], [0.13, -0.015], [0.158, -0.014]], "wr": [0.025, -0.05, -0.05], "palm": [0.022, 0.008, -0.045], "P": [0.0, 1.0, 0.2]}}
const ELB := {"fh": [0.2, -0.04, -0.24, 0.29], "bh": [0.14, 0.18, -0.22, 0.28], "bhFin": [0.2, 0.18, -0.16, 0.28]}
const BHD := {"belly": 0.18, "cx": -0.04, "cz": 0.25, "k": 0.66, "pole": [0.42, 0.52, -0.68], "poleFin": [0.48, 0.42, -0.52], "b": [-0.25, 0.28, -0.28], "bTop": [-0.22, 0.32, -0.21], "bBack": [-0.28, 0.24, -0.41], "fin": [0.34, 0.42, 0.01], "finTop": [0.29, 0.47, -0.03], "finBack": [0.31, 0.37, 0.15]}
const M2 := {"bhStand": 0.58, "bhR": 0.55, "bhOver": 0.54, "uncock": 1.65, "penFh": 0.52, "penR": 0.08}
const ARMP := {"M": [[0.0, 0.158], [0.06, 0.15], [0.14, 0.136], [0.3, 0.132], [0.52, 0.152], [0.7, 0.172], [0.8, 0.18], [0.86, 0.176], [0.905, 0.155], [0.94, 0.124], [0.97, 0.088], [1.0, 0.056]], "F": [[0.0, 0.164], [0.06, 0.158], [0.16, 0.14], [0.32, 0.122], [0.5, 0.134], [0.66, 0.156], [0.78, 0.164], [0.85, 0.165], [0.9, 0.146], [0.94, 0.116], [0.97, 0.082], [1.0, 0.052]]}
const HOME_Z := [1.92, -1.92]
const BAG := {"o": null, "ay": null, "sy": null, "ax": null, "sx": null, "az": null, "sz": null, "wr": null, "dy": null, "P": null, "ix": null, "md": null, "mid": null, "kind": null, "style": null, "serve": null, "high": null, "vpose": null, "t0": null, "Wr": null, "Pd": null, "haR": null, "sv": null, "t": null, "stroke": null, "short": null, "cutK": null, "deep": null, "chopper": null, "ry": null, "tc": null, "m": null, "end": null, "f": null, "d": null, "p": null, "bp": null, "pp": null, "v": null, "q": null, "w": null, "np": null, "pr": null, "qr": null, "dw": null, "dw0": null, "b": null, "a": null, "dt": null, "elR": null, "top": null, "step": null, "to": null, "yaw": null, "y1": null, "dur": null, "h": null, "smash": null, "chance": null, "lob": null, "rallyTop": null, "p1": null, "far": null, "inTop": null, "bpos": null, "jam": null, "stretch": null, "power": null, "tz": null, "tzZ": null, "svKind": null, "svTop": null, "depth": null, "svAim": null, "walk": null, "_rx": null, "contact": null, "clean": null, "shown": null, "raw": null, "at": null, "D": null, "p0": null, "v0": null, "fh": null, "T": null, "aim": null, "squat": null, "stance": null, "held": null, "cb": null, "hurry": null, "gait": null, "cut": null, "id": null, "R": null, "Rrel": null, "Lrel": null, "hip": null, "lean": null, "pR": null, "L": null, "pL": null, "tip": null, "face": null, "headP": null, "headY": null, "Lh": null, "dir": null, "c": null, "pos0": null, "_stomped": null, "_gLocked": null, "_recHop": null, "driveHopSpec": null, "rel0": null, "m1p": null, "relC": null, "shC": null, "shL": null, "shR": null, "k": null, "tC": null, "r0": null, "split": null, "stepIn": null, "et": null, "from": null, "y0": null, "back": null, "lift": null, "head": null, "ov": null, "off": null, "rv": null, "idle": null, "torso": null, "visible": null, "fist": null, "share": null, "wrist": null, "palmK": null}
static var UP = V3.new(0.0, 1.0, 0.0)
var G := {}
var CHARGE := [null, null]
var mates := []
var in_match := true
var focus := "spin"
var clock := 0.0
var CELE := {"fist": {"Lh": "fist", "f": cele_fist}, "cho": {"Lh": "fist", "f": cele_cho}, "nod": {"Lh": null, "f": cele_nod}, "palm": {"Lh": null, "f": cele_palm}, "tap": {"Lh": "fist", "f": cele_tap}, "point": {"Lh": "fist", "f": cele_point}}
var _tf = null
var fem = null
var armK = null
var _rx = null
var _af = null
var _afw = null
var pen = null
var swing = null
var serve = null
var _svStyle = null
var prep = null
var _gBend = null
var _gBendOk = null
var _gT = null
var _gW = null
var paddle = null
var lefty = null
var jp = null
var face = null
var joints = null
var _pw = null
var _swE = null
var _pwt = null
var r = null
var yaw = null
var f = null
var _wsm = null
var _npIn = null
var _np = null
var pos = null
var _npE = null
var _npM = null
var _npH = null
var bends = null
var bendW = null
var gearL = null
var styleL = null
var feet = null
var jump = null
var pendMove = null
var move = null
var vel = null
var hv = null
var handV = null
var side = null
var hand = null
var ballInHand = null
var charge = null
var ax = null
var h = null
var shR = null
var _gph = null
var _phT = null
var _arrT = null
var _wb = null
var _wp = null
var _setT = null
var _svReady = null
var _inr = null
var acc = null
var isPreview = null
var vpose = null
var _ck = null
var backK = null
var fastK = null
var fhRel = null
var receiving = null
var react = null
var _wph = null
var _wsw = null
var celeO = null
var gripY = null
var gripIn = null
var _stompAt = null
var dip = null
var hV = null
var _gazeLock = null
var _sqT = null
var polarSh = null
var coil = null
var stance = null
var crouch = null
var hip = null
var hipV = null
var yawV = null
var lean = null
var leanV = null
var shift = null
var shiftV = null
var shTilt = null
var shTiltV = null
var fwd = null
var fwdV = null
var lagV = null
var lag = null
var prevHT = null
var armEase = null
var _ph = null
var _hdV = null
var headDir = null
var normal = null
var _nmV = null
var reach = null
var reachV = null
var fhLock = null
var _frT = null
var splitAir = null
var wasAir = null
var _splitWide = null
var style = null
var landT = null
var _walkAlt = null
var _walkMove = null
var supportV = null
var support = null
var hpW = null
var fix = null
var fixV = null
var _sepW = null
var _lg = null
var _arcO = null
var _arcS = null
var _pgO = null
var m = null
var _hoff = null
var _hgO = null
var prevEl = null
var prevHand = null
var svHL = null
var hL = null
var hLV = null
var palm = null
var palmHold = null
var belly = null
var torsoX = null
var legK = null
var _hq = null
var headLag = null
var lookAt = null
var penY = null
var faceSide = null
var _wsg = null
var wPerp = null
var shY = null
var zPrev = null
var _zFlip = null
var _zTurn = null
var _qin = null
var _qT1 = null
var freeHand = null
var palmBall = null
var shoes = null
var elL = null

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

func walkT(L):
	var A = 2.4
	var Dd = 2.0
	var vC = 1.2
	if (L >= (((vC * vC) / (2.0 * A)) + ((vC * vC) / (2.0 * Dd)))):
		return (((vC / A) + (vC / Dd)) + (((L - ((vC * vC) / (2.0 * A))) - ((vC * vC) / (2.0 * Dd))) / vC))
	var vp = sqrt(((((2.0 * L) * A) * Dd) / (A + Dd)))
	return ((vp / A) + (vp / Dd))

func walkD(L, u):
	var A = 2.4
	var Dd = 2.0
	var vC = 1.2
	var T = walkT(L)
	u = maxf(0.0, minf(T, u))
	if (L >= (((vC * vC) / (2.0 * A)) + ((vC * vC) / (2.0 * Dd)))):
		var ta = (vC / A)
		if (u < ta):
			return (((0.5 * A) * u) * u)
		var rem = (T - u)
		if (rem < (vC / Dd)):
			return (L - (((0.5 * Dd) * rem) * rem))
		return ((((0.5 * A) * ta) * ta) + (vC * (u - ta)))
	var vp = sqrt(((((2.0 * L) * A) * Dd) / (A + Dd)))
	var ta_2 = (vp / A)
	return ((((0.5 * A) * u) * u) if (u < ta_2) else (L - (((0.5 * Dd) * (T - u)) * (T - u))))

func torsoOut(a, pt, lr):
	var F = a._tf
	if (not F):
		return
	var dd = torsoDepth(a, pt, lr)
	if (dd <= 0.0):
		return
	var d = pt.clone().sub(F.o)
	var rad = F.ax.clone().multiplyScalar((d.dot(F.ax) / (F.sx * F.sx))).addScaledVector(F.az, (d.dot(F.az) / (F.sz * F.sz)))
	if (rad.lengthSq() < 1e-8):
		rad.copy(F.az)
	pt.addScaledVector(rad.normalize(), dd)

func armOut(a, sh, hand_2, lr):
	var F = a._tf
	if (not F):
		return
	torsoOut(a, hand_2, lr)
	var v = hand_2.clone().sub(sh)
	var L = v.length()
	if (L < 0.2):
		return
	var q = sh.clone().addScaledVector(v, (0.18 / L))
	var dd = torsoDepth(a, q, (0.032 * (a.armK if a.armK else 1.0)))
	if (dd <= 0.0):
		return
	var d = q.clone().sub(F.o)
	var rad = F.ax.clone().multiplyScalar((d.dot(F.ax) / (F.sx * F.sx))).addScaledVector(F.az, (d.dot(F.az) / (F.sz * F.sz)))
	if (rad.lengthSq() < 1e-8):
		return
	hand_2.addScaledVector(rad.normalize(), minf((0.035 if ((a._rx if a._rx else 0.0) > 0.1) else 0.09), (dd * minf(1.8, (L / 0.18)))))

func armFreeHold(a, key, S0, mid, end):
	var ph = (at_(a._af, key) if a._af else a._af)
	if ((not ph) or (absf(ph) < 0.0001)):
		return
	var u = end.clone().sub(S0)
	var L = u.length()
	if (L < 0.0001):
		return
	u.divideScalar(L)
	var c = S0.clone().addScaledVector(u, mid.clone().sub(S0).dot(u))
	var v0 = mid.clone().sub(c)
	if (v0.lengthSq() < 1e-8):
		return
	mid.copy(c.add(v0.applyAxisAngle(u, ph)))

func best_hc(tg, off):
	return (tg.lengthSq() > off.lengthSq())

func gripLocal(a):
	var G_2 = GRIP
	var k = (a.armK if a.armK else 1.0)
	var sk = at_(GRIP.SK, ("F" if a.fem else "M"))
	var _t1 = func(X, Y, Z):
		return V3.new(X, Y, Z)
	var V3 = _t1
	if a.pen:
		var H = G_2.pen
		return {"Wr": V3.call(H.wr[0], (H.wr[1] + H.dy), H.wr[2]), "Pd": V3.call(H.P[0], H.P[1], H.P[2]).normalize()}
	var sb = sin(G_2.beta)
	var cb = cos(G_2.beta)
	var P = V3.call(sb, cb, 0.0)
	var Q = V3.call((-cb), sb, 0.0)
	var Kc = V3.call(G_2.V[0], G_2.V[1], (-(G_2.hz + (G_2.tp * 0.9)))).addScaledVector(Q, ((-(sk.ix[4] - sk.md[4])) * k)).addScaledVector(P, (((-(sk.ix[3] - sk.md[3])) * k) * 0.6))
	return {"Wr": Kc.addScaledVector(P, ((-sk.md[3]) * k)), "Pd": P.clone().applyAxisAngle(V3.call(0.0, 0.0, 1.0), G_2.dev)}

func gripElbow(a, S0, Ww, lf, pole, upd = null, simT = null, simDt = null):
	var want = ik(S0, Ww, 0.29, lf, pole)
	var dir = Ww.clone().sub(S0)
	var L = dir.length()
	if (L < 0.000001):
		return want
	dir.divideScalar(L)
	var bend = want.mid.clone().sub(S0)
	bend.addScaledVector(dir, (-bend.dot(dir)))
	if (bend.lengthSq() < 1e-10):
		return want
	bend.normalize()
	var _t1 = (a.swing.kind if a.swing else a.swing)
	if not _t1:
		_t1 = ((a.serve.style if a.serve.style else a._svStyle) if a.serve else a.serve)
	var _t2 = _t1
	if not _t2:
		_t2 = ""
	var sty = _t2
	var _t4 = (sty in ["rpend", "pend", "chopdown", "tomahawk", "rtomahawk"])
	if not _t4:
		var _t3 = ((not a.swing.serve) if a.swing else a.swing)
		if _t3:
			_t3 = (a.swing.kind == "smash")
		_t4 = _t3
	var _t5 = _t4
	if not _t5:
		_t5 = (a.prep.high if a.prep else a.prep)
	var _t6 = _t5
	if not _t6:
		_t6 = (not (not a.vpose))
	var hiG = _t6
	if ((not hiG) and (bend.v.y > 0.04)):
		bend.v.y = minf(bend.v.y, -0.45)
		bend.addScaledVector(dir, (-bend.dot(dir)))
		if (bend.lengthSq() > 1e-8):
			bend.normalize()
	var t = (simT if (simT != null) else clock)
	var cur = a._gBend
	if ((not cur) or ((not upd) and (not a._gBendOk))):
		if upd:
			a._gBend = bend.clone()
			a._gT = t
			a._gW = 0.0
			a._gBendOk = true
		return ik(S0, Ww, 0.29, lf, S0.clone().add(bend))
	cur = cur.clone()
	cur.addScaledVector(dir, (-cur.dot(dir)))
	var pl = cur.length()
	if (pl < 0.000001):
		cur.copy(bend)
	else:
		cur.divideScalar(pl)
		if (pl < 0.35):
			cur.mixin(bend, ((0.35 - pl) / 0.35)).normalize()
	var dtE = (minf(simDt, 0.1) if (simDt > 0.0) else clampf((t - (a._gT if a._gT else t)), 0.0, 0.1))
	var kE = ((1.0 - exp(((-dtE) * 16.0))) if upd else 0.0)
	if ((((not hiG) and (cur.v.y > 0.06)) and (bend.v.y <= 0.04)) and (kE > 0.0)):
		cur.mixin(bend, (0.8 * kE)).addScaledVector(dir, (-cur.dot(dir)))
		if (cur.lengthSq() > 1e-8):
			cur.normalize()
		else:
			cur.copy(bend)
	if upd:
		var dt = (minf(simDt, 0.1) if (simDt > 0.0) else clampf((t - (a._gT if a._gT else t)), 0.0, 0.1))
		a._gT = t
		var ang = acos(clampf(cur.dot(bend), -1.0, 1.0))
		var act = (not (not (a.swing or a.prep)))
		var wMax = (24.0 if act else 11.0)
		var aMax = (360.0 if act else 180.0)
		var wWant = minf(wMax, (ang * (24.0 if act else 15.0)))
		var w = ((a._gW if a._gW else 0.0) + clampf((wWant - (a._gW if a._gW else 0.0)), ((-aMax) * dt), (aMax * dt)))
		a._gW = w
		if (ang > 0.0001):
			var ax_2 = cur.clone().cross(bend)
			if (ax_2.lengthSq() < 1e-10):
				ax_2.copy(dir)
			ax_2.normalize()
			cur.applyAxisAngle(ax_2, minf(ang, (maxf(0.0, w) * dt)))
		if ((not hiG) and (cur.v.y > 0.05)):
			var c2 = cur.clone()
			c2.v.y = minf(c2.v.y, -0.22)
			c2.addScaledVector(dir, (-c2.dot(dir)))
			if (c2.lengthSq() > 1e-8):
				c2.normalize()
				cur.mixin(c2, kE).addScaledVector(dir, (-cur.dot(dir)))
				if (cur.lengthSq() > 1e-8):
					cur.normalize()
				else:
					cur.copy(c2)
		a._gBend = cur.clone()
	return ik(S0, Ww, 0.29, lf, S0.clone().add(cur))

func gripHand(a, S0, el, x, y, z, lf0 = null, simT = null, simDt = null):
	var G_2 = GRIP
	var k = (a.armK if a.armK else 1.0)
	var O = a.paddle.position
	var _t1 = func(X, Y, Z):
		return V3.new(X, Y, Z)
	var V3 = _t1
	var sg = (1.0 if a.lefty else -1.0)
	var tn = (simT if (simT != null) else clock)
	var dtS = (simDt if (simDt != null) else 0.0)
	var calm_ = (((not a.swing) and (not a.prep)) and ((not a.serve) or (not a.serve.t0)))
	if ((((not lf0) and (not a.jp)) and (a.face != null)) and ((a.face if a.face != null else NAN) < 0.999)):
		var th = (((1.0 - a.face) / 2.0) * PI)
		var L = gripLocal(a)
		var z0 = z.clone().applyAxisAngle(y, (-th))
		var x0 = y.clone().cross(z0)
		var _t2 = func(v):
			return O.clone().addScaledVector(x0, (v.v.x * sg)).addScaledVector(y, v.v.y).addScaledVector(z0, v.v.z)
		var Wl = _t2
		var W0 = Wl.call(L.Wr)
		var f0 = Wl.call(L.Pd).sub(O).normalize()
		var q0 = Q3.new().basis(x0, y, z0)
		var qB = a.paddle.quaternion.clone()
		var sgn = (1.0 if (z0.clone().applyAxisAngle(f0, (PI / 2.0)).v.y < z0.clone().applyAxisAngle(f0, ((-PI) / 2.0)).v.y) else -1.0)
		var qa = Q3.new().setFromAxisAngle(f0, (sgn * th))
		var qA = qa.clone().multiply(q0)
		var pA = W0.clone().add(O.clone().sub(W0).applyQuaternion(qa))
		var sm = pow((th / PI), G_2.turnE)
		a.paddle.quaternion.copy(qA.slerp(qB, sm))
		a.paddle.position.copy(pA.mixin(O, sm))
		x = V3.call(1.0, 0.0, 0.0).applyQuaternion(a.paddle.quaternion)
		y = V3.call(0.0, 1.0, 0.0).applyQuaternion(a.paddle.quaternion)
		z = V3.call(0.0, 0.0, 1.0).applyQuaternion(a.paddle.quaternion)
	var _t3 = func(v_2):
		return O.clone().addScaledVector(x, (v_2.v.x * sg)).addScaledVector(y, v_2.v.y).addScaledVector(z, v_2.v.z)
	var W = _t3
	var L_ = gripLocal(a)
	var Wr = L_.Wr
	var Pd = L_.Pd
	var _t4 = (a.swing.kind if a.swing else a.swing)
	if not _t4:
		_t4 = ((a.serve.style if a.serve.style else a._svStyle) if a.serve else a.serve)
	var _t5 = _t4
	if not _t5:
		_t5 = ""
	var _styG = _t5
	var _t7 = (_styG in ["rpend", "pend", "chopdown", "tomahawk", "rtomahawk"])
	if not _t7:
		var _t6 = ((not a.swing.serve) if a.swing else a.swing)
		if _t6:
			_t6 = (a.swing.kind == "smash")
		_t7 = _t6
	var _t8 = _t7
	if not _t8:
		_t8 = (a.prep.high if a.prep else a.prep)
	var _t9 = _t8
	if not _t9:
		_t9 = (not (not a.vpose))
	var _hiArmG = _t9
	var Ww = W.call(Wr)
	var lf = (lf0 if lf0 else el.mid.distanceTo(a.joints.haR.position))
	var pd = W.call(Pd).sub(O).normalize()
	var gPole = Ww.clone().addScaledVector(pd, (-lf))
	if (not _hiArmG):
		gPole.v.y = minf(minf(gPole.v.y, el.mid.v.y), (((S0.v.y + Ww.v.y) * 0.5) - 0.14))
	var _t13 = null
	if (((((a.swing and (not a.swing.serve)) and ((a.swing.stroke == "bh") or (a.swing.kind == "drive"))) or (a.prep and ((a.prep.stroke == "bh") or (a.prep.stroke == "fh")))) or a.serve) or (a.swing and a.swing.serve)):
		_t13 = G_2.poleBh
	else:
		var _t11 = ((not a.prep) and (not a.swing))
		if _t11:
			_t11 = a._rx
		var _t12 = _t11
		if not _t12:
			_t12 = 0.0
		_t13 = (G_2.pole * (1.0 - (0.85 * _t12)))
	var _t10 = null
	var tw = _t13
	while true:
		if lf0:
			_t10 = (a._pw if (a._pw != null) else tw)
			break
		if ((a.serve or (a.swing and a.swing.serve)) or ((a._swE and a._swE.sv) and ((tn - a._swE.t) < 0.6))):
			a._pwt = tn
			a._pw = tw
			_t10 = a._pw
			break
		var d_ = (minf(dtS, 0.1) if (dtS > 0.0) else ((tn - a._pwt) if (((a._pwt != null) and (tn > (a._pwt if a._pwt != null else NAN))) and ((tn - a._pwt) < 0.1)) else 1.0))
		a._pwt = tn
		a._pw = (tw if ((a._pw == null) or (d_ >= 1.0)) else (a._pw + ((tw - a._pw) * (1.0 - exp(((-d_) * 7.0))))))
		_t10 = a._pw
		break
	var pole = el.mid.clone().mixin(gPole, _t10)
	if ((((a.swing and (not a.swing.serve)) and (a.swing.stroke == "bh")) and (a.swing.kind == "drive")) or ((((((((not a.swing) and a.prep) and (a.prep.stroke == "bh")) and (not a.prep.short)) and (not a.prep.high)) and (not ((a.prep.cutK if a.prep.cutK != null else NAN) > 0.5))) and (not a.prep.deep)) and (not a.prep.chopper))):
		var rT = a.ry(a.r, a.yaw)
		var fT = a.ry(a.f, a.yaw)
		var sw = a.swing
		var kf = (smooth(clampf(((tn - sw.t0) / ((sw.tc if sw.tc else CONTACT_LAG) + 0.16)), 0.0, 1.0)) if sw else 0.0)
		var p0 = BHD.pole
		var p1 = BHD.poleFin
		pole.copy(S0).addScaledVector(rT, (p0[0] + ((p1[0] - p0[0]) * kf))).addScaledVector(fT, (p0[1] + ((p1[1] - p0[1]) * kf))).addScaledVector(UP, (p0[2] + ((p1[2] - p0[2]) * kf)))
	if (not _hiArmG):
		pole.v.y = minf(pole.v.y, (((S0.v.y + Ww.v.y) * 0.5) - 0.14))
	var e2 = gripElbow(a, S0, Ww, lf, pole, (not lf0), tn, dtS)
	var m_2 = a.m
	var aK = (a.armK if a.armK else 1.0)
	if (not lf0):
		armFree(a, "G", S0, e2.mid, e2.end, (dtS if (dtS > 0.0) else (1.0 / 60.0)))
	else:
		armFreeHold(a, "G", S0, e2.mid, e2.end)
	var S = a.swing
	var P = a.prep
	if (not lf0):
		var SV = (a.serve if a.serve else (S.serve if S else S))
		var active = (not (not (((S and (not S.serve)) or (((not S) and P) and (not a.serve))) or SV)))
		var ts = (((tn - S.t0) - (S.tc if S.tc else CONTACT_LAG)) if S else -1.0)
		var stroke = (S.stroke if S else (P.stroke if P else "fh"))
		var drv = (((((S.kind == "drive") or (S.kind == "hookIn")) or (S.kind == "hookOut")) or (S.kind == "smash")) if S else ((not (((P.short or ((P.cutK if P.cutK != null else NAN) > 0.5)) or P.deep) or P.chopper)) if P else false))
		var fh = (stroke == "fh")
		var lim = ([1.22, 1.02] if SV else ((([0.44, 0.38] if fh else [0.66, 0.74]) if drv else [0.68, 0.62]) if (not S) else ((([0.32, 0.32] if fh else [0.58, 0.66]) if drv else [0.62, 0.58]) if (ts < -0.015) else ((([0.26, 0.28] if fh else [0.38, 0.44]) if drv else [0.55, 0.5]) if (ts < 0.045) else (([0.48, 0.48] if fh else [0.54, 0.54]) if drv else [0.65, 0.6])))))
		var zn = z.clone().normalize()
		var pp = pd.clone().addScaledVector(zn, (-pd.dot(zn)))
		var fw = e2.end.clone().sub(e2.mid)
		if ((pp.lengthSq() > 1e-8) and (fw.lengthSq() > 1e-8)):
			pp.normalize()
			fw.normalize()
			var sd = zn.clone().cross(pp)
			var ax_2 = fw.dot(pp)
			var fl = atan2(fw.dot(zn), ax_2)
			var dv = atan2(fw.dot(sd), ax_2)
			var extLim = (minf(lim[0], (0.88 if SV else 0.42)) if active else 0.14)
			var flexLim = (lim[0] if active else 0.36)
			var dvNeg = (lim[1] if active else (0.34 if a.lefty else 0.18))
			var dvPos = (lim[1] if active else (0.18 if a.lefty else 0.34))
			var exF = ((fl - extLim) if (fl > extLim) else ((fl + flexLim) if (fl < (-flexLim)) else 0.0))
			var exD = ((dv - dvPos) if (dv > dvPos) else ((dv + dvNeg) if (dv < (-dvNeg)) else 0.0))
			if active:
				var _t14 = a._wsm
				if not _t14:
					a._wsm = bag({"f": 0.0, "d": 0.0, "t": tn})
					_t14 = a._wsm
				var W_ = _t14
				var dw = (minf(0.05, dtS) if (dtS > 0.0) else minf(0.05, maxf(0.0, (tn - W_.t))))
				if (absf((tn - W_.t)) > 0.12):
					W_.f = 0.0
					W_.d = 0.0
				W_.t = tn
				if (ax_2 < 0.15):
					exF = W_.f
					exD = W_.d
				var k_ = ((1.0 - exp(((-dw) / 0.07))) if (dw > 0.0) else 0.0)
				W_.f += ((exF - W_.f) * k_)
				W_.d += ((exD - W_.d) * k_)
				exF = W_.f
				exD = W_.d
			if ((absf(exF) > 0.001) or (absf(exD) > 0.001)):
				var q = Q3.new().setFromAxisAngle(zn, exD).multiply(Q3.new().setFromAxisAngle(sd, (-exF)))
				var pq = a.paddle
				pq.position.sub(Ww).applyQuaternion(q).add(Ww)
				pq.quaternion.premultiply(q)
				return gripHand(a, S0, el, x.clone().applyQuaternion(q), y.clone().applyQuaternion(q), z.clone().applyQuaternion(q), lf, tn, dtS)
	if (not a._npIn):
		var _t15 = a._np
		if not _t15:
			a._np = bag({})
			_t15 = a._np
		var F = _t15
		var pq_2 = a.paddle
		var pR = Ww.clone()
		var qR = pq_2.quaternion.clone()
		var pO = pq_2.position.clone()
		var gap = ((tn - F.t) if (F.t != null) else 1.0)
		var dt = (minf(dtS, 0.05) if (((dtS > 0.0) and (gap >= -0.0001)) and (gap <= 0.12)) else (gap if ((gap > 0.0001) and (gap <= 0.1)) else 0.0))
		if ((gap > 0.12) or (gap < -0.01)):
			F.p = null
		F.t = tn
		if (dt > 0.0):
			var bj = (a.pos.distanceTo(F.bp) if (F.bp and a.pos) else 0.0)
			F.bp = (a.pos.clone() if a.pos else null)
			if ((F.p and (pR.distanceTo(F.p) < 1.5)) and (bj < 0.2)):
				if calm_:
					var spP = (pR.distanceTo(F.p) / dt)
					var fcP = (11.0 + (9.0 * clampf(spP, 0.0, 1.5)))
					F.pp = F.p.clone()
					F.p.mixin(pR, (1.0 - exp(((-fcP) * dt))))
					F.v.copy(F.p).sub(F.pp).divideScalar(dt)
					var spQ = (qR.angleTo(F.q) / dt)
					var fcQ = (11.0 + (8.0 * clampf(spQ, 0.0, 3.0)))
					F.q.slerp(qR, (1.0 - exp(((-fcQ) * dt)))).normalize()
					F.w.put(0.0, 0.0, 0.0)
					F.np = V3.call(0.0, 0.0, 1.0).applyQuaternion(F.q)
				else:
					var sw_ = a.swing
					var kc = (maxf(0.0, (1.0 - (absf(((tn - sw_.t0) - (sw_.tc if sw_.tc else CONTACT_LAG))) / 0.1))) if (sw_ and (not sw_.serve)) else 0.0)
					var kPos = minf((0.8 / dt), (20.0 + (60.0 * kc)))
					var vR = pR.clone().sub(F.pr).divideScalar(dt)
					var vd = vR.addScaledVector(pR.clone().sub(F.p), kPos)
					var V0 = F.v
					var s0 = V0.length()
					var vn = null
					if ((s0 > 0.85) and (vd.dot(V0) < 0.0)):
						vn = V0.clone().setLength(maxf(0.0, (s0 - (450.0 * dt))))
					else:
						var SV_2 = (a.serve if a.serve else (a.swing.serve if a.swing else a.swing))
						var dev = pR.distanceTo(F.p)
						var dv_2 = vd.clone().sub(V0)
						var A_ = (minf(790.0, (((700.0 if SV_2 else 450.0) + (4000.0 * maxf(0.0, (dev - 0.03)))) + (800.0 * kc))) * dt)
						if (dv_2.length() > A_):
							dv_2.setLength(A_)
						vn = V0.clone().add(dv_2)
						if (vn.length() > 22.0):
							vn.setLength(22.0)
					var v1 = F.p.clone().sub((F.pp if F.pp else F.p)).divideScalar(dt)
					var a1 = v1.length()
					var a2 = vn.length()
					if (((a1 > 0.85) and (a2 > 0.85)) and (v1.dot(vn) < ((-0.5 * a1) * a2))):
						vn.setLength(0.5)
					F.pp = F.p.clone()
					F.v = vn
					F.p.addScaledVector(vn, dt)
					var wd = qlog(qR, F.qr).divideScalar(dt).add(qlog(qR, F.q).multiplyScalar(kPos))
					var W0_2 = F.w
					var w0 = W0_2.length()
					var wn = null
					var nF = V3.call(0.0, 0.0, 1.0).applyQuaternion(F.q)
					var u0 = W0_2.clone().addScaledVector(nF, (-W0_2.dot(nF)))
					var ud = wd.clone().addScaledVector(nF, (-wd.dot(nF)))
					if (((w0 > 6.0) and (wd.dot(W0_2) < 0.0)) or ((u0.length() > 6.0) and (ud.dot(u0) < 0.0))):
						wn = W0_2.clone().setLength(maxf(0.0, (w0 - (3000.0 * dt))))
					else:
						var dw_2 = wd.clone().sub(W0_2)
						var B = (((6000.0 if (a.serve or (a.swing and a.swing.serve)) else 3000.0) + (9000.0 if (kc > 0.5) else 0.0)) * dt)
						if (dw_2.length() > B):
							dw_2.setLength(B)
						wn = W0_2.clone().add(dw_2)
						if (wn.length() > 60.0):
							wn.setLength(60.0)
					var nN = V3.call(0.0, 0.0, 1.0).applyQuaternion(F.q)
					var nP = (F.np if F.np else nN)
					var c1 = nP.clone().cross(nN)
					var w1 = (c1.length() / dt)
					for i in range(0, int(8)):
						if (not (w1 > 4.5)):
							break
						var l_ = wn.length()
						if (l_ < 1e-9):
							break
						var nX = nN.clone().applyAxisAngle(wn.clone().divideScalar(l_), (l_ * dt))
						var c2 = nN.clone().cross(nX)
						if ((c2.dot(c1) >= 0.0) or ((c2.length() / dt) <= 4.5)):
							break
						wn.multiplyScalar(0.5)
					F.np = nN
					F.w = wn
					var wl = wn.length()
					if (wl > 1e-9):
						F.q.premultiply(Q3.new().setFromAxisAngle(wn.clone().divideScalar(wl), (wl * dt))).normalize()
			else:
				F.p = pR.clone()
				F.pp = null
				F.np = null
				F.dw0 = null
				F.dw = F.dw0
				F.q = qR.clone()
				F.v = V3.call(0.0, 0.0, 0.0)
				F.w = V3.call(0.0, 0.0, 0.0)
			F.pr = pR
			F.qr = qR
			var Wt = F.p.clone()
			var d = Wt.clone().sub(S0)
			var L_2 = d.length()
			var R = ((0.29 + lf) - 0.02)
			var K_ = 0.05
			if (L_2 > (R - K_)):
				var x_ = ((L_2 - (R - K_)) / K_)
				var L2 = ((R - K_) + (K_ * tanh(x_)))
				Wt = S0.clone().addScaledVector(d, (L2 / L_2))
			if (((not calm_) and F.dw) and F.dw0):
				var v1_2 = F.dw.clone().sub(F.dw0).divideScalar(dt)
				var v2 = Wt.clone().sub(F.dw).divideScalar(dt)
				var a1_2 = v1_2.length()
				var a2_2 = v2.length()
				if (((a1_2 > 0.85) and (a2_2 > 0.85)) and (v1_2.dot(v2) < ((-0.5 * a1_2) * a2_2))):
					Wt = F.dw.clone().addScaledVector(v2, ((0.5 / a2_2) * dt))
				else:
					var dv_ = v2.clone().sub(v1_2)
					var A2 = (820.0 * dt)
					if (dv_.length() > A2):
						var Wl_2 = F.dw.clone().addScaledVector(v1_2.add(dv_.setLength(A2)), dt)
						if (Wl_2.distanceTo(Wt) < 0.03):
							Wt = Wl_2
			F.dw0 = F.dw
			F.dw = Wt.clone()
			if (F.p and (((F.dw if F.dw else F.p).distanceToSquared(pR) > 1e-10) or (F.q.angleTo(qR) > 0.00001))):
				var dq = F.q.clone().multiply(qR.clone().invert())
				pq_2.position.copy((F.dw if F.dw else F.p)).add(pO.sub(pR).applyQuaternion(dq))
				pq_2.quaternion.copy(F.q)
				a._npIn = true
				gripHand(a, S0, el, V3.call(1.0, 0.0, 0.0).applyQuaternion(F.q), V3.call(0.0, 1.0, 0.0).applyQuaternion(F.q), V3.call(0.0, 0.0, 1.0).applyQuaternion(F.q), lf, tn, dtS)
				a._npIn = false
				return
	var E = a._npE
	var ax_3 = e2.end.clone().sub(S0)
	var al = ax_3.length()
	var dtE = (minf(dtS, 0.05) if ((((dtS > 0.0) and E) and ((tn - E.t) >= -0.0001)) and ((tn - E.t) < 0.12)) else ((tn - E.t) if ((E and (tn > (E.t if E.t != null else NAN))) and ((tn - E.t) < 0.1)) else 0.0))
	if (al > 0.0001):
		ax_3.divideScalar(al)
		var b = e2.mid.clone().sub(S0)
		b.addScaledVector(ax_3, (-b.dot(ax_3)))
		var bl = b.length()
		if (bl > 0.0001):
			b.divideScalar(bl)
			if ((E and E.b) and (dtE > 0.0)):
				var pb = E.b.clone().addScaledVector(ax_3, (-E.b.dot(ax_3)))
				if (pb.lengthSq() > 1e-8):
					pb.normalize()
					var an = acos(maxf(-1.0, minf(1.0, pb.dot(b))))
					var mx = (40.0 * dtE)
					if (an > mx):
						var _t16 = signf(pb.clone().cross(b).dot(ax_3))
						if not _t16:
							_t16 = 1.0
						var sg_2 = _t16
						var nb = pb.clone().applyAxisAngle(ax_3, (sg_2 * mx))
						e2.mid.addScaledVector(b, (-bl)).addScaledVector(nb, bl)
						b.copy(nb)
			a._npE = bag({"b": b.clone(), "t": tn})
	var M = a._npM
	var dtM = (minf(dtS, 0.05) if ((((dtS > 0.0) and M) and ((tn - M.t) >= -0.0001)) and ((tn - M.t) < 0.12)) else ((tn - M.t) if ((M and (tn > (M.t if M.t != null else NAN))) and ((tn - M.t) < 0.1)) else 0.0))
	if (M and (dtM > 0.0)):
		var d_2 = e2.mid.clone().sub(M.m)
		var mx_2 = (12.5 * dtM)
		if (d_2.length() > mx_2):
			e2.mid.copy(M.m).addScaledVector(d_2, (mx_2 / d_2.length()))
	a._npM = bag({"m": e2.mid.clone(), "t": tn})
	var _t17 = a._npH
	if not _t17:
		a._npH = bag({})
		_t17 = a._npH
	var H = _t17
	var dtH = (minf(dtS, 0.05) if ((((dtS > 0.0) and (H.t != null)) and ((tn - H.t) >= -0.0001)) and ((tn - H.t) < 0.12)) else ((tn - H.t) if (H.t != null) else 0.0))
	if ((dtH > 0.0) and (dtH < 0.1)):
		if ((((not calm_) and H.b) and H.a) and (e2.end.distanceTo(H.b) < 0.5)):
			var v1_3 = H.b.clone().sub(H.a).divideScalar((H.dt if H.dt else dtH))
			var v2_2 = e2.end.clone().sub(H.b).divideScalar(dtH)
			var a1_3 = v1_3.length()
			var a2_3 = v2_2.length()
			if (((a1_3 > 0.85) and (a2_3 > 0.85)) and (v1_3.dot(v2_2) < ((-0.5 * a1_3) * a2_3))):
				e2.end.copy(H.b).addScaledVector(v2_2, ((0.5 / a2_3) * dtH))
		H.a = H.b
		H.b = e2.end.clone()
		H.dt = dtH
		H.t = tn
	else:
		if ((dtH >= 0.1) or (H.t == null)):
			H.a = null
			H.b = e2.end.clone()
			H.t = tn
	if (not _hiArmG):
		var uA = e2.end.clone().sub(S0)
		var LA = uA.length()
		if (LA > 0.001):
			uA.divideScalar(LA)
			var midY = ((S0.v.y + e2.end.v.y) * 0.5)
			var hiFore = ((e2.end.v.y + 0.015) if (e2.end.v.y >= (S0.v.y - 0.3)) else midY)
			var maxElY = minf((midY - 0.015), hiFore)
			if (e2.mid.v.y > maxElY):
				var cA = S0.clone().addScaledVector(uA, e2.mid.clone().sub(S0).dot(uA))
				var rad = e2.mid.distanceTo(cA)
				var rT_2 = a.ry(a.r, a.yaw)
				var dn = V3.call(0.0, -1.0, 0.0).addScaledVector(rT_2, 0.42)
				dn.addScaledVector(uA, (-dn.dot(uA)))
				if ((dn.lengthSq() > 0.000001) and (rad > 0.0001)):
					dn.normalize()
					var loPt = cA.clone().addScaledVector(dn, rad)
					if (loPt.v.y < e2.mid.v.y):
						var curB = e2.mid.clone().sub(cA).normalize()
						var need = clampf(((e2.mid.v.y - maxElY) / maxf(0.015, (e2.mid.v.y - loPt.v.y))), 0.0, 1.0)
						var nb_2 = curB.mixin(dn, need).addScaledVector(uA, -0.0)
						nb_2.addScaledVector(uA, (-nb_2.dot(uA)))
						if (nb_2.lengthSq() > 0.000001):
							nb_2.normalize()
							e2.mid.copy(cA).addScaledVector(nb_2, rad)
							a._gBend = nb_2.clone()
							a._npE = bag({"b": nb_2.clone(), "t": tn})
							a._npM = bag({"m": e2.mid.clone(), "t": tn})
	a.joints.elR.position.copy(e2.mid)
	a.joints.haR.position.copy(e2.end)

func spinOf(i):
	i = (i if i else {})
	var _t2 = null
	if (i.top != null):
		_t2 = i.top
	else:
		var _t1 = at_({"drive": 1.0, "cut": -1.0, "side": 0.6, "knuckle": 0.0, "float": 0.1}, i.kind)
		if _t1 == null:
			_t1 = 0.0
		_t2 = _t1
	var top = _t2
	var sx = (i.sx if (i.sx != null) else (1.0 if (i.kind == "side") else 0.0))
	return {"top": top, "sx": sx}

func orient(mesh, a, b, fwd_2, sx, sy, sz, fixed = null):
	var yv = b.clone().sub(a)
	var len_ = yv.length()
	yv.normalize()
	var zv = fwd_2.clone().addScaledVector(yv, (-fwd_2.dot(yv))).normalize()
	var xv = yv.clone().cross(zv)
	mesh.position.copy(a).mixin(b, 0.5)
	mesh.quaternion.basis(xv, yv, zv)
	if (not fixed):
		mesh.scale.put(sx, len_, sz)
	else:
		mesh.scale.put(1.0, 1.0, sz)

func smoothIK(key, a, target, l1, l2, pole, dt):
	var want = ik(a, target, l1, l2, pole)
	var dir = target.clone().sub(a).normalize()
	var bend = want.mid.clone().sub(a)
	bend.addScaledVector(dir, (-bend.dot(dir)))
	if (bend.lengthSq() < 1e-8):
		bend.copy(pole).sub(a)
	bend.normalize()
	bends = (bends if bends else bag({}))
	var pref = null
	var _t1 = (swing.serve if swing else swing)
	if _t1:
		_t1 = swing.kind
	var _t2 = _t1
	if not _t2:
		_t2 = ((serve.style if serve.style else _svStyle) if serve else serve)
	var _t3 = _t2
	if not _t3:
		_t3 = ""
	var _svSty = _t3
	var _t7 = (key == "R")
	if _t7:
		var _t5 = (_svSty in ["rpend", "pend", "chopdown", "tomahawk", "rtomahawk", "yg"])
		if not _t5:
			var _t4 = ((not swing.serve) if swing else swing)
			if _t4:
				_t4 = (swing.kind == "smash")
			_t5 = _t4
		var _t6 = _t5
		if not _t6:
			_t6 = (prep.high if prep else prep)
		_t7 = _t6
	var hiSv = _t7
	if (((key == "R") or (key == "L")) and (not hiSv)):
		pref = r.clone().multiplyScalar((0.58 if (key == "R") else -0.58)).addScaledVector(UP, -0.78).addScaledVector(f, -0.24)
		pref.addScaledVector(dir, (-pref.dot(dir)))
		if (pref.lengthSq() < 0.0001):
			pref = null
		else:
			pref.normalize()
			var dp = bend.dot(pref)
			if (dp < -0.05):
				bend.addScaledVector(pref, ((-0.05 - dp) * 1.5)).addScaledVector(dir, (-bend.dot(dir))).normalize()
			if (bend.v.y > 0.1):
				bend.mixin(pref, clampf(((bend.v.y - 0.1) / 0.45), 0.0, 1.0)).addScaledVector(dir, (-bend.dot(dir))).normalize()
	var cur = at_(bends, key)
	if (not cur):
		bends[ix_(key)] = bend.clone()
		return want
	var along = cur.dot(dir)
	cur.addScaledVector(dir, (-along))
	var pl = cur.length()
	if (pl < 0.000001):
		cur.copy(bend)
	else:
		cur.divideScalar(pl)
		if (pl < 0.45):
			cur.mixin(bend, ((0.45 - pl) / 0.45)).normalize()
	if ((pref and (cur.v.y > 0.12)) and (bend.v.y < 0.2)):
		cur.mixin(pref, clampf(((cur.v.y - 0.12) / 0.35), 0.35, 1.0)).addScaledVector(dir, (-cur.dot(dir)))
		if (cur.lengthSq() < 0.000001):
			cur.copy(bend)
		else:
			cur.normalize()
	var ang = acos(clampf(cur.dot(bend), -1.0, 1.0))
	var longWay = false
	if (pref and (ang > 0.5)):
		var m_2 = cur.clone().add(bend)
		var shortMid = (m_2.normalize().dot(pref) if (m_2.lengthSq() > 0.000001) else -1.0)
		if (((shortMid < -0.05) and ((-shortMid) > (shortMid + 0.25))) and (ang > (PI * 0.42))):
			longWay = true
			ang = ((PI * 2.0) - ang)
	bendW = (bendW if bendW else bag({}))
	var fastSw = ((key == "R") and (not (not swing)))
	var wMax = (7.0 if (key[0] == "K") else (22.0 if hiSv else (24.0 if fastSw else 14.0)))
	var wWant = minf(wMax, (ang * 16.0))
	var w0 = (at_(bendW, key) if at_(bendW, key) else 0.0)
	var w = (w0 + clampf((wWant - w0), (-340.0 * dt), (340.0 * dt)))
	bendW[ix_(key)] = w
	if (ang > 0.0001):
		var step_ = minf(ang, (maxf(0.0, w) * dt))
		var ax_2 = cur.clone().cross(bend)
		if (ax_2.lengthSq() < 1e-10):
			ax_2.copy(dir)
		ax_2.normalize()
		if longWay:
			ax_2.negate()
		cur.applyAxisAngle(ax_2, step_)
	return ik(a, target, l1, l2, a.clone().add(cur))

func setGearHand(L):
	gearL = (not (not L))
	applyHand()

func applyHand():
	var L = (styleL if (styleL != null) else (not (not gearL)))
	if not is_same(L, (not (not lefty))):
		lefty = L
		r = V3.new((-f.v.z), 0.0, f.v.x).multiplyScalar((-1.0 if L else 1.0))
		bends = bag({})
		feet.reverse()
		for i_ in feet.size():
			var f_2 = feet[i_]
			if f_2.step:
				f_2.p.copy(f_2.step.to)
				f_2.yaw = f_2.step.y1
				f_2.step = null

func ry(v, a):
	return rotY(v, ((-a) if lefty else a))

func airAt(t):
	var J = jump
	if (not J):
		return 0.0
	var s = ((t - J.t0) / J.dur)
	if (s <= 0.0):
		return 0.0
	if (s >= 1.0):
		jump = null
		return 0.0
	return (((J.h * 4.0) * s) * (1.0 - s))

func local_(x, y, z, yaw_2 = 0.0):
	var r_2 = ry(r, yaw_2)
	var f_2 = ry(f, yaw_2)
	return pos.clone().addScaledVector(r_2, x).addScaledVector(f_2, z).setY(y)

func dirL(x, y, z, yaw_2 = 0.0):
	var r_2 = ry(r, yaw_2)
	var f_2 = ry(f, yaw_2)
	return r_2.multiplyScalar(x).addScaledVector(UP, y).addScaledVector(f_2, z).normalize()

func rallyTop():
	var _t1 = true
	if _t1:
		_t1 = G.inInfo
	var i = _t1
	return (not (not ((((i and (not i.smash)) and (not i.chance)) and (not i.lob)) and ((i.kind == "drive") or (i.kind == "side")))))

func driveHopSpec(o):
	return null

func standFor(p, stroke):
	var o = ([0.7, 0.42] if (stroke == "fh") else [-0.12, M2.bhStand])
	if (((absf(p.v.z) > (HALF + 0.75)) and (p.v.y < 1.3)) and (not rallyTop())):
		o[0] *= 0.78
		o[1] *= 0.8
	if (absf(p.v.z) < (HALF + 0.1)):
		o[0] *= 0.8
		o[1] = minf(o[1], (0.48 if (stroke == "fh") else M2.bhOver))
	var tx = ((p.v.x - (r.v.x * o[0])) - (f.v.x * o[1]))
	var tz = ((p.v.z - (r.v.z * o[0])) - (f.v.z * o[1]))
	if (absf(tx) < ((TW / 2.0) + 0.16)):
		var sg = (1.0 if (f.v.z < 0.0) else -1.0)
		var minZ = (HALF + 0.26)
		if ((tz * sg) < minZ):
			tz = (sg * minZ)
	return V3.new(tx, 0.0, tz)

func moveTo(target, t, dur, walk = null):
	pendMove = null
	var p1 = target.clone().setY(0.0)
	if (absf(p1.v.x) < ((TW / 2.0) + 0.16)):
		var sg = (1.0 if (f.v.z < 0.0) else -1.0)
		var minZ = (HALF + 0.24)
		if ((p1.v.z * sg) < minZ):
			p1.v.z = (sg * minZ)
	var d = p1.clone().sub(pos).setY(0.0)
	var L = d.length()
	var fast = (dur < 0.38)
	if ((not fast) and (L > 0.8)):
		p1.copy(pos).addScaledVector(d, ((L - minf(0.06, ((L - 0.8) * 0.35))) / L)).setY(0.0)
	if (((not walk) and (not move)) and (p1.distanceTo(pos.clone().setY(0.0)) < 0.08)):
		return
	if (move and (move.p1.distanceTo(p1) < 0.03)):
		return
	var Lm = p1.distanceTo(pos.clone().setY(0.0))
	var isBackMv = ((not walk) and (p1.clone().sub(pos).dot(f) < -0.18))
	var rallyD = maxf(0.24, minf(maxf(dur, (Lm * (0.33 if isBackMv else 0.3))), (Lm * (0.42 if isBackMv else 0.38))))
	move = bag({"p0": pos.clone(), "v0": vel.clone(), "p1": p1, "t0": minf(t, clock), "D": (maxf(0.32, walkT(Lm)) if walk else rallyD), "walk": (not (not walk)), "gait": ((not (not walk)) and (Lm > 0.3))})

func startPrep(contact, stroke, at, t):
	var dz = absf(contact.v.z)
	if (swing and hv):
		handV.copy(hv).multiplyScalar(0.6)
	var inTop = (clampf(spinOf(G.inInfo).top, -1.0, 1.0) if G.inInfo else 0.0)
	prep = bag({"contact": contact, "stroke": stroke, "at": at, "t0": t, "inTop": inTop, "chance": (not (not (G.inInfo and G.inInfo.chance))), "high": (contact.v.y > 1.5), "short": ((dz < (HALF + 0.45)) and (contact.v.y < 1.12)), "deep": ((dz > (HALF + 0.75)) and (contact.v.y < 1.3))})
	swing = null
	prep.chopper = (not (not ((G.chop and at_(G.chop, side)) and prep.deep)))
	prep.q = (clampf(((0.54 - (at - t)) / 0.22), 0.0, 1.0) * clampf(((0.42 - (absf(contact.v.z) - HALF)) / 0.28), 0.0, 1.0))
	if ((prep.deep and (not prep.chopper)) and rallyTop()):
		prep.deep = false
		prep.far = true
	jump = null

func startSwing(kind, stroke, contactPos, t, tc = CONTACT_LAG, pre = false):
	var P = prep
	var inTop = (P.inTop if (P and (P.inTop != null)) else (clampf(spinOf(G.inInfo).top, -1.0, 1.0) if G.inInfo else 0.0))
	var _t1 = (P.q if P else P)
	if not _t1:
		_t1 = 0.0
	var _t2 = (P.jam if P else P)
	if not _t2:
		_t2 = 0.0
	var _t3 = (P.stretch if P else P)
	if not _t3:
		_t3 = 0.0
	swing = bag({"kind": kind, "stroke": stroke, "t0": t, "tc": tc, "pre": pre, "inTop": inTop, "chance": ((not (not (P and P.chance))) or (not (not (G.inInfo and G.inInfo.chance)))), "lagB": (hand.distanceTo(P.bpos) if (P and P.bpos) else null), "p0": hand.clone(), "c": contactPos.clone(), "serve": (not (not serve)), "v0": (hv if (((not serve) and hv) and (hv.lengthSq() > handV.lengthSq())) else handV).clone().multiplyScalar(tc).clampLength(0.0, 0.12), "short": (not (not (P and P.short))), "deep": (not (not (P and P.deep))), "far": (not (not (P and P.far))), "q": _t1, "jam": _t2, "stretch": _t3})
	if ((jump and (t < jump.t0)) and (contactPos.v.y < 1.4)):
		jump = null
	prep = null
	serve = null
	ballInHand = null

func inSpin():
	return (swing.inTop if (swing and (swing.inTop != null)) else (prep.inTop if (prep and (prep.inTop != null)) else (clampf(spinOf(G.inInfo).top, -1.0, 1.0) if G.inInfo else 0.0)))

func fhPower(S, P):
	var inTop = inSpin()
	var bs = clampf((-inTop), 0.0, 1.0)
	if S:
		return clampf(((((((0.3 + ((S.power if S.power else 0.0) * 0.95)) + ((0.45 * (S.tzZ if S.tzZ else 0.7)) if (S.tz == "heavy") else 0.0)) + (0.35 if (S.deep or S.far) else 0.0)) + (bs * 0.32)) - ((S.q if S.q else 0.0) * 0.65)) - (0.55 if (S.tz == "rise") else 0.0)), 0.0, 1.0)
	if P:
		return clampf(((((0.28 + ((charge if charge else 0.0) * 0.95)) + (0.38 if P.far else 0.0)) + (bs * 0.32)) - ((P.q if P.q else 0.0) * 0.65)), 0.0, 1.0)
	return 0.0

func strokeDirs(stroke, kind, phase):
	var ph = (0.0 if (phase == "back") else (1.0 if (phase == "hit") else 2.0))
	var _t1 = func(x, y, z, yy = null):
		if yy == null:
			yy = 0.0
		return dirL(x, y, z, yy)
	var D = _t1
	var Y = SERVE_YAW
	var inTop = inSpin()
	var topK = clampf(inTop, 0.0, 1.0)
	var bsK = clampf((-inTop), 0.0, 1.0)
	var normK = ("hook" if ((kind == "shovel") or (kind == "yg")) else kind)
	var key = (("bhtop" if (((normK == "bhserve") and swing) and (swing.svKind == "drive")) else normK) if ((((((((normK == "pend") or (normK == "rpend")) or (normK == "hook")) or (normK == "chopdown")) or (normK == "tomahawk")) or (normK == "rtomahawk")) or (normK == "bhserve")) or (normK == "kicker")) else (("smash_bh" if (stroke == "bh") else "smash") if (normK == "smash") else ((normK + "_") + stroke)))
	var STYr = null
	if (key == "hookIn_fh"):
		if (ph == 0.0):
			STYr = [D.call(0.55, 0.75, -0.25), D.call(-0.55, -0.1, 0.85)]
		else:
			if (ph == 1.0):
				STYr = [D.call(0.3, 0.8, 0.5), D.call(-0.9, -0.05, 0.42)]
			else:
				STYr = [D.call(-0.4, 0.7, 0.6), D.call(-0.75, 0.0, 0.65)]
	else:
		if (key == "hookOut_fh"):
			if (ph == 0.0):
				STYr = [D.call(0.1, 0.75, 0.4), D.call(0.6, -0.1, 0.8)]
			else:
				if (ph == 1.0):
					STYr = [D.call(0.4, 0.8, 0.45), D.call(0.9, -0.05, 0.42)]
				else:
					STYr = [D.call(0.55, 0.8, 0.2), D.call(0.95, 0.0, 0.3)]
		else:
			if (key == "hookIn_bh"):
				if (ph == 0.0):
					STYr = [D.call(-0.6, -0.2, 0.3), D.call(0.2, -0.2, 1.0)]
				else:
					if (ph == 1.0):
						STYr = [D.call(-0.55, 0.1, 0.55), D.call(0.5, -0.2, 1.0)]
					else:
						STYr = [D.call(0.2, 0.6, 0.7), D.call(0.85, 0.0, 0.4)]
			else:
				if (key == "hookOut_bh"):
					if (ph == 0.0):
						STYr = [D.call(-0.75, 0.3, 0.1), D.call(-0.1, -0.2, 1.0)]
					else:
						if (ph == 1.0):
							STYr = [D.call(-0.65, 0.5, 0.35), D.call(-0.45, -0.2, 1.0)]
						else:
							STYr = [D.call(-0.7, 0.6, 0.2), D.call(-0.85, 0.0, 0.4)]
				else:
					if (key == "pend"):
						if (ph == 0.0):
							STYr = [D.call(0.94, -0.1, -0.22, Y), D.call(-0.3, 0.18, 0.94, Y)]
						else:
							if (ph == 1.0):
								STYr = [D.call(0.02, -0.97, 0.24, Y), D.call(-0.86, 0.22, 0.46, Y)]
							else:
								STYr = [D.call(-0.92, 0.66, 0.02, Y), D.call(-0.46, 0.32, 0.83, Y)]
					else:
						if (key == "chop_fh"):
							if (ph == 0.0):
								STYr = [D.call(0.55, 0.75, -0.25), D.call(-0.15, 0.55, 0.8)]
							else:
								if (ph == 1.0):
									STYr = [D.call(0.85, 0.15, 0.4), D.call(0.0, 0.68, 0.72)]
								else:
									STYr = [D.call(0.3, -0.72, 0.62), D.call(-0.25, 0.8, 0.55)]
						else:
							if (key == "chop_bh"):
								if (ph == 0.0):
									STYr = [D.call((-0.46 - (0.12 * bsK)), (0.84 - (0.14 * bsK)), (-0.16 + (0.12 * bsK))), D.call(0.14, ((0.46 - (0.18 * topK)) + (0.18 * bsK)), ((0.86 + (0.09 * topK)) - (0.12 * bsK)))]
								else:
									if (ph == 1.0):
										STYr = [D.call((-0.72 - (0.12 * bsK)), (0.22 - (0.12 * bsK)), (0.5 + (0.15 * bsK))), D.call(0.04, ((0.58 - (0.24 * topK)) + (0.24 * bsK)), ((0.78 + (0.15 * topK)) - (0.22 * bsK)))]
									else:
										STYr = [D.call((-0.24 - (0.06 * bsK)), ((-0.76 - (0.1 * topK)) + (0.44 * bsK)), ((0.54 - (0.08 * topK)) + (0.36 * bsK))), D.call((0.2 - (0.08 * bsK)), ((0.74 - (0.18 * topK)) + (0.16 * bsK)), ((0.64 + (0.16 * topK)) - (0.22 * bsK)))]
							else:
								if (key == "push_fh"):
									if (ph == 0.0):
										STYr = [D.call(0.8, 0.15, 0.35), D.call(-0.05, 0.6, 0.8)]
									else:
										if (ph == 1.0):
											STYr = [D.call(0.75, 0.1, 0.6), D.call(0.0, 0.72, 0.68)]
										else:
											STYr = [D.call(0.55, 0.05, 0.8), D.call(0.0, 0.78, 0.6)]
								else:
									if (key == "push_bh"):
										if (ph == 0.0):
											STYr = [D.call(-0.75, 0.2, 0.4), D.call(0.05, 0.6, 0.8)]
										else:
											if (ph == 1.0):
												STYr = [D.call(-0.7, 0.1, 0.65), D.call(0.0, 0.72, 0.68)]
											else:
												STYr = [D.call(-0.45, 0.05, 0.85), D.call(0.0, 0.78, 0.6)]
									else:
										if (key == "chopBlock_bh"):
											if (ph == 0.0):
												STYr = [D.call(-0.7, 0.5, 0.3), D.call(0.15, 0.5, 0.85)]
											else:
												if (ph == 1.0):
													STYr = [D.call(-0.75, 0.2, 0.55), D.call(0.2, 0.6, 0.78)]
												else:
													STYr = [D.call(-0.45, -0.04, 0.85), D.call(0.35, 0.68, 0.62)]
										else:
											if (key == "chopBlock_fh"):
												if (ph == 0.0):
													STYr = [D.call(0.7, 0.5, 0.3), D.call(-0.15, 0.5, 0.85)]
												else:
													if (ph == 1.0):
														STYr = [D.call(0.75, 0.2, 0.55), D.call(-0.2, 0.6, 0.78)]
													else:
														STYr = [D.call(0.45, -0.04, 0.85), D.call(-0.35, 0.68, 0.62)]
											else:
												if (key == "smash"):
													if (ph == 0.0):
														STYr = [D.call(0.92, 0.3, -0.25), D.call(-0.15, -0.2, 1.0)]
													else:
														if (ph == 1.0):
															STYr = [D.call(0.85, 0.32, 0.4), D.call(0.0, -0.28, 1.0)]
														else:
															STYr = [D.call(-0.35, 0.5, 0.75), D.call(-0.7, -0.35, 0.6)]
												else:
													if (key == "smash_bh"):
														if (ph == 0.0):
															STYr = [D.call(-0.58, -0.78, -0.22), D.call(0.14, -0.26, 0.95)]
														else:
															if (ph == 1.0):
																STYr = [D.call(-0.24, 0.34, 0.91), D.call(0.02, -0.24, 0.97)]
															else:
																STYr = [D.call(0.62, 0.56, 0.55), D.call(-0.14, -0.32, 0.93)]
													else:
														if (key == "rpend"):
															if (ph == 0.0):
																STYr = [D.call(-0.34, -0.92, 0.18, Y), D.call(0.32, 0.14, 0.94, Y)]
															else:
																if (ph == 1.0):
																	STYr = [D.call(0.46, -0.74, 0.49, Y), D.call(0.64, 0.26, 0.72, Y)]
																else:
																	STYr = [D.call(0.95, 0.42, 0.18, 0.0), D.call(0.16, 0.38, 0.91, 0.0)]
														else:
															if (key == "hook"):
																if (ph == 0.0):
																	STYr = [D.call(-0.34, -0.18, 0.92, Y), D.call(0.44, 0.32, 0.84, Y)]
																else:
																	if (ph == 1.0):
																		STYr = [D.call(0.38, -0.16, 0.91, Y), D.call(0.78, 0.28, 0.56, Y)]
																	else:
																		STYr = [D.call(0.88, 0.22, 0.42, 0.0), D.call(0.36, 0.36, 0.86, 0.0)]
															else:
																if (key == "chopdown"):
																	if (ph == 0.0):
																		STYr = [D.call(0.12, 0.98, -0.14, Y), D.call(-0.22, 0.12, 0.97, Y)]
																	else:
																		if (ph == 1.0):
																			STYr = [D.call(0.42, -0.05, 0.91, Y), D.call(-0.1, 0.68, 0.73, Y)]
																		else:
																			STYr = [D.call(0.1, -0.9, 0.42, Y), D.call(-0.08, 0.76, 0.64, Y)]
																else:
																	if (key == "tomahawk"):
																		if (ph == 0.0):
																			STYr = [D.call(-0.06, 0.98, -0.2, 0.0), D.call(0.88, 0.06, 0.47, 0.0)]
																		else:
																			if (ph == 1.0):
																				STYr = [D.call(0.5, -0.72, 0.48, 0.0), D.call(0.88, 0.18, 0.44, 0.0)]
																			else:
																				STYr = [D.call(0.72, -0.64, 0.26, 0.0), D.call(0.82, 0.26, 0.51, 0.0)]
																	else:
																		if (key == "kicker"):
																			if (ph == 0.0):
																				STYr = [D.call(0.9, 0.18, -0.4, Y), D.call(0.05, -0.24, 0.97, Y)]
																			else:
																				if (ph == 1.0):
																					STYr = [D.call(0.7, 0.38, 0.6, Y), D.call(-0.02, -0.24, 0.97, Y)]
																				else:
																					STYr = [D.call(-0.38, 0.82, 0.43, Y), D.call(-0.42, -0.28, 0.86, Y)]
																		else:
																			if (key == "bhtop"):
																				if (ph == 0.0):
																					STYr = [D.call(-0.9, -0.32, 0.28, -0.35), D.call(0.28, -0.12, 0.95, -0.35)]
																				else:
																					if (ph == 1.0):
																						STYr = [D.call(-0.48, 0.22, 0.85, -0.35), D.call(0.32, -0.28, 0.9, -0.35)]
																					else:
																						STYr = [D.call(0.46, 0.68, 0.57, -0.35), D.call(0.42, -0.1, 0.9, -0.35)]
																			else:
																				if (key == "rtomahawk"):
																					if (ph == 0.0):
																						STYr = [D.call(0.08, 0.98, -0.18, Y), D.call(-0.88, 0.06, 0.47, Y)]
																					else:
																						if (ph == 1.0):
																							STYr = [D.call(-0.48, -0.72, 0.5, Y), D.call(-0.88, 0.18, 0.44, Y)]
																						else:
																							STYr = [D.call(-0.68, -0.68, 0.26, Y), D.call(-0.82, 0.26, 0.51, Y)]
																				else:
																					if (key == "bhserve"):
																						if (ph == 0.0):
																							STYr = [D.call(-0.92, -0.12, 0.22, -0.36), D.call(0.38, 0.22, 0.9, -0.36)]
																						else:
																							if (ph == 1.0):
																								STYr = [D.call(-0.52, -0.14, 0.84, -0.36), D.call(0.58, 0.24, 0.78, -0.36)]
																							else:
																								STYr = [D.call(0.48, 0.2, 0.85, -0.36), D.call(0.56, 0.34, 0.75, -0.36)]
																					else:
																						if (key == "drive_bh"):
																							if (ph == 0.0):
																								STYr = [D.call(((-0.6 + (0.04 * topK)) + (0.06 * bsK)), ((-0.72 + (0.16 * topK)) - (0.12 * bsK)), (-0.26 + (0.1 * topK))), D.call(0.18, ((-0.36 - (0.16 * topK)) + (0.16 * bsK)), ((0.92 - (0.06 * topK)) + (0.04 * bsK)))]
																							else:
																								if (ph == 1.0):
																									STYr = [D.call(((-0.34 - (0.04 * topK)) + (0.08 * bsK)), ((0.22 - (0.06 * topK)) + (0.2 * bsK)), ((0.91 + (0.04 * topK)) - (0.05 * bsK))), D.call(0.04, ((-0.34 - (0.14 * topK)) + (0.12 * bsK)), ((0.94 - (0.06 * topK)) + (0.03 * bsK)))]
																								else:
																									STYr = [D.call(((0.6 - (0.06 * topK)) - (0.1 * bsK)), ((0.54 - (0.16 * topK)) + (0.22 * bsK)), ((0.58 + (0.16 * topK)) - (0.14 * bsK))), D.call(-0.16, ((-0.38 - (0.1 * topK)) + (0.06 * bsK)), 0.91)]
																						else:
																							if (key == "flick_fh"):
																								if (ph == 0.0):
																									STYr = [D.call(0.75, -0.15, 0.5), D.call(-0.15, 0.15, 1.0)]
																								else:
																									if (ph == 1.0):
																										STYr = [D.call(0.6, 0.25, 0.75), D.call(-0.1, -0.1, 1.0)]
																									else:
																										STYr = [D.call(0.1, 0.75, 0.6), D.call(-0.4, -0.2, 0.9)]
																							else:
																								if (key == "banana_bh"):
																									if (ph == 0.0):
																										STYr = [D.call(-0.35, -0.7, 0.45), D.call(0.6, 0.1, 0.75)]
																									else:
																										if (ph == 1.0):
																											STYr = [D.call(-0.6, 0.1, 0.75), D.call(0.35, 0.2, 0.9)]
																										else:
																											STYr = [D.call(0.3, 0.6, 0.75), D.call(-0.2, 0.2, 0.95)]
																								else:
																									if (key == "strawberry_bh"):
																										if (ph == 0.0):
																											STYr = [D.call(-0.1, -0.9, 0.35), D.call(-0.4, 0.1, 0.9)]
																										else:
																											if (ph == 1.0):
																												STYr = [D.call(-0.2, -0.5, 0.8), D.call(-0.3, 0.25, 0.9)]
																											else:
																												STYr = [D.call(0.4, 0.3, 0.85), D.call(0.3, 0.3, 0.9)]
	if (jp and (key == "hookOut_fh")):
		return at_([[D.call(0.1, 0.75, 0.4), D.call(0.35, -0.1, 0.95)], [D.call(0.4, 0.8, 0.45), D.call(0.6, -0.05, 0.8)], [D.call(0.55, 0.8, 0.2), D.call(0.75, 0.0, 0.65)]], ph)
	if STYr:
		var r_2 = STYr
		var SVK = {"pend": 1.0, "rpend": 1.0, "hook": 1.0, "tomahawk": 1.0, "rtomahawk": 1.0, "kicker": 1.0, "chopdown": 1.0, "bhserve": 1.0, "bhtop": 1.0}
		var sv = (swing if (swing and swing.serve) else serve)
		if (at_(SVK, key) and sv):
			var k = (sv.svKind if is_same(sv, swing) else sv.kind)
			var top = (sv.svTop if (sv.svTop != null) else (1.0 if ((k == "drive") or ((k == "side") and (sv.depth == "long"))) else -1.0))
			var th = ((key == "tomahawk") or (key == "rtomahawk"))
			var cd = (key == "chopdown")
			var basePitch = ((68.0 if cd else (58.0 if th else 62.0)) if (k == "cut") else ((42.0 if cd else (36.0 if th else 38.0)) if (k == "knuckle") else ((-10.0 if cd else (-16.0 if th else -14.0)) if (k == "drive") else (((18.0 if cd else (-30.0 if th else -18.0)) if (top > 0.0) else (46.0 if cd else (42.0 if th else 38.0))) if (k == "side") else 0.0))))
			var pMul = (at_([0.62, 1.0, 0.9], ph) if th else (at_([0.58, 1.0, 0.92], ph) if cd else at_([0.72, 1.0, 0.92], ph)))
			var rad = (((basePitch * pMul) * PI) / 180.0)
			var n = r_2[1]
			if (is_same(sv, swing) and sv.svAim):
				n.addScaledVector(V3.new(1.0, 0.0, 0.0), (((sv.svAim * (ax if ax else 1.0)) * 0.6) * at_([0.45, 1.0, 0.6], ph)))
			var hl = sqrt(n.v.x * n.v.x + n.v.z * n.v.z)
			if (hl > 0.0001):
				n.put(((n.v.x / hl) * cos(rad)), sin(rad), ((n.v.z / hl) * cos(rad))).normalize()
			var r0x = r_2[0].v.x
			r_2[0].addScaledVector(n, (-r_2[0].dot(n)))
			if (r_2[0].lengthSq() < 0.08):
				var alt = UP.clone().cross(n)
				if (alt.lengthSq() < 0.04):
					alt.put(1.0, 0.0, 0.0).cross(n)
				if ((r0x != 0.0) and is_same(signf(alt.v.x), signf((-r0x)))):
					alt.negate()
				r_2[0].copy(alt)
			r_2[0].normalize()
		return r_2
	if (stroke == "fh"):
		if (phase == "back"):
			return ([dirL(0.95, 0.35, -0.1), dirL(-0.2, 0.6, 1.0)] if (kind == "cut") else [dirL(0.6, -0.35, -0.72), dirL(-0.1, -0.4, 0.92)])
		if (phase == "hit"):
			return [dirL(0.85, 0.35, 0.25), (dirL(0.0, 0.75, 0.7) if (kind == "cut") else dirL(0.0, -0.35, 1.0))]
		return [dirL(-0.25, 0.8, 0.45), dirL(-0.6, (0.6 if (kind == "cut") else -0.2), 0.6)]
	if (phase == "back"):
		return [dirL(-0.75, 0.35, 0.1), dirL(0.1, (((0.6 - (0.2 * topK)) + (0.16 * bsK)) if (kind == "cut") else -0.2), 1.0)]
	if (phase == "hit"):
		return [dirL(-0.7, 0.45, 0.35), (dirL(0.0, ((0.72 - (0.22 * topK)) + (0.16 * bsK)), ((0.7 + (0.14 * topK)) - (0.16 * bsK))) if (kind == "cut") else dirL(0.0, -0.3, 1.0))]
	return [dirL(0.2, 0.9, 0.3), dirL(0.5, (((0.5 - (0.15 * topK)) + (0.2 * bsK)) if (kind == "cut") else -0.1), 0.8)]

func focusNow():
	return focus

func followPoint(S, hit):
	var fh = (S.stroke == "fh")
	var inTop = (S.inTop if (S.inTop != null) else 0.0)
	var topK = clampf(inTop, 0.0, 1.0)
	var bsK = clampf((-inTop), 0.0, 1.0)
	var sk = ("hook" if ((S.kind == "shovel") or (S.kind == "yg")) else S.kind)
	var FOL = {"tomahawk": [0.44, -0.34, 0.28], "rtomahawk": [-0.4, -0.36, 0.24], "bhserve": ([0.52, 0.22, 0.28] if (S.svKind == "drive") else [0.48, -0.08, 0.3]), "hook": [0.42, 0.08, 0.34], "kicker": [-0.34, 0.52, 0.42], "flick": [-0.12, 0.2, 0.18], "banana": ([0.1, 0.36, 0.1] if pen else [0.32, 0.14, 0.14]), "strawberry": ([0.14, 0.32, 0.14] if pen else [0.34, 0.1, 0.18]), "hookIn": ([-0.42, 0.28, 0.32] if fh else [0.4, 0.44, 0.25]), "hookOut": ([0.34, 0.42, 0.12] if fh else [-0.16, 0.46, 0.4]), "pend": [-0.52, 0.14, 0.28], "rpend": [0.48, 0.16, 0.28], "chopdown": [0.06, -0.48, 0.28], "smash": [-0.42, -0.95, 0.3], "chop": ([-0.1, -0.6, 0.38] if fh else [(0.1 - (0.02 * topK)), ((-0.54 - (0.14 * topK)) + (0.2 * bsK)), ((0.38 - (0.15 * topK)) + (0.24 * bsK))]), "chopBlock": ([-0.13, -0.12, 0.14] if fh else [0.13, -0.12, 0.14]), "push": ([-0.04, -0.04, 0.2] if fh else [0.04, -0.04, 0.2])}
	var o = (at_(FOL, sk) if at_(FOL, sk) else (([-0.28, 0.28, 0.34] if (sk == "drive") else [-0.14, -0.06, 0.36]) if S.serve else (([-0.32, 0.55, 0.22] if fh else [0.32, ((0.22 - (0.06 * topK)) + (0.16 * bsK)), ((0.22 + (0.08 * topK)) - (0.06 * bsK))]) if (sk == "drive") else ([-0.14, -0.2, 0.2] if fh else [0.14, ((-0.18 - (0.08 * topK)) + (0.06 * bsK)), ((0.2 - (0.05 * topK)) + (0.14 * bsK))]))))
	var p = hit.clone().addScaledVector(r, o[0]).addScaledVector(UP, o[1]).addScaledVector(f, o[2])
	if ((not S.serve) and (((sk == "drive") or (sk == "hookIn")) or (sk == "hookOut"))):
		var top = (h + 0.66)
		if (p.v.y > top):
			p.v.y = (top + ((p.v.y - top) * 0.25))
	if ((((not S.serve) and (sk == "drive")) and (not fh)) and shR):
		var rT = ry(r, yaw)
		var fT = ry(f, yaw)
		var F0 = BHD.fin
		var FT = BHD.finTop
		var FB = BHD.finBack
		var fx = ((F0[0] + ((FT[0] - F0[0]) * topK)) + ((FB[0] - F0[0]) * bsK))
		var fy = ((F0[1] + ((FT[1] - F0[1]) * topK)) + ((FB[1] - F0[1]) * bsK))
		var fz = ((F0[2] + ((FT[2] - F0[2]) * topK)) + ((FB[2] - F0[2]) * bsK))
		p.mixin(shR.clone().addScaledVector(rT, fx).addScaledVector(fT, fy).addScaledVector(UP, fz), 0.78)
	if (((not S.serve) and (sk == "drive")) and fh):
		var fp = fhPower(S, null)
		var end = local_((0.03 - (0.12 * fp)), ((h + 0.44) + (0.07 * fp)), (0.64 - (0.04 * fp)), (0.24 + (0.14 * fp)))
		p.mixin(end, 0.78)
	else:
		if (((not S.serve) and fh) and ((sk == "hookIn") or (sk == "hookOut"))):
			var end_2 = local_((-0.12 if (sk == "hookIn") else 0.3), (h + (0.4 if (sk == "hookIn") else 0.52)), (0.64 if (sk == "hookIn") else 0.4), 0.35)
			p.mixin(end_2, (0.75 if (sk == "hookIn") else 0.3))
	if (sk == "smash"):
		if fh:
			var end_3 = local_(-0.2, (h + 0.46), 0.44, 0.35)
			p.copy(hit).mixin(end_3, 0.9)
			if shR:
				var rT_2 = ry(r, yaw)
				var fT_2 = ry(f, yaw)
				p.copy(shR).addScaledVector(rT_2, -0.3).addScaledVector(fT_2, 0.32).addScaledVector(UP, -0.04)
		else:
			var end_4 = local_(0.34, (h + 0.52), 0.5, -0.24)
			p.copy(hit).mixin(end_4, 0.88)
			if shR:
				var rT_3 = ry(r, yaw)
				var fT_3 = ry(f, yaw)
				p.copy(shR).addScaledVector(rT_3, 0.34).addScaledVector(fT_3, 0.44).addScaledVector(UP, 0.14)
	if (S.serve and S.svTop):
		var k = S.svKind
		p.v.y += (0.26 if (k == "drive") else (-0.18 if (k == "cut") else (0.13 if ((S.svTop if S.svTop != null else NAN) > 0.0) else -0.07)))
		if (k == "cut"):
			p.addScaledVector(f, 0.12)
	if ((S.serve and shR) and (sk == "pend")):
		var across = shR.clone().addScaledVector(r, -0.36).addScaledVector(UP, (-0.04 if (S.svKind == "cut") else 0.18)).addScaledVector(f, 0.39)
		p.mixin(across, 0.64)
	if ((S.serve and shR) and (sk == "rpend")):
		var away = shR.clone().addScaledVector(r, 0.4).addScaledVector(UP, (-0.02 if (S.svKind == "cut") else 0.14)).addScaledVector(f, 0.34)
		p.mixin(away, 0.64)
	if ((S.serve and shR) and (sk == "hook")):
		var hkAim = ((S.svAim if S.svAim else 0.0) * (-1.0 if lefty else 1.0))
		var wrap_ = shR.clone().addScaledVector(r, (0.34 + (0.18 * hkAim))).addScaledVector(UP, (-0.06 if (S.svKind == "cut") else 0.08)).addScaledVector(f, 0.38)
		p.mixin(wrap_, 0.64)
	if ((S.serve and shR) and (sk == "tomahawk")):
		var out = shR.clone().addScaledVector(r, 0.42).addScaledVector(UP, (-0.04 if (S.svKind == "drive") else (-0.3 if (S.svKind == "cut") else -0.22))).addScaledVector(f, 0.32)
		p.mixin(out, 0.68)
	if ((S.serve and shR) and (sk == "rtomahawk")):
		var slash = shR.clone().addScaledVector(r, -0.36).addScaledVector(UP, (-0.06 if (S.svKind == "drive") else -0.32)).addScaledVector(f, 0.32)
		p.mixin(slash, 0.66)
	if (S.serve and shR):
		var d = p.clone().sub(shR)
		var L = d.length()
		var cap = (0.56 if (sk == "hook") else (0.56 if (sk == "rpend") else (0.58 if (sk == "kicker") else 0.57)))
		if (L > cap):
			p.copy(shR).addScaledVector(d, (cap / L))
	if (sk == "chop"):
		p.v.y = maxf(p.v.y, 0.3)
	return p

func update(t, dt):
	if in_match:
		var ph = G.phase
		if not is_same(ph, _gph):
			_gph = ph
			_phT = t
			_arrT = null
			_wb = 0.0
			_wp = 0.0
		var free_ = (((not prep) and (not swing)) and (not (serve and serve.kind)))
		var on_ = ((free_ and (not G.tut)) and (((ph == "fail") or (ph == "pause")) or (ph == "serveWait")))
		var rt = 0.0
		if on_:
			if (ph == "fail"):
				rt = (1.0 if ((t - _phT) > 0.12) else 0.0)
			else:
				if (ph == "pause"):
					rt = 1.0
				else:
					if is_same(side, G.server):
						if move:
							_arrT = null
						else:
							if (_arrT == null):
								_arrT = t
						rt = (1.0 if (((_arrT == null) or ((t - _arrT) < 0.16)) and ((move and move.walk) or ((_rx if _rx else 0.0) > 0.02))) else 0.0)
					else:
						var S_ = at_(mates, G.server)
						rt = (1.0 if ((move and move.walk) or (S_ and ((S_._rx if S_._rx else 0.0) > 0.35))) else 0.0)
		if (((((ph == "pause") and on_) and (not _wp)) and (not move)) and ((t - _phT) > 0.12)):
			_wp = 1.0
			var tg = V3.new(clampf((pos.v.x * 0.55), -0.65, 0.65), 0.0, at_(HOME_Z, side))
			if (tg.distanceTo(pos.clone().setY(0.0)) > 0.55):
				moveTo(tg, t, 0.0, true)
		var r0 = (_rx if _rx else 0.0)
		_rx = (r0 + ((rt - r0) * minf(1.0, (dt * (5.8 if (rt > r0) else 4.6)))))
		if ((not on_) and (not free_)):
			_rx = 0.0
		if (((ph == "serveWait") and is_same(side, G.server)) and ((_rx if _rx != null else NAN) < 0.1)):
			if (_setT == null):
				_setT = t
		else:
			_setT = null
		_svReady = ((_setT != null) and ((t - _setT) > 0.32))
	var P_ = prep
	if ((((P_ and P_.short) and (not P_.high)) and P_.contact) and (not swing)):
		var dz = absf(P_.contact.v.z)
		var pl_ = (G.cpuPlan if (G.cpuPlan and is_same(G.receiver, side)) else null)
		var atk_ = ((pl_.kind in ["drive", "hookIn", "hookOut", "smash", "loop"]) if pl_ else pl_)
		var top_ = (spinOf(G.inInfo).top if G.inInfo else 0.0)
		if ((atk_ and (((P_.contact.v.y > 0.86) and (dz > (HALF - 0.05))) or ((P_.contact.v.y > 0.95) and (dz > (HALF - 0.15))))) or ((((not pl_) and (top_ > 0.15)) and (P_.contact.v.y > 0.9)) and (dz > (HALF + 0.05)))):
			P_.short = false
	var F = _inr
	if (((F and F.clean) and F.shown) and hand.equals(F.shown)):
		hand.copy(F.clean)
	else:
		if (((F and F.raw) and F.shown) and hand.equals(F.shown)):
			hand.copy(F.raw)
	if (pendMove and (t >= (pendMove.at if pendMove.at != null else NAN))):
		var m_2 = pendMove
		moveTo(m_2.p, t, m_2.dur)
	var prev = pos.clone()
	if move:
		var m_3 = move
		var s = clampf(((t - m_3.t0) / m_3.D), 0.0, 1.0)
		var s3 = ((s * s) * s)
		var s4 = (s3 * s)
		var s5 = (s4 * s)
		var H0 = (((1.0 - (10.0 * s3)) + (15.0 * s4)) - (6.0 * s5))
		var H1 = (((s - (6.0 * s3)) + (8.0 * s4)) - (3.0 * s5))
		var H5 = (((10.0 * s3) - (15.0 * s4)) + (6.0 * s5))
		if m_3.walk:
			var d_ = m_3.p1.clone().sub(m_3.p0).setY(0.0)
			var L_ = d_.length()
			var w_ = ((walkD(L_, (t - m_3.t0)) / L_) if (L_ > 0.0001) else 1.0)
			pos.copy(m_3.p0).addScaledVector(d_, w_).addScaledVector(m_3.v0, (H1 * m_3.D))
		else:
			pos.put(0.0, 0.0, 0.0).addScaledVector(m_3.p0, H0).addScaledVector(m_3.v0, (H1 * m_3.D)).addScaledVector(m_3.p1, H5)
		if (s >= 1.0):
			move = null
	if (((in_match and (not serve)) and (not (swing and swing.serve))) and (absf(pos.v.x) < ((TW / 2.0) + 0.14))):
		var sg = (1.0 if (f.v.z < 0.0) else -1.0)
		var minZ = (HALF + 0.24)
		if ((pos.v.z * sg) < minZ):
			pos.v.z = (sg * minZ)
	var d__2 = pos.clone().sub(prev)
	d__2.v.y = 0.0
	var m_ = (4.9 * maxf(dt, 0.001))
	if (d__2.length() > m_):
		d__2.setLength(m_)
		pos.v.x = (prev.v.x + d__2.v.x)
		pos.v.z = (prev.v.z + d__2.v.z)
	var idt = (1.0 / maxf(dt, 0.001))
	var v = pos.clone().sub(prev).multiplyScalar(idt)
	var a = v.clone().sub(vel).multiplyScalar(idt)
	if (a.length() > 14.0):
		a.setLength(14.0)
	vel.copy(v)
	acc.mixin(a, clampf((dt * 9.0), 0.0, 1.0))
	var speed = v.length()
	var yawT = 0.0
	var hipT = 0.0
	var hT = 0.76
	var leanT = 0.17
	var shiftT = 0.0
	var fwdT = 0.0
	var shTiltT = 0.0
	var handTarget = local_(0.15, 0.92, 0.5)
	var dirs = ([dirL(-0.05, 0.6, 0.8), dirL(-0.3, -0.72, 0.62)] if pen else [dirL(-0.25, 0.15, 0.96), dirL(-0.96, 0.03, -0.25)])
	var handDirect = null
	var hw = 11.0
	if pen:
		dirs = [dirL(-0.05, 0.6, 0.8), dirL(-0.3, -0.72, 0.62)]
	if (shR and (not serve)):
		var _t1 = null
		var x = 0.07
		var y = 0.43
		var z = -0.19
		_t1 = shR.clone().addScaledVector(ry(r, yaw), x).addScaledVector(ry(f, yaw), y).addScaledVector(UP, z)
		handTarget = _t1
	if ((((isPreview and (not vpose)) and (not swing)) and (not prep)) and (not serve)):
		hT = 0.855
		leanT = 0.045
		yawT = -0.08
		hipT = -0.04
		handTarget = (shR.clone().addScaledVector(ry(r, yaw), 0.11).addScaledVector(ry(f, yaw), 0.18).addScaledVector(UP, -0.4) if shR else local_(0.26, 0.92, 0.18))
		dirs = ([dirL(0.08, -0.22, 0.96), dirL(-0.35, -0.84, 0.42)] if pen else [dirL(0.14, -0.34, 0.92), dirL(-0.92, -0.08, 0.36)])
	if ((((_swE and _swE.fh) and (not prep)) and (not swing)) and (not serve)):
		var k_ = smooth(clampf(((t - _swE.t) / 0.32), 0.0, 1.0))
		if (k_ < 1.0):
			handTarget = handTarget.clone().addScaledVector(ry(f, yaw), (0.2 * (1.0 - k_))).addScaledVector(ry(r, yaw), (0.07 * (1.0 - k_)))
	_svStyle = null
	if serve:
		var s_2 = serve
		var tossK = (clampf(((t - s_2.t0) / (s_2.T if s_2.T else TOSS_T)), 0.0, 1.0) if s_2.t0 else 0.0)
		var stS = ("hook" if ((s_2.style == "shovel") or (s_2.style == "yg")) else (s_2.style if s_2.style else null))
		_svStyle = stS
		var kS = clampf(((0.975 if s_2.high else TOSS_HIT) - (SERVE_TC / (s_2.T if s_2.T else TOSS_T))), 0.3, 0.92)
		var bkRaw = clampf((tossK / (kS * (0.84 if (((stS == "pend") or (stS == "rpend")) or (stS == "hook")) else 1.0))), 0.0, 1.0)
		var _t2 = null
		var x_2 = bkRaw
		_t2 = ((0.45 * smooth(x_2)) + (0.55 * (1.0 - ((1.0 - x_2) * (1.0 - x_2)))))
		var bk = _t2
		var mv = move
		var arr = (clampf(((t - mv.t0) / mv.D), 0.0, 1.0) if (mv and (mv.p0.distanceTo(mv.p1) > 0.25)) else 1.0)
		var svSet = (1.0 - (_rx if _rx else 0.0))
		var ak = (smooth(clampf(((arr - 0.45) / 0.5), 0.0, 1.0)) * svSet)
		var ay = (smooth(clampf(((arr - 0.05) / 0.55), 0.0, 1.0)) * svSet)
		var breathe = (((1.0 - bk) * ak) * sin(((t * 2.4) + side)))
		var preK = (0.35 + (0.65 * bk))
		yawT = ((-0.68 - (0.44 * bk)) * ay)
		hipT = ((-0.5 - (0.24 * bk)) * ay)
		hT = ((0.76 + (0.015 * (1.0 - ak))) + (0.008 * breathe))
		leanT = (0.18 + ((0.14 + (0.14 * tossK)) * ak))
		shiftT = ((0.03 + (0.045 * bk)) * ak)
		fwdT = ((-0.03 * bk) * ak)
		if (stS == "bhserve"):
			yawT = ((0.28 + (0.24 * bk)) * ay)
			hipT = ((0.18 + (0.16 * bk)) * ay)
			leanT = (0.18 + ((0.08 + (0.12 * tossK)) * ak))
			shiftT = ((-0.025 - (0.045 * bk)) * ak)
			shTiltT = ((-0.045 * bk) * ak)
		var SV_ST = at_({"pend": [-0.84, 0.04, -0.02], "rpend": [-0.82, 0.06, -0.03], "hook": [-0.54, 0.08, -0.05], "tomahawk": [-0.46, -0.02, 0.02], "rtomahawk": [-0.46, -0.02, 0.02], "kicker": [-0.86, 0.04, -0.03], "chopdown": [-0.56, -0.02, 0.02]}, stS)
		if SV_ST:
			yawT = ((SV_ST[0] - (0.28 * bk)) * ay)
			leanT += ((SV_ST[1] * preK) * ak)
			hT += ((SV_ST[2] * preK) * ak)
		if (stS != "bhserve"):
			var sink = smooth(clampf(((tossK - 0.28) / 0.56), 0.0, 1.0))
			hT -= ((((0.068 + (0.02 if (((stS == "hook") or (stS == "rpend")) or (stS == "kicker")) else 0.0)) + (0.04 if s_2.high else 0.0)) * sink) * ak)
			leanT += (((0.085 if (stS == "hook") else 0.055) * sink) * ak)
			if (stS == "hook"):
				var hkAim0 = ((s_2.aim if s_2.aim else 0.0) * (-1.0 if lefty else 1.0))
				var hkDir0 = (0.95 if (hkAim0 > 0.0) else (0.22 if (hkAim0 < 0.0) else 0.62))
				shiftT = (((-0.045 * hkDir0) * bk) * ak)
				shTiltT = (((0.04 - (0.03 * hkDir0)) * bk) * ak)
			else:
				shTiltT = (((0.058 if (stS == "rpend") else (0.045 if ((stS == "tomahawk") or (stS == "rtomahawk")) else 0.065)) * bk) * ak)
		if s_2.squat:
			hT -= (0.065 * smooth(clampf(((tossK - 0.5) / 0.5), 0.0, 1.0)))
		if ((s_2.stance == "chin") and (stS != "bhserve")):
			leanT += ((0.05 * ak) * (1.0 - bk))
			hT -= ((0.02 * ak) * (1.0 - bk))
		if (s_2.stance == "crouch"):
			var up = smooth(clampf((tossK / 0.35), 0.0, 1.0))
			hT -= ((0.16 * ak) * (1.0 - up))
			leanT += ((0.13 * ak) * (1.0 - up))
		var SY = SERVE_YAW
		var _t4 = null
		if shR:
			var _t3 = func(x_3, y_2, z_2):
				return shR.clone().addScaledVector(ry(r, yaw), x_3).addScaledVector(ry(f, yaw), y_2).addScaledVector(UP, z_2)
			_t4 = _t3
		else:
			_t4 = null
		var relS = _t4
		if (not s_2.stance):
			var q = rnd()
			s_2.stance = ("chin" if (q < 0.35) else ("waist" if (q < 0.75) else "crouch"))
		var _t8 = null
		if (stS == "bhserve"):
			_t8 = local_(-0.1, 0.86, 0.3, 0.3)
		else:
			var _t7 = null
			if relS:
				var _t6 = null
				if (s_2.stance == "chin"):
					_ck = (ak if (_ck == null) else (_ck + ((ak - _ck) * minf(1.0, (dt * 5.0)))))
					var _t5 = null
					var c_ = (1.0 - _ck)
					_t5 = relS.call((-0.1 + (0.08 * c_)), (0.3 + (0.06 * c_)), (-0.06 - (0.2 * c_)))
					_t6 = _t5
				else:
					_t6 = relS.call(-0.02, 0.33, -0.26)
				_t7 = _t6
			else:
				_t7 = local_(0.2, 0.8, 0.22, (SY + 0.3))
			_t8 = _t7
		var readyH = _t8
		var shR_2 = (shR if shR else local_(0.2, 1.15, 0.0))
		var rB = ry(r, yaw)
		var fB = ry(f, yaw)
		var O = ([0.46, -0.32, -0.28] if (stS == "kicker") else ([-0.44, -0.36, 0.16] if ((stS == "bhserve") and (s_2.kind == "drive")) else ([0.16, 0.46, 0.06] if (stS == "tomahawk") else ([0.22, 0.46, 0.04] if (stS == "rtomahawk") else ([-0.52, -0.14, 0.16] if (stS == "bhserve") else ([0.52, 0.14, 0.14] if (stS == "pend") else ([-0.18, -0.22, 0.24] if (stS == "rpend") else ([-0.18, -0.16, 0.28] if (stS == "hook") else ([0.18, 0.46, 0.06] if (stS == "chopdown") else ([0.4, -0.16, -0.06] if ((s_2.kind == "cut") or (s_2.kind == "knuckle")) else [0.4, -0.3, -0.2]))))))))))
		var backH = shR_2.clone().addScaledVector(rB, O[0]).addScaledVector(UP, (O[1] + (0.08 if ((s_2.kind == "cut") and (not ((stS if stS else "") in ["tomahawk", "rtomahawk", "chopdown", "rpend", "hook"]))) else (-0.1 if (((s_2.kind == "drive") and (stS != "rpend")) and (stS != "hook")) else 0.0)))).addScaledVector(fB, O[2])
		var _t9 = ((stS == "tomahawk") or (stS == "rtomahawk"))
		if _t9:
			_t9 = relS
		var tom = _t9
		if tom:
			readyH.copy(relS.call(0.12, 0.3, -0.04))
		var _t10 = null
		if (s_2.t0 and (t < s_2.t0)):
			s_2.held = 1.0
			_t10 = (0.14 * smooth(clampf((1.0 - ((s_2.t0 - t) / 0.45)), 0.0, 1.0)))
		else:
			_t10 = ((0.14 + (0.86 * bk)) if s_2.held else bk)
		var kk = _t10
		handTarget = readyH.clone().mixin(backH, kk).addScaledVector(UP, (0.006 * breathe))
		if ((((stS == "tomahawk") or (stS == "rtomahawk")) and relS) and s_2.t0):
			var hi = shR_2.clone().addScaledVector(rB, 0.22).addScaledVector(UP, 0.42).addScaledVector(fB, 0.04)
			handTarget = readyH.clone().mixin(hi, smooth(clampf((kk / 0.42), 0.0, 1.0))).mixin(backH, smooth(clampf(((kk - 0.62) / 0.38), 0.0, 1.0)))
		var rd = [dirL(0.55, -0.05, 0.6, (SY + 0.3)), dirL(-0.25, 0.6, 0.6, (SY + 0.3))]
		var _t11 = (stS if stS else s_2.kind)
		if not _t11:
			_t11 = "drive"
		var bd = strokeDirs("fh", _t11, "back")
		var kb = maxf(bk, kk)
		dirs = [rd[0].clone().mixin(bd[0], kb).normalize(), rd[1].clone().mixin(bd[1], kb).normalize()]
		hw = (18.0 if ((((((stS == "pend") or (stS == "rpend")) or (stS == "hook")) or (stS == "tomahawk")) or (stS == "rtomahawk")) or (stS == "chopdown")) else 14.0)
	else:
		if prep:
			var P = prep
			var s_3 = P.stroke
			var side_2 = (1.0 if (s_3 == "fh") else -1.0)
			var unit = smooth(clampf(((t - P.t0) / (0.35 * (1.0 - (0.4 * clampf(((0.62 - (P.at - P.t0)) / 0.3), 0.0, 1.0))))), 0.0, 1.0))
			var bsT = maxf((P.t0 + 0.03), (P.at - (0.74 if P.high else (0.7 if (s_3 == "bh") else 0.62))))
			var beT = maxf((bsT + 0.12), (P.at - (0.36 if P.high else (0.34 if (s_3 == "bh") else 0.3))))
			var back = smooth(clampf(((t - bsT) / (beT - bsT)), 0.0, 1.0))
			backK = back
			var ready = local_(0.15, 0.92, 0.5)
			var _t12 = ((((s_3 == "bh") and (not P.short)) and (not P.chopper)) and (not P.cb))
			if _t12:
				_t12 = (P.chance if P.chance else P.high)
			var bhCh = _t12
			var bOff = (local_(0.4, 0.0, -0.5, -0.3).sub(pos) if (s_3 == "fh") else local_(-0.05, 0.0, -0.28, 0.2).sub(pos))
			bOff.v.y = (0.12 if (P.high and (s_3 == "fh")) else (0.24 if P.deep else (-0.2 if (s_3 == "fh") else (-0.34 if bhCh else -0.08))))
			if (P.high and (s_3 == "fh")):
				bOff.addScaledVector(f, -0.2)
				bOff.v.y = maxf(0.14, (minf(1.66, (P.contact.v.y + 0.42)) - P.contact.v.y))
				bOff.addScaledVector(r, -0.08)
			if P.deep:
				bOff.addScaledVector(f, -0.06).addScaledVector(r, (0.06 if (s_3 == "fh") else -0.06))
			var pTopK = clampf((P.inTop if P.inTop else 0.0), 0.0, 1.0)
			var pBsK = clampf((-(P.inTop if P.inTop else 0.0)), 0.0, 1.0)
			if P.chopper:
				bOff.v.y = ((0.52 + (0.06 * pTopK)) - (0.08 * pBsK))
				bOff.addScaledVector(r, (0.08 if (s_3 == "fh") else -0.08)).addScaledVector(f, (0.04 + (0.06 * pBsK)))
			if P.short:
				bOff.multiplyScalar(0.45)
			if P.far:
				bOff.v.y -= 0.05
				bOff.addScaledVector(f, -0.05)
			if (((((charge if charge != null else NAN) > 0.0) and (not P.cb)) and (not P.short)) and (not P.high)):
				var c = charge
				if (focusNow() == "speed"):
					bOff.multiplyScalar((1.0 + ((0.38 if (s_3 == "fh") else 0.16) * c)))
					bOff.v.y -= ((0.03 if (s_3 == "fh") else 0.02) * c)
				else:
					bOff.multiplyScalar((1.0 + ((0.16 if (s_3 == "fh") else 0.06) * c)))
					bOff.v.y -= ((0.33 if (s_3 == "fh") else 0.15) * c)
			if P.cb:
				bOff.copy(r).multiplyScalar((0.12 if (s_3 == "fh") else -0.12)).addScaledVector(f, -0.1)
				bOff.v.y = 0.13
			var plan = (G.cpuPlan if (G.cpuPlan and is_same(G.receiver, side)) else null)
			var _t13 = true
			if _t13:
				_t13 = at_(CHARGE, side)
			var _t14 = _t13
			if _t14:
				_t14 = (at_(CHARGE, side).kind == "cut")
			var held = _t14
			var inB = (((spinOf(G.inInfo).top if spinOf(G.inInfo).top != null else NAN) < -0.3) if G.inInfo else G.inInfo)
			P.cutK = ((1.0 if (plan.kind == "cut") else 0.0) if plan else (1.0 if held else (0.5 if (inB and (s_3 == "fh")) else 0.0)))
			if ((((((P.cutK if P.cutK != null else NAN) > 0.0) and (not P.short)) and (not P.cb)) and (not P.high)) and (not P.deep)):
				var cb = V3.new().addScaledVector(r, (0.14 if (s_3 == "fh") else -0.14)).addScaledVector(f, (-0.04 + (0.06 * pBsK)))
				cb.v.y = ((0.18 + (0.06 * pTopK)) - (0.04 * pBsK))
				bOff.mixin(cb, P.cutK)
			var hurry = clampf(((0.62 - (P.at - P.t0)) / 0.3), 0.0, 1.0)
			P.hurry = hurry
			fastK = hurry
			if (hurry > 0.0):
				bOff.multiplyScalar((1.0 - ((0.42 if P.high else 0.3) * hurry)))
			if (((P.q if P.q != null else NAN) > 0.0) and (not P.high)):
				bOff.multiplyScalar((1.0 - (0.68 * P.q)))
			var bpos = P.contact.clone().add(bOff)
			var fhB = (((((((s_3 == "fh") and ((not P.high) or (P.contact.v.y < 1.5))) and (not P.short)) and (not P.chopper)) and (not P.cb)) and (not ((P.cutK if P.cutK != null else NAN) > 0.5))) and (not (not shR)))
			var fpP = (fhPower(null, P) if (s_3 == "fh") else 0.0)
			var rel = null
			if fhB:
				var rT = ry(r, yaw)
				var fT = ry(f, yaw)
				var c_2 = (charge if charge else 0.0)
				var _t15 = func(x_4, y_3, z_3):
					return shR.clone().addScaledVector(rT, x_4).addScaledVector(fT, y_3).addScaledVector(UP, z_3)
				rel = _t15
				var e = ((BK_EXT * (0.9 + (0.2 * fpP))) * (1.0 - (0.12 * hurry)))
				var n = 0.5
				var bs = ((1.0 - (P.q if P.q else 0.0)) * ((0.16 * pBsK) if (pBsK > 0.25) else 0.02))
				bpos = rel.call(((0.36 * e) / n), ((((-0.2 * e) / n) - (0.04 * (1.0 - hurry))) - (0.04 * fpP)), (((((-0.3 * e) / n) - (0.05 * fpP)) - (0.06 * c_2)) - (bs * (1.0 - (0.5 * hurry)))))
				if P.high:
					bpos = rel.call(0.37, -0.18, 0.08)
				else:
					if ((P.q if P.q != null else NAN) > 0.0):
						bpos.mixin(rel.call(0.34, -0.12, -0.4), (0.82 * P.q))
			if ((((((s_3 == "bh") and (not P.short)) and (not P.chopper)) and (not P.cb)) and (not ((P.cutK if P.cutK != null else NAN) > 0.5))) and (not P.deep)):
				var bc = local_(BHD.cx, 0.0, BHD.cz)
				bpos.v.x += (((bc.v.x - bpos.v.x) * BHD.k) * (1.0 - (0.6 * (P.q if P.q else 0.0))))
				bpos.v.z += (((bc.v.z - bpos.v.z) * BHD.k) * (1.0 - (0.6 * (P.q if P.q else 0.0))))
				bpos.v.y = minf(bpos.v.y, ((h + BHD.belly) + (-0.18 if bhCh else ((0.05 * pTopK) - (0.11 * pBsK)))))
				if shR:
					var rT_2 = ry(r, yaw)
					var fT_2 = ry(f, yaw)
					var B0 = BHD.b
					var BT = BHD.bTop
					var BB = BHD.bBack
					var bx = (-0.28 if bhCh else ((B0[0] + ((BT[0] - B0[0]) * pTopK)) + ((BB[0] - B0[0]) * pBsK)))
					var by = (0.16 if bhCh else ((B0[1] + ((BT[1] - B0[1]) * pTopK)) + ((BB[1] - B0[1]) * pBsK)))
					var bz = (-0.44 if bhCh else ((B0[2] + ((BT[2] - B0[2]) * pTopK)) + ((BB[2] - B0[2]) * pBsK)))
					var bb = shR.clone().addScaledVector(rT_2, bx).addScaledVector(fT_2, by).addScaledVector(UP, bz)
					bpos.copy((bb if bhCh else bb.mixin(bpos, (0.55 * (P.q if P.q else 0.0)))))
			if (((((s_3 == "bh") and (not P.high)) and (not P.short)) and (P.chopper or P.deep)) and shR):
				var rT_3 = ry(r, yaw)
				var fT_3 = ry(f, yaw)
				var chP = shR.clone().addScaledVector(rT_3, -0.36).addScaledVector(fT_3, (0.15 + (0.08 * pBsK))).addScaledVector(UP, ((0.12 + (0.05 * pTopK)) - (0.07 * pBsK)))
				bpos.mixin(chP, 0.78)
			if (((P.high and (s_3 == "fh")) and (P.contact.v.y >= 1.5)) and shR):
				var rT_ = ry(r, yaw)
				var fT_ = ry(f, yaw)
				bpos = shR.clone().addScaledVector(rT_, 0.34).addScaledVector(fT_, -0.08).addScaledVector(UP, 0.26)
			P.bpos = bpos
			var partial = ready.clone().mixin(bpos, 0.25)
			handTarget = ready.mixin(partial, unit).mixin(bpos, back)
			if rel:
				var b = smooth(clampf((back + (0.25 * unit)), 0.0, 1.0))
				handTarget = rel.call(0.08, 0.48, -0.2).mixin(bpos, b).add(rel.call((0.06 * sin((PI * b))), 0.0, 0.0).sub(shR))
				var rT_4 = ry(r, yaw)
				var fT_4 = ry(f, yaw)
				var g = handTarget.clone().sub(shR)
				var gr = [g.dot(rT_4), g.dot(fT_4), g.v.y]
				if ((not fhRel) or not is_same(fhRel.P, P)):
					var h_2 = hand.clone().sub(shR)
					fhRel = bag({"P": P, "v": [h_2.dot(rT_4), h_2.dot(fT_4), h_2.v.y]})
				var kk_2 = minf(1.0, (dt * (10.0 + (10.0 * (P.hurry if P.hurry else 0.0)))))
				for i in range(0, int(3)):
					fhRel.v[i] += ((gr[i] - fhRel.v[i]) * kk_2)
				handDirect = rel.call(fhRel.v[0], fhRel.v[1], fhRel.v[2])
			var bd_2 = strokeDirs(s_3, ("smash" if P.high else ("chop" if P.deep else ("push" if P.short else "drive"))), "back")
			if (((((P.cutK if P.cutK != null else NAN) > 0.0) and (not P.short)) and (not P.high)) and (not P.deep)):
				var cd = strokeDirs(s_3, "cut", "back")
				bd_2[0].mixin(cd[0], P.cutK).normalize()
				bd_2[1].mixin(cd[1], P.cutK).normalize()
			if (P.short and (not P.high)):
				var plan_2 = (G.cpuPlan if (G.cpuPlan and is_same(G.receiver, side)) else null)
				var w = ((0.0 if (plan_2.kind == "cut") else 1.0) if plan_2 else 0.4)
				if (w > 0.0):
					var fd = strokeDirs(s_3, (("strawberry" if (plan_2 and (plan_2.kind == "side")) else "banana") if (s_3 == "bh") else "flick"), "back")
					bd_2[0].mixin(fd[0], w).normalize()
					bd_2[1].mixin(fd[1], w).normalize()
			var k = ((0.3 * unit) + (0.7 * back))
			var n0 = (dirs[1].clone().negate() if ((s_3 == "bh") and (not jp)) else dirs[1])
			dirs = [dirs[0].clone().mixin(bd_2[0], k).normalize(), n0.clone().mixin(bd_2[1], k).normalize()]
			var _t16 = ((s_3 == "fh") and (not P.short))
			if _t16:
				_t16 = P.contact
			var _t17 = _t16
			if _t17:
				_t17 = ((P.contact.v.x * (ax if ax else 1.0)) < -0.12)
			var stepAroundP = _t17
			yawT = ((((-1.05 if P.deep else (-0.38 if P.short else (-((0.68 + (0.18 * fpP)) + (0.14 if stepAroundP else 0.0))))) if (s_3 == "fh") else (0.48 if P.deep else (0.18 if P.short else (0.36 if bhCh else 0.24)))) * k) * (1.0 + (0.14 * (charge if charge else 0.0))))
			hipT = (yawT * ((0.64 if stepAroundP else 0.56) if (s_3 == "fh") else 0.6))
			hT = ((0.73 - (((0.18 + (0.03 * pTopK)) - (0.03 * pBsK)) * back)) if P.chopper else ((0.75 - (((0.15 + (0.025 * pTopK)) - (0.025 * pBsK)) * back)) if P.deep else ((0.75 - (0.05 * back)) if P.short else ((0.76 - (0.13 * back)) if bhCh else (0.76 - (0.035 * back))))))
			if P.far:
				hT -= (0.045 * back)
			leanT = ((0.19 + (0.08 * back)) if P.short else ((0.24 + (0.09 * back)) if P.deep else ((0.2 + (0.1 * back)) if bhCh else ((0.19 + ((0.05 + (0.035 * fpP)) * back)) if ((side_2 > 0.0) and (not P.high)) else (0.21 + ((0.04 + (0.05 * pBsK)) * back))))))
			if P.chopper:
				leanT += (0.06 * back)
			if (((s_3 == "fh") and (not P.short)) and (not P.high)):
				shTiltT = (((((0.06 if (P.deep or P.chopper) else (0.065 + (0.025 * fpP))) + (0.018 if P.far else 0.0)) + (0.02 * (charge if charge else 0.0))) * back) * (1.0 - (0.35 * (P.q if P.q else 0.0))))
			else:
				if bhCh:
					shTiltT = (-0.062 * back)
				else:
					if (((s_3 == "bh") and (not P.short)) and (not P.high)):
						shTiltT = (((-0.048 if (P.deep or P.chopper) else (-(0.026 + (0.024 * pBsK)))) * back) * (1.0 - (0.35 * (P.q if P.q else 0.0))))
			shiftT = ((((0.072 + (0.036 * fpP)) if (side_2 > 0.0) else -0.048) * back) * (0.5 if P.short else 1.0))
			fwdT = ((0.015 if P.short else ((-0.07 + (0.025 * pBsK)) if P.deep else (-0.04 if P.high else ((-(0.05 + (0.025 * fpP))) if (side_2 > 0.0) else (-(0.03 + (0.025 * pBsK))))))) * back)
			if (((side_2 > 0.0) and (not P.short)) and (not P.high)):
				hT -= ((0.052 + (0.024 * fpP)) * back)
			else:
				if ((not P.high) and (not P.short)):
					hT -= ((0.052 + (0.042 * pBsK)) * back)
				else:
					if (not P.high):
						hT -= (0.045 * back)
			if ((((P.cutK if P.cutK != null else NAN) > 0.0) and (not P.short)) and (not P.deep)):
				leanT += ((0.06 * back) * P.cutK)
			var cf = P.contact.clone().sub(pos).dot(f)
			if (cf < 0.45):
				fwdT -= (minf((0.06 if ((s_3 == "bh") or P.short) else 0.14), ((0.45 - cf) * 0.9)) * smooth(clampf(((t - P.t0) / 0.12), 0.0, 1.0)))
			if ((P.jam if P.jam != null else NAN) > 0.0):
				var jk = (P.jam * back)
				leanT -= (0.14 * jk)
				fwdT -= (0.11 * jk)
				shTiltT += ((-0.065 if (s_3 == "fh") else 0.055) * jk)
			if ((P.stretch if P.stretch != null else NAN) > 0.0):
				var sk = (P.stretch * back)
				hT -= (0.115 * sk)
				leanT += (0.105 * sk)
				shTiltT += ((0.075 if (s_3 == "fh") else -0.065) * sk)
			if rel:
				hT += (0.02 * back)
				leanT -= (0.03 * back)
			hw = ((((18.0 if rel else 13.0) + (6.0 if ((s_3 == "bh") and (not P.high)) else 0.0)) + (8.0 if P.high else 0.0)) + ((24.0 if P.high else 14.0) * (P.hurry if P.hurry else 0.0)))
			if ((P.q if P.q != null else NAN) > 0.0):
				var q_2 = P.q
				yawT *= (1.0 - (0.18 * q_2))
				hipT *= (1.0 - (0.18 * q_2))
				shiftT *= (1.0 - (0.22 * q_2))
				fwdT *= (1.0 - (0.22 * q_2))
				shTiltT *= (1.0 - (0.35 * q_2))
				hT += (((0.76 - hT) * 0.1) * q_2)
				hw += (8.0 * q_2)
	if (((((receiving and (not swing)) and (not prep)) and (not serve)) and (not (move and move.walk))) and (not (react and ((t - react.t0) < 1.1)))):
		var k_2 = (0.35 if move else 1.0)
		hT -= (0.045 * k_2)
		leanT += (0.055 * k_2)
		shiftT += ((0.016 * sin(((t * 2.4) + side))) * k_2)
		var rcvH = (shR.clone().addScaledVector(ry(r, yaw), 0.06).addScaledVector(ry(f, yaw), 0.47).addScaledVector(UP, -0.21) if shR else local_(0.1, 0.9, 0.52))
		handTarget = handTarget.clone().mixin(rcvH, k_2)
	var k_3 = (_rx if _rx else 0.0)
	if (((k_3 > 0.001) and (not prep)) and (not swing)):
		var m_4 = move
		var h_3 = (m_4.p1.clone().sub(pos).setY(0.0) if (m_4 and m_4.walk) else null)
		var Lr = (h_3.length() if h_3 else 0.0)
		hT += ((0.838 - hT) * k_3)
		leanT += ((0.085 - leanT) * k_3)
		shiftT *= (1.0 - k_3)
		fwdT *= (1.0 - k_3)
		var yh = 0.0
		if ((m_4 and m_4.gait) and (Lr > 0.06)):
			var hn = h_3.clone().divideScalar(Lr)
			var dotF = hn.dot(f)
			if (dotF > -0.25):
				var a1 = atan2(((f.v.x * hn.v.z) - (f.v.z * hn.v.x)), dotF)
				a1 = (-a1)
				if (ry(f, a1).dot(hn) < ry(f, (-a1)).dot(hn)):
					a1 = (-a1)
				yh = (clampf(a1, -0.42, 0.42) * smooth(clampf(((Lr - 0.12) / 0.35), 0.0, 1.0)))
		var ws = minf(1.0, (speed / 0.85))
		_wph = ((_wph if _wph else 0.0) + (((speed * dt) / 0.56) * PI))
		var sw = (sin(_wph) * ws)
		_wsw = sw
		yawT += ((yh - yawT) * k_3)
		hipT += ((yh - hipT) * k_3)
		var rTy = ry(r, yaw)
		var fTy = ry(f, yaw)
		var shBase = (shR.clone() if shR else pos.clone().setY(1.28).addScaledVector(rTy, 0.2))
		var rh = shBase.clone().addScaledVector(rTy, 0.11).addScaledVector(fTy, (0.04 + (0.09 * sw))).addScaledVector(UP, -0.5)
		handTarget = handTarget.clone().mixin(rh, k_3)
		var dR = [dirL(0.04, -0.38, 0.92, yaw), dirL(-0.96, -0.04, 0.24, yaw)]
		dirs = [dirs[0].clone().mixin(dR[0], k_3).normalize(), dirs[1].clone().mixin(dR[1], k_3).normalize()]
	if (react and ((t - react.t0) > (1.5 if (react.kind == "cele") else 1.25))):
		react = null
	celeO = null
	if (((react and (not swing)) and (not prep)) and (not (serve and serve.kind))):
		var R = react
		var dur = (1.5 if (R.kind == "cele") else 1.25)
		var age = (t - R.t0)
		if ((in_match and (G.phase == "serveWait")) and (R.cut == null)):
			R.cut = t
		var k_4 = ((smooth(clampf((age / (0.12 if (R.kind == "cele") else 0.16)), 0.0, 1.0)) * smooth(clampf(((dur - age) / (0.26 if (R.kind == "cele") else 0.3)), 0.0, 1.0))) * (1.0 if (R.cut == null) else smooth(clampf((1.0 - ((t - R.cut) / 0.3)), 0.0, 1.0))))
		var rTy_2 = ry(r, yaw)
		var fTy_2 = ry(f, yaw)
		var shR0 = (shR if shR else local_(0.2, 1.28, 0.0))
		var wsw = (_wsw if _wsw else 0.0)
		if ((R.kind == "cele") and at_(CELE, R.id)):
			var o = at_(CELE, R.id).f.call(clampf((age / dur), 0.0, 1.0))
			if o.R:
				handTarget = handTarget.clone().mixin(local_(o.R[0], o.R[1], o.R[2]), k_4)
			if (o.Rrel or o.Lrel):
				hw = 24.0
			yawT += ((o.yaw if o.yaw else 0.0) * k_4)
			hipT += ((o.hip if (o.hip != null) else ((o.yaw if o.yaw else 0.0) * 0.48)) * k_4)
			leanT += ((o.lean if o.lean else 0.0) * k_4)
			hT += ((o.h if o.h else 0.0) * k_4)
			celeO = bag({"k": k_4, "T": (local_(o.R[0], o.R[1], o.R[2]) if o.R else o.R), "Rrel": o.Rrel, "pR": o.pR, "L": (local_(o.L[0], o.L[1], o.L[2]) if o.L else o.L), "Lrel": o.Lrel, "pL": o.pL, "tip": o.tip, "face": o.face, "headP": ((o.headP if o.headP else 0.0) * k_4), "headY": ((o.headY if o.headY else 0.0) * k_4), "Lh": (at_(CELE, R.id).Lh if (k_4 > 0.32) else null)})
		else:
			if (R.kind == "win"):
				var st = (R.style if R.style else "cho")
				var dr = (R.dir if R.dir else 1.0)
				var relaxR = shR0.clone().addScaledVector(rTy_2, 0.1).addScaledVector(fTy_2, (0.05 + (0.07 * wsw))).addScaledVector(UP, -0.5)
				handTarget = handTarget.clone().mixin(relaxR, (k_4 * 0.9))
				var rDirs = [dirL(0.04, -0.42, 0.9, yaw), dirL(-0.94, -0.04, 0.32, yaw)]
				dirs = [dirs[0].clone().mixin(rDirs[0], (k_4 * 0.85)).normalize(), dirs[1].clone().mixin(rDirs[1], (k_4 * 0.85)).normalize()]
				if (st == "cho"):
					var up_2 = smooth(clampf((age / 0.18), 0.0, 1.0))
					var pull = smooth(clampf(((age - 0.18) / 0.22), 0.0, 1.0))
					var relx = smooth(clampf(((age - 0.76) / 0.34), 0.0, 1.0))
					var pK = (pull * (1.0 - relx))
					var uK = (up_2 * (1.0 - (pull * 0.9)))
					yawT += ((((0.22 * dr) * pK) - ((0.08 * dr) * uK)) * k_4)
					hipT += (((0.1 * dr) * pK) * k_4)
					leanT += (((0.08 * pK) + (0.03 * uK)) * k_4)
					hT -= ((0.04 * pK) * k_4)
					celeO = bag({"k": k_4, "Lrel": [((0.06 - (0.16 * pull)) + (0.04 * relx)), ((0.06 - (0.34 * pull)) - (0.08 * relx)), ((0.32 - (0.16 * pull)) + (0.04 * relx))], "pL": [(-0.28 - (0.08 * pK)), -0.34, (-0.12 * pK)], "Lh": ("fist" if ((up_2 * (1.0 - relx)) > 0.18) else null), "headP": (-0.16 * pK), "headY": ((0.14 * dr) * pK), "hw": 22.0})
				else:
					if (st == "fistUp"):
						var up_3 = smooth(clampf((age / 0.2), 0.0, 1.0))
						var relx_2 = smooth(clampf(((age - 0.74) / 0.36), 0.0, 1.0))
						var pulse = ((sin(((clampf(((age - 0.18) / 0.52), 0.0, 1.0) * PI) * 2.0)) * 0.03) * (1.0 - relx_2))
						yawT += ((0.14 * dr) * k_4)
						hipT += ((0.08 * dr) * k_4)
						leanT -= (((0.02 * up_3) * (1.0 - relx_2)) * k_4)
						celeO = bag({"k": k_4, "Lrel": [(-0.08 + (0.03 * relx_2)), (((0.06 * up_3) - (0.42 * relx_2)) + pulse), (0.26 - (0.04 * relx_2))], "Lh": ("fist" if ((up_3 * (1.0 - relx_2)) > 0.2) else null), "headP": ((0.06 * up_3) * (1.0 - relx_2)), "headY": ((0.08 * dr) * k_4)})
					else:
						var nod = ((sin(((clampf(((age - 0.1) / 0.5), 0.0, 1.0) * PI) * 2.0)) * smooth(clampf((age / 0.12), 0.0, 1.0))) * (1.0 - smooth(clampf(((age - 0.6) / 0.24), 0.0, 1.0))))
						yawT += ((0.1 * dr) * k_4)
						hipT += ((0.05 * dr) * k_4)
						celeO = bag({"k": k_4, "Lh": null, "headP": (-0.1 * nod), "headY": ((0.06 * dr) * k_4)})
			else:
				var st_2 = (R.style if R.style else "sighUp")
				var dr_2 = (R.dir if R.dir else 1.0)
				var relaxR_2 = shR0.clone().addScaledVector(rTy_2, 0.1).addScaledVector(fTy_2, (0.05 + (0.07 * wsw))).addScaledVector(UP, -0.5)
				handTarget = handTarget.clone().mixin(relaxR_2, (k_4 * 0.9))
				var rDirs_2 = [dirL(0.04, -0.42, 0.9, yaw), dirL(-0.94, -0.04, 0.32, yaw)]
				dirs = [dirs[0].clone().mixin(rDirs_2[0], (k_4 * 0.85)).normalize(), dirs[1].clone().mixin(rDirs_2[1], (k_4 * 0.85)).normalize()]
				if (st_2 == "sighUp"):
					var ex = (smooth(clampf((age / 0.2), 0.0, 1.0)) * (1.0 - smooth(clampf(((age - 0.56) / 0.36), 0.0, 1.0))))
					yawT += ((0.08 * dr_2) * k_4)
					hipT += ((0.04 * dr_2) * k_4)
					leanT += ((0.012 * ex) * k_4)
					celeO = bag({"k": k_4, "Lh": null, "headP": (0.1 * ex), "headY": ((0.05 * dr_2) * k_4)})
				else:
					if (st_2 == "headShake"):
						var sh = ((sin(((clampf(((age - 0.08) / 0.72), 0.0, 1.0) * PI) * 2.5)) * smooth(clampf((age / 0.12), 0.0, 1.0))) * (1.0 - smooth(clampf(((age - 0.7) / 0.28), 0.0, 1.0))))
						yawT += ((0.08 * dr_2) * k_4)
						hipT += ((0.04 * dr_2) * k_4)
						celeO = bag({"k": k_4, "Lh": null, "headP": (-0.06 * k_4), "headY": (0.22 * sh)})
					else:
						var dp = (smooth(clampf((age / 0.18), 0.0, 1.0)) * (1.0 - smooth(clampf(((age - 0.52) / 0.34), 0.0, 1.0))))
						yawT += ((0.08 * dr_2) * k_4)
						hipT += ((0.04 * dr_2) * k_4)
						leanT += ((0.012 * dp) * k_4)
						hT -= ((0.01 * dp) * k_4)
						celeO = bag({"k": k_4, "Lh": null, "headP": (-0.1 * dp), "headY": ((0.05 * dr_2) * k_4)})
	if swing:
		var S = swing
		var a_2 = (t - S.t0)
		var tc = (S.tc if S.tc else CONTACT_LAG)
		var tf = (0.34 if S.serve else 0.24)
		var sTopK = clampf((S.inTop if S.inTop else 0.0), 0.0, 1.0)
		var sBsK = clampf((-(S.inTop if S.inTop else 0.0)), 0.0, 1.0)
		var fpS = (fhPower(S, null) if (S.stroke == "fh") else 0.0)
		var hitD = strokeDirs(S.stroke, S.kind, "hit")
		var folD = strokeDirs(S.stroke, S.kind, "follow")
		var handAtHit = S.c.clone().addScaledVector((gripY if gripY else hitD[0]), (-(0.165 - (gripIn if gripIn else GRIP_IN))))
		if (((not S.serve) and (S.stroke == "bh")) and shR):
			var fT__2 = ry(f, yaw)
			var df_ = handAtHit.clone().sub(shR).dot(fT__2)
			if (df_ < 0.22):
				handAtHit.addScaledVector(fT__2, (0.22 - df_))
		var svK0 = ("hook" if ((S.kind == "shovel") or (S.kind == "yg")) else S.kind)
		var fol = followPoint(S, handAtHit)
		if S.serve:
			if (not S.pos0):
				S.pos0 = pos.clone()
			fol.v.x += (pos.v.x - S.pos0.v.x)
			fol.v.z += (pos.v.z - S.pos0.v.z)
			tf = (0.42 if (svK0 in ["tomahawk", "rtomahawk", "chopdown", "bhserve"]) else 0.4)
		if (S.power and (((S.kind == "drive") or (S.kind == "hookIn")) or (S.kind == "hookOut"))):
			var pw = S.power
			if (focusNow() == "speed"):
				fol.v.y -= (0.04 * pw)
				fol.addScaledVector(f, (0.12 * pw)).addScaledVector(r, ((-0.09 if (S.stroke == "fh") else 0.09) * pw))
			else:
				fol.v.y += (0.16 * pw)
				fol.addScaledVector(f, (-0.04 * pw))
		if ((S.tz == "heavy") and (((S.kind == "drive") or (S.kind == "hookIn")) or (S.kind == "hookOut"))):
			var z_4 = (S.tzZ if S.tzZ else 0.7)
			fol.v.y += (0.14 * z_4)
			fol.addScaledVector(f, (-0.08 * z_4))
		if ((S.tz == "rise") and (((S.kind == "drive") or (S.kind == "hookIn")) or (S.kind == "hookOut"))):
			fol.mixin(handAtHit, 0.45)
			fol.v.y -= 0.04
		if (((((S.q if S.q != null else NAN) > 0.0) and (not S.serve)) and (S.kind != "smash")) and (S.kind != "chop")):
			fol.mixin(handAtHit, (0.42 * S.q))
		if ((((S.jam if S.jam != null else NAN) > 0.0) and (not S.serve)) and (S.kind != "smash")):
			fol.mixin(handAtHit, (0.34 * S.jam))
		if ((((not S.serve) and (S.kind == "drive")) and (S.stroke == "bh")) and shR):
			fol.v.y = minf(fol.v.y, ((shR.v.y + 0.08) + (0.14 * sBsK)))
		if ((not S.serve) and (S.kind == "drive")):
			tf = clampf((fol.distanceTo(handAtHit) / 3.2), 0.25, 0.34)
		if (((not S.serve) and (S.tz == "rise")) and (S.kind == "drive")):
			tf = 0.18
		if (((not S.serve) and (S.tz == "heavy")) and (S.kind == "drive")):
			tf = 0.38
		if (((S.q if S.q != null else NAN) > 0.0) and (not S.serve)):
			tf = maxf(0.14, (tf * (1.0 - (0.35 * S.q))))
		if ((not S.serve) and ((S.kind == "cut") or (S.kind == "push"))):
			tf = 0.18
		if ((not S.serve) and (S.kind == "chop")):
			tf = (0.32 + (0.04 * sBsK))
		var atk = ((((S.kind == "drive") or (S.kind == "hookIn")) or (S.kind == "hookOut")) or (S.kind == "smash"))
		var _t18 = (((not S.serve) and (S.stroke == "fh")) and (not S.short))
		if _t18:
			_t18 = S.c
		var _t19 = _t18
		if _t19:
			_t19 = ((S.c.v.x * (ax if ax else 1.0)) < -0.12)
		var stepAround = _t19
		var _t20 = ((not S.serve) and (S.stroke == "fh"))
		if _t20:
			_t20 = S.c
		var _t21 = _t20
		if _t21:
			_t21 = (absf(S.c.v.x) > 0.68)
		var wideFH = _t21
		var jamK = (S.jam if S.jam else 0.0)
		var strK = (S.stretch if S.stretch else 0.0)
		var svK = svK0
		var hkAim = (((S.svAim if S.svAim else 0.0) * (-1.0 if lefty else 1.0)) if (S.serve and (svK == "hook")) else 0.0)
		var hkLeanDir = (0.95 if (hkAim > 0.0) else (0.22 if (hkAim < 0.0) else 0.62))
		var EY = {"tomahawk": -0.86, "rtomahawk": 0.14, "bhserve": -0.28, "hook": (-0.64 + (0.22 * hkAim)), "kicker": 0.68, "flick": 0.28, "banana": -0.34, "strawberry": -0.18, "hookIn": (0.82 if (S.stroke == "fh") else -0.52), "hookOut": (0.45 if (S.stroke == "fh") else -0.18), "pend": -0.08, "rpend": -0.66, "chopdown": -0.2, "smash": 0.72, "chop": (-0.42 if (S.stroke == "fh") else 0.26), "chopBlock": (-0.06 if (S.stroke == "fh") else 0.1), "push": (-0.12 if (S.stroke == "fh") else 0.1)}
		var endYaw = (at_(EY, svK) if (at_(EY, svK) != null) else (-0.14 if S.serve else ((((0.54 + (0.2 * fpS)) + (0.1 if stepAround else 0.0)) if atk else 0.22) if (S.stroke == "fh") else (-0.26 if atk else -0.12))))
		var whip = ((2.15 if (svK == "kicker") else (2.05 if (svK in ["tomahawk", "rtomahawk", "chopdown"]) else 1.95)) if S.serve else (1.85 if (S.kind == "smash") else (((1.42 + (0.18 * (S.power if S.power else 0.0))) + (0.08 * fpS)) if (((S.kind == "drive") or (S.kind == "hookIn")) or (S.kind == "hookOut")) else (1.42 if (((S.kind == "banana") or (S.kind == "strawberry")) or (S.kind == "flick")) else 1.12))))
		var m1 = handAtHit.clone().sub(S.p0).multiplyScalar(whip)
		if S.serve:
			var ml = maxf(0.56, m1.length())
			if (svK == "pend"):
				m1 = r.clone().multiplyScalar(-0.68).addScaledVector(f, 0.62).addScaledVector(UP, (-0.16 if (S.svKind == "cut") else 0.38)).normalize().multiplyScalar(ml)
			else:
				if (svK == "rpend"):
					m1 = r.clone().multiplyScalar(0.76).addScaledVector(f, 0.6).addScaledVector(UP, (-0.08 if (S.svKind == "cut") else 0.26)).normalize().multiplyScalar(ml)
				else:
					if (svK == "hook"):
						m1 = r.clone().multiplyScalar((0.68 + (0.24 * hkAim))).addScaledVector(f, 0.72).addScaledVector(UP, (-0.12 if (S.svKind == "cut") else 0.14)).normalize().multiplyScalar(ml)
					else:
						if (svK == "tomahawk"):
							m1 = r.clone().multiplyScalar(0.64).addScaledVector(f, 0.42).addScaledVector(UP, (0.08 if ((S.svKind == "drive") or ((S.svKind == "side") and ((S.svTop if S.svTop != null else NAN) > 0.0))) else -0.64)).normalize().multiplyScalar(ml)
						else:
							if (svK == "rtomahawk"):
								m1 = r.clone().multiplyScalar(-0.6).addScaledVector(f, 0.44).addScaledVector(UP, (0.06 if ((S.svKind == "drive") or ((S.svKind == "side") and ((S.svTop if S.svTop != null else NAN) > 0.0))) else -0.68)).normalize().multiplyScalar(ml)
							else:
								if (svK == "bhserve"):
									m1 = r.clone().multiplyScalar(0.78).addScaledVector(f, 0.6).addScaledVector(UP, (0.34 if (S.svKind == "drive") else (-0.14 if (S.svKind == "cut") else 0.1))).normalize().multiplyScalar(ml)
								else:
									if (svK == "chopdown"):
										m1 = r.clone().multiplyScalar((0.08 * (S.svAim if S.svAim else 0.0))).addScaledVector(f, 0.54).addScaledVector(UP, -0.84).normalize().multiplyScalar(ml)
									else:
										if (svK == "kicker"):
											m1 = r.clone().multiplyScalar(-0.38).addScaledVector(f, 0.72).addScaledVector(UP, 0.58).normalize().multiplyScalar(ml)
		if (((not S.serve) and (S.stroke == "fh")) and ((S.kind == "hookIn") or (S.kind == "hookOut"))):
			m1 = r.clone().multiplyScalar((-0.82 if (S.kind == "hookIn") else 0.8)).addScaledVector(UP, 0.3).addScaledVector(f, 0.42).normalize().multiplyScalar(maxf(0.3, m1.length()))
		if (S.kind == "chopBlock"):
			m1 = UP.clone().multiplyScalar(-0.55).addScaledVector(f, 0.55).addScaledVector(r, (-0.35 if (S.stroke == "fh") else 0.35)).normalize().multiplyScalar(maxf(0.18, (m1.length() * 0.8)))
		if ((((not S.serve) and (S.stroke == "bh")) and (S.kind == "drive")) and ((sBsK > 0.2) or (sTopK > 0.2))):
			var ml_2 = maxf(0.26, m1.length())
			m1 = r.clone().multiplyScalar(0.42).addScaledVector(UP, ((0.42 + (0.44 * sBsK)) - (0.18 * sTopK))).addScaledVector(f, ((0.76 - (0.28 * sBsK)) + (0.2 * sTopK))).normalize().multiplyScalar(ml_2)
		if ((((not S.serve) and (S.stroke == "bh")) and (S.kind == "chop")) and ((sBsK > 0.2) or (sTopK > 0.2))):
			var ml_3 = maxf(0.24, m1.length())
			m1 = r.clone().multiplyScalar(0.16).addScaledVector(UP, ((-0.74 - (0.14 * sTopK)) + (0.32 * sBsK))).addScaledVector(f, ((0.64 - (0.26 * sTopK)) + (0.28 * sBsK))).normalize().multiplyScalar(ml_3)
		if ((S.serve and (not S._stomped)) and (a_2 >= (tc - 0.024))):
			S._stomped = 1.0
			_stompAt = t
			dip = maxf(dip, 0.076)
			hV -= 0.66
		if (((not S._gLocked) and (a_2 >= (tc - 0.005))) and S.c):
			S._gLocked = 1.0
			_gazeLock = bag({"p": S.c.clone(), "until": ((S.t0 + tc) + 0.11)})
		if ((((not S.serve) and (not S._recHop)) and (a_2 >= (tc + 0.05))) and (not jump)):
			var hop = driveHopSpec({"atk": atk, "kind": S.kind, "stroke": S.stroke, "far": S.far, "deep": S.deep, "cZ": (S.c.v.z if S.c else null), "posZ": pos.v.z, "stepAround": stepAround, "wideFH": wideFH, "power": (S.power if S.power else 0.0), "strK": strK})
			if hop:
				S._recHop = 1.0
				jump = bag({"t0": t, "dur": hop.dur, "h": hop.h, "split": true})
				if (in_match and ((t - (_sqT if _sqT else -9.0)) > 0.5)):
					_sqT = t
					snd.emit("squeak")
		if (a_2 < tc):
			var u = clampf((a_2 / maxf(0.0001, tc)), 0.0, 1.0)
			var k_5 = easein(u)
			var h00 = (((((2.0 * u) * u) * u) - ((3.0 * u) * u)) + 1.0)
			var h10 = ((((u * u) * u) - ((2.0 * u) * u)) + u)
			var h01 = ((((-2.0 * u) * u) * u) + ((3.0 * u) * u))
			var h11 = (((u * u) * u) - (u * u))
			handDirect = S.p0.clone().multiplyScalar(h00).addScaledVector(S.v0, h10).addScaledVector(handAtHit, h01).addScaledVector(m1, h11)
			if S.serve:
				var dip_2 = sin((PI * u))
				if (svK == "pend"):
					handDirect.addScaledVector(UP, (-0.2 * dip_2)).addScaledVector(r, (0.11 * dip_2)).addScaledVector(f, (0.09 * dip_2))
				else:
					if (svK == "rpend"):
						handDirect.addScaledVector(UP, (-0.11 * dip_2)).addScaledVector(r, (-0.07 * dip_2)).addScaledVector(f, (-0.04 * dip_2))
					else:
						if (svK == "hook"):
							handDirect.addScaledVector(UP, (-0.08 * dip_2)).addScaledVector(r, (-0.07 * dip_2)).addScaledVector(f, (0.08 * dip_2))
						else:
							if (svK == "tomahawk"):
								handDirect.addScaledVector(r, (-0.05 * dip_2)).addScaledVector(UP, ((0.1 * dip_2) * (1.0 - u))).addScaledVector(f, (0.05 * dip_2))
							else:
								if (svK == "rtomahawk"):
									handDirect.addScaledVector(r, (0.06 * dip_2)).addScaledVector(UP, ((0.1 * dip_2) * (1.0 - u))).addScaledVector(f, (0.05 * dip_2))
								else:
									if (svK == "bhserve"):
										handDirect.addScaledVector(UP, (-0.08 * dip_2)).addScaledVector(f, (0.07 * dip_2))
									else:
										if (svK == "chopdown"):
											handDirect.addScaledVector(UP, (0.12 * dip_2)).addScaledVector(r, ((0.04 * (S.svAim if S.svAim else 0.0)) * dip_2)).addScaledVector(f, (0.05 * dip_2))
										else:
											if (svK == "kicker"):
												handDirect.addScaledVector(UP, (-0.12 * dip_2)).addScaledVector(r, (0.08 * dip_2)).addScaledVector(f, (0.06 * dip_2))
			if ((((S.stroke == "fh") and (not S.serve)) and (S.kind in ["drive", "hookIn", "hookOut", "flick", "push", "cut", "smash"])) and shR):
				var sh_2 = shR
				var rT_5 = ry(r, yaw)
				var fT_5 = ry(f, yaw)
				if (not S.rel0):
					var d = S.p0.clone().sub(sh_2)
					S.rel0 = [d.dot(rT_5), d.dot(fT_5), d.v.y]
				var expW = ((3.05 + (0.5 * fpS)) if atk else 2.15)
				var _t22 = func(v_2):
					var vv = clampf(v_2, 0.0, 1.0)
					var d0 = rT_5.clone().multiplyScalar(S.rel0[0]).addScaledVector(fT_5, S.rel0[1]).addScaledVector(UP, S.rel0[2])
					var dC = handAtHit.clone().sub(sh_2)
					var R0 = d0.length()
					var RC = dC.length()
					var q_3 = Q3.new().setFromUnitVectors(d0.clone().normalize(), dC.clone().normalize())
					var w_2 = pow(vv, expW)
					var wr = ((vv * vv) * (3.0 - (2.0 * vv)))
					return sh_2.clone().add(d0.normalize().applyQuaternion(Q3.new().slerp(q_3, w_2)).multiplyScalar((R0 + ((RC - R0) * wr))))
				var P_2 = _t22
				handDirect = P_2.call(u)
				S.m1p = P_2.call(1.0).sub(P_2.call(0.98)).multiplyScalar(50.0)
				polarSh = [sh_2.clone(), (1.0 - (u * u))]
				var dd = handDirect.clone().sub(sh_2)
				S.relC = [dd.dot(rT_5), dd.dot(fT_5), dd.v.y]
			else:
				if ((((S.stroke == "fh") and (not S.serve)) and atk) and (S.kind != "smash")):
					var bw = pow(sin((PI * minf(1.0, (u * 1.12)))), 2.0)
					handDirect.addScaledVector(r, (0.13 * bw)).addScaledVector(f, (0.03 * bw))
				else:
					if ((((S.stroke == "bh") and (not S.serve)) and atk) and (S.chance or (S.kind == "smash"))):
						var bw_2 = (sin((PI * u)) * (1.0 - u))
						handDirect.addScaledVector(UP, (-0.09 * bw_2)).addScaledVector(r, (-0.06 * bw_2))
			var bd_3 = strokeDirs(S.stroke, S.kind, "back")
			var isTom = (((svK == "tomahawk") or (svK == "rtomahawk")) if S.serve else S.serve)
			var kd = (pow(smooth(clampf(((u - 0.1) / 0.82), 0.0, 1.0)), 1.35) if isTom else (pow(smooth(clampf(((u - 0.26) / 0.74), 0.0, 1.0)), 2.5) if S.serve else (pow(smooth(clampf(((u - 0.16) / 0.84), 0.0, 1.0)), (M2.uncock + 0.25)) if (((not S.serve) and (S.stroke == "bh")) and atk) else (pow(smooth(clampf(((u - 0.18) / 0.82), 0.0, 1.0)), (1.75 + (0.3 * fpS))) if (((not S.serve) and (S.stroke == "fh")) and atk) else k_5))))
			var svLag = ((((0.18 if isTom else 1.05) * sin((PI * clampf((u / 0.8), 0.0, 1.0)))) * (1.0 - kd)) if S.serve else 0.0)
			dirs = [bd_3[0].mixin(hitD[0], clampf((kd - svLag), (0.0 if isTom else -0.5), 1.0)).normalize(), bd_3[1].mixin(hitD[1], clampf((kd - svLag), (0.0 if isTom else -0.5), 1.0)).normalize()]
			if S.aim:
				dirs[1].addScaledVector(ry(r, yaw), ((S.aim * 0.55) * k_5)).normalize()
			var su = smooth(u)
			var suHip = smooth(pow(u, 0.62))
			var suSh = smooth(clampf(((u - 0.14) / 0.86), 0.0, 1.0))
			if S.serve:
				var svBh = (svK == "bhserve")
				var y0 = (0.52 if svBh else (-1.38 if (svK == "pend") else (-1.18 if (svK == "rpend") else (-0.42 if (svK == "hook") else (-0.58 if ((svK == "tomahawk") or (svK == "rtomahawk")) else (-0.86 if (svK == "chopdown") else -1.24))))))
				var h0 = (0.38 if svBh else (-0.3 if (svK == "hook") else (-0.44 if ((svK == "tomahawk") or (svK == "rtomahawk")) else -0.98)))
				hipT = (h0 + (((endYaw * 0.88) - h0) * suHip))
				yawT = (y0 + ((endYaw - y0) * suSh))
				if (svK == "hook"):
					var hkE = smooth(pow(u, 0.8))
					shTiltT = (((-0.045 * hkLeanDir) * (1.0 - hkE)) + ((0.145 * hkLeanDir) * hkE))
					shiftT = (((-0.065 * hkLeanDir) * (1.0 - hkE)) + ((0.175 * hkLeanDir) * hkE))
					fwdT = ((-0.035 * (1.0 - hkE)) + (0.165 * hkE))
					hT = ((0.57 if S.squat else 0.645) - (0.105 * hkE))
					leanT = (0.58 + (0.1 * hkE))
				else:
					var goR = (((svK == "bhserve") or (svK == "tomahawk")) or (svK == "rpend"))
					var tStart = (-0.08 if svBh else (0.12 if (svK == "pend") else (0.105 if ((svK == "rtomahawk") or (svK == "chopdown")) else (0.04 if (svK == "tomahawk") else (0.095 if (svK == "rpend") else 0.1)))))
					var tEnd = (0.06 if svBh else (-0.075 if (svK == "pend") else (-0.06 if ((svK == "rtomahawk") or (svK == "chopdown")) else (0.095 if (svK == "tomahawk") else (-0.045 if (svK == "rpend") else -0.06)))))
					shTiltT = ((tStart * (1.0 - suSh)) + (tEnd * suSh))
					shiftT = (((-0.08 * (1.0 - suHip)) + (0.1 * suHip)) if goR else ((0.11 * (1.0 - suHip)) - (0.095 * suHip)))
					fwdT = ((-0.045 * (1.0 - suHip)) + (0.115 * suHip))
					var svDrop = (0.112 if ((svK == "rpend") or (svK == "kicker")) else (0.072 if svBh else (0.105 if (svK == "chopdown") else 0.096)))
					hT = ((0.57 if S.squat else 0.72) - (svDrop * smooth(pow(u, 0.74))))
					leanT = ((0.36 if svBh else (0.54 if ((svK == "tomahawk") or (svK == "rtomahawk")) else 0.52)) + (0.08 * su))
			else:
				var _t23 = (((not S.serve) and (S.stroke == "bh")) and atk)
				if _t23:
					_t23 = (S.chance if S.chance else (S.kind == "smash"))
				var bhCh_2 = _t23
				hipT = ((0.22 - (0.38 * suHip)) if bhCh_2 else (endYaw * (0.24 + (0.76 * suHip))))
				yawT = ((0.34 - (0.58 * suSh)) if bhCh_2 else (((-0.4 - (0.1 * fpS)) + ((0.68 + (0.18 * fpS)) * suSh)) if (S.stroke == "fh") else (0.16 - (0.28 * suSh))))
				if stepAround:
					yawT -= (0.1 * (1.0 - suSh))
				if (((S.stroke == "fh") and atk) and (S.kind != "smash")):
					shTiltT = ((((0.068 + (0.024 * fpS)) + (0.016 if S.far else 0.0)) * (1.0 - suSh)) - ((0.032 + (0.016 * fpS)) * suSh))
				else:
					if bhCh_2:
						shTiltT = ((-0.062 * (1.0 - suSh)) + (0.048 * suSh))
					else:
						if ((S.stroke == "bh") and atk):
							shTiltT = (((-(0.026 + (0.024 * sBsK))) * (1.0 - suSh)) + (0.018 * suSh))
						else:
							if (S.kind == "chop"):
								shTiltT = ((0.058 if (S.stroke == "fh") else -0.052) * (1.0 - (0.3 * su)))
				if (S.c and shR):
					var lat = absf(S.c.clone().sub(shR).dot(r))
					var wd = (clampf(((lat - 0.28) / 0.3), 0.0, 1.0) * su)
					if (wd > 0.0):
						var sg_2 = (-1.0 if (S.stroke == "fh") else 1.0)
						yawT += ((sg_2 * (0.12 if (S.stroke == "fh") else 0.4)) * wd)
						hipT += ((sg_2 * (0.07 if (S.stroke == "fh") else 0.2)) * wd)
				var wsc = (0.35 if ((S.short or (S.kind == "push")) or (S.kind == "chopBlock")) else 1.0)
				shiftT = ((((-0.075 * (1.0 - suHip)) + (0.095 * suHip)) if bhCh_2 else ((((0.072 + (0.036 * fpS)) * (1.0 - suHip)) - ((0.082 + (0.042 * fpS)) * suHip)) if (S.stroke == "fh") else ((-0.048 * (1.0 - suHip)) + (0.058 * suHip)))) * wsc)
				fwdT = ((-0.055 + (0.155 * suHip)) if bhCh_2 else (((-0.07 + (0.025 * sBsK)) + ((0.02 + (0.1 * sBsK)) * suHip)) if (S.kind == "chop") else ((0.025 * suHip) if (S.short or (S.kind == "push")) else (0.03 if (S.kind == "chopBlock") else ((-0.04 + (0.15 * suHip)) if (S.kind == "smash") else (((-(0.05 + (0.024 * fpS))) + ((0.095 + (0.038 * fpS)) * suHip)) if (S.stroke == "fh") else ((-(0.032 + (0.02 * sBsK))) + ((0.078 - (0.01 * sBsK)) * suHip))))))))
				hT = ((0.63 + (0.21 * suHip)) if bhCh_2 else (((0.6 - (0.05 * sTopK)) + (0.025 * sBsK)) if (S.kind == "chop") else (0.74 if (S.kind == "chopBlock") else ((0.69 + (0.03 * suHip)) if S.short else ((((0.69 - (0.035 * sBsK)) + (((0.085 + (0.035 * sBsK)) + (0.02 * (S.power if S.power else 0.0))) * suHip)) if (S.stroke == "bh") else ((0.7 - (0.025 if S.far else 0.0)) + ((0.082 + (0.03 * fpS)) * suHip))) if atk else ((0.73 - (0.04 * su)) if (S.kind == "cut") else 0.78))))))
				leanT = ((0.3 - (0.18 * suHip)) if bhCh_2 else (0.25 if (S.kind == "chopBlock") else (0.26 if S.short else ((0.3 + ((0.05 - (0.02 * sBsK)) * su)) if (S.kind == "chop") else ((0.24 + (0.05 * su)) if (S.kind == "cut") else (((0.23 + (0.04 * sBsK)) - (0.04 * su)) if (S.stroke == "bh") else (0.2 - (0.035 * su))))))))
			if ((jamK > 0.0) and (not S.serve)):
				leanT -= (0.17 * jamK)
				fwdT -= (0.13 * jamK)
				shTiltT += ((-0.08 if (S.stroke == "fh") else 0.07) * jamK)
			if ((strK > 0.0) and (not S.serve)):
				hT -= (0.135 * strK)
				leanT += (0.12 * strK)
				shTiltT += ((0.09 if (S.stroke == "fh") else -0.08) * strK)
				shiftT += ((0.14 if (S.stroke == "fh") else -0.14) * strK)
			if (((S.q if S.q != null else NAN) > 0.0) and (not S.serve)):
				var q_4 = S.q
				yawT *= (1.0 - (0.18 * q_4))
				hipT *= (1.0 - (0.18 * q_4))
				shiftT *= (1.0 - (0.22 * q_4))
				fwdT *= (1.0 - (0.22 * q_4))
				shTiltT *= (1.0 - (0.35 * q_4))
				hT += (((0.76 - hT) * 0.1) * q_4)
		else:
			if (a_2 < ((tc + tf) + 0.14)):
				var k_6 = easeout(clampf(((a_2 - tc) / tf), 0.0, 1.0))
				var ctrl = handAtHit.clone().add((S.m1p if S.m1p else m1).clone().multiplyScalar((tf / (6.0 * tc))).clampLength(0.06, 0.42))
				handDirect = handAtHit.clone().multiplyScalar(((1.0 - k_6) * (1.0 - k_6))).addScaledVector(ctrl, ((2.0 * k_6) * (1.0 - k_6))).addScaledVector(fol, (k_6 * k_6))
				if S.serve:
					var wk = sin((PI * k_6))
					if (svK == "pend"):
						handDirect.addScaledVector(f, (0.08 * wk)).addScaledVector(UP, (0.04 * wk))
					else:
						if (svK == "rpend"):
							handDirect.addScaledVector(r, (0.07 * wk)).addScaledVector(f, (0.06 * wk))
						else:
							if (svK == "hook"):
								handDirect.addScaledVector(r, (0.08 * wk)).addScaledVector(f, (0.07 * wk))
							else:
								if (svK == "tomahawk"):
									handDirect.addScaledVector(r, (0.06 * wk)).addScaledVector(f, (0.05 * wk)).addScaledVector(UP, (-0.08 * wk))
								else:
									if (svK == "rtomahawk"):
										handDirect.addScaledVector(r, (-0.06 * wk)).addScaledVector(f, (0.05 * wk)).addScaledVector(UP, (-0.08 * wk))
									else:
										if (svK == "bhserve"):
											handDirect.addScaledVector(r, (0.07 * wk)).addScaledVector(f, (0.07 * wk))
										else:
											if (svK == "chopdown"):
												handDirect.addScaledVector(UP, (-0.08 * wk)).addScaledVector(f, (0.06 * wk))
											else:
												if (svK == "kicker"):
													handDirect.addScaledVector(UP, (0.08 * wk)).addScaledVector(f, (0.08 * wk))
				if ((not S.serve) and shR):
					if (not S.shC):
						S.shC = shR.clone()
					var dS = shR.clone().sub(S.shC)
					dS.v.y *= 0.3
					handDirect.add(dS)
				if (S.rel0 and shR):
					var sh_3 = shR
					var rT_6 = ry(r, yaw)
					var fT_6 = ry(f, yaw)
					if (not S.relC):
						var d_2 = handAtHit.clone().sub(sh_3)
						S.relC = [d_2.dot(rT_6), d_2.dot(fT_6), d_2.v.y]
					var dC_2 = rT_6.clone().multiplyScalar(S.relC[0]).addScaledVector(fT_6, S.relC[1]).addScaledVector(UP, S.relC[2])
					var dF = fol.clone().sub(sh_3)
					var x_5 = clampf(((a_2 - tc) / tf), 0.0, 1.0)
					var w_3 = (1.0 - ((1.0 - x_5) * (1.0 - x_5)))
					var RC_2 = dC_2.length()
					var RF = clampf(dF.length(), minf(0.33, RC_2), RC_2)
					var q_5 = Q3.new().setFromUnitVectors(dC_2.clone().normalize(), dF.clone().normalize())
					handDirect = sh_3.clone().add(dC_2.normalize().applyQuaternion(Q3.new().slerp(q_5, w_3)).multiplyScalar((RC_2 + ((((RF - RC_2) * x_5) * x_5) * (3.0 - (2.0 * x_5))))))
					polarSh = [sh_3.clone(), 1.0]
				else:
					if ((((S.stroke == "fh") and (not S.serve)) and atk) and (S.kind != "smash")):
						var bw_3 = pow(sin((PI * k_6)), 2.0)
						handDirect.addScaledVector(f, (0.1 * bw_3)).addScaledVector(r, ((0.06 * (1.0 - k_6)) * bw_3))
				var kW = (pow(clampf(((a_2 - tc) / (tf * 0.62)), 0.0, 1.0), 0.6) if S.serve else (pow(clampf(((a_2 - tc) / (tf * 0.78)), 0.0, 1.0), 0.72) if atk else k_6))
				var kWs = ((kW + (0.32 * sin((PI * kW)))) if S.serve else kW)
				dirs = [hitD[0].clone().mixin(folD[0], kWs).normalize(), hitD[1].clone().mixin(folD[1], kWs).normalize()]
				if S.aim:
					dirs[1].addScaledVector(ry(r, yaw), ((S.aim * 0.55) * (1.0 - (0.5 * k_6)))).normalize()
				yawT = endYaw
				hipT = (endYaw * 0.84)
				if S.serve:
					var svBh_2 = (svK == "bhserve")
					var rec = smooth(clampf(((k_6 - (0.5 if (svK == "hook") else 0.46)) / (0.5 if (svK == "hook") else 0.54)), 0.0, 1.0))
					yawT *= (1.0 - (0.68 * rec))
					hipT *= (1.0 - (0.74 * rec))
					if (svK == "hook"):
						shTiltT = ((0.165 * hkLeanDir) * (1.0 - rec))
						shiftT = ((0.19 * hkLeanDir) * (1.0 - rec))
						fwdT = (0.16 * (1.0 - rec))
						var svLo = ((0.57 if S.squat else 0.645) - 0.105)
						hT = (svLo + ((0.76 - svLo) * smooth(clampf(((k_6 - 0.24) / 0.76), 0.0, 1.0))))
						leanT = (0.68 - (0.42 * rec))
					else:
						var goR_2 = (((svK == "bhserve") or (svK == "tomahawk")) or (svK == "rpend"))
						shTiltT = ((0.055 if svBh_2 else (-0.075 if (svK == "pend") else (-0.06 if ((svK == "rtomahawk") or (svK == "chopdown")) else (0.095 if (svK == "tomahawk") else (-0.045 if (svK == "rpend") else -0.06))))) * (1.0 - rec))
						shiftT = ((0.095 if goR_2 else -0.095) * (1.0 - rec))
						fwdT = (0.11 * (1.0 - rec))
						var svDrop_2 = (0.112 if ((svK == "rpend") or (svK == "kicker")) else (0.072 if svBh_2 else (0.105 if (svK == "chopdown") else 0.096)))
						var svLo_2 = ((0.57 if S.squat else 0.72) - svDrop_2)
						hT = (svLo_2 + ((0.76 - svLo_2) * smooth(clampf(((k_6 - 0.2) / 0.8), 0.0, 1.0))))
						leanT = ((0.4 if svBh_2 else (0.58 if ((svK == "tomahawk") or (svK == "rtomahawk")) else 0.56)) - (0.38 * rec))
				else:
					var _t24 = (((not S.serve) and (S.stroke == "bh")) and atk)
					if _t24:
						_t24 = (S.chance if S.chance else (S.kind == "smash"))
					var bhCh_3 = _t24
					if (((S.stroke == "fh") and atk) and (S.kind != "smash")):
						shTiltT = ((-(0.036 + (0.02 * fpS))) * (1.0 - (0.4 * k_6)))
					else:
						if bhCh_3:
							shTiltT = (0.048 * (1.0 - (0.45 * k_6)))
						else:
							if ((S.stroke == "bh") and atk):
								shTiltT = ((0.022 + (0.014 * sBsK)) * (1.0 - (0.45 * k_6)))
							else:
								if (S.kind == "chop"):
									shTiltT = ((0.042 if (S.stroke == "fh") else -0.042) * (1.0 - (0.45 * k_6)))
					if (S.c and shR):
						var lat_2 = absf(S.c.clone().sub(shR).dot(r))
						var wd_2 = (clampf(((lat_2 - 0.28) / 0.3), 0.0, 1.0) * (1.0 - k_6))
						if (wd_2 > 0.0):
							var sg_3 = (-1.0 if (S.stroke == "fh") else 1.0)
							yawT += ((sg_3 * (0.12 if (S.stroke == "fh") else 0.4)) * wd_2)
							hipT += ((sg_3 * (0.07 if (S.stroke == "fh") else 0.2)) * wd_2)
					hT = ((0.78 - (0.02 * k_6)) if bhCh_3 else (0.72 if (S.kind == "chopBlock") else ((0.74 if (S.kind == "hookIn") else (0.79 if (S.kind == "smash") else ((0.74 + (0.02 * sBsK)) if (S.stroke == "bh") else (0.745 + (0.015 * fpS))))) if atk else ((((0.58 - (0.03 * sTopK)) + (0.04 * sBsK)) + (0.025 * k_6)) if (S.kind == "chop") else ((0.7 + (0.04 * k_6)) if S.short else ((0.7 + (0.03 * k_6)) if (S.kind == "cut") else 0.73))))))
					leanT = ((0.12 + (0.06 * k_6)) if bhCh_3 else (0.24 if (S.kind == "chopBlock") else ((0.12 + (0.12 * k_6)) if (S.kind == "smash") else ((0.17 if (S.kind == "hookIn") else ((0.17 - (0.03 * sBsK)) if (S.stroke == "bh") else 0.15)) if atk else ((0.26 - (0.08 * k_6)) if S.short else ((0.4 - (0.04 * sBsK)) if (S.kind == "chop") else ((0.28 - (0.05 * k_6)) if (S.kind == "cut") else 0.2)))))))
					shiftT = ((0.095 * (1.0 - (0.3 * k_6))) if bhCh_3 else ((((-(0.085 + (0.045 * fpS))) if atk else -0.07) if (S.stroke == "fh") else (0.055 if atk else 0.035)) * (0.35 if ((S.short or (S.kind == "push")) or (S.kind == "chopBlock")) else 1.0)))
					fwdT = ((0.1 * (1.0 - (0.35 * k_6))) if bhCh_3 else (((-0.06 + (0.1 * sBsK)) + (0.02 * k_6)) if (S.kind == "chop") else ((0.025 * (1.0 - k_6)) if (S.short or (S.kind == "push")) else (0.12 if (S.kind == "smash") else ((((0.065 + (0.025 * fpS)) if (S.stroke == "fh") else 0.055) * (1.0 - (0.32 * k_6))) if atk else 0.025)))))
				if ((jamK > 0.0) and (not S.serve)):
					leanT -= ((0.14 * jamK) * (1.0 - (0.5 * k_6)))
					fwdT -= ((0.1 * jamK) * (1.0 - (0.5 * k_6)))
					shTiltT += (((-0.06 if (S.stroke == "fh") else 0.05) * jamK) * (1.0 - (0.5 * k_6)))
				if ((strK > 0.0) and (not S.serve)):
					hT -= ((0.12 * strK) * (1.0 - (0.55 * k_6)))
					leanT += ((0.1 * strK) * (1.0 - (0.55 * k_6)))
					shTiltT += (((0.075 if (S.stroke == "fh") else -0.065) * strK) * (1.0 - (0.55 * k_6)))
				if (((S.q if S.q != null else NAN) > 0.0) and (not S.serve)):
					var q_6 = S.q
					yawT *= (1.0 - (0.18 * q_6))
					hipT *= (1.0 - (0.18 * q_6))
					shiftT *= (1.0 - (0.22 * q_6))
					fwdT *= (1.0 - (0.22 * q_6))
					shTiltT *= (1.0 - (0.35 * q_6))
					hT += (((0.76 - hT) * 0.1) * q_6)
			else:
				handV.put(0.0, 0.0, 0.0)
				_swE = {"t": t, "fh": ((S.stroke == "fh") and (not S.serve)), "sv": (not (not S.serve))}
				swing = null
	var cg = (0.0 if (swing or serve) else (charge if charge else 0.0))
	coil = ((coil if coil else 0.0) + ((cg - (coil if coil else 0.0)) * minf(1.0, (dt * (22.0 if swing else 9.0)))))
	var c_3 = coil
	if (c_3 > 0.01):
		var P_3 = prep
		var sd = ((1.0 if (P_3.stroke == "fh") else -1.0) if P_3 else 1.0)
		hT -= (0.055 * c_3)
		leanT += (0.065 * c_3)
		shiftT += ((0.08 if (sd > 0.0) else 0.0) * c_3)
		fwdT -= (0.04 * c_3)
		shTiltT += ((0.05 if (sd > 0.0) else -0.03) * c_3)
		if (not P_3):
			yawT += ((-0.45 if (sd > 0.0) else 0.22) * c_3)
			hipT += ((-0.22 if (sd > 0.0) else 0.1) * c_3)
			handTarget = handTarget.clone().mixin(local_(0.36, 0.6, 0.0, -0.45), (0.7 * c_3))
	if ((((not swing) and (not prep)) and (not serve)) and (not move)):
		hT += (0.0045 * sin(((t * 2.6) + side)))
	hT -= (stance if stance else 0.0)
	var vr = vel.dot(r)
	var wlk_ = (((not prep) and (not swing)) and (((_rx if _rx else 0.0) > 0.2) or (not (not (move and move.walk)))))
	if ((not swing) and (not wlk_)):
		hipT += clampf(((-vr) * 0.1), -0.24, 0.24)
		yawT += clampf((vr * 0.04), -0.09, 0.09)
		leanT += minf(0.09, (speed * 0.028))
	var c_4 = (swing.c if ((swing and (not swing.serve)) and ((t - swing.t0) < ((swing.tc if swing.tc else CONTACT_LAG) + 0.06))) else (prep.contact if (prep and ((prep.at - t) < 0.42)) else null))
	var sy = ((shR.v.y + ((crouch if crouch else 0.0) * 0.75)) if shR else 0.0)
	var tg_2 = (minf(0.2, maxf(0.0, ((sy - c_4.v.y) - 0.48))) if (c_4 and shR) else 0.0)
	crouch = ((crouch if crouch else 0.0) + ((tg_2 - (crouch if crouch else 0.0)) * minf(1.0, (dt * 14.0))))
	hT -= (crouch * 0.62)
	leanT += (crouch * 0.35)
	if (((in_match and (not serve)) and (not (swing and swing.serve))) and (((prep or swing) or (G.phase == "flight")) or (G.phase == "contact"))):
		var _t25 = (prep.high if prep else prep)
		if not _t25:
			_t25 = ((swing.kind == "smash") if swing else swing)
		var hi_ = _t25
		var _t28 = ((swing.stroke == "bh") if swing else swing)
		if not _t28:
			var _t26 = (not swing)
			if _t26:
				_t26 = prep
			var _t27 = _t26
			if _t27:
				_t27 = (prep.stroke == "bh")
			_t28 = _t27
		var bh_ = _t28
		hT -= 0.045
		leanT += (0.0 if (hi_ or bh_) else 0.05)
	if (((((not isPreview) and (not serve)) and (not (swing and swing.serve))) and (not wlk_)) and (hT > 0.765)):
		hT = 0.765
	if ((isPreview and (not react)) and (not vpose)):
		hT = 0.89
		leanT = 0.06
	if (((hT < 0.6) and (not serve)) and (not (swing and swing.serve))):
		hT = (0.6 - ((0.6 - hT) * 0.25))
	var S__2 = swing
	if (((S__2 and (not S__2.serve)) and S__2.c) and ((t - S__2.t0) < ((S__2.tc if S__2.tc else CONTACT_LAG) + 0.25))):
		var cf_2 = S__2.c.clone().sub(pos).dot(f)
		if (cf_2 < 0.45):
			fwdT -= minf((0.07 if (S__2.stroke == "bh") else 0.2), ((0.45 - cf_2) * 0.9))
	var _t29 = func(x_6, v_3, tg_3, w_4, z_5 = null):
		if z_5 == null:
			z_5 = 1.0
		v_3 += ((((w_4 * w_4) * (tg_3 - x_6)) - (((2.0 * z_5) * w_4) * v_3)) * dt)
		return [(x_6 + (v_3 * dt)), v_3]
	var spring = _t29
	var fast = (not (not swing))
	var svFast = (fast and (not (not swing.serve)))
	var powAtk = ((fast and (not swing.serve)) and ((swing.kind == "smash") or ((((swing.kind == "drive") or (swing.kind == "hookIn")) or (swing.kind == "hookOut")) and ((((swing.power if swing.power else 0.0) > 0.12) or (fhPower(swing, null) > 0.22)) or (swing.stroke == "bh")))))
	var _t30 = spring.call(hip, hipV, hipT, ((34.0 if svFast else 42.0) if fast else (9.5 if serve else 14.0)))
	hip = _t30[0]
	hipV = _t30[1]
	var _t31 = spring.call(yaw, yawV, yawT, ((26.0 if svFast else 28.0) if fast else (8.5 if serve else 14.0)), (0.62 if powAtk else (0.78 if svFast else 1.0)))
	yaw = _t31[0]
	yawV = _t31[1]
	var S__3 = (swing if (swing and (not swing.serve)) else null)
	var P__2 = (null if S__3 else prep)
	var sh_ = (((S__3.kind in ["push", "banana", "strawberry", "flick"]) or (not (not S__3.short))) if S__3 else (not (not (P__2 and P__2.short))))
	if (sh_ and (not serve)):
		var C_ = (S__3.c if S__3 else P__2.contact)
		var d__3 = (C_.clone().sub(pos).dot(f) if C_ else 0.6)
		leanT = minf(leanT, (0.31 - (0.06 * clampf(((0.45 - d__3) / 0.25), 0.0, 1.0))))
	if ((not serve) and (not ((swing and swing.serve) and (swing.kind == "hook")))):
		leanT = minf(leanT, 0.46)
	var _t32 = spring.call(lean, leanV, (leanT + LEAN_ADD), ((18.0 if svFast else 16.0) if fast else (8.5 if serve else 11.0)))
	lean = _t32[0]
	leanV = _t32[1]
	var _t33 = spring.call(shift, shiftV, shiftT, (22.0 if fast else (9.5 if serve else 14.0)), (0.66 if powAtk else (0.84 if svFast else 1.0)))
	shift = _t33[0]
	shiftV = _t33[1]
	shTilt = (shTilt if shTilt else 0.0)
	shTiltV = (shTiltV if shTiltV else 0.0)
	var _t34 = spring.call(shTilt, shTiltV, clampf(shTiltT, -0.12, 0.12), (22.0 if fast else 13.0), (0.72 if powAtk else (0.84 if svFast else 1.0)))
	shTilt = _t34[0]
	shTiltV = _t34[1]
	fwd = (fwd if fwd else 0.0)
	fwdV = (fwdV if fwdV else 0.0)
	var _t35 = spring.call(fwd, fwdV, fwdT, (20.0 if fast else (9.0 if serve else 13.0)))
	fwd = _t35[0]
	fwdV = _t35[1]
	var _t36 = false
	for i_ in feet.size():
		var f_2 = feet[i_]
		if f_2.step: _t36 = true
	var stepping = _t36
	var _t37 = spring.call(h, hV, (((hT + STAND_UP) - dip) - minf(0.04, (speed * 0.012))), ((24.0 if svFast else 22.0) if fast else 14.0), (0.82 if powAtk else (0.86 if svFast else 1.0)))
	h = _t37[0]
	hV = _t37[1]
	dip *= pow(0.012, dt)
	var w_5 = 10.0
	var z_6 = 0.5
	var a_3 = acc.clone().setY(0.0)
	lagV.addScaledVector(lag, (((-w_5) * w_5) * dt)).addScaledVector(lagV, (((-2.0 * z_6) * w_5) * dt)).addScaledVector(a_3, (((-0.011 * w_5) * w_5) * dt))
	lag.addScaledVector(lagV, dt)
	if (lag.length() > 0.1):
		lag.setLength(0.1)
	if (((((not handDirect) and (not serve)) and (not prep)) and joints) and joints.shL):
		var cc = joints.shL.position.clone().mixin(joints.shR.position, 0.5)
		var q_7 = handTarget.clone().sub(cc)
		var hr = q_7.dot(r)
		var hf = q_7.dot(f)
		var w_6 = (smooth(clampf(((0.5 - absf((hr - 0.05))) / 0.15), 0.0, 1.0)) * smooth(clampf(((q_7.v.y + 0.7) / 0.2), 0.0, 1.0)))
		var rxk_ = (1.0 - (_rx if _rx else 0.0))
		if ((hf < 0.32) and (w_6 > 0.0)):
			handTarget = handTarget.clone().addScaledVector(f, (((0.32 - hf) * w_6) * rxk_))
		var qh = hand.clone().sub(cc)
		var hfh = qh.dot(f)
		var wh = (smooth(clampf(((0.45 - absf((qh.dot(r) - 0.02))) / 0.15), 0.0, 1.0)) * smooth(clampf(((qh.v.y + 0.6) / 0.2), 0.0, 1.0)))
		if ((hfh < 0.3) and (wh > 0.0)):
			handTarget = handTarget.clone().addScaledVector(f, ((((0.3 - hfh) * wh) * 1.2) * rxk_))
	if ((((not handDirect) and (absf(handTarget.v.x) < ((TW / 2.0) + 0.15))) and (absf(handTarget.v.z) < ((TL / 2.0) + 0.36))) and (handTarget.v.y < (TH + 0.14))):
		handTarget = handTarget.clone()
		handTarget.v.y = (TH + 0.14)
	if (((not handDirect) and (not serve)) and shR):
		var d_3 = handTarget.clone().sub(shR)
		var L = d_3.length()
		var lim = (0.5 + (0.055 * ((_rx if _rx else 0.0) if ((not prep) and (not swing)) else 0.0)))
		if (L > lim):
			handTarget = shR.clone().addScaledVector(d_3, (lim / L))
		else:
			if (L < 0.27):
				var fw = ry(f, yaw)
				var q_8 = d_3.clone().addScaledVector(fw, ((0.27 - L) * 1.2))
				handTarget = shR.clone().addScaledVector(q_8.normalize(), 0.27)
	var P_4 = prep
	if ((((((((P_4 and (not swing)) and (not serve)) and P_4.contact) and P_4.at) and (not (P_4.high and (P_4.contact.v.y >= 1.5)))) and (not P_4.chopper)) and (not P_4.cb)) and (not ((P_4.cutK if P_4.cutK != null else NAN) > 0.5))):
		var fw_2 = (smooth(clampf(((t - (P_4.at - (0.16 if P_4.high else 0.14))) / (0.13 if P_4.high else 0.11)), 0.0, 1.0)) * (0.25 if P_4.short else (0.38 if P_4.high else 0.4)))
		if ((P_4.high and (fw_2 > 0.0)) and (P_4.stroke == "fh")):
			var hd = strokeDirs("fh", "smash", "hit")
			var w__2 = (minf(1.0, (fw_2 / 0.38)) * 0.7)
			dirs = [dirs[0].clone().mixin(hd[0], w__2).normalize(), dirs[1].clone().mixin(hd[1], w__2).normalize()]
		if (fw_2 > 0.0):
			if handDirect:
				handDirect = handDirect.clone().mixin(P_4.contact, fw_2)
			else:
				handTarget = handTarget.clone().mixin(P_4.contact, fw_2)
	if ((celeO and celeO.T) and (not handDirect)):
		handTarget = handTarget.clone().mixin(celeO.T, celeO.k)
	var prevHT_2 = prevHT
	prevHT = (null if handDirect else handTarget.clone())
	if handDirect:
		hand.copy(handDirect)
		handV.put(0.0, 0.0, 0.0)
	else:
		var dT = (handTarget.clone().sub(prevHT_2) if prevHT_2 else pos.clone().sub(prev))
		if (dT.length() < 0.07):
			hand.addScaledVector(dT, (0.7 if serve else 0.85))
		else:
			hand.add(pos.clone().sub(prev).multiplyScalar((0.85 if serve else 1.0)))
		var e_2 = hand.clone().sub(handTarget)
		var ex_2 = exp(((-hw) * dt))
		var tmp = handV.clone().addScaledVector(e_2, hw).multiplyScalar(dt)
		handV.addScaledVector(tmp, (-hw)).multiplyScalar(ex_2)
		hand.copy(handTarget).add(e_2.add(tmp).multiplyScalar(ex_2))
	armEase = ((armEase if armEase else 0.0) + (((0.0 if (handDirect or serve) else 1.0) - (armEase if armEase else 0.0)) * minf(1.0, (dt * (30.0 if (handDirect or serve) else 5.0)))))
	if (((not handDirect) and (not serve)) and shR):
		var rk_ = ((_rx if _rx else 0.0) if ((not prep) and (not swing)) else 0.0)
		var d_4 = hand.clone().sub(shR)
		var L_2 = d_4.length()
		var lim_2 = (0.5 + (0.055 * rk_))
		var lim2 = ((0.54 + (0.01 * rk_)) + ((1.0 - armEase) * 0.16))
		if ((L_2 > lim_2) and (L_2 > 0.0001)):
			var k_7 = (armEase * minf(1.0, (dt * 25.0)))
			var L2 = minf(lim2, (L_2 - ((L_2 - lim_2) * k_7)))
			var n_2 = d_4.clone().divideScalar(L_2)
			hand.copy(shR).addScaledVector(n_2, L2)
			var vr_2 = handV.dot(n_2)
			if (vr_2 > 0.0):
				handV.addScaledVector(n_2, (-vr_2))
		else:
			if ((L_2 < 0.25) and (L_2 > 0.0001)):
				var fw_3 = (V3.new(0.0, -1.0, 0.0).addScaledVector(ry(r, yaw), 0.5) if prep else ry(f, yaw))
				var q_9 = d_4.clone().addScaledVector(fw_3, ((0.25 - L_2) * 1.2)).normalize()
				var k_8 = (armEase * minf(1.0, (dt * 20.0)))
				hand.copy(shR).addScaledVector(q_9, (L_2 + ((0.25 - L_2) * k_8)))
				var vr_3 = handV.dot(q_9)
				if (vr_3 < 0.0):
					handV.addScaledVector(q_9, (-vr_3))
	if (shR and (serve or (swing and swing.serve))):
		var d_5 = hand.clone().sub(shR)
		var L_3 = d_5.length()
		var RMIN = 0.27
		if (L_3 < RMIN):
			if (L_3 < 0.0001):
				d_5.copy(ry(f, yaw))
			hand.copy(shR).addScaledVector(d_5.normalize(), (RMIN - ((RMIN - L_3) * 0.25)))
	if gripY:
		var bc_2 = hand.clone().addScaledVector(gripY, (0.165 - (gripIn if gripIn else GRIP_IN)))
		if (((absf(bc_2.v.x) < ((TW / 2.0) + 0.02)) and (absf(bc_2.v.z) < ((TL / 2.0) + 0.02))) and (bc_2.v.y < (TH + 0.085))):
			var lift = ((TH + 0.085) - bc_2.v.y)
			hand.v.y += (lift if handDirect else minf(lift, 0.045))
			if (handV.v.y < 0.0):
				handV.v.y = 0.0
	if vpose:
		dirs = [dirL(vpose.tip[0], vpose.tip[1], vpose.tip[2]), dirL(vpose.face[0], vpose.face[1], vpose.face[2])]
	else:
		if (((celeO and celeO.tip) and (not swing)) and (not serve)):
			var w_7 = celeO.k
			dirs = [dirs[0].clone().mixin(dirL(celeO.tip[0], celeO.tip[1], celeO.tip[2]), w_7).normalize(), dirs[1].clone().mixin(dirL(celeO.face[0], celeO.face[1], celeO.face[2]), w_7).normalize()]
	var dk = (minf(1.0, (dt * 32.0)) if handDirect else minf(1.0, (dt * 10.0)))
	var ph_2 = _ph
	if (ph_2 and (dt > 0.0)):
		hv = hand.clone().sub(ph_2).multiplyScalar((1.0 / dt)).clampLength(0.0, 8.0)
	_ph = hand.clone()
	var sw_2 = swing
	var _t38 = ((not sw_2.serve) if sw_2 else sw_2)
	if _t38:
		_t38 = ((t - sw_2.t0) < ((sw_2.tc if sw_2.tc else CONTACT_LAG) + 0.04))
	var inSw = _t38
	if (((inSw or serve) or (sw_2 and sw_2.serve)) or (not _hdV)):
		var h0_2 = headDir.clone()
		var n0_2 = normal.clone()
		headDir.mixin(dirs[0], dk).normalize()
		normal.mixin(dirs[1], dk).normalize()
		var id = ((1.0 / dt) if (dt > 0.0) else 0.0)
		_hdV = headDir.clone().sub(h0_2).multiplyScalar(id).clampLength(0.0, 30.0)
		_nmV = normal.clone().sub(n0_2).multiplyScalar(id).clampLength(0.0, 30.0)
	else:
		var w_8 = (26.0 if handDirect else 17.0)
		var _t39 = func(x_7, v_4, g_2):
			var e_3 = x_7.clone().sub(g_2)
			var ex_3 = exp(((-w_8) * dt))
			var tmp_2 = v_4.clone().addScaledVector(e_3, w_8).multiplyScalar(dt)
			v_4.addScaledVector(tmp_2, (-w_8)).multiplyScalar(ex_3)
			x_7.copy(g_2).add(e_3.add(tmp_2).multiplyScalar(ex_3)).normalize()
		var st_3 = _t39
		st_3.call(headDir, _hdV, dirs[0])
		st_3.call(normal, _nmV, dirs[1])
	var c_5 = (swing.c if (swing and ((t - swing.t0) < ((swing.tc if swing.tc else CONTACT_LAG) + 0.08))) else (prep.contact if (prep and ((prep.at - t) < 0.35)) else null))
	var want = V3.new()
	if (c_5 and shR):
		var d_6 = c_5.clone().sub(shR).add((reach if reach else V3.new()))
		d_6.v.y = 0.0
		var _t41 = null
		if swing:
			_t41 = (((swing.kind == "drive") or (swing.kind == "hookIn")) or (swing.kind == "hookOut"))
		else:
			var _t40 = ((not prep.short) if prep else prep)
			if _t40:
				_t40 = (not prep.deep)
			_t41 = _t40
		var atkK = _t41
		var cutK = ((swing.kind == "cut") if swing else (((prep.cutK if prep.cutK != null else NAN) > 0.5) if prep else prep))
		var bhK = ((swing.stroke if swing else (prep.stroke if prep else prep)) == "bh")
		var need = (sqrt(d_6.length() * d_6.length() + maxf(0.0, ((shR.v.y - c_5.v.y) - 0.3)) * maxf(0.0, ((shR.v.y - c_5.v.y) - 0.3))) - (0.47 if cutK else ((0.56 if bhK else 0.47) if atkK else 0.6)))
		var dh = d_6.length()
		if ((need > 0.0) and (dh > 0.001)):
			want.copy(d_6.normalize()).multiplyScalar(minf(((0.34 if atkK else (0.28 if cutK else 0.24)) * (1.0 + (0.35 * (fastK if fastK else 0.0)))), need))
		else:
			if (dh < 0.36):
				want.copy((d_6.normalize() if (dh > 0.001) else r)).multiplyScalar((-minf((0.12 if bhK else 0.2), (0.36 - dh))))
	reach = (reach if reach else V3.new())
	reachV = (reachV if reachV else V3.new())
	if (not fixReach(t)):
		fhLock = null
		var w_9 = (18.0 if swing else 14.0)
		reachV.addScaledVector(want.sub(reach), ((w_9 * w_9) * dt)).addScaledVector(reachV, ((-2.0 * w_9) * dt))
		reach.addScaledVector(reachV, dt)
	pose(t, dt, speed)

func fixReach(t):
	var S = swing
	var P = prep
	var stk = (S.stroke if S else (P.stroke if P else P))
	var kd = (S.kind if S else S)
	var _t1 = (S.stretch if S else S)
	if not _t1:
		_t1 = (P.stretch if P else P)
	var _t2 = _t1
	if not _t2:
		_t2 = 0.0
	var strK = _t2
	var _t3 = (S.jam if S else S)
	if not _t3:
		_t3 = (P.jam if P else P)
	var _t4 = _t3
	if not _t4:
		_t4 = 0.0
	var jamK = _t4
	if (strK > 0.55):
		return false
	var bhD = ((stk == "bh") and ((kd == "drive") if S else ((((((not (not P)) and (not P.short)) and (not P.high)) and (not P.deep)) and (not P.cb)) and (not ((P.cutK if P.cutK != null else NAN) > 0.5)))))
	if ((((((((stk != "fh") and (not bhD)) or serve) or (S and S.serve)) or (kd == "smash")) or (kd == "chop")) or (P and P.chopper)) or (not shR)):
		return false
	var tC = ((S.t0 + (S.tc if S.tc else CONTACT_LAG)) if S else P.at)
	var c = (S.c if S else P.contact)
	if (((not c) or (t > (tC + 0.08))) or ((tC - t) > 0.75)):
		return false
	var atk = (((((kd == "drive") or (kd == "hookIn")) or (kd == "hookOut")) or (kd == "flick")) if S else ((not P.short) and (not ((P.cutK if P.cutK != null else NAN) > 0.5))))
	var base = shR.clone().sub(reach)
	if move:
		var m_2 = move
		var sC = clampf(((tC - m_2.t0) / maxf(0.0001, m_2.D)), 0.0, 1.0)
		var s3 = ((sC * sC) * sC)
		var s4 = (s3 * sC)
		var s5 = (s4 * sC)
		var H0 = (((1.0 - (10.0 * s3)) + (15.0 * s4)) - (6.0 * s5))
		var H1 = (((sC - (6.0 * s3)) + (8.0 * s4)) - (3.0 * s5))
		var H5 = (((10.0 * s3) - (15.0 * s4)) + (6.0 * s5))
		var pC = V3.new().addScaledVector(m_2.p0, H0).addScaledVector(m_2.v0, (H1 * m_2.D)).addScaledVector(m_2.p1, H5)
		base.add(pC.sub(pos).setY(0.0))
	var d = c.clone().sub(base)
	d.v.y = 0.0
	var dh = d.length()
	if (dh < 0.001):
		return false
	var R = (M2.bhR if bhD else ((0.53 if atk else 0.47) + (M2.penR if (pen and atk) else 0.0)))
	var dy = (base.v.y - c.v.y)
	var H = sqrt(maxf(0.03, ((R * R) - (dy * dy))))
	var want = d.multiplyScalar(((clampf((dh - H), (-0.13 if bhD else -0.3), (0.55 + (0.3 * (fastK if fastK else 0.0)))) / dh) * (1.0 - (0.55 * jamK))))
	if ((not fhLock) or (absf((fhLock.tC - tC)) > 0.06)):
		fhLock = bag({"tC": tC, "t0": t, "r0": reach.clone()})
	var L = fhLock
	var u = clampf(((t - L.t0) / maxf(0.05, ((tC - 0.05) - L.t0))), 0.0, 1.0)
	var k = ((u * u) * (3.0 - (2.0 * u)))
	var tg = L.r0.clone().mixin(want, k)
	var dtl = clampf((t - ((t - (1.0 / 60.0)) if (_frT == null) else _frT)), (1.0 / 240.0), 0.05)
	_frT = t
	var dl = tg.sub(reach).multiplyScalar((1.0 - exp((-34.0 * dtl))))
	if (dl.length() > (5.0 * dtl)):
		dl.setLength((5.0 * dtl))
	reach.add(dl)
	reachV.put(0.0, 0.0, 0.0)
	return true

func pose(t, dt, speed):
	var yaw_2 = yaw
	var hy = hip
	var rH = ry(r, hy)
	var fH = ry(f, hy)
	var rT = ry(r, yaw_2)
	var fT = ry(f, yaw_2)
	var accL = acc.clone().setY(0.0).multiplyScalar(0.018)
	if (accL.length() > 0.13):
		accL.setLength(0.13)
	var air = airAt(t)
	if (jump and (air > 0.0)):
		splitAir = (not (not jump.split))
	if (wasAir and (air <= 0.0)):
		var sp = splitAir
		hV -= (0.58 if sp else 0.98)
		dip = maxf(dip, (0.058 if sp else 0.075))
		if sp:
			_splitWide = 0.092
		if in_match:
			if (not sp):
				snd.emit("stomp")
			else:
				if ((speed > 1.15) and ((t - (_sqT if _sqT else -9.0)) > 0.5)):
					_sqT = t
					snd.emit("squeak")
	_splitWide = ((_splitWide if _splitWide else 0.0) * exp(((-dt) * 4.8)))
	if (((((air <= 0.0) and (speed > 1.85)) and (acc.dot(vel) < -7.5)) and ((t - (_sqT if _sqT else -9.0)) > 0.6)) and in_match):
		_sqT = t
		snd.emit("squeak")
	wasAir = (air > 0.0)
	var P = pos.clone().add((reach if reach else V3.new())).addScaledVector(r, shift).addScaledVector(f, (fwd if fwd else 0.0)).addScaledVector(accL, -0.25).addScaledVector(fT, ((-maxf(0.0, (lean - 0.2))) * 0.16)).setY((h + air))
	if ((((not serve) and (not (swing and swing.serve))) and (absf(P.v.x) < ((TW / 2.0) + 0.12))) and (P.v.y < (TH + 0.22))):
		var sg = (1.0 if (f.v.z < 0.0) else -1.0)
		var lim = (HALF + 0.08)
		if ((P.v.z * sg) < lim):
			P.v.z = (sg * lim)
	var _t1 = null
	while true:
		if (not move):
			_t1 = pos.clone().addScaledVector(vel, 0.14)
			break
		var mp = move.p1.clone().setY(0.0)
		var dp = mp.sub(pos).setY(0.0)
		if (dp.length() > 0.58):
			dp.setLength(0.58)
		_t1 = pos.clone().add(dp).setY(0.0)
		break
	var pred = _t1
	var rF = ry(r, (hy * 0.4))
	var fF = ry(f, (hy * 0.4))
	var rSt = ((0.37 if (((receiving and (not move)) and (not swing)) and (not prep)) else 0.34) + (_splitWide if _splitWide else 0.0))
	var want = [pred.clone().addScaledVector(rF, (-rSt)).addScaledVector(fF, 0.07).setY(0.0), pred.clone().addScaledVector(rF, rSt).addScaledVector(fF, -0.11).setY(0.0)]
	var bhSw = (not (not ((((swing and (not swing.serve)) and (swing.stroke == "bh")) and (not swing.short)) and ((t - swing.t0) < ((swing.tc if swing.tc else CONTACT_LAG) + 0.32)))))
	var bhPr = (not (not ((((prep and (not prep.short)) and (not prep.high)) and (prep.stroke == "bh")) and (not swing))))
	var bhSt = (bhSw or bhPr)
	var bhCtx = ((bhSt or (not (not (prep and (prep.stroke == "bh"))))) or (not (not (((swing and (not swing.serve)) and (swing.stroke == "bh")) and ((t - swing.t0) < ((swing.tc if swing.tc else CONTACT_LAG) + 0.32))))))
	var moveVec = (move.p1.clone().sub(pos).setY(0.0) if move else null)
	var vFwd = vel.dot(f)
	var mFwd = (moveVec.dot(f) if moveVec else 0.0)
	var vLat = vel.dot(r)
	var mLat = (moveVec.dot(r) if moveVec else 0.0)
	var movingBack = ((((not serve) and (not (swing and swing.serve))) and (not (move and move.walk))) and ((mFwd < -0.16) or (vFwd < -0.22)))
	var backK_2 = (clampf(maxf(((-vFwd) / 1.4), ((-mFwd) / 0.8)), 0.0, 1.0) if movingBack else 0.0)
	var bhMoveBack = (bhCtx and (((mFwd < -0.12) and (absf(mFwd) >= (absf(mLat) * 0.65))) or ((vFwd < -0.18) and (absf(vFwd) >= (absf(vLat) * 0.65)))))
	var bhMoveFwd = ((bhCtx and (not bhMoveBack)) and (((mFwd > 0.12) and (absf(mFwd) >= (absf(mLat) * 0.65))) or ((vFwd > 0.18) and (absf(vFwd) >= (absf(vLat) * 0.65)))))
	var bhMoveLat = (((bhCtx and (not bhMoveBack)) and (not bhMoveFwd)) and ((absf(mLat) > 0.12) or (absf(vLat) > 0.18)))
	var fhPr = (not (not ((((((prep and (not prep.short)) and (not prep.high)) and (not ((prep.q if prep.q != null else NAN) > 0.55))) and ((backK if backK else 0.0) > 0.05)) and (not swing)) and (prep.stroke == "fh"))))
	var fhSw = (not (not ((((swing and (not swing.serve)) and (swing.stroke == "fh")) and (not swing.short)) and ((t - swing.t0) < ((swing.tc if swing.tc else CONTACT_LAG) + 0.24)))))
	if (fhPr or fhSw):
		var refC = (prep.contact if fhPr else swing.c)
		var saP = (((refC.v.x * (ax if ax else 1.0)) < -0.12) if refC else refC)
		want[1] = pred.clone().addScaledVector(rF, (0.46 if saP else 0.42)).addScaledVector(fF, (-0.3 if saP else -0.24)).setY(0.0)
		want[0] = pred.clone().addScaledVector(rF, -0.33).addScaledVector(fF, (0.16 if saP else 0.12)).setY(0.0)
	else:
		if bhSt:
			want[0] = pred.clone().addScaledVector(rF, (-0.34 if bhMoveBack else -0.33)).addScaledVector(fF, (-0.09 if bhMoveBack else -0.04)).setY(0.0)
			want[1] = pred.clone().addScaledVector(rF, 0.32).addScaledVector(fF, (0.04 if bhMoveBack else 0.03)).setY(0.0)
		else:
			if (((prep and prep.short) and (prep.stroke == "bh")) or ((((swing and (not swing.serve)) and swing.short) and (swing.stroke == "bh")) and ((t - swing.t0) < 0.36))):
				want[0] = pred.clone().addScaledVector(rF, -0.3).addScaledVector(fF, -0.06).setY(0.0)
				want[1] = pred.clone().addScaledVector(rF, 0.3).addScaledVector(fF, 0.1).setY(0.0)
	var lungeC = (prep.contact if ((prep and prep.short) and ((t - prep.t0) > 0.12)) else (swing.c if ((swing and swing.short) and ((t - swing.t0) < 0.36)) else null))
	if lungeC:
		var maxL = (0.34 if bhCtx else 0.4)
		var lf = V3.new(lungeC.v.x, 0.0, lungeC.v.z).addScaledVector(f, -0.24).addScaledVector(r, (0.04 if bhCtx else -0.05))
		var d = lf.clone().sub(pos)
		if (d.length() > maxL):
			d.setLength(maxL)
		var w1 = pos.clone().add(d).setY(0.0)
		if (absf(w1.v.x) < ((TW / 2.0) + 0.12)):
			var sg_2 = (1.0 if (f.v.z < 0.0) else -1.0)
			var minF = (HALF - 0.1)
			if ((w1.v.z * sg_2) < minF):
				w1.v.z = (sg_2 * minF)
		want[1] = w1
	var farC = (swing.c if ((swing and (not swing.serve)) and ((t - swing.t0) < ((swing.tc if swing.tc else CONTACT_LAG) + 0.05))) else (prep.contact if (prep and ((prep.at - t) < 0.3)) else null))
	var _t2 = (swing.stretch if swing else swing)
	if not _t2:
		_t2 = (prep.stretch if prep else prep)
	var _t3 = _t2
	if not _t3:
		_t3 = 0.0
	var strNow = _t3
	var farStep = false
	var farFoot = 1.0
	var _t8 = bhCtx
	if _t8:
		var _t4 = ((not swing.serve) if swing else swing)
		if _t4:
			_t4 = (((swing.t0 + (swing.tc if swing.tc else CONTACT_LAG)) - t) < 0.11)
		var _t5 = _t4
		if _t5:
			_t5 = (((swing.t0 + (swing.tc if swing.tc else CONTACT_LAG)) - t) > -0.04)
		var _t7 = _t5
		if not _t7:
			var _t6 = ((((prep.at + CONTACT_LAG) - t) < 0.11) if prep else prep)
			if _t6:
				_t6 = (((prep.at + CONTACT_LAG) - t) > -0.04)
			_t7 = _t6
		_t8 = _t7
	var bhSetLock = _t8
	if ((((not lungeC) and farC) and shR) and (not (bhSetLock and (strNow < 0.35)))):
		var d_2 = farC.clone().sub(shR).setY(0.0)
		var farTh = (0.64 - (0.14 * strNow))
		if (d_2.length() > farTh):
			farStep = true
			farFoot = (0.0 if (bhMoveBack and (d_2.dot(f) < -0.05)) else (0.0 if (d_2.dot(r) < -0.15) else 1.0))
			var st = at_(feet, farFoot).p.clone().add(d_2.setLength(minf((0.45 + (0.12 * strNow)), (d_2.length() - (0.5 - (0.1 * strNow))))))
			want[ix_(farFoot)] = st.setY(0.0)
	if (lungeC or farStep):
		var lead = (1.0 if lungeC else farFoot)
		var tr = (1.0 - lead)
		var gap = at_(want, lead).distanceTo(at_(feet, tr).p)
		if (gap > 0.82):
			want[ix_(tr)] = at_(feet, tr).p.clone().mixin(at_(want, lead), ((gap - 0.68) / gap)).setY(0.0)
	if ((((style and style.stepIn) and swing) and swing.serve) and ((t - swing.t0) < 0.5)):
		want[0].addScaledVector(fF, 0.2).addScaledVector(rF, 0.06)
	if ((prep and prep.deep) or (swing and (swing.kind == "chop"))):
		want[0].addScaledVector(rF, -0.14).addScaledVector(fF, 0.06)
		want[1].addScaledVector(rF, 0.14).addScaledVector(fF, -0.12)
	if ((serve and ((_rx if _rx else 0.0) < 0.45)) or ((swing and swing.serve) and ((t - swing.t0) < 0.5))):
		want[0] = pos.clone().addScaledVector(rF, -0.2).addScaledVector(fF, 0.24).setY(0.0)
		want[1] = pos.clone().addScaledVector(rF, 0.3).addScaledVector(fF, -0.3).setY(0.0)
		if ((swing and swing.serve) and (swing.kind == "hook")):
			var S_ = swing
			var u = smooth(clampf(((((t - S_.t0) - (S_.tc if S_.tc else CONTACT_LAG)) - 0.02) / 0.2), 0.0, 1.0))
			var ha = ((S_.svAim if S_.svAim else 0.0) * (-1.0 if lefty else 1.0))
			if (u > 0.0):
				want[1].mixin(pos.clone().addScaledVector(rF, (0.15 + (0.09 * ha))).addScaledVector(fF, -0.03).setY(0.0), u)
	if (((((_rx if _rx else 0.0) > 0.5) and (not prep)) and (not swing)) and (not (move and move.gait))):
		var k_ = (1.0 - (0.6 * _rx))
		for i_ in want.size():
			var w = want[i_]
			var d_3 = w.clone().sub(pos).setY(0.0)
			w.copy(pos).setY(w.v.y).addScaledVector(d_3, k_)
	var crossSprint = (((((not serve) and (not (swing and swing.serve))) and (not lungeC)) and (absf(vel.dot(r)) > 1.75)) and (speed > 1.85))
	var _t10 = func(v):
		return v.clone().sub(pos).dot(r)
	var LAT = _t10
	var MINSEP = (-0.04 if crossSprint else (0.2 if lungeC else (0.26 - (0.08 * ((_rx if _rx else 0.0) if ((not prep) and (not swing)) else 0.0)))))
	var d_4 = (LAT.call(want[1]) - LAT.call(want[0]))
	if (d_4 < MINSEP):
		var push = ((MINSEP - d_4) / 2.0)
		want[1].addScaledVector(r, push)
		want[0].addScaledVector(r, (-push))
	var MAXS = (1.02 if (lungeC or (strNow > 0.55)) else 0.92)
	var gp = want[0].distanceTo(want[1])
	if (gp > MAXS):
		var tr_2 = ((1.0 - farFoot) if farStep else (0.0 if lungeC else (0.0 if (want[0].distanceTo(pos) > want[1].distanceTo(pos)) else 1.0)))
		at_(want, tr_2).mixin(at_(want, (1.0 - tr_2)), ((gp - MAXS) / gp)).setY(0.0)
	var mir = (-1.0 if lefty else 1.0)
	var _t13 = null
	if bhSt:
		_t13 = [(atan2(fF.v.x, fF.v.z) + (0.2 * mir)), (atan2(fF.v.x, fF.v.z) - (0.16 * mir))]
	else:
		var _t11 = [0.0, 1.0]
		var _t12 = []
		for i__2 in _t11.size():
			var i = _t11[i__2]
			_t12.append((atan2(fF.v.x, fF.v.z) + ((-0.3 if i else 0.3) * mir)))
		_t13 = _t12
	var wy = _t13
	var S__2 = swing
	var fhAtk = ((((not (not S__2)) and (not S__2.serve)) and (S__2.stroke == "fh")) and (S__2.kind in ["drive", "hookIn", "hookOut", "smash"]))
	var sAge = (((t - S__2.t0) - (S__2.tc if S__2.tc else CONTACT_LAG)) if S__2 else 0.0)
	var _t18 = (not serve)
	if _t18:
		var _t14 = ((prep.stroke == "fh") if prep else prep)
		if _t14:
			_t14 = (not prep.short)
		var _t15 = _t14
		if _t15:
			_t15 = ((backK if backK else 0.0) > 0.05)
		var _t16 = _t15
		if _t16:
			_t16 = (not S__2)
		var _t17 = _t16
		if not _t17:
			_t17 = (fhAtk and (sAge < 0.0))
		_t18 = _t17
	var fhLoad = _t18
	if fhLoad:
		wy[1] = (atan2(fF.v.x, fF.v.z) - (1.3 * mir))
	var heelUp = ((smooth(clampf(((sAge + 0.03) / 0.12), 0.0, 1.0)) * (1.0 - smooth(clampf(((sAge - 0.3) / 0.25), 0.0, 1.0)))) if (fhAtk and (sAge > -0.03)) else 0.0)
	for i_2 in feet.size():
		var f_2 = feet[i_2]
		if (f_2.yaw == null):
			f_2.yaw = wy[i_2]
	var _t20 = func(a, b):
		var d_5 = (b - a)
		while (d_5 > (PI if PI != null else NAN)):
			d_5 -= (2.0 * PI)
		while (d_5 < (-PI)):
			d_5 += (2.0 * PI)
		return d_5
	var angD = _t20
	var _t21 = []
	for i_3 in feet.size():
		var f_3 = feet[i_3]
		_t21.append(f_3.p.distanceTo(want[i_3]))
	var errs = _t21
	if (air <= 0.0):
		for i_4 in feet.size():
			var f_4 = feet[i_4]
			if (not f_4.step):
				var dz = (0.05 if (fhLoad and (i_4 == 1.0)) else (0.14 if bhSt else 0.3))
				var dy = angD.call(f_4.yaw, wy[i_4])
				if (absf(dy) > dz):
					f_4.yaw += ((dy - (signf(dy) * dz)) * minf(1.0, (dt * (11.0 if (fhLoad and (i_4 == 1.0)) else (9.0 if ((heelUp > 0.0) and (i_4 == 1.0)) else (9.0 if bhSt else 6.0))))))
	var _t23 = landT
	if not _t23:
		landT = [-9.0, -9.0]
		_t23 = landT
	var land = _t23
	var sw0 = (swing if (swing and (not swing.serve)) else null)
	var cT = ((sw0.t0 + (sw0.tc if sw0.tc else CONTACT_LAG)) if sw0 else ((prep.at + CONTACT_LAG) if prep else null))
	for i__3 in feet.size():
		var ft = feet[i__3]
		if (not ft.step):
			continue
		var rate = 1.0
		if ((cT != null) and (t < (cT + 0.03))):
			var tl = ((cT - 0.03) - t)
			var rem = (ft.step.dur - (ft.step.et if ft.step.et else 0.0))
			if ((rem > 0.0) and ((tl <= 0.015) or (rem > tl))):
				rate = minf(minf(2.2, ((rem / tl) if (tl > 0.015) else 2.2)), maxf(1.0, ((7.0 * ft.step.dur) / (1.5 * maxf(0.05, ft.step.from.distanceTo(ft.step.to))))))
		ft.step.et = ((ft.step.et if ft.step.et else 0.0) + (dt * rate))
	for k in feet.size():
		var ft_2 = feet[k]
		if (ft_2.step and ((ft_2.step.et if ft_2.step.et else 0.0) >= ft_2.step.dur)):
			ft_2.p.copy(ft_2.step.to)
			ft_2.yaw = ft_2.step.y1
			ft_2.step = null
			land[k] = t
			hV -= (0.16 + minf(0.18, (speed * 0.06)))
	for i_5 in feet.size():
		var f_5 = feet[i_5]
		errs[i_5] = f_5.p.distanceTo(want[i_5])
	var _t27 = []
	for i__4 in feet.size():
		var f_6 = feet[i__4]
		_t27.append((((f_6.step.et if f_6.step.et else 0.0) / f_6.step.dur) if f_6.step else -1.0))
	var busy = _t27
	var order = [1.0, 0.0]
	if bhMoveBack:
		order = [0.0, 1.0]
	else:
		if bhMoveFwd:
			order = [1.0, 0.0]
		else:
			if bhMoveLat:
				var latDir = (mLat if (absf(mLat) > 0.12) else vLat)
				order = ([1.0, 0.0] if (latDir > 0.0) else [0.0, 1.0])
			else:
				if (speed > 0.25):
					var _t28 = [0.0, 1.0]
					var _t29 = []
					for i__5 in _t28.size():
						var i_6 = _t28[i__5]
						_t29.append(at_(feet, i_6).p.clone().sub(pos).dot(vel))
					var d_6 = _t29
					order = ([0.0, 1.0] if (d_6[0] > d_6[1]) else [1.0, 0.0])
				else:
					if (errs[0] > (errs[1] + 0.25)):
						order = [0.0, 1.0]
	var curFootGap = feet[0].p.distanceTo(feet[1].p)
	if (((at_(land, order[0]) > at_(land, order[1])) and (((t - at_(land, order[0])) < 0.4) or (curFootGap > 0.72))) and (((not bhMoveBack) or (errs[1] >= 0.22)) or (curFootGap > 0.72))):
		order.reverse()
	var fastMv = ((speed > 2.1) or (not (not ((move and (not move.walk)) and (move.p1.distanceTo(pos) > 0.35)))))
	var axisTol = (0.11 if (movingBack or fastMv) else (0.26 if (prep or swing) else 0.22))
	var tol = [axisTol, (0.06 if (lungeC or farStep) else (0.11 if (movingBack or fastMv) else 0.16))]
	if bhMoveBack:
		tol[0] = minf(tol[0], 0.12)
		if ((not lungeC) and (not farStep)):
			tol[1] = (0.14 if (curFootGap > 0.72) else 0.22)
	else:
		if ((bhSt and (not lungeC)) and (not farStep)):
			tol[0] = minf(tol[0], 0.18)
			tol[1] = minf(tol[1], 0.15)
	if (((move and move.walk) and (not prep)) and (not swing)):
		tol[1] = 0.15
		tol[0] = tol[1]
	var _t31 = (((prep.at - t) < 0.45) if prep else prep)
	if not _t31:
		var _t30 = ((not swing.serve) if swing else swing)
		if _t30:
			_t30 = ((t - swing.t0) < (swing.tc if swing.tc else CONTACT_LAG))
		_t31 = _t30
	var _t32 = _t31
	if not _t32:
		_t32 = (speed > 1.5)
	var _t33 = _t32
	if not _t33:
		_t33 = movingBack
	var _t34 = _t33
	if not _t34:
		_t34 = fastMv
	var urgent = _t34
	var sprint = false
	var _t35 = (urgent if urgent else (speed > 0.85))
	if not _t35:
		_t35 = ((G.speed if G.speed else 1.0) > 1.15)
	var hot = _t35
	if ((hot and (not lungeC)) and (not farStep)):
		if bhMoveBack:
			tol[0] = minf(tol[0], 0.12)
			if (curFootGap > 0.72):
				tol[1] = minf(tol[1], 0.14)
		else:
			tol[0] = minf(tol[0], (0.11 if (movingBack or fastMv) else 0.18))
			tol[1] = minf(tol[1], (0.11 if (movingBack or fastMv) else 0.14))
	var sw_ = (swing if (swing and (not swing.serve)) else null)
	var toC = (((sw_.t0 + (sw_.tc if sw_.tc else CONTACT_LAG)) - t) if sw_ else (((prep.at + CONTACT_LAG) - t) if prep else 9.0))
	var setNow = ((toC < (0.11 if bhCtx else 0.13)) and (toC > -0.06))
	var WALK_ = false
	var m_2 = move
	if ((((m_2 and m_2.gait) and (not prep)) and (not swing)) and (air <= 0.0)):
		WALK_ = true
		var d_ = m_2.p1.clone().sub(m_2.p0).setY(0.0)
		var Lt = d_.length()
		var rem_2 = m_2.p1.clone().sub(pos).setY(0.0).length()
		var h_2 = (d_.clone().divideScalar(Lt) if (Lt > 0.0001) else ry(f, yaw))
		var hr = V3.new((-h_2.v.z), 0.0, h_2.v.x)
		var _t36 = func(tt):
			return m_2.p0.clone().setY(0.0).addScaledVector(h_2, walkD(Lt, (tt - m_2.t0)))
		var Pat = _t36
		if ((not feet[0].step) and (not feet[1].step)):
			var rb = ry(r, yaw)
			var lat = h_2.dot(rb)
			var sideWalk = ((absf(lat) > 0.78) and (rem_2 > 0.35))
			var i_7 = _walkAlt
			if ((i_7 == null) or not is_same(_walkMove, m_2)):
				var _t37 = [0.0, 1.0]
				var _t38 = []
				for i__6 in _t37.size():
					var k_2 = _t37[i__6]
					_t38.append(at_(feet, k_2).p.clone().sub(pos).dot(h_2))
				var bk = _t38
				i_7 = ((1.0 if (lat > 0.0) else 0.0) if sideWalk else (0.0 if (bk[0] <= bk[1]) else 1.0))
				_walkMove = m_2
			var o = (1.0 - i_7)
			var ft_3 = at_(feet, i_7)
			var sg_3 = (1.0 if i_7 else -1.0)
			var dur = clampf((0.26 + minf(0.22, (maxf(0.08, rem_2) * 0.28))), 0.26, 0.4)
			var pN = Pat.call((t + (dur * 0.52)))
			var trk = (rb if sideWalk else hr)
			var tw = (0.18 if sideWalk else 0.145)
			var to = pN.clone().addScaledVector(trk, ((sg_3 * (1.0 if sideWalk else (1.0 if (trk.dot(rb) >= 0.0) else -1.0))) * tw))
			var dp_2 = to.clone().sub(ft_3.p).setY(0.0)
			if (dp_2.length() > 0.46):
				to.copy(ft_3.p).setY(0.0).addScaledVector(dp_2, (0.46 / dp_2.length()))
			var oth = at_(feet, o).p
			var nsg = ((1.0 if (trk.dot(rb) >= 0.0) else -1.0) * sg_3)
			var gap_2 = (to.clone().sub(oth).dot(trk) * nsg)
			if (gap_2 < 0.2):
				to.addScaledVector(trk, ((0.2 - gap_2) * nsg))
			var sl = ft_3.p.distanceTo(to)
			if (sl > 0.05):
				var sDir = to.clone().sub(ft_3.p).setY(0.0)
				var sFwd = sDir.dot(ry(f, yaw))
				var travelYaw = (atan2(fF.v.x, fF.v.z) if ((sFwd < 0.02) or (absf(lat) > 0.55)) else atan2(h_2.v.x, h_2.v.z))
				var yTgt = (travelYaw + ((-0.09 if i_7 else 0.09) * mir))
				ft_3.step = bag({"from": ft_3.p.clone(), "to": to, "t0": t, "dur": clampf((0.25 + (sl * 0.22)), 0.25, 0.4), "lift": (0.024 + (0.014 * minf(1.0, (sl / 0.45)))), "y0": ft_3.yaw, "y1": (ft_3.yaw + angD.call(ft_3.yaw, yTgt)), "back": (sFwd < -0.05)})
				_walkAlt = o
	else:
		if ((not m_2) and _walkMove):
			_walkMove = null
			_walkAlt = null
	for i_8 in ([] if ((air > 0.0) or WALK_) else order):
		var ft_4 = feet[i_8]
		var o_2 = (1.0 - i_8)
		if (ft_4.step or (errs[i_8] < tol[i_8])):
			continue
		if ((((setNow and (curFootGap < 0.74)) and (errs[i_8] < ((0.55 if (toC < 0.08) else 0.34) if bhCtx else 0.24))) and (not lungeC)) and (not farStep)):
			continue
		if ((at_(busy, o_2) >= 0.0) and (not (sprint and (at_(busy, o_2) > 0.58)))):
			continue
		if (((((bhMoveBack and (o_2 == 0.0)) and (i_8 == 1.0)) and (not fastMv)) and (curFootGap < 0.62)) and ((t - at_(land, o_2)) < 0.03)):
			break
		if ((((((bhMoveBack and (o_2 == 0.0)) and (i_8 == 1.0)) and (errs[0] >= tol[0])) and (errs[1] < 0.22)) and (curFootGap < 0.72)) or (((not urgent) and ((t - at_(land, o_2)) < 0.05)) and (errs[i_8] < 0.45))):
			continue
		if (((t - land[i_8]) < (0.05 if fastMv else (0.08 if movingBack else (0.1 if urgent else 0.18)))) and (errs[i_8] < 0.3)):
			continue
		if (((land[i_8] > at_(land, o_2)) and (curFootGap > 0.7)) and (at_(errs, o_2) >= 0.1)):
			continue
		var maxStride = (0.6 if fastMv else (0.48 if movingBack else (0.56 if ((speed >= 2.0) or (strNow > 0.4)) else 0.52)))
		var to_2 = want[i_8].clone()
		var d_7 = to_2.clone().sub(ft_4.p)
		if (d_7.length() > maxStride):
			to_2.copy(ft_4.p).add(d_7.setLength(maxStride))
		var oth_2 = (at_(feet, o_2).step.to if at_(feet, o_2).step else at_(feet, o_2).p)
		var maxGap = (0.96 if (lungeC or (strNow > 0.55)) else 0.86)
		var gd = to_2.clone().sub(oth_2).setY(0.0)
		if (gd.length() > maxGap):
			to_2.copy(oth_2).addScaledVector(gd, (maxGap / gd.length())).setY(0.0)
		var gap_3 = ((LAT.call(to_2) - LAT.call(oth_2)) * (1.0 if i_8 else -1.0))
		if (gap_3 < MINSEP):
			to_2.addScaledVector(r, ((MINSEP - gap_3) * (1.0 if i_8 else -1.0)))
		var sl_2 = ft_4.p.distanceTo(to_2)
		if (sl_2 < 0.035):
			continue
		var _t39 = (hot if hot else movingBack)
		if _t39:
			_t39 = (sl_2 < 0.32)
		var quick = _t39
		var sFwd_2 = to_2.clone().sub(ft_4.p).setY(0.0).dot(f)
		var spK = (0.48 if fastMv else (0.62 if movingBack else (0.7 if urgent else 1.0)))
		ft_4.step = bag({"from": ft_4.p.clone(), "to": to_2, "t0": t, "dur": ((1.5 if (((move and move.walk) and (not prep)) and (not swing)) else 1.0) * clampf(((((0.085 + (sl_2 * 0.14)) + (maxf(0.0, (sl_2 - 0.42)) * 0.13)) * spK) * (0.78 if quick else 1.0)), (0.05 if fastMv else (0.055 if quick else (0.08 if urgent else 0.11))), 0.26)), "lift": ((0.022 if crossSprint else 0.0) + ((0.014 + (0.02 * sl_2)) if quick else (0.022 + (0.032 * minf(1.0, (sl_2 / 0.48)))))), "y0": ft_4.yaw, "y1": (ft_4.yaw + angD.call(ft_4.yaw, wy[i_8])), "back": (sFwd_2 < -0.05)})
		busy[i_8] = 0.0
		break
	var bob = 0.0
	var footYaw = [0.0, 0.0]
	var footPitch = [0.0, 0.0]
	var stompAge = (t - (_stompAt if _stompAt else -9.0))
	var _t40 = []
	for i_9 in feet.size():
		var ft_5 = feet[i_9]
		if (air > 0.0):
			var tuck = minf(1.0, (air / 0.15))
			if ft_5.step:
				ft_5.p.copy(ft_5.step.from).mixin(ft_5.step.to, smooth(clampf(((ft_5.step.et if ft_5.step.et else 0.0) / ft_5.step.dur), 0.0, 1.0)))
				ft_5.yaw = ft_5.step.y1
				ft_5.step = null
			ft_5.p.mixin(want[i_9], (1.0 - exp(((-dt) * 8.0))))
			ft_5.yaw += (angD.call(ft_5.yaw, wy[i_9]) * minf(1.0, (dt * 8.0)))
			footYaw[i_9] = ft_5.yaw
			footPitch[i_9] = (0.35 * tuck)
			_t40.append(ft_5.p.clone().setY(((air * 0.85) + ((0.06 if i_9 else 0.0) * tuck))))
			continue
		if (not ft_5.step):
			footYaw[i_9] = ft_5.yaw
			if (((i_9 == 0.0) and (stompAge >= 0.0)) and (stompAge < 0.14)):
				var sk = sin((PI * (stompAge / 0.14)))
				footPitch[i_9] = ((-0.3 * sk) * (1.0 - (stompAge / 0.14)))
				_t40.append(ft_5.p.clone().setY(((0.046 * sk) * (1.0 - (stompAge / 0.14)))))
				continue
			if ((i_9 == 1.0) and (heelUp > 0.0)):
				footPitch[i_9] = (0.48 * heelUp)
				_t40.append(ft_5.p.clone().setY((0.042 * heelUp)))
				continue
			_t40.append(ft_5.p.clone())
			continue
		var k_3 = clampf(((ft_5.step.et if ft_5.step.et else 0.0) / ft_5.step.dur), 0.0, 1.0)
		var e = smooth(k_3)
		bob = maxf(bob, sin((PI * k_3)))
		footYaw[i_9] = (ft_5.step.y0 + ((ft_5.step.y1 - ft_5.step.y0) * e))
		var pMul = (0.52 if WALK_ else 1.0)
		footPitch[i_9] = (((0.22 * pMul) * sin((PI * k_3))) if ft_5.step.back else (((((0.3 * sin((PI * k_3))) * (1.0 - k_3)) * 2.0) - ((0.16 * sin((PI * k_3))) * k_3)) * pMul))
		_t40.append(ft_5.step.from.clone().mixin(ft_5.step.to, e).setY((sin((PI * k_3)) * (ft_5.step.lift if ft_5.step.lift else 0.05))))
		continue
	var footPos = _t40
	var isWalkMode = (WALK_ if WALK_ else (((not prep) and (not swing)) and ((_rx if _rx else 0.0) > 0.45)))
	P.v.y += ((bob * 0.014) if isWalkMode else (((-(0.045 if hot else 0.0)) - (0.042 * minf(1.0, (speed / 1.8)))) - (0.048 * backK_2)))
	var _t41 = -1
	for i__7 in feet.size():
		var f_7 = feet[i__7]
		if f_7.step and _t41 < 0: _t41 = i__7
	var swingFoot = _t41
	var bhSup = ((smooth(clampf(((t - swing.t0) / maxf(0.08, (swing.tc if swing.tc else CONTACT_LAG))), 0.0, 1.0)) if (swing and (not swing.serve)) else 0.0) if bhSt else null)
	var supT = ((0.5 if (bhSup == null) else (0.42 + (0.14 * bhSup))) if (swingFoot < 0.0) else (1.0 if (swingFoot == 0.0) else 0.0))
	supportV += (((120.0 * (supT - support)) - ((2.0 * 11.0) * supportV)) * dt)
	support += (supportV * dt)
	var mid = footPos[0].clone().mixin(footPos[1], 0.5)
	var supP = footPos[0].clone().mixin(footPos[1], clampf(support, 0.0, 1.0))
	P.v.x += ((supP.v.x - mid.v.x) * (0.05 if isWalkMode else 0.28))
	P.v.z += ((supP.v.z - mid.v.z) * (0.04 if isWalkMode else 0.16))
	var roll = ((support - 0.5) * 2.0)
	var hipDrop = (roll * (0.004 if isWalkMode else 0.018))
	var hw = (hpW if hpW else 0.12)
	var _t42 = func(s):
		return P.clone().addScaledVector(rH, (hw if s else (-hw))).addScaledVector(UP, (-0.06 + ((1.0 if s else -1.0) * hipDrop)))
	var hipOf = _t42
	var P0 = P.clone()
	var REACH = (0.835 if isWalkMode else 0.74)
	var gLim = (0.848 if isWalkMode else 0.782)
	if (air <= 0.0):
		var ex = 0.0
		for s_2 in range(0, int(2)):
			ex = maxf(ex, (hipOf.call(s_2).distanceTo(footPos[s_2].clone().setY((footPos[s_2].v.y + 0.07))) - REACH))
		if (ex > 0.0):
			P.v.y -= minf((ex * 0.95), (0.045 if isWalkMode else 0.15))
		for it in range(0, int(2)):
			for s_3 in range(0, int(2)):
				var hp = hipOf.call(s_3)
				var an = footPos[s_3].clone().setY((footPos[s_3].v.y + 0.07))
				var e_2 = (hp.distanceTo(an) - REACH)
				if (e_2 > 0.0):
					var d_8 = an.sub(hp).setY(0.0)
					if (d_8.lengthSq() > 0.000001):
						P.addScaledVector(d_8.normalize(), minf((e_2 * 0.85), 0.32))
	var want_2 = P.clone().sub(P0)
	fix = (fix if fix else V3.new())
	fixV = (fixV if fixV else V3.new())
	var w_2 = (22.0 if isWalkMode else 28.0)
	var e_3 = fix.clone().sub(want_2)
	var ex_2 = exp(((-w_2) * dt))
	var tmp = fixV.clone().addScaledVector(e_3, w_2).multiplyScalar(dt)
	fixV.addScaledVector(tmp, (-w_2)).multiplyScalar(ex_2)
	fix.copy(want_2).add(e_3.add(tmp).multiplyScalar(ex_2))
	P.copy(P0).add(fix)
	if (air <= 0.0):
		var pFloor = (0.74 if isWalkMode else (0.55 if ((prep and prep.deep) or (swing and (swing.kind == "chop"))) else 0.58))
		if (P.v.y < pFloor):
			P.v.y = pFloor
		for it_2 in range(0, int(3)):
			for s_4 in range(0, int(2)):
				if feet[s_4].step:
					continue
				var hp_2 = hipOf.call(s_4)
				var an_2 = footPos[s_4].clone().setY((footPos[s_4].v.y + 0.07))
				var e_4 = (hp_2.distanceTo(an_2) - gLim)
				if (e_4 > 0.0):
					var d_9 = an_2.sub(hp_2)
					var dl = d_9.length()
					if (dl > 0.00001):
						P.addScaledVector(d_9, (minf(e_4, 0.26) / dl))
						if (P.v.y < pFloor):
							P.v.y = pFloor
	var sideTilt = clampf((((shift * 0.22) + (roll * (0.003 if isWalkMode else 0.022))) + (shTilt if shTilt else 0.0)), -0.09, 0.09)
	var rDamp = ((1.0 - (0.8 * clampf((_rx if _rx else 0.0), 0.0, 1.0))) if (((not prep) and (not swing)) and (not serve)) else 1.0)
	var spine = UP.clone().multiplyScalar(0.4).addScaledVector(fT, lean).addScaledVector(accL, rDamp).addScaledVector(lag, rDamp).addScaledVector(rT, (((-roll) * (0.002 if isWalkMode else 0.02)) - (sideTilt * 0.55))).addScaledVector(r, (shift * 0.55)).addScaledVector(f, ((fwd if fwd else 0.0) * 0.65)).setLength(0.42)
	var C = P.clone().add(spine)
	var tBot = P.clone().addScaledVector(UP, -0.03)
	var tTop = C.clone().addScaledVector(UP, 0.08)
	var tAxis = tTop.clone().sub(tBot)
	var _t43 = tAxis.length()
	if not _t43:
		_t43 = 0.53
	var tLen = _t43
	var tY = tAxis.divideScalar(tLen)
	var tZ = fT.clone().addScaledVector(tY, (-fT.dot(tY)))
	if (tZ.lengthSq() < 0.000001):
		tZ.copy(fT)
	tZ.normalize()
	var tR = tZ.clone().cross(tY).multiplyScalar((-1.0 if lefty else 1.0)).normalize()
	var seamC = tBot.clone().addScaledVector(tY, (tLen * 0.82))
	var swEff = (0.162 if fem else 0.188)
	var scapTilt = clampf((sideTilt * 0.2), -0.02, 0.02)
	var hips = [P.clone().addScaledVector(rH, (-hw)).addScaledVector(UP, (-0.06 - hipDrop)), P.clone().addScaledVector(rH, hw).addScaledVector(UP, (-0.06 + hipDrop))]
	var sh = [seamC.clone().addScaledVector(tR, (-swEff)).addScaledVector(tY, scapTilt), seamC.clone().addScaledVector(tR, swEff).addScaledVector(tY, (-scapTilt))]
	var _t44 = []
	for i__8 in footPos.size():
		var p = footPos[i__8]
		_t44.append(p.clone().setY((p.v.y + 0.07)))
	var ankles = _t44
	var heelLim = (0.838 if isWalkMode else 0.776)
	var stepLim = (0.848 if isWalkMode else 0.79)
	for i_10 in range(0, int(2)):
		var e_5 = (hips[i_10].distanceTo(ankles[i_10]) - heelLim)
		if ((e_5 > 0.0) and (air <= 0.0)):
			var lift = minf(e_5, 0.075)
			ankles[i_10].v.y += lift
			footPos[i_10].v.y += (lift * 0.45)
			footPitch[i_10] = maxf(footPitch[i_10], (lift * 4.5))
		var e2 = (hips[i_10].distanceTo(ankles[i_10]) - stepLim)
		if ((e2 > 0.0) and ((feet[i_10].step or ((not isWalkMode) and (e2 > 0.018))) or (e2 > 0.05))):
			var d_10 = hips[i_10].clone().sub(ankles[i_10]).setLength(e2)
			ankles[i_10].add(d_10)
			footPos[i_10].add(d_10)
	var g = (LAT.call(footPos[1]) - LAT.call(footPos[0]))
	var m_3 = (0.08 if crossSprint else 0.16)
	if ((g < m_3) and (not isWalkMode)):
		var wt = (1.0 if feet[1].step else (0.0 if feet[0].step else 0.5))
		var w_3 = (wt if (_sepW == null) else (_sepW + ((wt - _sepW) * minf(1.0, (dt * 12.0)))))
		_sepW = w_3
		var sh_2 = (m_3 - g)
		footPos[1].addScaledVector(r, (sh_2 * w_3))
		ankles[1].addScaledVector(r, (sh_2 * w_3))
		footPos[0].addScaledVector(r, ((-sh_2) * (1.0 - w_3)))
		ankles[0].addScaledVector(r, ((-sh_2) * (1.0 - w_3)))
	else:
		if (_sepW != null):
			_sepW += (((1.0 if feet[1].step else (0.0 if feet[0].step else 0.5)) - _sepW) * minf(1.0, (dt * 12.0)))
	var _t45 = [0.0, 1.0]
	var _t46 = []
	for i__9 in _t45.size():
		var i_11 = _t45[i__9]
		var td = V3.new(sin(at_(footYaw, i_11)), 0.0, cos(at_(footYaw, i_11)))
		var pole = at_(hips, i_11).clone().addScaledVector(td, 0.75).addScaledVector(fH, 0.45).addScaledVector(rH, ((1.0 if i_11 else -1.0) * -0.06))
		if (i_11 == 1.0):
			if fhLoad:
				pole.addScaledVector(rH, 0.25)
			if (heelUp > 0.0):
				pole.addScaledVector(rH, (-0.9 * heelUp)).addScaledVector(fH, (0.3 * heelUp))
		_t46.append(smoothIK(("KR" if i_11 else "KL"), at_(hips, i_11), at_(ankles, i_11), 0.43, 0.43, pole, dt))
		continue
	var knees = _t46
	_lg = {"hips": hips, "ankles": ankles, "knees": knees, "footPos": footPos, "P": P, "C": C}
	var _t47 = ((swing.stroke == "bh") if swing else swing)
	if not _t47:
		_t47 = ((prep.stroke == "bh") if prep else prep)
	var bhPose = _t47
	var _t48 = (swing.kind if swing else swing)
	if not _t48:
		_t48 = ((serve.style if serve.style else _svStyle) if serve else serve)
	var _t49 = _t48
	if not _t49:
		_t49 = ""
	var sty0 = _t49
	var sty = ("hook" if ((sty0 == "shovel") or (sty0 == "yg")) else sty0)
	var _t76 = null
	if (sty == "hook"):
		var _t50 = null
		var s_5 = swing
		var kf = (smooth(clampf(((t - s_5.t0) / ((s_5.tc if s_5.tc else SERVE_TC) + 0.22)), 0.0, 1.0)) if s_5 else 0.0)
		_t50 = sh[1].clone().addScaledVector(rT, (0.22 + (0.36 * kf))).addScaledVector(UP, (-0.48 - (0.12 * kf))).addScaledVector(fT, (0.26 + (0.14 * kf)))
		_t76 = _t50
	else:
		var _t75 = null
		if (sty == "pend"):
			var _t51 = null
			var s_6 = swing
			var kf_2 = (smooth(clampf(((t - s_6.t0) / ((s_6.tc if s_6.tc else SERVE_TC) + 0.2)), 0.0, 1.0)) if s_6 else 0.0)
			_t51 = sh[1].clone().addScaledVector(rT, (0.82 - (0.48 * kf_2))).addScaledVector(UP, (0.2 - (0.66 * kf_2))).addScaledVector(fT, (-0.3 + (0.92 * kf_2)))
			_t75 = _t51
		else:
			var _t74 = null
			if (sty == "chopdown"):
				var _t52 = null
				var s_7 = swing
				var kf_3 = (smooth(clampf(((t - s_7.t0) / ((s_7.tc if s_7.tc else SERVE_TC) + 0.2)), 0.0, 1.0)) if s_7 else 0.0)
				_t52 = sh[1].clone().addScaledVector(rT, (0.68 - (0.12 * kf_3))).addScaledVector(UP, (0.68 - (0.98 * kf_3))).addScaledVector(fT, (-0.26 + (0.48 * kf_3)))
				_t74 = _t52
			else:
				var _t73 = null
				if (sty == "rpend"):
					var _t53 = null
					var s_8 = swing
					var kf_4 = (smooth(clampf((((t - s_8.t0) - (s_8.tc if s_8.tc else SERVE_TC)) / 0.26), 0.0, 1.0)) if s_8 else 0.0)
					_t53 = sh[1].clone().addScaledVector(rT, (0.58 + (0.22 * kf_4))).addScaledVector(UP, (0.28 - (0.44 * kf_4))).addScaledVector(fT, (0.28 + (0.08 * kf_4)))
					_t73 = _t53
				else:
					var _t72 = null
					if (sty == "tomahawk"):
						var _t54 = null
						var s_9 = swing
						var kf_5 = (smooth(clampf(((t - s_9.t0) / ((s_9.tc if s_9.tc else SERVE_TC) + 0.22)), 0.0, 1.0)) if s_9 else 0.0)
						_t54 = sh[1].clone().addScaledVector(rT, (0.84 + (0.04 * kf_5))).addScaledVector(UP, (0.34 - (0.58 * kf_5))).addScaledVector(fT, (0.24 + (0.16 * kf_5)))
						_t72 = _t54
					else:
						var _t71 = null
						if (sty == "kicker"):
							var _t55 = null
							var s_10 = swing
							var kf_6 = (smooth(clampf(((t - s_10.t0) / ((s_10.tc if s_10.tc else SERVE_TC) + 0.22)), 0.0, 1.0)) if s_10 else 0.0)
							_t55 = sh[1].clone().addScaledVector(rT, (0.86 - (0.32 * kf_6))).addScaledVector(UP, (-0.36 + (0.18 * kf_6))).addScaledVector(fT, (-0.28 + (0.76 * kf_6)))
							_t71 = _t55
						else:
							var _t70 = null
							if (sty == "bhserve"):
								var _t56 = null
								var s_11 = swing
								var kf_7 = (smooth(clampf(((t - s_11.t0) / ((s_11.tc if s_11.tc else SERVE_TC) + 0.22)), 0.0, 1.0)) if s_11 else 0.0)
								_t56 = sh[1].clone().addScaledVector(rT, (0.24 + (0.38 * kf_7))).addScaledVector(UP, (-0.48 + (0.14 * kf_7))).addScaledVector(fT, (0.44 + (0.12 * kf_7)))
								_t70 = _t56
							else:
								var _t69 = null
								if (bhPose and ((prep and (prep.chopper or prep.deep)) or (swing and (swing.kind == "chop")))):
									var _t57 = null
									var s_12 = swing
									var k_4 = (smooth(clampf(((t - s_12.t0) / ((s_12.tc if s_12.tc else CONTACT_LAG) + 0.22)), 0.0, 1.0)) if s_12 else 0.0)
									_t57 = sh[1].clone().addScaledVector(rT, (0.3 + (0.06 * k_4))).addScaledVector(fT, (0.48 + (0.1 * k_4))).addScaledVector(UP, (-0.36 - (0.34 * k_4)))
									_t69 = _t57
								else:
									var _t68 = null
									if ((bhPose and swing) and ((t - swing.t0) > (swing.tc if swing.tc else CONTACT_LAG))):
										_t68 = sh[1].clone().addScaledVector(rT, 0.48).addScaledVector(fT, 0.42).addScaledVector(UP, -0.44)
									else:
										var _t67 = null
										if bhPose:
											_t67 = sh[1].clone().addScaledVector(rT, 0.44).addScaledVector(fT, 0.52).addScaledVector(UP, -0.62)
										else:
											var _t66 = null
											if (sty == "rtomahawk"):
												var _t58 = null
												var s_13 = swing
												var kf_8 = (smooth(clampf(((t - s_13.t0) / ((s_13.tc if s_13.tc else SERVE_TC) + 0.22)), 0.0, 1.0)) if s_13 else 0.0)
												_t58 = sh[1].clone().addScaledVector(rT, (0.86 - (0.36 * kf_8))).addScaledVector(UP, (0.34 - (0.76 * kf_8))).addScaledVector(fT, (0.22 + (0.34 * kf_8)))
												_t66 = _t58
											else:
												var _t65 = null
												if (serve or (swing and swing.serve)):
													var _t59 = null
													var sv = sty
													var hi = ((sv if sv else "") in ["pend", "rpend", "tomahawk", "rtomahawk"])
													var th = ((sv == "tomahawk") or (sv == "rtomahawk"))
													_t59 = sh[1].clone().addScaledVector(rT, (0.86 if hi else 0.62)).addScaledVector(fT, (0.4 if th else 0.05)).addScaledVector(UP, ((-0.1 if th else -0.24) if hi else -0.8))
													_t65 = _t59
												else:
													var _t64 = null
													if ((swing and (swing.kind == "smash")) and (not swing.serve)):
														var _t60 = null
														var a_2 = (t - swing.t0)
														var tc = (swing.tc if swing.tc else CONTACT_LAG)
														var k_5 = smooth(clampf((a_2 / (tc + 0.14)), 0.0, 1.0))
														_t60 = sh[1].clone().addScaledVector(rT, (0.9 - (0.4 * k_5))).addScaledVector(fT, (-0.25 + (0.8 * k_5))).addScaledVector(UP, (-0.1 - (0.5 * k_5)))
														_t64 = _t60
													else:
														var _t63 = null
														if (((prep and prep.high) and (prep.stroke == "fh")) and (prep.contact.v.y < 1.5)):
															_t63 = sh[1].clone().addScaledVector(rT, 0.9).addScaledVector(fT, -0.25).addScaledVector(UP, -0.1)
														else:
															var _t62 = null
															if (swing and (swing.kind in ["drive", "hookIn", "hookOut", "smash"])):
																var _t61 = null
																var a_3 = (t - swing.t0)
																var tc_2 = (swing.tc if swing.tc else CONTACT_LAG)
																var k_6 = smooth(clampf((a_3 / (tc_2 + 0.16)), 0.0, 1.0))
																_t61 = sh[1].clone().addScaledVector(rT, (0.84 - (0.2 * k_6))).addScaledVector(fT, (0.24 + (0.3 * k_6))).addScaledVector(UP, (-0.88 + (0.06 * k_6)))
																_t62 = _t61
															else:
																_t62 = (sh[1].clone().addScaledVector(rT, 0.42).addScaledVector(fT, 0.42).addScaledVector(UP, -0.84) if ((swing and (swing.kind in ["cut", "push", "flick", "banana", "strawberry"])) and (not bhPose)) else (sh[1].clone().addScaledVector(rT, 0.6).addScaledVector(fT, -0.35).addScaledVector(UP, -0.9) if (swing and (swing.kind == "smash")) else (sh[1].clone().addScaledVector(rT, 0.44).addScaledVector(fT, 0.36).addScaledVector(UP, -0.86) if ((prep and prep.short) and (not bhPose)) else (sh[1].clone().addScaledVector(rT, 0.6).addScaledVector(fT, -0.08).addScaledVector(UP, -0.92) if (prep and (prep.stroke == "fh")) else (sh[1].clone().addScaledVector(rT, 0.76).addScaledVector(fT, 0.12).addScaledVector(UP, -0.88) if prep else sh[1].clone().addScaledVector(rT, 0.42).addScaledVector(fT, 0.88).addScaledVector(UP, -0.92))))))
															_t63 = _t62
														_t64 = _t63
													_t65 = _t64
												_t66 = _t65
											_t67 = _t66
										_t68 = _t67
									_t69 = _t68
								_t70 = _t69
							_t71 = _t70
						_t72 = _t71
					_t73 = _t72
				_t74 = _t73
			_t75 = _t74
		_t76 = _t75
	var poleR = _t76
	if ((not serve) and (not (swing and (swing.serve or ((t - swing.t0) < (swing.tc if swing.tc else CONTACT_LAG)))))):
		var cc = sh[0].clone().mixin(sh[1], 0.5)
		var hc = hand.clone().sub(cc)
		var hr_2 = hc.dot(rT)
		var wA = smooth(clampf(((0.12 - hr_2) / 0.3), 0.0, 1.0))
		if (wA > 0.0):
			poleR.mixin(sh[1].clone().addScaledVector(fT, 0.82).addScaledVector(rT, 0.35).addScaledVector(UP, -0.65), (wA * 0.75))
	if (((pen and bhPose) and (not serve)) and (not (swing and swing.serve))):
		var pt_ = (sh[1].clone().addScaledVector(rT, 0.1).addScaledVector(fT, 0.3).addScaledVector(UP, -0.88) if jp else sh[1].clone().addScaledVector(rT, 0.56).addScaledVector(fT, 0.38).addScaledVector(UP, -0.42))
		poleR.mixin(pt_, 0.85)
	if ((((not serve) and (not (bhPose and ((not swing) or (swing.kind == "drive"))))) and ((swing and (not swing.serve)) or prep)) and (not ((((swing and (swing.kind == "drive")) and (swing.stroke == "fh")) and ((t - swing.t0) > (swing.tc if swing.tc else CONTACT_LAG))) and ((t - swing.t0) < ((swing.tc if swing.tc else CONTACT_LAG) + 0.35))))):
		var cc_2 = sh[0].clone().mixin(sh[1], 0.5)
		var hf = hand.clone().sub(cc_2).dot(fT)
		var wC = smooth(clampf(((0.32 - hf) / 0.18), 0.0, 1.0))
		if (wC > 0.0):
			poleR.mixin(sh[1].clone().addScaledVector(rT, 0.58).addScaledVector(fT, -0.32).addScaledVector(UP, -0.65), (wC * 0.8))
	if (((((_rx if _rx else 0.0) > 0.001) and (not prep)) and (not swing)) and (not serve)):
		poleR.mixin(sh[1].clone().addScaledVector(rT, 0.3).addScaledVector(fT, -0.12).addScaledVector(UP, -0.94), _rx)
	var S = swing
	var P_2 = prep
	var _t84 = ((not serve) and (not vpose))
	if _t84:
		var _t83 = null
		if S:
			_t83 = (((not S.serve) and (S.kind == "drive")) and ((S.stroke == "fh") or (S.stroke == "bh")))
		else:
			var _t77 = (((P_2.stroke == "fh") or (P_2.stroke == "bh")) if P_2 else P_2)
			if _t77:
				_t77 = (not P_2.high)
			var _t78 = _t77
			if _t78:
				_t78 = (not P_2.short)
			var _t79 = _t78
			if _t79:
				_t79 = (not P_2.chopper)
			var _t80 = _t79
			if _t80:
				_t80 = (not P_2.deep)
			var _t81 = _t80
			if _t81:
				_t81 = (not P_2.cb)
			var _t82 = _t81
			if _t82:
				_t82 = (not ((P_2.cutK if P_2.cutK != null else NAN) > 0.5))
			_t83 = _t82
		_t84 = _t83
	var piv = _t84
	if piv:
		var fhS = ((S.stroke if S else P_2.stroke) == "fh")
		var tc_3 = ((S.tc if S.tc else CONTACT_LAG) if S else 0.0)
		var ts = ((t - S.t0) if S else -1.0)
		var kf_9 = (smooth(clampf((ts / (tc_3 + 0.18)), 0.0, 1.0)) if ((not fhS) and S) else 0.0)
		var E0 = (ELB.fh if fhS else [(ELB.bh[0] + ((ELB.bhFin[0] - ELB.bh[0]) * kf_9)), (ELB.bh[1] + ((ELB.bhFin[1] - ELB.bh[1]) * kf_9)), (ELB.bh[2] + ((ELB.bhFin[2] - ELB.bh[2]) * kf_9)), ELB.bh[3]])
		var L = E0[3]
		var w_4 = (smooth(clampf(((t - (P_2.t0 if P_2.t0 else t)) / 0.12), 0.0, 1.0)) if (not S) else (1.0 if (ts < (tc_3 + 0.05)) else (1.0 - smooth(clampf((((ts - tc_3) - 0.05) / (0.14 if fhS else 0.32)), 0.0, 1.0)))))
		if (w_4 > 0.0):
			var E = sh[1].clone().addScaledVector(rT, E0[0]).addScaledVector(fT, E0[1]).addScaledVector(UP, E0[2])
			var c = (S.c if S else P_2.contact)
			if c:
				var hc_2 = c.clone().mixin(sh[1], 0.2)
				var dc = hc_2.distanceTo(E)
				if (dc > L):
					E.addScaledVector(hc_2.sub(E).normalize(), (minf(0.22, (dc - L)) * (smooth(clampf((ts / maxf(0.05, tc_3)), 0.0, 1.0)) if S else 0.0)))
			var near = (exp((-pow(((ts - tc_3) / 0.07), 2.0))) if S else 0.0)
			var d_11 = hand.clone().sub(E)
			var dl_2 = d_11.length()
			if ((dl_2 > L) and (dl_2 > 0.0001)):
				var ex_3 = (dl_2 - L)
				var tg = E.clone().addScaledVector(d_11, ((L + (ex_3 * (1.0 - (1.0 - near)))) / dl_2))
				hand.mixin(tg, (w_4 if S else (w_4 * minf(1.0, (dt * 40.0)))))
			var mid_2 = sh[1].clone().mixin(hand, 0.5)
			var out = E.clone().sub(mid_2)
			var pTg = E.clone().add(out.multiplyScalar(1.5)).addScaledVector(UP, (-0.42 if fhS else -0.32))
			pTg.v.y = minf(pTg.v.y, (minf(sh[1].v.y, mid_2.v.y) - 0.16))
			poleR.mixin(pTg, w_4)
	var S_2 = swing
	var P_3 = prep
	var _t95 = ((not serve) and (not vpose))
	if _t95:
		var _t85 = ((not S_2.serve) if S_2 else S_2)
		if _t85:
			_t85 = (S_2.stroke == "fh")
		var _t86 = _t85
		if _t86:
			_t86 = (S_2.kind in ["drive", "hookIn", "hookOut"])
		var _t94 = _t86
		if not _t94:
			var _t87 = (not S_2)
			if _t87:
				_t87 = P_3
			var _t88 = _t87
			if _t88:
				_t88 = (P_3.stroke == "fh")
			var _t89 = _t88
			if _t89:
				_t89 = (not P_3.high)
			var _t90 = _t89
			if _t90:
				_t90 = (not P_3.short)
			var _t91 = _t90
			if _t91:
				_t91 = (not P_3.chopper)
			var _t92 = _t91
			if _t92:
				_t92 = (not P_3.cb)
			var _t93 = _t92
			if _t93:
				_t93 = (not ((P_3.cutK if P_3.cutK != null else NAN) > 0.5))
			_t94 = _t93
		_t95 = _t94
	var fhD = _t95
	if fhD:
		var ts_2 = ((t - S_2.t0) if S_2 else -1.0)
		var tc_4 = ((S_2.tc if S_2.tc else CONTACT_LAG) if S_2 else 0.0)
		var g_2 = hand.clone()
		var fp = fhPower(S_2, P_3)
		if (S_2 and (ts_2 > tc_4)):
			var k_7 = smooth(clampf(((ts_2 - tc_4) / 0.19), 0.0, 1.0))
			var F = sh[1].clone().addScaledVector(rT, (-0.16 - (0.13 * fp))).addScaledVector(fT, (0.3 - (0.06 * fp))).addScaledVector(UP, (0.08 + (0.05 * fp)))
			g_2.mixin(F, (((0.82 + (0.1 * fp)) * k_7) * (1.0 - (0.42 * (S_2.q if S_2.q else 0.0)))))
		var d_12 = g_2.clone().sub(sh[1])
		var dl_3 = d_12.length()
		var kSnap = (smooth(clampf(((ts_2 - tc_4) / 0.18), 0.0, 1.0)) if (S_2 and (ts_2 > tc_4)) else 0.0)
		var rPrep = (0.482 + (0.04 * fp))
		var rFin = (0.345 + (0.025 * fp))
		var rmin = (rPrep + ((rFin - rPrep) * kSnap))
		if ((dl_3 < rmin) and (dl_3 > 0.0001)):
			var df = d_12.dot(fT)
			if (df < 0.05):
				d_12.addScaledVector(fT, (0.05 - df))
			g_2.copy(sh[1]).addScaledVector(d_12.normalize(), (dl_3 + ((rmin - dl_3) * smooth(clampf(((rmin - dl_3) / 0.12), 0.0, 1.0)))))
		var o_3 = g_2.sub(hand)
		var key = (S_2 if S_2 else prep)
		if ((not _arcO) or not is_same(_arcS, key)):
			_arcO = (_arcO if ((_arcO and S_2) and is_same(_arcS, prep)) else V3.new())
			_arcS = key
		var dd = o_3.sub(_arcO).multiplyScalar(minf(1.0, (dt * (36.0 if S_2 else 24.0))))
		if (dd.length() > 0.06):
			dd.setLength(0.06)
		_arcO.add(dd)
		hand.add(_arcO)
	else:
		_arcO = null
	if polarSh:
		hand.addScaledVector(sh[1].clone().sub(polarSh[0]), polarSh[1])
		polarSh = null
	if vpose:
		var P_4 = vpose
		var _t96 = func(o_4, v_2):
			return o_4.clone().addScaledVector(rT, v_2[0]).addScaledVector(UP, v_2[1]).addScaledVector(fT, v_2[2])
		var rel = _t96
		hand.copy(rel.call(sh[1], P_4.R))
		poleR.copy(rel.call(sh[1], P_4.pR))
	else:
		if (((celeO and celeO.Rrel) and (not swing)) and (not serve)):
			var _t97 = func(o_5, v_3):
				return o_5.clone().addScaledVector(rT, v_3[0]).addScaledVector(UP, v_3[1]).addScaledVector(fT, v_3[2])
			var rel_2 = _t97
			hand.mixin(rel_2.call(sh[1], celeO.Rrel), celeO.k)
			if celeO.pR:
				poleR.mixin(rel_2.call(sh[1], celeO.pR), celeO.k)
	var cleanHand = hand.clone()
	var S_3 = swing
	var ts_ = (((t - S_3.t0) - (S_3.tc if S_3.tc else CONTACT_LAG)) if S_3 else 0.0)
	var _t98 = ((not S_3.serve) if S_3 else S_3)
	if _t98:
		_t98 = (ts_ > -0.1)
	var _t99 = _t98
	if _t99:
		_t99 = (ts_ < 0.03)
	var near_2 = _t99
	if (not near_2):
		armOut(self, sh[1], hand, (0.06 * (armK if armK else 1.0)))
	var pq = paddle
	var jh = (joints.haR if joints else joints)
	var g_ = 0.0
	if ((((pq and jh) and _tf) and (not serve)) and (not (swing and swing.serve))):
		pq.updateMatrixWorld(true)
		var hw_2 = jh.position
		for _t100 in [[0.0, 0.165], [0.0, 0.235], [0.07, 0.165], [-0.07, 0.165], [0.0, 0.1]]:
			var x_ = _t100[0]
			var y_ = _t100[1]
			var q_ = hand.clone().add(pq.localToWorld(V3.new(x_, y_, 0.0)).sub(hw_2))
			g_ = maxf(g_, torsoDepth(self, q_, 0.012))
	var o_ = (_pgO if _pgO else 0.0)
	var tg_ = (minf(0.18, (g_ + 0.01)) if (g_ > 0.0) else 0.0)
	var k__2 = (1.0 - exp(((-dt) * (14.0 if (tg_ > o_) else 6.0))))
	_pgO = (o_ + ((tg_ - o_) * k__2))
	if ((_pgO if _pgO != null else NAN) > 0.0001):
		hand.addScaledVector(fT, _pgO)
	var pq_2 = paddle
	var jh_2 = (joints.haR if joints else joints)
	var hd = (m.head if m else m)
	var best = 0.0
	var dir = null
	if ((pq_2 and jh_2) and hd):
		pq_2.updateMatrixWorld(true)
		var hc_3 = hd.getWorldPosition(V3.new())
		if _hoff:
			hc_3.sub(_hoff)
		var hr_3 = ((0.11 * hd.scale.v.x) + 0.015)
		var hw_3 = jh_2.position
		for _t101 in [[0.0, 0.165], [0.0, 0.235], [0.07, 0.165], [-0.07, 0.165], [0.0, 0.1]]:
			var x__2 = _t101[0]
			var y__2 = _t101[1]
			var q__2 = hand.clone().add(pq_2.localToWorld(V3.new(x__2, y__2, 0.0)).sub(hw_3))
			var d__2 = (hr_3 - q__2.distanceTo(hc_3))
			if (d__2 > best):
				best = d__2
				dir = q__2.clone().sub(hc_3)
	var _t102 = _hgO
	if not _t102:
		_hgO = V3.new()
		_t102 = _hgO
	var o__2 = _t102
	var tg__2 = (dir.setY((dir.v.y * 0.3)).normalize().multiplyScalar(minf(0.12, (best + 0.012))) if (((best > 0.0) and dir) and (dir.lengthSq() > 1e-8)) else V3.new())
	o__2.mixin(tg__2, (1.0 - exp(((-dt) * (14.0 if (tg__2.lengthSq() > o__2.lengthSq()) else 6.0)))))
	if (o__2.lengthSq() > 1e-8):
		hand.add(o__2)
	var _t103 = _inr
	if not _t103:
		_inr = bag({"raw": null, "clean": null, "rv": V3.new(), "off": V3.new(), "ov": V3.new(), "shown": V3.new(), "idle": null})
		_t103 = _inr
	var F_2 = _t103
	var raw = hand.clone()
	var sw = swing
	var w_5 = 26.0
	var ex_4 = exp(((-w_5) * dt))
	var tmp_2 = F_2.ov.clone().addScaledVector(F_2.off, w_5).multiplyScalar(dt)
	F_2.ov.addScaledVector(tmp_2, (-w_5)).multiplyScalar(ex_4)
	F_2.off.add(tmp_2).multiplyScalar(ex_4)
	if (((F_2.raw and (dt > 0.0)) and (dt < 0.1)) and (raw.distanceTo(F_2.raw) < 0.6)):
		var rv = raw.clone().sub(F_2.raw).divideScalar(dt)
		var ra = rv.clone().sub(F_2.rv).divideScalar(dt)
		var al = ra.length()
		var aS = ((t - sw.t0) if sw else 0.0)
		var tcS = ((sw.tc if sw.tc else CONTACT_LAG) if sw else 0.0)
		var _t104 = ((not sw.serve) if sw else sw)
		if _t104:
			_t104 = (absf((aS - tcS)) < 0.035)
		var nearHit = _t104
		var AMAX = (220.0 if (serve or (sw and sw.serve)) else (380.0 if (sw and (aS < tcS)) else 260.0))
		var rev = (((F_2.rv.lengthSq() > 0.36) and (rv.lengthSq() > 0.36)) and (rv.dot(F_2.rv) < ((-0.45 * rv.length()) * F_2.rv.length())))
		if ((((not nearHit) and (not serve)) and (not (sw and sw.serve))) and ((al > AMAX) or rev)):
			var dv = ra.multiplyScalar(((1.0 if rev else ((al - AMAX) / al)) * dt))
			F_2.off.addScaledVector(dv, (-dt))
			F_2.ov.sub(dv)
		F_2.rv.copy(rv)
	else:
		F_2.rv.put(0.0, 0.0, 0.0)
		F_2.off.put(0.0, 0.0, 0.0)
		F_2.ov.put(0.0, 0.0, 0.0)
	F_2.raw = raw.clone()
	F_2.clean = cleanHand
	if (F_2.off.length() > 0.2):
		F_2.off.setLength(0.2)
	var fade = 1.0
	if (sw and (not sw.serve)):
		var a_ = (t - sw.t0)
		var tc_ = (sw.tc if sw.tc else CONTACT_LAG)
		if (a_ < (tc_ + 0.03)):
			fade = smooth(clampf(((tc_ - a_) / 0.09), 0.0, 1.0))
	hand.add(F_2.off.clone().multiplyScalar(fade))
	if ((((((not sw) and (not prep)) and (not celeO)) and ((not serve) or (not serve.t0))) and (dt > 0.0)) and (dt < 0.1)):
		if ((not F_2.idle) or (F_2.idle.distanceTo(hand) > 0.25)):
			F_2.idle = hand.clone()
		else:
			var spH = (hand.distanceTo(F_2.idle) / dt)
			var fc = (10.0 + (8.0 * clampf(spH, 0.0, 1.5)))
			F_2.idle.mixin(hand, (1.0 - exp(((-fc) * dt))))
			hand.copy(F_2.idle)
	else:
		F_2.idle = hand.clone()
	F_2.shown.copy(hand)
	var elR = smoothIK("R", sh[1], hand, 0.29, 0.28, poleR, dt)
	shR = sh[1].clone()
	var _t106 = (sty in ["rpend", "pend", "chopdown", "tomahawk", "rtomahawk"])
	if not _t106:
		var _t105 = ((not swing.serve) if swing else swing)
		if _t105:
			_t105 = (swing.kind == "smash")
		_t106 = _t105
	var _t107 = _t106
	if not _t107:
		_t107 = (prep.high if prep else prep)
	var _hiArm = _t107
	if (prevEl and (dt > 0.0)):
		var hs = ((hand.distanceTo(prevHand) / dt) if prevHand else 0.0)
		var cap = (maxf(10.0, (hs * 1.45)) * dt)
		var d_13 = elR.mid.clone().sub(prevEl)
		if (d_13.length() > cap):
			elR.mid.copy(prevEl).add(d_13.setLength(cap))
			for it_3 in range(0, int(4)):
				var u_2 = elR.mid.clone().sub(sh[1]).normalize().multiplyScalar(0.29)
				elR.mid.copy(sh[1]).add(u_2)
				var w_6 = elR.mid.clone().sub(elR.end).normalize().multiplyScalar(0.28)
				elR.mid.copy(elR.end).add(w_6)
	if (((not _hiArm) and (not vpose)) and (not celeO)):
		var midY = ((sh[1].v.y + elR.end.v.y) * 0.5)
		if (elR.mid.v.y > (midY + 0.01)):
			var u_3 = elR.end.clone().sub(sh[1])
			var L_2 = u_3.length()
			if (L_2 > 0.001):
				u_3.divideScalar(L_2)
				var c_2 = sh[1].clone().addScaledVector(u_3, elR.mid.clone().sub(sh[1]).dot(u_3))
				var rad = elR.mid.distanceTo(c_2)
				var dn = UP.clone().negate().addScaledVector(rT, 0.55).addScaledVector(u_3, (-UP.clone().negate().addScaledVector(rT, 0.55).dot(u_3)))
				if (dn.lengthSq() > 0.000001):
					dn.normalize()
					elR.mid.copy(c_2).addScaledVector(dn, rad)
					if (bends and bends.R):
						bends.R.copy(dn)
	prevEl = elR.mid.clone()
	prevHand = hand.clone()
	var handL = null
	var reach_2 = fT.clone().multiplyScalar(0.82).addScaledVector(rT, 0.18).addScaledVector(UP, -0.5).normalize()
	var palm_2 = sh[0].clone().addScaledVector(reach_2, 0.49)
	var lineZ = ((HALF + 0.06) if (f.v.z < 0.0) else (-(HALF + 0.06)))
	if (f.v.z < 0.0):
		palm_2.v.z = maxf(palm_2.v.z, lineZ)
	else:
		palm_2.v.z = minf(palm_2.v.z, lineZ)
	palm_2.v.y = maxf(palm_2.v.y, (TH + 0.05))
	var dp_3 = palm_2.clone().sub(sh[0])
	var dL = dp_3.length()
	if (dL > 0.51):
		palm_2.copy(sh[0]).addScaledVector(dp_3, (0.51 / dL))
	if serve:
		var s_ = serve
		var tossK = (clampf(((t - s_.t0) / (s_.T if s_.T else TOSS_T)), 0.0, 1.0) if s_.t0 else 0.0)
		var akL = (armK if armK else 1.0)
		if ballInHand:
			handL = ballInHand.clone().addScaledVector(fT, (-0.052 * akL)).addScaledVector(UP, (-0.026 * akL))
		else:
			if s_.t0:
				var lift_2 = palm_2.clone().mixin(pos.clone().setY(palm_2.v.y), 0.24).addScaledVector(UP, 0.24)
				var tuck_2 = sh[0].clone().addScaledVector(rT, -0.18).addScaledVector(UP, -0.3).addScaledVector(fT, 0.08)
				var kUp = smooth(clampf(((tossK - 0.04) / 0.18), 0.0, 1.0))
				var kBack = smooth(clampf(((tossK - 0.24) / 0.42), 0.0, 1.0))
				handL = palm_2.clone().mixin(lift_2, kUp).mixin(tuck_2, kBack)
			else:
				var br = sin(((t * 2.4) + side))
				handL = palm_2.clone().addScaledVector(UP, (0.008 * br)).addScaledVector(fT, (0.008 * sin(((t * 1.6) + side))))
		if ((ballInHand or (not svHL)) or (svHL.distanceTo(handL) > 0.45)):
			svHL = handL.clone()
		else:
			svHL.mixin(handL, minf(1.0, (dt * 10.0)))
			handL = svHL.clone()
		var d_14 = handL.clone().sub(sh[0])
		hL = V3.new(d_14.dot(rT), d_14.v.y, d_14.dot(fT))
		hLV = V3.new()
	else:
		svHL = null
		var _t108 = func(x, y, z, o_6 = null):
			if o_6 == null:
				o_6 = sh[0]
			return o_6.clone().addScaledVector(rT, x).addScaledVector(UP, y).addScaledVector(fT, z)
		var at = _t108
		handL = at.call((-0.06 - (roll * 0.03)), (-0.31 + (absf(roll) * 0.02)), 0.34).addScaledVector(accL, -0.16).addScaledVector(lag, -0.12)
		if ((receiving and (not swing)) and (not prep)):
			handL = at.call(-0.07, -0.31, 0.36)
		var reachL = 0.48
		var S_4 = swing
		var P_5 = prep
		if (S_4 and S_4.serve):
			var a_4 = (t - S_4.t0)
			var tc_5 = (S_4.tc if S_4.tc else CONTACT_LAG)
			var kRec = smooth(clampf((((a_4 - tc_5) - 0.08) / 0.32), 0.0, 1.0))
			handL = at.call(-0.18, -0.37, 0.12).mixin(handL, kRec)
		else:
			if (S_4 and (not S_4.serve)):
				var a_5 = (t - S_4.t0)
				var tc_6 = (S_4.tc if S_4.tc else CONTACT_LAG)
				var atk = ((((S_4.kind == "drive") or (S_4.kind == "hookIn")) or (S_4.kind == "hookOut")) or (S_4.kind == "smash"))
				var fp_2 = (fhPower(S_4, null) if (S_4.stroke == "fh") else 0.0)
				var pk = (1.0 + (0.35 * fp_2))
				var strS = (S_4.stretch if S_4.stretch else 0.0)
				var kIn = smooth(clampf((a_5 / maxf(0.045, (tc_6 * 0.68))), 0.0, 1.0))
				var kFin = smooth(clampf(((a_5 - tc_6) / 0.2), 0.0, 1.0))
				var kOut = smooth(clampf((((tc_6 + 0.75) - a_5) / 0.3), 0.0, 1.0))
				if ((strS > 0.28) and (not S_4.short)):
					var w_7 = handL.clone()
					handL = at.call((-0.19 - (0.03 * strS)), (-0.36 + (0.02 * strS)), (0.12 - (0.04 * strS))).mixin(w_7, (1.0 - kOut))
					reachL = 0.46
				else:
					if ((S_4.stroke == "fh") and (not S_4.short)):
						var reach_3 = at.call((0.16 + (0.05 * fp_2)), (-0.16 + (0.02 * fp_2)), (0.42 + (0.04 * fp_2)))
						var pull = at.call((-0.14 - (0.03 * fp_2)), -0.23, (0.18 - (0.03 * fp_2)))
						var fin = (at.call((-0.18 - (0.03 * fp_2)), -0.25, (0.14 - (0.03 * fp_2))) if atk else at.call(-0.12, -0.25, 0.22))
						var w_8 = handL.clone()
						handL = reach_3.clone().mixin(pull, kIn).mixin(fin, (kFin * minf(1.0, (0.85 * pk)))).mixin(w_8, (1.0 - kOut))
						reachL = 0.52
					else:
						if ((S_4.stroke == "bh") and (not S_4.short)):
							var open = at.call(-0.12, -0.28, 0.24)
							var fin_2 = at.call((-0.18 - (0.02 if atk else 0.0)), -0.26, (0.12 - (0.02 if atk else 0.0)))
							var w_9 = handL.clone()
							handL = open.clone().mixin(fin_2, ((kIn * 0.6) + (kFin * 0.4))).mixin(w_9, (1.0 - kOut))
						else:
							var w_10 = handL.clone()
							handL = at.call(-0.16, -0.36, 0.12).mixin(w_10, (1.0 - kOut))
							reachL = 0.46
			else:
				if P_5:
					var b_2 = (backK if backK else 0.0)
					var cc_3 = (1.0 + (0.3 * (coil if coil else 0.0)))
					var fp_3 = (fhPower(null, P_5) if (P_5.stroke == "fh") else 0.0)
					var strP = (P_5.stretch if P_5.stretch else 0.0)
					if (P_5.short or (strP > 0.35)):
						handL.mixin(at.call((-0.18 - (0.03 * strP)), (-0.36 + (0.02 * strP)), (0.12 - (0.04 * strP))), (b_2 * 0.9))
						reachL = 0.46
					else:
						if (P_5.stroke == "fh"):
							handL.mixin(at.call((0.16 + (0.05 * fp_3)), (-0.16 + (0.02 * fp_3)), (0.42 + (0.04 * fp_3))), clampf(((b_2 * 0.95) * cc_3), 0.0, 1.0))
							reachL = (0.48 + (0.04 * b_2))
						else:
							handL.mixin(at.call(-0.13, -0.28, 0.24), (b_2 * 0.85))
		var d_15 = handL.clone().sub(sh[0])
		var lt = V3.new(d_15.dot(rT), d_15.v.y, d_15.dot(fT))
		if (not hL):
			hL = lt.clone()
			hLV = V3.new()
		var w_11 = (24.0 if (S_4 and (not S_4.serve)) else 17.0)
		var acc_2 = lt.clone().sub(hL).multiplyScalar((w_11 * w_11)).addScaledVector(hLV, (-2.0 * w_11))
		hLV.addScaledVector(acc_2, minf(dt, 0.02))
		hL.addScaledVector(hLV, minf(dt, 0.02))
		if (hL.distanceTo(lt) > 0.55):
			hL.copy(lt)
			hLV.put(0.0, 0.0, 0.0)
		handL = at.call(hL.v.x, hL.v.y, hL.v.z)
		var d_16 = handL.clone().sub(sh[0])
		var hx = clampf(d_16.dot(rT), -0.24, 0.3)
		var hy_2 = clampf(d_16.v.y, -0.45, -0.12)
		var hz = clampf(d_16.dot(fT), -0.08, 0.5)
		handL = at.call(hx, hy_2, hz)
		var v_4 = handL.clone().sub(sh[0])
		var L_3 = v_4.length()
		if (L_3 > reachL):
			handL.copy(sh[0]).addScaledVector(v_4, (reachL / L_3))
	palm.copy(palm_2)
	palmHold = null
	var PL = vpose
	var _t109 = func(v_5):
		return sh[0].clone().addScaledVector(rT, v_5[0]).addScaledVector(UP, v_5[1]).addScaledVector(fT, v_5[2])
	var relL = _t109
	if PL:
		handL = relL.call(PL.L)
	else:
		if ((((isPreview and (not celeO)) and (not swing)) and (not prep)) and (not (serve and serve.kind))):
			handL = sh[0].clone().addScaledVector(rT, -0.1).addScaledVector(UP, -0.46).addScaledVector(fT, 0.06)
		else:
			if (((((_rx if _rx else 0.0) > 0.001) and (not prep)) and (not swing)) and (not (serve and serve.kind))):
				var sw_2 = (_wsw if _wsw else 0.0)
				var rl = sh[0].clone().addScaledVector(rT, -0.11).addScaledVector(UP, -0.5).addScaledVector(fT, (0.04 - (0.09 * sw_2)))
				handL = handL.clone().mixin(rl, _rx)
	if (celeO and (not (serve and serve.kind))):
		var ck = ((celeO.k * (_rx if _rx else 0.0)) if serve else celeO.k)
		if celeO.L:
			handL = handL.clone().mixin(celeO.L, ck)
		else:
			if celeO.Lrel:
				var tgL = relL.call(celeO.Lrel)
				handL = handL.clone().mixin(tgL, ck)
	armOut(self, sh[0], handL, (0.042 * (armK if armK else 1.0)))
	var poleLBase = sh[0].clone().addScaledVector(rT, (-0.2 if serve else -0.12)).addScaledVector(UP, -0.86).addScaledVector(fT, (-0.3 if serve else -0.04))
	var poleLCele = ((relL.call(celeO.pL) if celeO.pL else sh[0].clone().addScaledVector(rT, -0.16).addScaledVector(UP, -0.82).addScaledVector(fT, -0.18)) if (celeO and (celeO.pL or celeO.Lrel)) else null)
	var poleL = (relL.call(PL.pL) if PL else (poleLBase.clone().mixin(poleLCele, celeO.k) if poleLCele else poleLBase.mixin(sh[0].clone().addScaledVector(rT, -0.3).addScaledVector(UP, -0.94).addScaledVector(fT, -0.12), ((_rx if _rx else 0.0) if (((not prep) and (not swing)) and (not PL)) else 0.0))))
	var elL_2 = smoothIK("L", sh[0], handL, 0.29, 0.28, poleL, dt)
	if (((not serve) and (not PL)) and (not celeO)):
		var midYL = ((sh[0].v.y + elL_2.end.v.y) * 0.5)
		if (elL_2.mid.v.y > (midYL + 0.01)):
			var u_4 = elL_2.end.clone().sub(sh[0])
			var L_4 = u_4.length()
			if (L_4 > 0.001):
				u_4.divideScalar(L_4)
				var c_3 = sh[0].clone().addScaledVector(u_4, elL_2.mid.clone().sub(sh[0]).dot(u_4))
				var rad_2 = elL_2.mid.distanceTo(c_3)
				var dn_2 = UP.clone().negate().addScaledVector(rT, -0.14).addScaledVector(fT, -0.18)
				dn_2.addScaledVector(u_4, (-dn_2.dot(u_4)))
				if (dn_2.lengthSq() > 0.000001):
					dn_2.normalize()
					elL_2.mid.copy(c_3).addScaledVector(dn_2, rad_2)
					if (bends and bends.L):
						bends.L.copy(dn_2)
	var m_4 = m
	var j = joints
	orient(m_4.torso, P.clone().addScaledVector(UP, -0.03), C.clone().addScaledVector(UP, 0.08), fT, 1.0, 1.0, (0.7 * (1.0 + (0.32 * (belly if belly else 0.0)))))
	m_4.torso.scale.v.x = ((torsoX if torsoX else 1.12) * (1.0 + (0.1 * (belly if belly else 0.0))))
	var to_3 = m_4.torso
	var q = to_3.quaternion
	_tf = bag({"o": to_3.position.clone(), "ax": V3.new(1.0, 0.0, 0.0).applyQuaternion(q), "ay": V3.new(0.0, 1.0, 0.0).applyQuaternion(q), "az": V3.new(0.0, 0.0, 1.0).applyQuaternion(q), "sx": to_3.scale.v.x, "sy": to_3.scale.v.y, "sz": to_3.scale.v.z})
	armFree(self, "R", sh[1], elR.mid, elR.end, dt)
	armFree(self, "L", sh[0], elL_2.mid, elL_2.end, dt)
	var aK = (armK if armK else 1.0)
	var lK = (legK if legK else 1.0)
	var shMid = sh[0].clone().add(sh[1]).multiplyScalar(0.5)
	var _t110 = []
	for i__10 in sh.size():
		var q_2 = sh[i__10]
		_t110.append(q_2.clone().add(shMid.clone().sub(q_2).setLength((0.036 * aK))).addScaledVector(tY, (-0.004 * aK)))
	var shIn = _t110
	var js = [["shR", shIn[1], (0.047 * aK)], ["shL", shIn[0], (0.047 * aK)], ["elR", elR.mid, (0.0424 * aK)], ["elL", elL_2.mid, (0.0424 * aK)], ["haR", elR.end, (0.0246 * aK)], ["haL", elL_2.end, (0.0246 * aK)], ["knL", knees[0].mid, (0.0532 * lK)], ["knR", knees[1].mid, (0.0532 * lK)], ["hiL", hips[0], (0.084 * lK)], ["hiR", hips[1], (0.084 * lK)]]
	for _t111 in js:
		var n = _t111[0]
		var p_2 = _t111[1]
		var r_2 = _t111[2]
		at_(j, n).position.copy(p_2)
	var head = m_4.head
	var yTr = C.clone().addScaledVector(UP, 0.08).sub(P.clone().addScaledVector(UP, -0.03)).normalize()
	var hp_3 = C.clone().addScaledVector(yTr, 0.21).addScaledVector(fT, 0.025)
	var pd = paddle
	var _t112 = _hoff
	if not _t112:
		_hoff = V3.new()
		_t112 = _hoff
	var off = _t112
	var tg_2 = V3.new()
	if (pd and (pd.visible != false)):
		pd.updateMatrixWorld(true)
		var hr_4 = ((0.11 * head.scale.v.x) + 0.035)
		var best_2 = 0.0
		var _t113 = _hq
		if not _t113:
			_hq = [null, null, null, null, null]
			_t113 = _hq
		var pv = _t113
		var _t114 = [[0.0, 0.165], [0.07, 0.165], [-0.07, 0.165], [0.0, 0.235], [0.0, 0.105]]
		for i__11 in _t114.size():
			var x__3 = _t114[i__11][0]
			var y__3 = _t114[i__11][1]
			var q0 = pd.localToWorld(V3.new(x__3, y__3, 0.0))
			var q_3 = (q0.clone().multiplyScalar(2.0).sub(pv[i__11]) if (swing and pv[i__11]) else q0.clone())
			pv[i__11] = q0
			var d_17 = hp_3.clone().sub(q_3)
			var L_5 = d_17.length()
			var def = (hr_4 - L_5)
			if ((def > best_2) and (L_5 > 0.0001)):
				best_2 = def
				d_17.v.y *= 0.3
				if (d_17.lengthSq() < 1e-8):
					d_17.copy(fT).negate()
				tg_2 = d_17.normalize().multiplyScalar(def)
		if (tg_2.length() > 0.12):
			tg_2.setLength(0.12)
	if best_hc(tg_2, off):
		off.mixin(tg_2, (1.0 - exp(((-dt) * 22.0))))
	else:
		off.mixin(tg_2, (1.0 - exp(((-dt) * 7.0))))
	hp_3.add(off)
	headLag.copy(hp_3)
	head.position.copy(hp_3)
	var lk = lookAt.clone().sub(head.position)
	lk.v.y *= 0.45
	var hz_2 = lk.clone().setY(0.0)
	var hl = hz_2.length()
	if (hl > 0.0001):
		var a_6 = atan2(hz_2.clone().cross(fT).v.y, hz_2.dot(fT))
		var lim_2 = 1.3
		if (absf(a_6) > lim_2):
			hz_2.applyAxisAngle(UP, (a_6 - (signf(a_6) * lim_2)))
			lk.v.x = hz_2.v.x
			lk.v.z = hz_2.v.z
	if (hl < 0.35):
		var k_8 = (1.0 - (hl / 0.35))
		lk.v.x += ((fT.v.x * 0.35) * k_8)
		lk.v.z += ((fT.v.z * 0.35) * k_8)
	var hh = sqrt(lk.v.x * lk.v.x + lk.v.z * lk.v.z)
	lk.v.y = clampf(lk.v.y, ((-hh) * 0.7), (hh * 0.58))
	if (celeO and (celeO.headP or celeO.headY)):
		var baseL = maxf(hl, 0.45)
		if celeO.headY:
			lk.applyAxisAngle(UP, (celeO.headY * (-1.0 if lefty else 1.0)))
		if celeO.headP:
			lk.v.y += (celeO.headP * baseL)
	head.lookAt(head.position.clone().add(lk))
	var y_2 = headDir.clone()
	var fa = elR.end.clone().sub(elR.mid).normalize()
	if pen:
		var dn_3 = V3.new(0.0, -1.0, 0.0)
		var ax_2 = y_2.clone().cross(dn_3)
		var S2 = swing
		var P2 = prep
		var fhD_2 = ((((not S2.serve) and (S2.stroke == "fh")) and (S2.kind == "drive")) if S2 else (not (not (((((P2 and (P2.stroke == "fh")) and (not P2.short)) and (not P2.high)) and (not P2.deep)) and (not ((P2.cutK if P2.cutK != null else NAN) > 0.5))))))
		if (ax_2.lengthSq() > 0.000001):
			y_2.applyAxisAngle(ax_2.normalize(), minf((M2.penFh if fhD_2 else (0.85 if ((S2 or P2) or serve) else 0.2)), y_2.angleTo(dn_3)))
		var bh_ = (((not S2.serve) and (S2.stroke == "bh")) if S2 else (not (not (P2 and (P2.stroke == "bh")))))
		if bh_:
			var flkFin = (smooth(clampf((((t - S2.t0) - (S2.tc if S2.tc else CONTACT_LAG)) / 0.16), 0.0, 1.0)) if (((not jp) and S2) and ((S2.kind == "banana") or (S2.kind == "strawberry"))) else 0.0)
			var yt = (dirL(-0.85, -0.42, 0.3, yaw) if jp else dirL((-0.3 + (0.48 * flkFin)), (-0.92 + (1.38 * flkFin)), (0.22 + (0.32 * flkFin)), yaw))
			y_2.mixin(yt, 0.8).normalize()
		if (penY and (dt > 0.0)):
			var a_7 = penY.angleTo(y_2)
			var cap_2 = ((24.0 if swing else 9.0) * dt)
			if (a_7 > cap_2):
				var ax2 = penY.clone().cross(y_2)
				if (ax2.lengthSq() > 1e-8):
					y_2.copy(penY).applyAxisAngle(ax2.normalize(), cap_2)
		penY = y_2.clone()
	var poseCalm = (((not swing) and (not prep)) and (not serve))
	if (not pen):
		var pn = normal.clone().multiplyScalar((-1.0 if ((not jp) and ((faceSide if faceSide else 1.0) < 0.0)) else 1.0))
		pn.addScaledVector(fa, (-pn.dot(fa)))
		if (pn.lengthSq() > 0.0001):
			pn.normalize()
			var th_2 = pn.clone().cross(fa).normalize()
			var a0 = y_2.dot(fa)
			var yp_ = y_2.dot(pn)
			var yt_ = y_2.dot(th_2)
			if (a0 < 0.0):
				var H_ = (_wsg if _wsg else [1.0, 1.0])
				if ((absf(yp_) < 0.3) and not is_same(signf(yp_), H_[0])):
					yp_ = (H_[0] * maxf(absf(yp_), 0.001))
				if ((absf(yt_) < 0.3) and not is_same(signf(yt_), H_[1])):
					yt_ = (H_[1] * maxf(absf(yt_), 0.001))
			var _t116 = signf(yp_)
			if not _t116:
				_t116 = 1.0
			var _t117 = signf(yt_)
			if not _t117:
				_t117 = 1.0
			_wsg = [_t116, _t117]
			var fl = atan2(yp_, a0)
			var dv_2 = atan2(yt_, a0)
			var fl2 = (clampf(fl, -0.18, 0.45) if poseCalm else clampf(fl, -0.58, 1.05))
			var dv2 = ((clampf(dv_2, -0.22, 0.48) if lefty else clampf(dv_2, -0.48, 0.22)) if poseCalm else (clampf(dv_2, -0.35, 0.9) if lefty else clampf(dv_2, -0.9, 0.35)))
			if (((fl2 != fl) or (dv2 != dv_2)) or (a0 < 0.0)):
				y_2.copy(fa).addScaledVector(pn, tan(fl2)).addScaledVector(th_2, tan(dv2)).normalize()
	var ang = y_2.angleTo(fa)
	var MAXW = ((0.95 if poseCalm else 1.5) if pen else (0.56 if poseCalm else 1.05))
	if (ang > MAXW):
		var perp = y_2.clone().addScaledVector(fa, (-y_2.dot(fa)))
		var pl = perp.length()
		if ((pl < 0.35) and wPerp):
			var wp = wPerp.clone().addScaledVector(fa, (-wPerp.dot(fa)))
			if (wp.lengthSq() > 0.000001):
				perp.mixin(wp.normalize().multiplyScalar(0.35), (1.0 - (pl / 0.35)))
				pl = perp.length()
		if (pl < 0.000001):
			perp.copy(r).addScaledVector(fa, (-r.dot(fa)))
		perp.normalize()
		wPerp = perp.clone()
		y_2.copy(fa).multiplyScalar(cos(MAXW)).addScaledVector(perp, sin(MAXW))
	else:
		wPerp = y_2.clone().addScaledVector(fa, (-y_2.dot(fa)))
	if (not pen):
		if (shY and (dt > 0.0)):
			var a__2 = shY.angleTo(y_2)
			var cap_3 = ((34.0 if (swing and swing.serve) else (30.0 if swing else 14.0)) * dt)
			if (a__2 > cap_3):
				var ax_ = shY.clone().cross(y_2)
				if (ax_.lengthSq() > 1e-8):
					y_2.copy(shY).applyAxisAngle(ax_.normalize(), cap_3)
		shY = y_2.clone()
	gripY = y_2.clone()
	var sideW = ((-1.0 if (((swing.stroke == "bh") and (swing.kind != "smash")) or (swing.kind == "rtomahawk")) else 1.0) if swing else ((-1.0 if (prep.stroke == "bh") else 1.0) if prep else ((-1.0 if (((serve.style if serve.style else _svStyle) == "bhserve") or ((serve.style if serve.style else _svStyle) == "rtomahawk")) else 1.0) if serve else 1.0)))
	faceSide = sideW
	var fs = (-1.0 if ((not jp) and (sideW < 0.0)) else 1.0)
	if (face == null):
		face = fs
	if not is_same(fs, signf(face)):
		face = fs
		if zPrev:
			zPrev.negate()
		_zFlip = 1.0
		_zTurn = 0.0
	var zc = normal.clone().addScaledVector(y_2, (-normal.dot(y_2)))
	var zl = zc.length()
	var z_2 = null
	if zPrev:
		var zp = zPrev.clone().addScaledVector(y_2, (-zPrev.dot(y_2)))
		if (zp.lengthSq() < 1e-8):
			zp.copy(zc)
		zp.normalize()
		var want_3 = (zp.clone().mixin(zc.clone().divideScalar(zl), clampf((zl / 0.45), 0.0, 1.0)).normalize() if (zl > 0.000001) else zp.clone())
		var ang_2 = acos(clampf(zp.dot(want_3), -1.0, 1.0))
		var cap_4 = ((30.0 if swing else (7.0 if (prep or serve) else 3.5)) * dt)
		var _t118 = signf(zp.clone().cross(want_3).dot(y_2))
		if not _t118:
			_t118 = 1.0
		var sgn = _t118
		if swing:
			_zTurn = 0.0
			_zFlip = _zTurn
		if _zTurn:
			sgn = _zTurn
		var _t119 = signf(zp.clone().cross(want_3).dot(y_2))
		if not _t119:
			_t119 = 1.0
		if not is_same(sgn, _t119):
			z_2 = zp.applyAxisAngle(y_2, (sgn * cap_4))
		else:
			if (ang_2 > cap_4):
				z_2 = zp.applyAxisAngle(y_2, (sgn * cap_4))
			else:
				z_2 = want_3
				_zTurn = 0.0
				_zFlip = 0.0
	else:
		z_2 = (zc.divideScalar(zl) if (zl > 0.000001) else dirL(0.0, 0.0, 1.0))
	zPrev = z_2.clone()
	if ((face if face != null else NAN) < 0.0):
		z_2.applyAxisAngle(y_2, PI)
	var x_2 = y_2.clone().cross(z_2)
	var gEnd_ = elR.end
	paddle.position.copy(gEnd_).addScaledVector(y_2, (-(gripIn if gripIn else GRIP_IN)))
	paddle.quaternion.basis(x_2, y_2, z_2)
	var _t120 = _qin
	if not _t120:
		_qin = bag({"q": null})
		_t120 = _qin
	var Q = _t120
	var sw_3 = swing
	var raw_2 = paddle.quaternion.clone()
	if ((Q.q and (dt > 0.0)) and (dt < 0.1)):
		var an_3 = Q.q.angleTo(raw_2)
		var om = (an_3 / dt)
		var aS_2 = ((t - sw_3.t0) if sw_3 else 0.0)
		var tcS_2 = ((sw_3.tc if sw_3.tc else CONTACT_LAG) if sw_3 else 0.0)
		var svLive = (not (not (serve and serve.t0)))
		var fc_2 = (1000000000.0 if (((an_3 > 1.2) or svLive) or (sw_3 and sw_3.serve)) else (1000000000.0 if (((sw_3 and (not sw_3.serve)) and (aS_2 < (tcS_2 + 0.05))) and (aS_2 > (tcS_2 - 0.12))) else (14.0 + (1.3 * om))))
		Q.q.slerp(raw_2, (1.0 - exp(((-fc_2) * dt))))
		paddle.quaternion.copy(Q.q)
		y_2.put(0.0, 1.0, 0.0).applyQuaternion(Q.q)
		z_2.put(0.0, 0.0, 1.0).applyQuaternion(Q.q)
		x_2.put(1.0, 0.0, 0.0).applyQuaternion(Q.q)
	else:
		Q.q = raw_2
	var q_4 = paddle.quaternion
	var P_6 = _qT1
	var sw_4 = swing
	var dc_2 = (absf(((t - sw_4.t0) - (sw_4.tc if sw_4.tc else CONTACT_LAG))) if sw_4 else 9.0)
	var k_9 = (0.0 if ((serve and serve.t0) or (sw_4 and sw_4.serve)) else clampf(((dc_2 - 0.04) / 0.08), 0.0, 1.0))
	_qT1 = q_4.clone()
	if (((P_6 and (dt > 0.0)) and (k_9 > 0.0)) and (q_4.angleTo(P_6) < 1.2)):
		q_4.slerp(P_6, (0.5 * k_9))
		x_2.put(1.0, 0.0, 0.0).applyQuaternion(q_4)
		y_2.put(0.0, 1.0, 0.0).applyQuaternion(q_4)
		z_2.put(0.0, 0.0, 1.0).applyQuaternion(q_4)
		paddle.position.copy(gEnd_).addScaledVector(y_2, (-(gripIn if gripIn else GRIP_IN)))
	var k_10 = (armK if armK else 1.0)
	var hc_4 = (HC.pen if pen else HC.sh)
	var f0 = hc_4.fist[0]
	var G_ = elR.end.clone().addScaledVector(x_2, f0[0]).addScaledVector(y_2, f0[1]).addScaledVector(z_2, f0[2])
	var hd_2 = elR.end.clone().sub(elR.mid).normalize().mixin(y_2, hc_4.share).normalize()
	joints.haR.position.copy(G_.clone().addScaledVector(hd_2, ((-hc_4.wrist) * k_10)))
	var eL = elL_2.end
	var faL = eL.clone().sub(elL_2.mid).normalize()
	var _t121 = (vpose.Lh if vpose else vpose)
	if not _t121:
		_t121 = (celeO.Lh if celeO else celeO)
	var md = _t121
	var dL_2 = null
	var nL = null
	var curl = 0.85
	if ((serve and (not swing)) and (not md)):
		var svOpen = (1.0 - (_rx if _rx else 0.0))
		var dWalk = faL.clone().multiplyScalar(0.78).addScaledVector(fT, 0.22).addScaledVector(UP, -0.16).normalize()
		var nWalk = rT.clone().multiplyScalar(0.45).addScaledVector(UP, 0.85).normalize()
		dL_2 = dWalk.mixin(fT.clone().addScaledVector(UP, -0.15).normalize(), svOpen).normalize()
		nL = nWalk.mixin(UP.clone(), svOpen).normalize()
		curl = (0.65 - (0.55 * svOpen))
	else:
		if (md == "hip"):
			dL_2 = UP.clone().negate().addScaledVector(fT, 0.4).normalize()
			nL = rT.clone()
			curl = 0.7
		else:
			if (md == "grip"):
				dL_2 = rT.clone().addScaledVector(fT, -0.3).normalize()
				nL = fT.clone().negate()
				curl = 1.1
			else:
				if (md == "fist"):
					dL_2 = faL.clone()
					nL = rT.clone().addScaledVector(faL, (-rT.dot(faL)))
					if (nL.lengthSq() < 0.0001):
						nL.copy(fT)
					nL.normalize()
					curl = 1.75
				else:
					dL_2 = faL.clone().addScaledVector(UP, -0.05).normalize()
					nL = rT.clone().multiplyScalar(0.72).addScaledVector(UP, -0.58).normalize()
					curl = 0.52
	var nF = nL.clone().addScaledVector(faL, (-nL.dot(faL)))
	if (nF.lengthSq() > 0.000001):
		nF.normalize()
		var sF = faL.clone().cross(nF).normalize()
		var a0L = dL_2.dot(faL)
		var flL = atan2(dL_2.dot(nF), a0L)
		var dvL = atan2(dL_2.dot(sF), a0L)
		var svL = (not (not ((serve and (not swing)) and (not md))))
		var flMin = (-0.52 if svL else (-0.08 if (md == "fist") else -0.14))
		var flMax = (0.42 if svL else (0.16 if (md == "fist") else 0.38))
		var dvLim = (0.1 if (md == "fist") else 0.18)
		var fl2_2 = clampf(flL, flMin, flMax)
		var dv2_2 = clampf(dvL, (-dvLim), dvLim)
		if (((fl2_2 != flL) or (dv2_2 != dvL)) or (a0L < 0.0)):
			dL_2.copy(faL).addScaledVector(nF, tan(fl2_2)).addScaledVector(sF, tan(dv2_2)).normalize()
	nL.addScaledVector(dL_2, (-nL.dot(dL_2)))
	if (nL.lengthSq() < 0.000001):
		nL.copy(fT)
	nL.normalize()
	var xL = dL_2.clone().cross(nL)
	freeHand = {"e": eL.clone(), "d": dL_2.clone(), "n": nL.clone(), "fist": (md == "fist"), "curl": curl}
	var Lp = (at_(GRIP.SK, ("F" if fem else "M")).md[3] * GRIP.free.palmK)
	palmBall = eL.clone().addScaledVector(dL_2, ((Lp * 0.58) * k_10)).addScaledVector(nL, (0.0335 * k_10))
	shoes = {"p": footPos, "yaw": footYaw, "pitch": footPitch}
	elL = elL_2.mid.clone()
	gripHand(self, sh[1], elR, x_2, y_2, z_2, 0.0, t, dt)

func cele_fist(p):
	var lift = smooth(clampf((p / 0.22), 0.0, 1.0))
	var pull = smooth(clampf(((p - 0.2) / 0.22), 0.0, 1.0))
	var hold = smooth(clampf(((p - 0.76) / 0.24), 0.0, 1.0))
	var up = (lift * (1.0 - (pull * 0.95)))
	var dn = (pull * (1.0 - (hold * 0.4)))
	return bag({"Rrel": [0.1, -0.44, 0.16], "pR": [0.24, -0.32, -0.08], "Lrel": [(0.12 - (0.2 * dn)), ((0.14 - (0.38 * dn)) + ((0.06 * up) * (1.0 - dn))), (0.36 - (0.18 * dn))], "pL": [(-0.32 - (0.1 * dn)), -0.34, (-0.22 * dn)], "yaw": ((0.34 * dn) - ((0.12 * up) * (1.0 - dn))), "hip": (0.16 * dn), "lean": ((0.12 * dn) + (0.04 * up)), "h": (-0.055 * dn), "headP": (-0.22 * dn), "headY": (0.22 * dn), "tip": [-0.16, -0.36, 0.92], "face": [-0.94, -0.04, 0.32]})

func cele_cho(p):
	var coil_2 = smooth(clampf((p / 0.18), 0.0, 1.0))
	var rip = smooth(clampf(((p - 0.16) / 0.22), 0.0, 1.0))
	var hold = smooth(clampf(((p - 0.76) / 0.24), 0.0, 1.0))
	var k = (coil_2 * (1.0 - (hold * 0.3)))
	var pull = (rip * (1.0 - (hold * 0.3)))
	return bag({"Rrel": [0.14, -0.42, 0.12], "pR": [0.3, -0.3, -0.12], "Lrel": [(0.06 - (0.28 * pull)), (0.18 - (0.44 * pull)), (0.38 - (0.26 * pull))], "pL": [-0.38, -0.3, -0.26], "yaw": ((-0.42 * pull) + ((0.12 * coil_2) * (1.0 - pull))), "hip": (-0.22 * pull), "lean": (0.26 * k), "h": (-0.135 * k), "headP": (-0.28 * k), "headY": (-0.26 * pull), "tip": [-0.22, -0.42, 0.88], "face": [-0.94, -0.06, 0.32]})

func cele_nod(p):
	var n1 = sin((clampf(((p - 0.06) / 0.36), 0.0, 1.0) * PI))
	var n2 = sin((clampf(((p - 0.46) / 0.36), 0.0, 1.0) * PI))
	var nod = (n1 + (0.72 * n2))
	return bag({"Rrel": [0.08, -0.48, 0.12], "pR": [0.2, -0.3, -0.06], "Lrel": [-0.1, -0.47, 0.1], "pL": [-0.24, -0.32, -0.06], "yaw": (0.1 * smooth(clampf((p / 0.2), 0.0, 1.0))), "hip": (0.04 * smooth(clampf((p / 0.2), 0.0, 1.0))), "lean": ((0.16 * n1) + (0.1 * n2)), "h": (-0.02 * nod), "headP": ((-0.54 * n1) - (0.38 * n2)), "headY": (0.08 * n1), "tip": [-0.16, -0.54, 0.82], "face": [-0.94, -0.04, 0.32]})

func cele_palm(p):
	var a = smooth(clampf((p / 0.24), 0.0, 1.0))
	var r_2 = smooth(clampf(((p - 0.74) / 0.26), 0.0, 1.0))
	var k = (a * (1.0 - (r_2 * 0.25)))
	return bag({"Rrel": [0.08, -0.48, 0.12], "pR": [0.2, -0.3, -0.06], "Lrel": [((0.16 * k) - (0.1 * (1.0 - k))), ((-0.16 * k) - (0.46 * (1.0 - k))), ((0.34 * k) + (0.1 * (1.0 - k)))], "pL": [-0.26, -0.34, 0.04], "yaw": (0.12 * k), "hip": (0.05 * k), "lean": (0.28 * k), "h": (-0.03 * k), "headP": (-0.34 * k), "headY": (0.08 * k), "tip": [-0.16, -0.54, 0.82], "face": [-0.94, -0.04, 0.32]})

func cele_tap(p):
	var a = smooth(clampf((p / 0.2), 0.0, 1.0))
	var r_2 = smooth(clampf(((p - 0.74) / 0.26), 0.0, 1.0))
	var k = (a * (1.0 - (r_2 * 0.28)))
	var pulse = ((sin((clampf(((p - 0.22) / 0.46), 0.0, 1.0) * PI)) * 0.035) * k)
	return bag({"Rrel": [((-0.04 * k) + (0.1 * (1.0 - k))), (((-0.1 * k) - (0.44 * (1.0 - k))) - pulse), ((0.3 * k) + (0.14 * (1.0 - k)))], "pR": [0.34, -0.36, -0.1], "Lrel": [((0.04 * k) - (0.1 * (1.0 - k))), (((-0.1 * k) - (0.44 * (1.0 - k))) - pulse), ((0.3 * k) + (0.1 * (1.0 - k)))], "pL": [-0.34, -0.36, -0.1], "yaw": (0.06 * k), "hip": (0.02 * k), "lean": (0.08 * k), "h": (-0.085 * k), "headP": (0.18 * k), "headY": 0.0, "tip": [-0.46, 0.58, 0.67], "face": [-0.88, -0.08, 0.46]})

func cele_point(p):
	var a = smooth(clampf((p / 0.22), 0.0, 1.0))
	var r_2 = smooth(clampf(((p - 0.74) / 0.26), 0.0, 1.0))
	var k = (a * (1.0 - (r_2 * 0.24)))
	return bag({"Rrel": [((0.42 * k) + (0.1 * (1.0 - k))), ((0.06 * k) - (0.44 * (1.0 - k))), ((0.16 * k) + (0.14 * (1.0 - k)))], "pR": [0.3, -0.2, -0.08], "Lrel": [((-0.42 * k) - (0.1 * (1.0 - k))), ((0.06 * k) - (0.44 * (1.0 - k))), ((0.16 * k) + (0.1 * (1.0 - k)))], "pL": [-0.3, -0.2, -0.08], "yaw": (-0.06 * k), "hip": (-0.02 * k), "lean": (-0.1 * k), "h": (0.015 * k), "headP": (0.26 * k), "headY": (-0.04 * k), "tip": [0.34, 0.76, 0.55], "face": [-0.86, 0.12, 0.5]})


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
