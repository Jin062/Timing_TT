// Every secret's pictures are in the build, and the creature of a trail secret comes for its owner's point only.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { start, open } from './harness.mjs';

const kits = new URL('../../public/kits/', import.meta.url);
let app, g;
before(async () => { app = await start(); g = await open(app); });
after(async () => { await app?.close?.(); });

test('all pictures of the secrets are in public/kits', () => {
  const want = [...['pearl', 'prism', 'nova'].flatMap(t => ['ball', 'edge', 'grip'].flatMap(p => [`skin-${t}-${p}.webp`, `skin-${t}-${p}-d.webp`])),
    ...['phoenix', 'wolf', 'helm'].map(b => `beast-${b}.webp`), ...['pearl', 'prism', 'nova', 'firea', 'bolta', 'glitch'].flatMap(t => [`mbox-${t}.webp`, `mbox-${t}-lit.webp`])];
  assert.deepEqual(want.filter(f => !fs.existsSync(new URL(f, kits))), []);
});

test('the creature rises for the owner of the trail, and is gone soon', async () => {
  const r = await g.run(() => {
    __begin({ mode: 'cpu', lv: 0 });
    const point = w => { SIG.clear(); G.score = [0, 0]; setupServe(); G.pendingPoint = w; awardPoint(); SIG.step(now() + .1, .016, camera); const on = SIG.bm.visible; SIG.step(now() + 1.5, .016, camera); return [on, SIG.bm.visible]; };
    GEAR[0].trail = 'v-bolt-aurora'; GEAR[1].trail = GEAR[1].hfx = 'none'; const mine = point(0), theirs = point(1); GEAR[0].trail = GEAR[0].hfx = 'none'; return { mine, theirs, plain: point(0) };
  });
  assert.deepEqual(r, { mine: [true, false], theirs: [false, false], plain: [false, false] });
});
