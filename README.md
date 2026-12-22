# 타이밍 탁구 (Timing Table Tennis) — deploy repo

This repo holds only the built game that goes live at https://timing-tabletennis.pages.dev/.
The source and build scripts live elsewhere (ttrepo, `bash rk/build.sh <ver>`).

- `public/` = contents of a release folder `rel<N>/`: `index.html` + `vendor/`.
- Every push to `main` that changes `public/` deploys to the Cloudflare Pages project
  `timing-tabletennis` (GitHub Actions, `.github/workflows/deploy.yml`).
- Needs repo secrets `CLOUDFLARE_API_TOKEN` (Cloudflare Pages: Edit) and `CLOUDFLARE_ACCOUNT_ID`.

- Deploy step runs `python3 tools/split.py public dist` and deploys `dist/`: the big inline game script moves to
  `js/app.<hash>.js` (immutable cache, compiled while downloading). Keep writing patches against the full
  `public/index.html`; never commit the split form.

## Modules (1.5.0)

New features live as readable source in `src/mods/` and are put into `public/index.html` by `python3 tools/mods.py`
(the deploy stops if they do not match). Edit there, never between the `MODS-BEGIN` / `MODS-END` markers.

- `05-text.js` strings in five languages, `10-grade.js` colour grade, `10-hud.css` match HUD
- `20-season.js` 42-day seasons, `30-daily.js` daily challenge and score sharing, `40-stat.js` anonymous daily counts
- `tools/athletes.py` packs the players (normal and light) and `tools/fans.py` the spectators into `public/models/`; the light
  versions come from `godot/tools/blender/lighten.py`, the haircuts from `make_athlete.py <who>@<haircut>`.
  Build the `.glb` files into a temporary folder; for the light versions build again with `HAIR=low` before `lighten.py`
- `tools/preview.py <folder>` makes a copy of the site in a dozen files, for trying a version before it goes live
- `tools/season_kits.py` makes the season uniforms, `tools/portal.py` makes the zip for CrazyGames / Poki
- `supabase/stats.sql` must be run once in Supabase before the daily counts work; the query to read them is in the file
- The game before 1.5.0 is kept in the branch `backup/original-1.4.277`

**A full release built elsewhere (ttrepo) does not contain the modules.** After replacing `public/`, restore
`public/privacy.html`, `public/sitemap.xml` and `public/kits/ss*`, then run `python3 tools/mods.py`.
The one fix made directly in the page is marked `1.5.0:` in `shortsBuild`.

Release: replace `public/` with the contents of `timing-tabletennis-<ver>.zip`, commit "<ver>", push.
