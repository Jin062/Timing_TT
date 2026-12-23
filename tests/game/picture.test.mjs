import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

let app, g;
before(async () => { app = await start(); g = await open(app, { width: 480, height: 270 }); });
after(() => app.close());

test('every venue is drawn', async () => {
  const names = await g.run(() => { __begin({ mode: 'cpu', lv: 1 }); return Object.keys(VENUES); }); assert.ok(names.length >= 15);
  for (const v of names) {
    const r = await g.run(v => { applyVenue(v); __play(.1); renderer.render(scene, camera); const c = document.createElement('canvas'); c.width = 48; c.height = 27; const x = c.getContext('2d'); x.drawImage(renderer.domElement, 0, 0, 48, 27); const d = x.getImageData(0, 0, 48, 27).data, s = new Set(); for (let i = 0; i < d.length; i += 4) s.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return s.size; }, v);
    assert.ok(r > 12, `${v}: only ${r} colours in the picture`);
  }
  assert.deepEqual(g.errors, []);
});

test('low quality stays light', async () => {
  const n = await g.run(async () => { applyVenue('champ'); const rr = renderer.render; renderer.render = () => {}; for (let i = 0; i < 30 && !ATB.members.length; i++) { __play(.2); await new Promise(r => setTimeout(r, 100)); } renderer.render = rr; const b = ATB.members.length; ATB.rendering = true; renderer.render(scene, camera); ATB.rendering = false; return [b, renderer.info.render.triangles]; });
  assert.ok(n[0] > 50, 'the players are drawn in batches'); assert.ok(n[1] < 130000, n[1] + ' triangles');
});

test('crowd recordings load for a match, not on the menu, and the music stays out of the rally', async () => {
  assert.ok(!g.requests.some(u => /crowd-/.test(u)));
  const r = await g.run(async () => { SET.sound = true; SET.vol = 70; SET.bgm = true; SET.bgmVol = 60; sAudio(); G.phase = 'flight'; $('menu').hidden = true; for (let i = 0; i < 60 && !CRW.fx; i++) { crowdAudioTick(); await new Promise(r => setTimeout(r, 100)); } const o = { fx: !!CRW.fx, murmur: CRW.on.length, music: bgmWant() }; SET.sound = false; return o; });
  assert.deepEqual(r, { fx: true, murmur: 0, music: false });
});

test('shop: nothing of the player is left beside the racket after looking at clothes', async () => {
  const left = await g.run(() => {
    const wasOpen = CS.open; if (!wasOpen) openShop();
    const inside = (o, top) => { for (let p = o; p; p = p.parent) if (p === top) return true; return false; };
    const shown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    csPreview(accId(ACC_LIST.find(a => a.key === 'shoes' && a.set))); PV.ath.update(1, .016); csPreview(null);
    let n = 0; PV.sc.traverse(o => { if (o.isMesh && shown(o) && !inside(o, PV.pad)) n++; });
    const r = { mode: PV.mode, fingers: !!PV.ath.gr, n }; if (!wasOpen) closeShop(); return r;
  });
  assert.deepEqual(left, { mode: 'paddle', fingers: true, n: 0 });
});
