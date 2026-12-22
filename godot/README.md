# Timing TT (Godot 4.8)

The rebuilt game. Everything here is separate from the web game in `public/`.

- Run: open this folder in Godot 4.8 and press Play.
- Build: `godot --headless --path godot --export-release Windows` (or `Web`). Output goes to `godot/build/`.
- Controls: A drive, S cut, D power, arrows to aim, Esc pause. Touch buttons appear on touchscreens.

| Path | What it is |
|---|---|
| `scripts/flight.gd` | Ball physics and the solver that turns an aim into a launch |
| `scripts/rally.gd` | Rules, timing windows, difficulty levels, computer opponent |
| `scripts/athlete.gd` | Player skeleton and strokes |
| `scripts/venue.gd` | Hall, crowd, boards, mirror floor, quality levels |
| `scripts/main.gd`, `hud.gd`, `sfx.gd` | Menus, cameras, replays, score display, sound |
| `tools/blender/` | Scripts that generate every model and bake the hall lighting |
| `lab/auto.gd` | Developer checks: `-- shots`, `-- perf`, `-- play l=1 sd=0.05 n=5` |

Character bodies come from MakeHuman base data (CC0). The font is Pretendard (OFL, licence in `art/fonts`).
