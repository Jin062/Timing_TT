import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

let app, g;
before(async () => { app = await start(); g = await open(app); await g.run(() => { renderer.render = () => {}; }); });
after(() => app.close());

test('Hard and Pro are tighter in free matches only: Easy, Normal and story keep the general rules', async () => {
  const r = await g.run(() => {
    const at = p => { __begin(p); G.receiver = 0; G.stroke = 'fh'; G.inKind = 'drive'; G.inInfo = { str: 1 }; G.path = null; return { on: !!freeLvK(), ok: windowFor('drive', 0)[1] }; };
    const free = [0, 1, 2, 3].map(lv => at({ mode: 'cpu', lv })), story = at({ mode: 'cpu', lv: 3, story: { i: STORY.length - 1, sub: 0 } });
    return { free, story: story.on };
  });
  assert.deepEqual(r.free.map(x => x.on), [false, false, true, true]); assert.equal(r.story, false);
  assert.equal(r.free[0].ok, r.free[1].ok); assert.ok(r.free[2].ok < r.free[1].ok); assert.ok(r.free[3].ok < r.free[2].ok);
  assert.deepEqual(g.errors, []);
});

test('a mystery box is really paid for when signed in', async () => {
  const r = await g.run(async () => {
    const srv = { bal: 5000 }, calls = [], user = ACC.user, sb = ACC.sb, quiet = ACC.quiet;
    // answers like supabase/wallet.sql: an item that is not in the price list is refused, a spend is taken off
    ACC.sb = { rpc: async (f, a) => { calls.push(f); let ok = true; if (f === 'tt_wallet_buy') ok = false; if (f === 'tt_wallet_spend') srv.bal -= a.p_amt; return { data: { ok, bal: srv.bal, own: [], imported: true } }; } };
    ACC.quiet = true; ACC.user = { id: 'u' }; WS.uid = 'u'; WS.on = true; W.bal = 5000; W.ballBox = 0; W.tpBox = { e: 0, g: 0 };
    const got = mbRoll(5); await new Promise(ok => setTimeout(ok, 200));
    const out = { paid: got.paid, bal: W.bal, server: srv.bal, calls }; wsStop(); ACC.user = user; ACC.sb = sb; ACC.quiet = quiet; return out;
  });
  assert.deepEqual(r, { paid: 1250, bal: 3750, server: 3750, calls: ['tt_wallet_spend'] });
});

test('the box result fits the screen on phones, and the buttons cover nothing', async () => {
  for (const [w, h] of [[390, 844], [320, 568], [844, 390], [667, 375]]) for (const n of [1, 5]) {
    await g.page.setViewportSize({ width: w, height: h });
    await g.run(n => { W.bal = 9000; W.ballBox = 0; W.tpBox = { e: 0, g: 0 }; tpBoxOpenUI(n); }, n); await g.page.waitForTimeout(500);
    for (let i = 0; i < 2; i++) { await g.run(() => { if (TPBX.skip) { const f = TPBX.skip; TPBX.skip = null; f(); } }); await g.page.waitForTimeout(700); }
    const bad = await g.page.evaluate(() => {
      const el = document.getElementById('tpBoxStage'), box = e => e.getBoundingClientRect(), o = [];
      for (const e of el.querySelectorAll('button,.tpbx-hcard,.tpbx-hname,.tpbx-pack,.tpbx-title')) { const r = box(e); if (r.width && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)) o.push('outside: ' + e.className); }
      for (const b of el.querySelectorAll('.tpbx-foot button')) for (const t of el.querySelectorAll('.tpbx-hcard,.tpbx-pack')) { const a = box(b), c = box(t); if (a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom) o.push('covered: ' + t.className); }
      return o;
    });
    await g.run(() => tpBoxStageClose()); assert.deepEqual(bad, [], `${w}x${h}, ${n}`);
  }
  assert.deepEqual(g.errors, []);
});
