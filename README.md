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

Release: replace `public/` with the contents of `timing-tabletennis-<ver>.zip`, commit "<ver>", push.

## One-piece player body (sample)

`public/models/player-m.bin` is a smooth skinned body for the player's own men's figure; the opponent and the women's
figure still use the old parts. It is built by `tools/character/build.py` (`pip install bpy numpy scipy scikit-image`, about
40 s; give it a folder to also get `player.blend`). The class `PlayerBody` in `public/index.html` puts it on the joints that
`Athlete` works out, so motions are unchanged. Equipment > Character has a switch between the new and the old figure.
`python3 tools/preview.py <folder>` packs the site into a few files for a private preview.

## Tests

`npm test` plays the real `public/index.html` in a headless browser (about a minute): match rules, self-played points, every mode and venue, the weight of low quality, crowd sound, gamepad, vibration and colour-blind colours, and an online match that is cut, reloaded and left. It needs Playwright with Chromium (`npm i --no-save playwright`, or a global install). `tests/tactics.test.mjs` is older and checks a copy of formulas that are no longer in the game.
