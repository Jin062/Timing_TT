import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

let app, g;
before(async () => { app = await start(); g = await open(app, { width: 1100, height: 700 }); await g.run(() => { renderer.render = () => {}; }); });
after(() => app.close());

test('V is a trade on every stroke: speed is quicker with a narrower window, spin is heavier and safer', async () => {
  const r = await g.run(() => ['spin', 'speed'].map(f => {
    __begin({ mode: 'cpu', lv: 1 }); G.receiver = 0; G.stroke = 'fh'; G.inKind = 'drive'; G.inInfo = { str: 1 }; G.path = null; G.sFocus[0] = f;
    return { ok: windowFor('drive', 0)[1], perf: windowFor('drive', 0)[0], ...fmOf(0), cpu: fmOf(1) };
  }));
  const [spin, speed] = r;
  assert.ok(speed.ok < spin.ok * .9 && speed.perf < spin.perf); assert.ok(speed.sp < spin.sp * .85); assert.ok(spin.str > speed.str * 1.5); assert.ok(speed.risk > spin.risk);
  assert.equal(spin.cpu, null);
});

test('a ball hit in the tutorial is not a point: nobody celebrates', async () => {
  const r = await g.run(() => {
    const cele = () => players.some(p => p.react), clear = () => players.forEach(p => { p.react = null; });
    __begin({ mode: 'cpu', lv: 0 }); const hit = tut => { clear(); G.tut = tut; G.phase = 'flight'; G.pendingPoint = 0; const s = G.score[0]; awardPoint(); return { cele: cele(), ph: G.phase, pts: G.score[0] - s }; };
    const tut = hit(true), match = hit(false); clear(); return { tut, match };
  });
  assert.deepEqual(r, { tut: { cele: false, ph: 'pause', pts: 0 }, match: { cele: true, ph: 'pause', pts: 1 } });
});

test('serve sniper is gone, the other practice games are not', async () => {
  assert.deepEqual(await g.run(() => ['sniper', 'blitz', 'survival'].map(k => PRAC_DRILLS.some(d => d.k === k || d[k]))).then(a => a.slice(0, 2)), [false, true]);
});

test('rally survival climbs gently to twice the speed', async () => {
  const s = await g.run(() => ({ a: SURV.pace0, k: SURV.step, m: SURV.min }));
  const hits = Math.ceil(Math.log(s.m / s.a) / Math.log(s.k)); assert.ok(1.25 / s.m >= 1.95); assert.ok(hits > 30 && hits < 50, String(hits));
});

test('the tower: a floor is climbed, a card is picked, and giving up says the ping stays', async () => {
  await g.run(() => { window.__stop = false; goHome('tower'); document.getElementById('twStartNew').click(); });
  await g.page.waitForSelector('.twk canvas'); await g.page.waitForFunction(() => document.getElementById('twCardDlg').hidden, null, { timeout: 20000 });
  await g.run(() => { window.__stop = true; if (VS.on) closeVS(true); G.winner = 0; G.phase = 'over'; towerAfter(); window.__stop = false; towerAgain(); });
  await g.page.waitForSelector('.twc-slot', { timeout: 20000 });
  assert.equal(await g.page.locator('.twc-slot').count(), 3); assert.equal(await g.page.locator('.twc-desc:empty,.twc-stamp:empty').count(), 0);
  await g.page.click('#twCardLater'); await g.page.click('#twDropAsk');
  const txt = await g.page.locator('.tw-drop').innerText(); assert.match(txt, /15핑/); assert.match(txt, /그대로 남/);
  await g.page.click('#twDropNo'); await g.page.click('#twResume'); await g.page.waitForSelector('.twc-slot');
  await g.page.locator('.twc-hit').first().click({ force: true });
  await g.page.waitForFunction(() => document.getElementById('twCardDlg').hidden, null, { timeout: 20000 });
  assert.equal(await g.run(() => !!G.tower && G.tower.floor), 2);
  assert.deepEqual(g.errors, []);
});
