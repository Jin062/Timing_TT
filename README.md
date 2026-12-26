# 타이밍 탁구 (Timing Table Tennis) — deploy repo

This repo holds only the built game that goes live at https://timing-tabletennis.pages.dev/.
The source and build scripts live elsewhere (ttrepo, `bash rk/build.sh <ver>`).

- `public/` = contents of a release folder `rel<N>/`: `index.html` + `vendor/`.
- Every push to `main` that changes the game, its tools or its tests runs the tests first, and deploys to the Cloudflare Pages
  project `timing-tabletennis` only if all of them pass (GitHub Actions, `.github/workflows/deploy.yml`). If one fails, the live
  site stays as it is; the run's summary page names the failed test. In an emergency, start the workflow by hand on `main` with
  "점검 없이 바로 올리기" ticked.
- Needs repo secrets `CLOUDFLARE_API_TOKEN` (Cloudflare Pages: Edit) and `CLOUDFLARE_ACCOUNT_ID`.

- Deploy step runs `python3 tools/split.py public dist` and deploys `dist/`: the big inline game script moves to
  `js/app.<hash>.js` (immutable cache, compiled while downloading). Keep writing patches against the full
  `public/index.html`; never commit the split form.

Release: replace `public/` with the contents of `timing-tabletennis-<ver>.zip`, commit "<ver>", push.

## Tests

`npm test` plays the real `public/index.html` in a headless browser (about five minutes; the deploy workflow runs it in four parts): match rules, self-played points, every mode and venue, the weight of low quality, crowd sound, gamepad, vibration and colour-blind colours, an online match that is cut, reloaded and left, and the split copy that goes live. It needs Playwright with Chromium (`npm i --no-save playwright`, or a global install). `tests/tactics.test.mjs` is older and checks a copy of formulas that are no longer in the game.

## Preview copy

`python3 tools/preview.py <new folder>` builds the site into a dozen files for trying a version before it goes live (no sign-in or online play).
