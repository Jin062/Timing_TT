import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

let app, g;
before(async () => {
  app = await start(); const context = await app.browser.newContext({ viewport: { width: 667, height: 375 }, isMobile: true, hasTouch: true, locale: 'ko-KR' });
  g = await open(app, { context, width: 667, height: 375 }); await g.run(() => { renderer.render = () => {}; window.__stop = true; });
});
after(() => app.close());

for (const [w, h] of [[667, 375], [844, 390], [390, 844]])
  test(`phone ${w}x${h}: the timing bar and the shot reading cover neither the net nor the other panels`, async () => {
    await g.page.setViewportSize({ width: w, height: h }); await g.page.waitForTimeout(400);
    await g.run(() => {
      __begin({ mode: 'cpu', lv: 1 }); let n = 0; const end = CLOCK + 20;
      while (CLOCK < end && n < 2) { CLOCK += 1 / 60; const sv = G.server;
        if (G.phase === 'serveWait' && !isCPU(sv) && players[sv]._svReady) serve(sv, 'side', 1, 'long', 0, 'spin');
        if (G.phase === 'toss' && !isCPU(G.toss.side) && !G.toss.q && CLOCK >= svTarget(G.toss)) G.toss.q = 'good';
        if (G.phase === 'flight' && !isCPU(G.receiver) && !G.pressed && CLOCK >= G.tHit + .03) { press(G.receiver, 'drive', 1, 'long', 0); n++; }
        tick(); }
      while (CLOCK < end && G.phase !== 'fail') { CLOCK += 1 / 60; tick(); }   // the shot reading waits for the end of the rally
      for (let i = 0; i < 14; i++) { CLOCK += 1 / 60; tick(); }
    });
    await g.page.waitForTimeout(300);
    const r = await g.page.evaluate(() => {
      const box = e => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }, hit = (a, c) => a.l < c.r && c.l < a.r && a.t < c.b && c.t < a.b;
      const px = window.__ev('[[-.9,.76],[.9,.91]].map(([x,y])=>{const v=V(x,y,0).project(camera);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]})');
      const net = { l: px[0][0], b: px[0][1], r: px[1][0], t: px[1][1] }, o = [];
      for (const id of ['tmBar', 'shotMeter']) { const e = document.getElementById(id), a = box(e); if (!e.offsetWidth) { o.push(id + ' not shown'); continue; } if (a.l < 0 || a.r > innerWidth || a.b > innerHeight) o.push(id + ' outside');
        if (hit(a, net)) o.push(id + ' on the net');
        for (const x of document.querySelectorAll('#tactHud,#swipeHint,#flowBadge,#board,#pads .pad')) if (x.offsetWidth && hit(a, box(x))) o.push(id + ' on ' + (x.id || x.className)); }
      return o;
    });
    assert.deepEqual(r, []); assert.deepEqual(g.errors, []);
  });

// during a rally only the ball, its ring, the score and the balance bars stay; the rest comes back when the point is over
for (const [w, h] of [[844, 390], [390, 844]])
  test(`phone ${w}x${h}: a rally clears the tools and readings, and the end of the point brings them back`, async () => {
    await g.page.setViewportSize({ width: w, height: h }); await g.page.waitForTimeout(300);
    const seen = () => g.page.evaluate(() => { const o = {}; for (const q of ['#cueBar', '#muteBtn', '#shotMeter', '#pauseBtn', '#board', '#tactHud']) { const e = document.querySelector(q); let v = e.offsetWidth ? 1 : 0; for (let p = e; p instanceof Element; p = p.parentElement) v *= +getComputedStyle(p).opacity; o[q.slice(1)] = v > .05; } return o; });
    await g.run(() => { __begin({ mode: 'cpu', lv: 1 }); __play(60, () => G.phase === 'flight' && G.rally >= 3); }); await g.page.waitForTimeout(500);
    assert.deepEqual(await seen(), { cueBar: false, muteBtn: false, shotMeter: false, pauseBtn: true, board: true, tactHud: true });
    await g.run(() => { popup(0, 'PERFECT', '#fff'); popup(0, 'SMASH!', '#fff'); popup(0, 'PERFECT', '#fff'); });
    assert.deepEqual(await g.run(() => pops.filter(p => p.side === 0).map(p => p.el.textContent)), ['SMASH!']);
    await g.run(() => { __play(60, () => G.phase === 'fail'); }); await g.page.waitForTimeout(500);
    const r = await seen(); for (const k of ['cueBar', 'muteBtn', 'shotMeter', 'board', 'tactHud']) assert.equal(r[k], true, k); assert.deepEqual(g.errors, []);
  });
