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

test('trails, hit effects and tapes are listed by tier, the dearest first', async () => {
  const r = await g.run(() => {
    walInit(); const own = trailOwn, have = tpHave; window.trailOwn = trailOwn = () => true; tpHave = () => 2;
    const order = el => [...el.querySelectorAll('.ball-rar-hd')].map(x => x.className.match(/ r-(\w+)/)[1]);
    try { openGear('main'); gearTab = 'ball'; renderGear(); const heads = [...document.querySelectorAll('#gear .itemhead')], tr = heads.find(x => x.textContent === '꼬리 효과'); const trail = []; for (let e = tr.nextElementSibling; e && !e.matches('.itemhead,.typenote'); e = e.nextElementSibling) if (e.matches('.ball-rar-hd')) trail.push(e.className.match(/ r-(\w+)/)[1]);
      gearTab = 'deco'; tpUi.tab = 'edge'; tpUi.filt = 'all'; renderGear(); const row = document.querySelector('#edgeRow'), bad = [...row.querySelectorAll('.chip.deco')].filter(c => c.dataset.v !== 'none' && !c.querySelector('.tlab')).length; return { trail, tape: order(row), bad };
    } finally { trailOwn = own; tpHave = have; closeGear(); }
  });
  const rank = ['sec', 'myth', 'legend', 'epic', 'rare', 'common'], sorted = a => a.length > 1 && a.every((x, i) => !i || rank.indexOf(x) > rank.indexOf(a[i - 1]));
  assert.ok(sorted(r.trail), r.trail.join()); assert.ok(sorted(r.tape), r.tape.join()); assert.equal(r.bad, 0);
});

test('the glitch hit tears the picture for a moment and lets go; a tape keeps quiet beside a trail', async () => {
  const r = await g.run(() => {
    __begin({ mode: 'cpu', lv: 0 }); SIG.clear(); hfxSpray(new THREE.Vector3(0, 1, .5), 2, 'hv-glitch'); const t = TEAR.st.t0; TEAR.draw(camera, t + .05); const during = TEAR.st.on; TEAR.draw(camera, t + 1); const after = TEAR.st.on;
    const p = new THREE.Vector3(0, 1, 1), d = new THREE.Vector3(0, 0, -1), look = sigTape('lx-pearl'); SIG.shot(p, d, look, now(), [], false); const quiet = SIG.drakes.some(x => x.on); SIG.shot(p, d, look, now(), [], true); const alone = SIG.drakes.some(x => x.on); SIG.clear(); return { during, after, quiet, alone };
  });
  assert.deepEqual(r, { during: true, after: false, quiet: false, alone: true });
  assert.deepEqual(g.errors, []);
});
