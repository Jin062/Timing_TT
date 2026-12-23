// Two players in two browser windows. The relay server is replaced by this file, which can cut the line.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

const wait = ms => new Promise(r => setTimeout(r, ms));
let app; before(async () => { app = await start(); }); after(() => app.close());

async function match() {
  const M = { p: [null, null], cut: false, room: new Map() }, ctx = [];
  const all = () => { const ps = [...M.room].map(([peer, presence]) => ({ peer, presence, kind: 'viewer' })); if (!M.cut) for (const q of M.p) if (q) q.page.evaluate(ps => window.__peers?.(ps), ps).catch(() => {}); };
  M.join = async i => {
    if (!ctx[i]) {
      ctx[i] = await app.browser.newContext({ viewport: { width: 480, height: 270 } });
      await ctx[i].exposeFunction('__tx', m => { if (!M.cut && M.p[1 - i]) M.p[1 - i].page.evaluate(m => window.__rx?.(m), m).catch(() => {}); });
      await ctx[i].exposeFunction('__pres', o => { if (o) M.room.set('p' + i, o); else M.room.delete('p' + i); all(); });
    }
    const q = M.p[i] = await open(app, { context: ctx[i], before: () => { window.RTCPeerConnection = undefined; } });
    await q.run(i => {
      renderer.render = () => {}; let pf = null, h = null; window.__peers = ps => pf?.({ peers: ps.map(q => ({ ...q, sameTab: q.peer === 'p' + i })) }); window.__rx = m => h?.({ data: m, sameTab: false });
      const sub = { presence: async o => { __pres(o); }, onPeers(f) { pf = f; }, on(t, f) { h = f; }, emit: async (t, d) => { __tx(d); }, leave: async () => { pf = h = null; __pres(null); } }; NET.lobby = { join: async () => sub };
    }, i);
  };
  M.drop = async () => { await M.p[1].page.close(); M.room.delete('p1'); all(); };
  M.setCut = v => { M.cut = v; if (!v) all(); };
  M.state = () => Promise.all(M.p.map(q => q.run(() => ({ score: G.score.slice(), server: computeServer(), card: CARD, phase: G.phase, hold: HOLD.on }))));
  M.until = async (f, ms = 20000) => { const end = Date.now() + ms; let s; do { s = await M.state(); if (f(s)) return s; await wait(150); } while (Date.now() < end); assert.fail('timed out: ' + JSON.stringify(s)); };
  await Promise.all([M.join(0), M.join(1)]);
  for (const i of [0, 1]) await M.p[i].run(h => { pick = { mode: 'online', lv: 1 }; netJoin('abcde', h); }, i === 0);
  await wait(500); await M.p[0].run(() => netStartRequest()); await M.until(s => s.every(x => x.phase !== 'menu' && x.phase !== 'over'));
  await wait(500); for (const q of M.p) await q.run(() => { if (VS.on) closeVS(true); });
  M.end = () => Promise.all(ctx.map(c => c.close())); return M;
}
const score = (M, a, b) => Promise.all([M.p[0].run((a, b) => { G.score = [a, b]; G.pts = [a, b]; }, a, b), M.p[1].run((a, b) => { G.score = [b, a]; G.pts = [b, a]; }, a, b)]);
const agree = s => s.every(x => !x.hold && x.phase !== 'over') && s[0].score[0] === s[1].score[1] && s[0].score[1] === s[1].score[0] && s[0].server === 1 - s[1].server;

test('after a cut the match goes on; a point only one side counted is kept once', async () => {
  const M = await match(); await score(M, 4, 3); M.setCut(true); await M.p[0].run(() => { G.pendingPoint = 0; awardPoint(); });
  await M.until(s => s.every(x => x.card === 'hold')); M.setCut(false);
  const s = await M.until(agree); assert.deepEqual(s[0].score, [5, 3]); assert.deepEqual([...M.p[0].errors, ...M.p[1].errors], []); await M.end();
});

test('a reloaded player comes back into the same match', async () => {
  const M = await match(); await score(M, 6, 7); await M.p[1].run(() => liveSave()); await M.drop(); assert.equal(await M.p[0].run(() => CARD), 'hold');
  await M.join(1); const s = await M.until(agree, 30000); assert.deepEqual(s[0].score, [6, 7]); await M.end();
});

test('leaving on purpose ends the match for the other at once', async () => {
  const M = await match(); await M.p[1].run(() => goHome()); await wait(600); assert.equal(await M.p[0].run(() => CARD), 'lost'); await M.end();
});
