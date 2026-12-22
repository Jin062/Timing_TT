extends SceneTree
func _init():
	seed(3)
	var bad := 0; var n := 0; var ms := Time.get_ticks_msec()
	for side in [1, -1]:
		for fast in [true, false]:
			var b := 0; var ex := ""
			for i in 60:
				var q := randf()
				var c := Vector3(randf_range(-.6, .6), randf_range(.95, 1.0), side * randf_range(1.45, 1.6))
				var z: float = -side
				var a: int = [-1, 0, 1].pick_random()
				var tz: float = (1.12 if fast else .62) + randf_range(-.12, .12)
				var to := Vector3(clampf(a * .46, -.62, .62), 0, z * clampf(tz, .42, 1.24))
				var spin := Flight.spin_for(to - c, (240.0 if fast else -290.0) * (1 - .45 * q), a * -110.0 * z)
				var v := Flight.solve_serve(c, to, spin, .85 + .35 * q if fast else 1.15 + .2 * q)
				var f := Flight.run(c, v, spin, 3.2)
				var e := f.events
				var ok: bool = e.size() > 1 and e[0].type == "table" and e[1].type == "table" and signf(e[1].p.z) == z
				if not ok: b += 1; ex = str(c, to, v, e.slice(0, 3).map(func(x): return [x.type, x.p]))
			print(side, " fast=", fast, " bad ", b, "/60 ", ex.left(330))
	print("ms per serve ", (Time.get_ticks_msec() - ms) / 240.0)
	quit()
