extends RefCounted
## Position, turn and size of one body part.
const V3 = preload("res://scripts/motion/v3.gd")
const Q3 = preload("res://scripts/motion/q3.gd")
var position = V3.new()
var quaternion = Q3.new()
var scale = V3.new(1.0, 1.0, 1.0)
var visible := true

func updateMatrixWorld(_f = true) -> void:
	pass

func getWorldPosition(o):
	return o.copy(position)

func localToWorld(o):
	o.v *= scale.v
	return o.applyQuaternion(quaternion).add(position)

func lookAt(p) -> void:                     # its z axis points at p
	var z: Vector3 = (p.v - position.v).normalized()
	var x := Vector3.UP.cross(z)
	if x.length_squared() < 1e-10:
		x = Vector3.RIGHT
	x = x.normalized()
	quaternion.q = Basis(x, z.cross(x), z).get_rotation_quaternion()
