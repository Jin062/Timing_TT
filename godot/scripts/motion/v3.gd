class_name MotionVec
extends RefCounted
## A vector that is shared and changed in place, the way the web game's motion code uses them.
var v := Vector3.ZERO

func _init(x := 0.0, y := 0.0, z := 0.0) -> void:
	v = Vector3(x, y, z)

static func of(w: Vector3):
	var r := new()
	r.v = w
	return r

func clone() -> MotionVec:
	var r := new()
	r.v = v
	return r

func copy(o: MotionVec) -> MotionVec:
	v = o.v
	return self

func put(x: float, y: float, z: float) -> MotionVec:
	v = Vector3(x, y, z)
	return self

func setScalar(s: float) -> MotionVec:
	v = Vector3(s, s, s)
	return self

func setY(y: float) -> MotionVec:
	v.y = y
	return self

func add(o: MotionVec) -> MotionVec:
	v += o.v
	return self

func sub(o: MotionVec) -> MotionVec:
	v -= o.v
	return self

func addScaledVector(o: MotionVec, s: float) -> MotionVec:
	v += o.v * s
	return self

func multiplyScalar(s: float) -> MotionVec:
	v *= s
	return self

func divideScalar(s: float) -> MotionVec:
	v /= s
	return self

func negate() -> MotionVec:
	v = -v
	return self

func length() -> float:
	return v.length()

func lengthSq() -> float:
	return v.length_squared()

func dot(o: MotionVec) -> float:
	return v.dot(o.v)

func cross(o: MotionVec) -> MotionVec:
	v = v.cross(o.v)
	return self

func normalize() -> MotionVec:
	var l := v.length()
	if l > 0.0:
		v /= l
	return self

func setLength(s: float) -> MotionVec:
	var l := v.length()
	if l > 0.0:
		v *= s / l
	return self

func clampLength(a: float, b: float) -> MotionVec:
	var l := v.length()
	if l > 0.0:
		v *= clampf(l, a, b) / l
	return self

func mixin(o: MotionVec, k: float) -> MotionVec:
	v += (o.v - v) * k
	return self

func distanceTo(o: MotionVec) -> float:
	return v.distance_to(o.v)

func distanceToSquared(o: MotionVec) -> float:
	return v.distance_squared_to(o.v)

func equals(o: MotionVec) -> bool:
	return v == o.v

func applyAxisAngle(ax: MotionVec, a: float) -> MotionVec:
	var h := a * 0.5
	var u: Vector3 = ax.v * sin(h)
	var c := cos(h)
	v = v * (c * c - u.length_squared()) + u * (2.0 * u.dot(v)) + u.cross(v) * (2.0 * c)
	return self

func applyQuaternion(o) -> MotionVec:
	var u := Vector3(o.q.x, o.q.y, o.q.z)
	var c: float = o.q.w
	v = v * (c * c - u.length_squared()) + u * (2.0 * u.dot(v)) + u.cross(v) * (2.0 * c)
	return self

func angleTo(o: MotionVec) -> float:
	var d := sqrt(v.length_squared() * o.v.length_squared())
	return PI * 0.5 if d == 0.0 else acos(clampf(v.dot(o.v) / d, -1.0, 1.0))
