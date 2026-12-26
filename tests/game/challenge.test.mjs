// 한계 도전 (Limit Challenge): paid once, saved before it is shown, kept when stopped, and its secret items stay out of the boxes.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { open, start } from './harness.mjs';

let app, g;
before(async () => { app = await start(); g = await open(app); await g.run(() => { walInit(); wsOp = (...a) => { (window.__ops = window.__ops || []).push(a); }; window.__luck = (v, f) => { const r = Math.random; Math.random = () => v; try { return f(); } finally { Math.random = r; } }; }); });
after(async () => { await app?.close(); });

test('a run costs its price once; every step is saved, and a miss leaves only shards', async () => {
  const r = await g.run(() => {
    W.bal = 1000; W.scrap = 0; W.lim = null; LIM.tg = 'ball'; window.__ops = []; const saved = () => JSON.parse(localStorage.getItem('tt3d-ping'));
    __luck(.01, limGo); const one = { bal: W.bal, n: saved().lim.n }; __luck(.01, limGo); const two = { bal: W.bal, n: saved().lim.n, rar: W.lim.it.rar };
    const out = __luck(.99, limGo); return { one, two, miss: out.k, lim: saved().lim, scrap: saved().scrap, ops: __ops.length, amt: __ops[0][1].p_amt };
  });
  assert.deepEqual(r, { one: { bal: 760, n: 1 }, two: { bal: 760, n: 2, rar: 'rare' }, miss: 'miss', lim: null, scrap: 20, ops: 1, amt: 240 });
});

test('stopping keeps the item, a repeat turns into shards, and too little ping starts nothing', async () => {
  const r = await g.run(() => {
    W.bal = 5000; W.scrap = 0; W.limOwn = []; LIM.tg = 'tf'; const go = n => { for (let i = 0; i < n; i++) __luck(.01, limGo); };
    go(3); const a = limStop(); go(3); const b = limStop(); W.bal = 100; return { own: W.limOwn, a: !!a.dup, dup: b.dup, scrap: W.scrap, poor: limGo(), has: trailOwn(TRAIL_BY['v-fire-violet']), not: trailOwn(TRAIL_BY['v-fire-aurora']) };
  });
  assert.deepEqual(r, { own: ['trail:v-fire-violet'], a: false, dup: true, scrap: 150, poor: null, has: true, not: false });
});

test('five in a row give the secret, for every kind of prize; a secret tape is never used up', async () => {
  const r = await g.run(() => {
    W.limOwn = []; W.ballOwn = []; const out = LIM_TG.map(([k]) => { W.bal = 5000; LIM.tg = k; let o; for (let i = 0; i < 5; i++) o = __luck(.01, limGo); return [k, o.k, o.it.rar, limOwned(o.it)]; });
    return { out, tape: [tpTake('e', 'lx-nova'), tpHave('e', 'lx-nova')], box: [ballBoxPool().some(b => b.lim), tpBoxPool('e').some(x => x.lim), tpBoxPool('g').some(x => x.lim)], shop: ACC_LIST.some(a => /^h?v-/.test(a.id)) };
  });
  for (const x of r.out) assert.deepEqual(x.slice(1), ['top', 'sec', true], x[0]);
  assert.deepEqual([r.tape, r.box, r.shop], [[true, 1], [false, false, false], false]);
});

test('gear that is not owned comes off, and merging two saves keeps the winnings of both', async () => {
  const r = await g.run(() => {
    W.limOwn = []; W.ballOwn = []; const q = fixCos({ ...GEAR[0], ball: 'lx-nova', edge: 'lx-nova', grip: 'lx-nova', trail: 'v-bolt-aurora', hfx: 'hv-bolt-aurora' }, 0);
    return { q: [q.ball, q.edge, q.grip, q.trail, q.hfx || null], m: walMerge({ ts: 2, bal: 10, limOwn: ['trail:v-fire-blue'], ballOwn: ['a'] }, { ts: 1, bal: 10, limOwn: ['e:lx-nova'], ballOwn: ['b'] }, { bal: 10 }) };
  });
  assert.deepEqual(r.q, ['orange', 'none', 'none', 'basic', null]);
  assert.deepEqual([r.m.limOwn.sort(), r.m.ballOwn.sort()], [['e:lx-nova', 'trail:v-fire-blue'], ['a', 'b']]);
});

test('the star heats up in a rally, bursts on its owner\'s point and leaves an ordinary ball alone', async () => {
  const r = await g.run(() => {
    W.ballOwn = ['lx-nova']; GEAR[0].ball = 'lx-nova'; __begin({ mode: 'cpu', lv: 1 }); const first = ball.material.__sec || null, server = G.server; let hot = 0, bursts = 0, bad = 0, plain = 0;
    for (let i = 0; i < 400 && (hot < .5 || !bursts); i++) { bad += __play(.25, () => SECX.boom.visible); hot = Math.max(hot, SECX.H.value); if (SECX.boom.visible) { bursts++; if (ball.material.__sec !== 'nova') bad++; bad += __play(1.3); } if (!ball.material.__sec) plain++; }
    return { ok: hot >= .5 && bursts > 0 && plain > 0, first: server === 0 ? first === 'nova' : first === null, bad };
  });
  assert.deepEqual(r, { ok: true, first: true, bad: 0 }); assert.deepEqual(g.errors, []);
});

test('a ball box gives a legendary about once in 23, and always by the 40th', async () => {
  const r = await g.run(() => {
    const save = walSave; walSave = () => {}; let n = 0, leg = 0, gap = 0, max = 0; W.bxPity = { e: 0, g: 0, b: 0 };
    try { for (; n < 40000; n++) { W.bal = 9999; gap++; if (tpBoxRoll('b', 1).picks[0].rar === 'leg') { leg++; max = Math.max(max, gap); gap = 0; } } } finally { walSave = save; }
    return { every: n / leg, max, sum: TP_BOX_ODDS_B.reduce((a, x) => a + x[1], 0) };
  });
  assert.ok(r.every > 21.5 && r.every < 25.5, String(r.every)); assert.equal(r.max, 40); assert.ok(Math.abs(r.sum - 1) < 1e-9);
});

test('one Mystery Box tab holds the challenge and both boxes, and the reel shows what was already saved', async () => {
  const r = await g.run(async () => {
    W.bal = 5000; W.lim = null; W.limOwn = []; W.ballOwn = []; LIM.tg = 'tf'; LIM.out = null; openShop(); const tabs = CS_CATS.map(c => c[0]), sfx = tpBoxSfx, heard = []; tpBoxSfx = k => heard.push(k);
    document.querySelector('[data-cat=box]').click(); const views = [...document.querySelectorAll('[data-boxview]')].map(b => b.dataset.boxview), first = CS.cat;
    __luck(.01, () => limPress(true)); const during = { saved: JSON.parse(localStorage.getItem('tt3d-ping')).lim.n, busy: LIM.busy }; limPress(true); const twice = W.lim.n; $('tpbxSkip').click(); const after = !!document.querySelector('[data-bx=limstop]');
    __luck(.99, () => limPress(true)); await new Promise(z => setTimeout(z, 700)); const no = document.querySelector('.tpbx-rcard.win')?.classList.contains('limno'); tpBoxStageClose(); const end = [LIM.busy, W.lim]; tpBoxSfx = sfx;
    CS.cat = 'trail'; csRender(); const colors = document.querySelectorAll('[data-limcolor]').length; document.querySelector('[data-limcolor="trail:v-bolt-blue"]').click(); document.querySelector('[data-golim]').click(); const go = [CS.cat, LIM.tg]; closeShop(false);
    return { gone: ['lim', 'ball', 'tape'].some(k => tabs.includes(k)), views, first, during, twice, after, no, end, colors, go, ticks: heard.includes('tick'), known: heard.every(k => k === 'thump' || k === 'tick' || k === 'burst' || BXS.at[k]) };
  });
  assert.deepEqual(r, { gone: false, views: ['lim', 'ball', 'tape'], first: 'lim', during: { saved: 1, busy: true }, twice: 1, after: true, no: true, end: [false, null], colors: 10, go: ['lim', 'tb'], ticks: true, known: true });
});
