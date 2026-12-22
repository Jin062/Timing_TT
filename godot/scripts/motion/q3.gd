extends RefCounted
## A rotation that is shared and changed in place (see v3.gd).
var q := Quaternion.IDENTITY

func clone():
	var r := new()
	r.q = q
	return r

func copy(o):
	q = o.q
	return self

func basis(x, y, z):
	q = Basis(x.v, y.v, z.v).get_rotation_quaternion()
	return self

func setFromUnitVectors(a, b):
	var r: float = a.v.dot(b.v) + 1.0
	if r < 1e-6:
		q = Quaternion(-a.v.y, a.v.x, 0.0, 0.0) if absf(a.v.x) > absf(a.v.z) else Quaternion(0.0, -a.v.z, a.v.y, 0.0)
	else:
		var c: Vector3 = a.v.cross(b.v)
		q = Quaternion(c.x, c.y, c.z, r)
	q = q.normalized()
	return self

func setFromAxisAngle(ax, a: float):
	var u: Vector3 = ax.v * sin(a * 0.5)
	q = Quaternion(u.x, u.y, u.z, cos(a * 0.5))
	return self

func multiply(o):
	q = q * o.q
	return self

func premultiply(o):
	q = o.q * q
	return self

func invert():
	q = q.inverse()
	return self

func normalize():
	q = q.normalized()
	return self

func slerp(o, k: float):
	q = q.normalized().slerp(o.q.normalized(), k)
	return self

func angleTo(o) -> float:
	return 2.0 * acos(clampf(absf(q.dot(o.q)), 0.0, 1.0))
