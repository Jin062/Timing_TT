// Footwork in free matches against the computer: while my ball is away I pick a side to guard. Reading the course makes the
// next ball easier, guessing wrong makes it harder and a well-hit ball goes past. No other mode is touched.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

let app, g; before(async () => {
  app = await start(); g = await open(app);
  await g.run(() => { renderer.render = () => {};
    // plays until my ball is in the air, in the free match that is running
    window.__away = () => { __play(60, () => G.phase === 'flight' && G.receiver === 1 && G.rally >= 1 && now() > G.pathStart + .05); return G.phase === 'flight' && G.receiver === 1; };
  });
}); after(() => app.close());

test('it is on in free matches only, and the setting turns it off', async () => {
  const r = await g.run(() => {
    __begin({ mode: 'cpu', lv: 1 }); const out = { free: fwOn() };
    for (const k of ['story', 'tour', 'rankAi', 'tut']) { const v = G[k]; G[k] = {}; out[k] = fwOn(); G[k] = v; }
    for (const m of ['online', 'local', 'watch']) { const v = G.mode; G.mode = m; out[m] = fwOn(); G.mode = v; }
    SET.foot = false; out.off = fwOn(); SET.foot = true; return out;
  });
  assert.deepEqual(r, { free: true, story: false, tour: false, rankAi: false, tut: false, online: false, local: false, watch: false, off: false });
});

test('Z and C choose the side, and the same key goes back to the middle', async () => {
  assert.equal(await g.run(() => { __begin({ mode: 'cpu', lv: 1 }); return __away(); }), true);
  const side = [];
  for (const k of ['z', 'c', 'c']) { await g.page.keyboard.press(k); side.push(await g.run(() => FW.me)); }
  assert.deepEqual(side, [-1, 1, 0]);
});

test('a right guess widens the timing, a wrong one narrows it and lets a hard ball past', async () => {
  const r = await g.run(() => {
    __begin({ mode: 'cpu', lv: 1 }); __away(); const out = {};
    const ball = (x, hard) => Object.assign({}, G.path, { segs: [1, 2, 3], power: hard ? 1 : 0, bounce: { x, z: 1 }, info: Object.assign({}, G.path.info, { chance: false, lob: false, perf: hard, smash: false }) });
    G.receiver = 0; const w = () => +windowFor('drive')[1].toFixed(4);
    FW.res = null; FW.me = 0; out.plain = w();
    FW.me = 1; fwJudgeMe(ball(.5, false)); out.read = [FW.res, FW.pass, w()];
    FW.me = -1; fwJudgeMe(ball(.5, false)); out.late = [FW.res, FW.pass, w()];
    G.od = 0; FW.me = -1; fwJudgeMe(ball(.6, true)); out.passed = [FW.res, FW.pass];
    G.od = 100; FW.me = -1; fwJudgeMe(ball(.6, true)); out.saved = [FW.res, FW.pass, G.od];
    return out;
  });
  assert.equal(r.read[0], 'read'); assert.equal(r.read[1], -1); assert.ok(r.read[2] > r.plain, JSON.stringify(r));
  assert.equal(r.late[0], 'late'); assert.equal(r.late[1], -1); assert.ok(r.late[2] < r.plain, JSON.stringify(r));
  assert.deepEqual(r.passed, ['late', 0]); assert.deepEqual(r.saved, ['late', -1, 50]);
});

test('whole matches finish with random guarding, and points are scored both by passing and otherwise', async () => {
  const r = await g.run(() => {
    FW.st = { passed: 0, read: 0, late: 0, edge: 0, plain: 0, won: 0, wrong: 0, cread: 0, cplain: 0 }; let bad = 0; const over = [];
    for (const lv of [1, 3]) { __begin({ mode: 'cpu', lv }); let seen = null;
      bad += __play(1500, () => { if (G.phase === 'flight' && G.receiver === 1 && G.path !== seen) { seen = G.path; const d = Math.floor(Math.random() * 3) - 1; if (d) fwGuard(d); } return G.phase === 'over'; }); over.push(G.phase); }
    return { bad, over, st: FW.st };
  });
  assert.deepEqual(r.over, ['over', 'over']); assert.equal(r.bad, 0);
  assert.ok(r.st.read > 0 && r.st.late > 0, JSON.stringify(r.st)); assert.deepEqual(g.errors, []);
});

test('on a phone a sideways swipe and the guard buttons work while the ball is away', async () => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    const p = await open(app, { context: await app.browser.newContext({ viewport, isMobile: true, hasTouch: true, locale: 'ko-KR' }), ...viewport });
    await p.run(() => { __begin({ mode: 'cpu', lv: 1 }); });
    assert.equal(await p.run(() => { const ok = (__play(60, () => G.phase === 'flight' && G.receiver === 1 && G.rally >= 1 && now() > G.pathStart + .05), G.receiver === 1); tick(); return ok; }), true);
    const pads = await p.page.$$eval('.pad.pos', a => a.filter(b => b.offsetWidth).map(b => ({ s: +b.dataset.pos, t: b.textContent, r: b.getBoundingClientRect().toJSON() })));
    assert.equal(pads.length, 2); for (const b of pads) { assert.match(b.t, /지키기/); assert.ok(b.r.left >= 0 && b.r.right <= viewport.width && b.r.bottom <= viewport.height && b.r.height >= 34, JSON.stringify(b)); }
    const R = pads.find(b => b.s === 1).r; await p.page.touchscreen.tap(R.x + R.width / 2, R.y + R.height / 2);
    assert.equal(await p.run(() => FW.me), 1);
    const c = await p.context?.newCDPSession?.(p.page) ?? await p.page.context().newCDPSession(p.page), x = viewport.width / 2, y = viewport.height * .45;
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 90, y }] });
    await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.equal(await p.run(() => FW.me), -1); assert.deepEqual(p.errors, []); await p.page.context().close();
  }
});
