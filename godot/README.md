# Timing TT (Godot 4.8)

The rebuilt game. Everything here is separate from the web game in `public/`.

- Run: open this folder in Godot 4.8 and press Play.
- Build: `godot --headless --path godot --export-release Windows` (or `Web`). Output goes to `godot/build/`.
- Controls: see "What comes from the web game" below; Esc pause. Touch buttons appear on touchscreens.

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

## What comes from the web game (0.2)

- `art/audio/*.wav`: takes recorded from the web game's own sound engine (`tools/web/record_sound.cjs`, then `pack_sounds.py`). Music and applause are the original files. There is no noise bed.
- `art/motion/clips.json`: strokes, serves and celebrations recorded from the web game's players (`tools/web/record_motion.cjs <seed> <seconds> [smash|chop|cele]`, then `pick_clips.py`). `scripts/athlete.gd` plays them on the new bodies and moves the racket onto the real ball.
- `scripts/story.gd`: the 18 story opponents, tips and target scores. `tools/kits_story.py` draws their shirts from the web game's kit colours.
- Controls: A drive, S cut, F no-spin serve, arrows aim, hold and release for power, Space also serves.
- Not moved yet: rackets and rubbers, the shop and kits for the player, the other venues, the tutorial, national teams, online play, ja/zh texts.

Lab: `-- strip` (one serve and one stroke frame by frame), `-- hold` (power strokes), `-- story` (story screens), `-- play l=10..27` (story stages 1 to 18).
