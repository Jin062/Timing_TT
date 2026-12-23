// node tools/kits/mythic.mjs [theme ...]   draws the seasonal mythic uniforms (mythic.html) into public/kits
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.resolve(here, '../../public/kits');
const { chromium } = createRequire(import.meta.url)(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => { console.error(e.message); process.exitCode = 1; });
await p.goto(pathToFileURL(path.join(here, 'mythic.html')).href);
const all = await p.evaluate(() => Object.keys(THEMES)), pick = process.argv.slice(2);
for (const t of pick.length ? pick : all) {
  const o = await p.evaluate(t => Object.fromEntries(Object.entries(build(t)).map(([k, c]) => [k, c.toDataURL('image/webp', k === 'fin' || k === 'sheet' ? .82 : .86)])), t);
  for (const [k, d] of Object.entries(o)) fs.writeFileSync(path.join(out, k === 'fin' || k === 'sheet' ? `fx-${t}-${k}.webp` : `s-${t}_${k}.webp`), Buffer.from(d.split(',')[1], 'base64'));
}
await b.close();
