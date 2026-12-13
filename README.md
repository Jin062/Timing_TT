# 타이밍 탁구 (Timing Table Tennis) — deploy repo

This repo holds only the built game that goes live at https://timing-tabletennis.pages.dev/.
The source and build scripts live elsewhere (ttrepo, `bash rk/build.sh <ver>`).

- `public/` = contents of a release folder `rel<N>/`: `index.html` + `vendor/`.
- Every push to `main` that changes `public/` deploys to the Cloudflare Pages project
  `timing-tabletennis` (GitHub Actions, `.github/workflows/deploy.yml`).
- Needs repo secrets `CLOUDFLARE_API_TOKEN` (Cloudflare Pages: Edit) and `CLOUDFLARE_ACCOUNT_ID`.

Release: replace `public/` with the contents of `timing-tabletennis-<ver>.zip`, commit "<ver>", push.
