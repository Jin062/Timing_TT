import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

// The bought win celebrations (public/index.html, WC): who gets it, that it changes nothing but the picture, and that it lets go.
const IDS = ['flip', 'kick', 'moon', 'wall'];
let app, g;
before(async () => { app = await start(); g = await open(app); await g.run(() => {
  renderer.render = () => {}; walInit(); __begin({ mode: 'cpu', lv: 1 }); __play(.3);
  window.__own = (on, id = 'flip') => { W.own = W.own.filter(x => !x.startsWith('acc:fin:')); if (on) W.own.push('acc:fin:' + id); GEAR[0].fin = id; delete GEAR[1].fin; };
  window.__win = (w = 0) => { if (FIN.on) finEnd(); if (VS.on) closeVS(true); $('menu').hidden = true; /* Space on the result card starts the next match */ G.score = w ? [7, 11] : [11, 7]; G.phase = 'over'; G.winner = w; finStart('match', w); FIN.clip = null; return CLOCK; };
  window.__to = t => { while (CLOCK < t) { CLOCK += 1 / 60; tick(); } };
}); });
after(() => app.close());

test('only the owner sees it; everyone else keeps the usual scene', async () => {
  const r = await g.run(() => { const o = []; __own(false); __win(); o.push(!!FIN.wc); __own(true); __win(); o.push(!!FIN.wc); delete GEAR[0].fin; __win(); o.push(!!FIN.wc); GEAR[0].fin = 'flip'; __win(1); o.push(!!FIN.wc); GEAR[0].fin = 'no-such'; __win(); o.push(!!FIN.wc); finEnd(); return o; });
  assert.deepEqual(r, [false, true, false, false, false]); assert.deepEqual(g.errors, []);
});

for (const id of IDS) test(id + ': under 4.5 seconds, the score and the wallet untouched, everything put back', async () => {
  const r = await g.run(id => { const paid = own => { __own(own, id); DAYP.day = ''; /* the day's limit starts over */ __win(); const b = W.bal; let n = 0; while (FIN.on && n++ < 900) { CLOCK += 1 / 60; tick(); } return W.bal - b; };
    const least = own => Math.min(paid(own), paid(own), paid(own));   // a goal of the day (so many wins) pays extra once in a while
    const usual = least(false), bal = least(true) - usual; __own(true, id); const hid = () => { const L = []; VEN.groups[VEN.cur].traverse(o => { if (!o.visible) L.push(o.id); }); return L.length; }; finPieces(); const h0 = hid(), T0 = __win(); let n = 0; while (FIN.on && n++ < 900) { CLOCK += 1 / 60; tick(); }
    return { s: CLOCK - T0, score: G.score.join(), bal, usual, mc: players[0].mc, stage: WC.stage.g.visible, aside: FIN.aside, hid: hid() - h0, rim: CEL_U.olC.value.toArray().map(v => +v.toFixed(3)) }; }, id);
  assert.ok(r.s > 3 && r.s <= 4.5, 'lasts ' + r.s); assert.equal(r.score, '11,7'); assert.equal(r.bal, 0); assert.ok(r.usual > 0, 'a win pays ' + r.usual); assert.equal(r.mc, null); assert.equal(r.stage, false); assert.equal(r.aside, null); assert.equal(r.hid, 0); assert.deepEqual(r.rim, [.055, .06, .085]);
});

for (const id of IDS) test(id + ': a key ends it at once, at any moment', async () => {
  const r = await g.run(id => { __own(true, id); return [.1, .6, 1.3, 2.05, 3, 3.8].map(t => { __to(__win() + t); dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true })); return [FIN.on, players[0].mc, WC.stage.g.visible]; }); }, id);
  for (const x of r) assert.deepEqual(x, [false, null, false]);
});

test('not played with reduced effects', async () => {
  const r = await g.run(() => { __own(true); const m = window.matchMedia, f = SET.reduceFx; window.matchMedia = q => /reduce/.test(q) ? { matches: true, addEventListener() {}, addListener() {} } : m.call(window, q); __win(); const o = [FIN.calm, !!FIN.wc]; window.matchMedia = m; finEnd(); return o; });
  assert.equal(r[1], !r[0]);
});

// when each foot (0 = racket side) stands on the floor and must not slide; the moonwalk slides on purpose
const STAND = { flip: [[0, 1.6, 3.7], [1, 2.2, 3.7]], kick: [[0, .3, .65], [0, 3, 4.3]], moon: [[0, 2.75, 4.3], [1, 2.75, 4.3]], wall: [[1, 1.92, 2.42], [0, 3.1, 4.3], [1, 3.2, 4.3]] };
for (const id of IDS) test(id + ': planted feet stay put and nothing goes through the floor, with either hand', async () => {
  const r = await g.run(([id, stand]) => { __own(true, id); const o = {}; for (const lefty of [false, true]) { players[0].setGearHand(lefty); __win(); const p = players[0], M = p.mc, K = WC[id], at = t => { M.t = t; p.pose(CLOCK, 0, 0); p.root.updateMatrixWorld(true); return p.paddle.getWorldPosition(new T.Vector3()); };
      const foot = (t, i) => { at(t); const q = p.root.getWorldQuaternion(new T.Quaternion()).multiply(M.foot[i]); return p.root.localToWorld(M.an[i].clone()).add(new T.Vector3(0, -.07, .12).applyQuaternion(q)); };
      let slip = 0, low = 9; for (const [i, a, b] of stand) { const f = foot(a, i); for (let t = a; t < b; t += .05) { const q = foot(t, i); slip = Math.max(slip, Math.hypot(q.x - f.x, q.z - f.z)); } }
      for (let t = 0; t < K.dur; t += .04) for (const i of [0, 1]) low = Math.min(low, foot(t, i).y);
      o[lefty ? 'L' : 'R'] = { jump: K.rel ? Math.max(...[K.rel, K.cat].map(t => at(t - 5e-4).distanceTo(at(t + 5e-4)))) : 0, slip, low }; finEnd(); } players[0].setGearHand(false); return o; }, [id, STAND[id]]);
  for (const k of ['R', 'L']) { assert.ok(r[k].jump <= .015, k + ' racket ' + r[k].jump); assert.ok(r[k].slip <= .03, k + ' feet ' + r[k].slip); assert.ok(r[k].low >= -.02, k + ' floor ' + r[k].low); }
});

test('sold for ping: bought once, worn, and gone from a wallet that does not own it', async () => {
  const r = await g.run(() => { __own(false); delete GEAR[0].fin; W.bal = 20000; const a = ACC_LIST.find(x => x.key === 'fin'), pr = accPrice(a), ok = accBuy(a), again = accBuy(a); GEAR[0].fin = 'flip'; return { price: a.price, paid: 20000 - W.bal === pr, ok, again, on: wcOf(0) }; });
  assert.deepEqual(r, { price: 5500, paid: true, ok: true, again: false, on: 'flip' });
  for (const l of ['en', 'ja', 'zh', 'zht']) assert.equal(await g.run(l => ['승리 세리머니', '경기를 이겼을 때', ...Object.values(FIN_SHOP).flatMap(f => [f.name, f.desc])].every(t => I18N[l].t[t]), l), true, l);
  assert.deepEqual(g.errors, []);
});
