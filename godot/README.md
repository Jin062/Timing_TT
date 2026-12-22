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

## What comes from the web game (0.3)

- `art/audio/*.wav`: takes recorded from the web game's own sound engine (`tools/web/record_sound.cjs`, then `pack_sounds.py`). Music and applause are the original files. There is no noise bed.
- `scripts/motion/motion.gd`: the web game's own motion code, converted to GDScript by `tools/web/port/build.sh`. Do not edit it by hand; change the converter or `fast.gd` and rebuild. `scripts/athlete.gd` puts its poses on the new bodies and leads the racket to the ball at contact.
- Checking motion: `tools/web/trace.cjs <seed> <seconds> ["" | chop | left] [pictures]` records a match of the web game, `lab/motion_check.gd` compares the numbers (`tools/web/mc.sh`), and `lab/pair.tscn` draws both games at the same moments (`tools/web/pair.sh`).
- `scripts/gear.gd`, `scripts/venue.gd`, `tools/kits_player.py`: rackets and rubbers, venues, and the player's shirts.
- `scripts/story.gd`: the 18 story opponents, tips and target scores. `tools/kits_story.py` draws their shirts from the web game's kit colours.
- Controls: A drive, S cut, F no-spin serve, arrows aim, hold and release for power, Space also serves.
- Not moved yet: the shop, the remaining venues, the penhold grip, the tutorial, national teams, online play, ja/zh texts.

Lab: `-- strip` (one serve and one stroke frame by frame), `-- hold` (power strokes), `-- story` (story screens), `-- play l=10..27` (story stages 1 to 18; also prints how far the racket was from the ball), `-- locker`, `-- tour 0 18`.

Looks: `shaders/body.gdshaderinc` and `crowd.gdshaderinc` each have a full version (high) and a `LITE` one (low and medium). After changing them run `-- close q=0|1|2` (faces, stands, a broadcast view) and `-- cost at_q=0|1|2` (what each part of the picture costs), and compare with the version before.
