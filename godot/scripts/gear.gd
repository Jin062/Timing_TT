class_name Gear
## Blades and rubbers of the web game with the same figures, and what a combination does to a stroke. Better gear opens
## up with the story. It only counts against the computer; penhold blades wait until their strokes are recorded.

# name, build (wood, inner, carbon), speed, control, tier
const BLADES := [["ARDEN Pine 5", "wood", 5.2, 9.4, 0], ["ARDEN Dawn", "wood", 6.4, 9.0, 0], ["ARDEN Oak 7", "wood", 7.0, 8.4, 1], ["ARDEN Balsa Air", "carbon", 7.4, 8.7, 1],
	["KAZEN Sora", "wood", 7.6, 7.8, 1], ["BASTION Wall DEF", "wood", 4.6, 9.7, 1], ["VELTRA Spark", "carbon", 7.8, 7.6, 1], ["BASTION Aegis DEF+", "inner", 5.8, 9.3, 2],
	["OBLIQ Fjord Inner", "inner", 7.0, 8.3, 2], ["VELTRA Pulse ALC", "carbon", 8.5, 7.0, 2], ["TORQUE Long Bow", "inner", 8.4, 7.4, 2], ["OBLIQ Aurora Inner", "inner", 7.7, 7.9, 3],
	["OBLIQ Hexa Carbon", "carbon", 8.6, 7.3, 3], ["VELTRA Zero ZLC", "carbon", 9.4, 6.5, 3]]
# name, family, speed, spin, control, tier
const RUBBERS := [["ARDEN Soft", "classic", 6.6, 7.0, 9.2, 0], ["ARDEN Classic 40", "classic", 7.4, 7.8, 8.6, 0], ["OBLIQ Easy", "tensor", 7.8, 8.0, 8.6, 1], ["TORQUE Coil 3", "tacky", 6.8, 9.5, 7.8, 1],
	["VELTRA Bolt 47", "tensor", 8.5, 8.1, 7.8, 1], ["BASTION Long Pips", "lp", 3.0, 3.0, 8.2, 1], ["BASTION Short Pips", "sp", 8.2, 4.0, 7.6, 1], ["BASTION Medium Pips", "mp", 7.2, 5.0, 7.9, 2],
	["BASTION Mirror Anti", "anti", 4.2, 2.0, 9.0, 2], ["VELTRA Short Pips Pro", "sp", 8.8, 6.2, 7.4, 2], ["TORQUE Coil 3 Neo", "tacky", 7.4, 9.8, 7.4, 2], ["OBLIQ Grip", "tensor", 8.4, 9.2, 7.8, 2],
	["VELTRA Bolt 50", "tensor", 8.9, 8.6, 7.3, 2], ["KAZEN Hayate", "hybrid", 8.4, 9.3, 7.5, 2], ["BASTION Long Pips Pro", "lp", 3.6, 3.4, 8.5, 2], ["TORQUE Coil Blue", "tacky", 8.3, 9.9, 6.9, 3],
	["OBLIQ Grip Pro", "tensor", 8.6, 9.8, 7.3, 3], ["VELTRA Bolt X", "tensor", 9.4, 8.9, 6.6, 3], ["KAZEN Shiden", "hybrid", 9.0, 9.5, 6.8, 3], ["BASTION Medium Pro", "mp", 7.8, 5.6, 8.0, 3],
	["BASTION Mirror Pro", "anti", 4.8, 2.2, 9.2, 3]]
const KIND := {"wood": ["목판", "All-wood"], "inner": ["이너 카본", "Inner carbon"], "carbon": ["아우터 카본", "Outer carbon"], "classic": ["클래식", "Classic"], "tensor": ["텐션", "Tensor"],
	"tacky": ["점착", "Tacky"], "hybrid": ["하이브리드", "Hybrid"], "lp": ["롱핌플", "Long pips"], "sp": ["숏핌플", "Short pips"], "mp": ["미디엄핌플", "Medium pips"], "anti": ["안티스핀", "Anti-spin"]}
const WOOD := {"wood": Color(0.62, 0.40, 0.20), "inner": Color(0.50, 0.31, 0.17), "carbon": Color(0.20, 0.17, 0.15)}


static func tier(story: int) -> int:        # what the level you are about to play uses
	return 0 if story < 4 else 1 if story < 8 else 2 if story < 14 else 3


static func opens_at(t: int) -> int:        # stages to clear first
	return [0, 4, 8, 14][t]


static func combo(blade: int, rubber: int) -> Dictionary:
	var b: Array = BLADES[blade]
	var r: Array = RUBBERS[rubber]
	var speed: float = b[2] * 0.55 + r[2] * 0.45
	var spin := clampf(r[3] * 0.85 + {"wood": 0.9, "inner": 0.6, "carbon": 0.3}[b[1]], 0.0, 10.0)
	var ctrl := clampf(b[3] * 0.5 + r[4] * 0.5 - (speed - 7.5) * 0.18 - (spin - 8.4) * 0.12, 1.0, 10.0)
	var fam: String = r[1]
	return {"speed": speed, "spin": spin, "ctrl": ctrl, "family": fam,
		"time": 1.0 / clampf(1.0 + (speed - 7.8) * 0.055, 0.88, 1.12), "top": clampf(1.0 + (spin - 8.5) * 0.09, 0.8, 1.14),
		"perfect": 1.0 + (ctrl - 7.0) * 0.045, "ok": 1.0 + (ctrl - 7.0) * 0.03,
		"numb": {"lp": 0.68, "anti": 0.52, "mp": 0.70, "sp": 0.76, "tacky": 0.80, "hybrid": 0.90, "tensor": 1.10, "classic": 0.93}[fam],      # how much the other player's spin bothers it
		"turn": {"lp": 0.75, "anti": 0.45, "mp": 0.25}.get(fam, 0.0)}      # how much of that spin goes back reversed


static func paint(racket: Node3D, blade: int, fh: int, bh: int) -> void:    # red forehand, black backhand, the blade's own wood
	for mi: MeshInstance3D in racket.find_children("*", "MeshInstance3D", true, false):
		for i in mi.mesh.get_surface_count():
			var src := mi.mesh.surface_get_material(i) as StandardMaterial3D
			if src == null:
				continue
			var m := src.duplicate() as StandardMaterial3D
			match src.resource_name:
				"Wood":
					m.albedo_color = WOOD[BLADES[blade][1]]
				"RubberFH", "RubberBH":
					var f: String = RUBBERS[fh if src.resource_name == "RubberFH" else bh][1]
					m.roughness = 0.85 if f in ["lp", "mp", "sp"] else 0.55 if f in ["classic", "anti"] else 0.22 if f == "tacky" else 0.32
				_:
					continue
			mi.set_surface_override_material(i, m)
