// The Mystery Box: one box for balls, tapes, trail and hit colours; a repeat turns into shards, and shards buy a chosen item.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { open, start } from './harness.mjs';

let app, g;
before(async () => { app = await start(); g = await open(app); await g.run(() => { walInit(); wsOp = (...a) => { (window.__ops = window.__ops || []).push(a); }; window.__luck = (v, f) => { const r = Math.random; Math.random = () => v; try { return f(); } finally { Math.random = r; } }; }); });
after(async () => { await app?.close(); });

test('a box is paid once and saved before it is shown; a repeat gives shards; too little ping opens nothing', async () => {
  const r = await g.run(() => {
    const clear = () => { W.ballOwn = []; W.limOwn = []; W.tp = {}; W.tpSeen = []; W.scrap = 0; W.bxPity = { m: 0 }; }, saved = () => JSON.parse(localStorage.getItem('tt3d-ping'));
    clear(); W.bal = 2000; W.ballBox = 0; W.tpBox = { e: 0, g: 0 }; window.__ops = [];
    const a = __luck(.0001, () => mbRoll(1)), one = { bal: saved().bal, rar: a.picks[0].rar, own: saved().ballOwn, scrap: saved().scrap };
    mbPool().filter(x => x.rar === 'sec' && !mbOwned(x)).forEach(mbAdd); const b = __luck(.0001, () => mbRoll(1)); const two = { scrap: saved().scrap, got: b.picks[0].scrap, own: saved().ballOwn.length };
    mbRoll(5); const five = W.bal; W.bal = 279; return { one, two, five, poor: mbRoll(1), ops: __ops.map(o => [o[0], o[1].p_reason, o[1].p_amt]) };
  });
  assert.deepEqual(r, { one: { bal: 1720, rar: 'sec', own: ['lx-nova'], scrap: 0 }, two: { scrap: 2000, got: 2000, own: 1 }, five: 190, poor: null, ops: [['spend', 'tpbox:m x1', 280], ['spend', 'tpbox:m x1', 280], ['spend', 'tpbox:m x5', 1250]] });
});

test('shards buy any item in the box, once, and never on credit', async () => {
  const r = await g.run(() => {
    W.ballOwn = []; W.limOwn = []; W.tp = {}; W.tpSeen = []; const bad = [];
    for (const it of mbPool()) { const k = mbKey(it), cost = BX_SWAP[it.rar]; W.scrap = cost - 1; if (mbSwap(k) || mbOwned(it)) bad.push('credit ' + k); W.scrap = cost; if (!mbSwap(k) || W.scrap !== 0 || !mbOwned(it)) bad.push('swap ' + k); W.scrap = cost; if (mbSwap(k) || W.scrap !== cost) bad.push('twice ' + k); if (!mbName(it) || !mbImg(it)) bad.push('look ' + k); }
    const kinds = [...new Set(mbPool().map(x => x.t))].sort(), loop = Object.keys(BX_DUP).some(k => BX_DUP[k] >= BX_SWAP[k]);
    return { bad, kinds, loop, tape: [tpTake('e', 'lx-nova'), tpHave('e', 'lx-nova')], used: (tpTake('e', mbPool().find(x => x.t === 'e').id), mbOwned(mbPool().find(x => x.t === 'e'))), shop: ACC_LIST.some(a => /^h?v-/.test(a.id)) };
  });
  assert.deepEqual(r, { bad: [], kinds: ['b', 'e', 'g', 'hfx', 's', 'trail'], loop: false, tape: [true, 1], used: false, shop: false });
});

test('odds are the ones on show, and a legendary or better always comes by the 40th', async () => {
  const r = await g.run(() => {
    const save = walSave; walSave = () => {}; const n = 40000, c = {}; let gap = 0, max = 0, epic = 0, eMax = 0; W.bxPity = { m: 0 }; W.ballBox = 0; W.tpBox = { e: 0, g: 0 };
    try { for (let i = 0; i < n; i++) { W.bal = 9999; gap++; epic++; const k = mbRoll(1).picks[0].rar; c[k] = (c[k] || 0) + 1; if (mbHi(k)) { max = Math.max(max, gap); gap = 0; } if (k !== 'common' && k !== 'rare') { eMax = Math.max(eMax, epic); epic = 0; } } } finally { walSave = save; }
    return { c, max, eMax, sum: MBOX_ODDS.reduce((a, x) => a + x[1], 0), sec: c.sec / n, every: n / (c.leg + c.sec) };
  });
  assert.ok(Math.abs(r.sum - 1) < 1e-9); assert.ok(r.sec > .0018 && r.sec < .0042, String(r.sec)); assert.ok(r.every > 19.5 && r.every < 24, String(r.every)); assert.equal(r.max, 40); assert.ok(r.eMax <= 19, String(r.eMax));
});

test('what the old boxes and the old challenge left behind is kept', async () => {
  const r = await g.run(() => {
    W.ballBox = 1; W.tpBox = { e: 2, g: 3 }; W.bal = 0; W.bxPity = { e: 20, g: 0, b: 10 }; const free = mbFree(), pity = mbPity(), five = mbRoll(5), left = mbFree(), paid = five.paid, next = mbRoll(1).usedFree;
    W.limOwn = []; W.scrap = 0; W.lim = { tg: 'tf', n: 4, it: { t: 'trail', id: 'v-fire-black', rar: 'leg' } }; mbSettle(); const held = [W.limOwn.slice(), W.lim]; W.lim = { tg: 'ball', n: 1, it: null }; mbSettle();
    W.tp = { 'e:lx-x': 1 }; const e = mbPool().find(x => x.t === 'e' && x.rar === 'common'); W.tp[mbKey(e)] = 4; const s0 = W.scrap; tpSalvageAllDups(); csModal('');
    return { free, pity, left, paid, next, held, scrap: s0, spare: [W.tp[mbKey(e)], W.scrap - s0] };
  });
  assert.deepEqual(r, { free: 6, pity: 32, left: 1, paid: 0, next: 1, held: [['trail:v-fire-black'], null], scrap: 60, spare: [1, 75] });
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
    W.ballOwn = ['lx-nova']; GEAR[0].ball = 'lx-nova'; __begin({ mode: 'cpu', lv: 1 }); GEAR[1].ball = 'orange'; setupServe(); /* the computer's ball is drawn at random, and some have a skin of their own */ const first = ball.material.__sec || null, server = G.server; let hot = 0, bursts = 0, bad = 0, plain = 0;
    for (let i = 0; i < 400 && (hot < .5 || !bursts); i++) { bad += __play(.25, () => SECX.boom.visible); hot = Math.max(hot, SECX.H.value); if (SECX.boom.visible) { bursts++; if (ball.material.__sec !== 'nova') bad++; bad += __play(1.3); } if (!ball.material.__sec) plain++; }
    return { ok: hot >= .5 && bursts > 0 && plain > 0, first: server === 0 ? first === 'nova' : first === null, bad };
  });
  assert.deepEqual(r, { ok: true, first: true, bad: 0 }); assert.deepEqual(g.errors, []);
});

test('a secret stays ??? in the shop and in the reel until it is won', async () => {
  const r = await g.run(async () => {
    W.bal = 5000; W.ballOwn = []; W.limOwn = []; W.scrap = 9000; W.bxPity = { m: 0 }; W.ballBox = 0; W.tpBox = { e: 0, g: 0 }; GEAR[0].ball = 'orange'; openShop(); const names = mbPool().filter(x => x.rar === 'sec').map(mbName), shown = () => names.filter(n => document.getElementById('csList').textContent.includes(n) || document.getElementById('csDetail').textContent.includes(n));
    const out = {}; for (const c of ['rec', 'mbox', 'swap', 'trail', 'hfx']) { CS.cat = c; csRender(); const e = document.querySelector('[data-mb="b:lx-nova"]'); if (e) e.click(); out[c] = shown().length; } const worn = GEAR[0].ball; CS.cat = 'mbox';
    __luck(.0001, () => tpBoxOpenUI(1)); await new Promise(z => setTimeout(z, 1500)); const reel = document.querySelector('.tpbx-rcard.win .tpbx-rnm').textContent; tpBoxStageClose(); csRender(); const after = shown(); closeShop(false); return { out, worn, reel, after };
  });
  assert.deepEqual(r, { out: { rec: 0, mbox: 0, swap: 0, trail: 0, hfx: 0 }, worn: 'orange', reel: '???', after: ['초신성'] });
});

test('five boxes run the reel too, and it stops on the best of the five', async () => {
  const r = await g.run(async () => {
    W.bal = 5000; W.bxPity = { m: 37 }; W.ballBox = 0; W.tpBox = { e: 0, g: 0 }; openShop(); tpBoxOpenUI(5); const res = TPBX.res, rank = ['common', 'rare', 'epic', 'leg', 'sec'], top = Math.max(...res.picks.map(p => rank.indexOf(p.rar)));
    for (let i = 0; i < 40 && !document.querySelector('.tpbx-rcard.win'); i++) await new Promise(z => setTimeout(z, 100)); const win = document.querySelector('.tpbx-rcard.win').className; document.querySelector('#tpbxSkip').click(); for (let i = 0; i < 60 && !TPBX.flipped.every(Boolean); i++) await new Promise(z => setTimeout(z, 100));
    const o = { best: win.includes('r-' + rank[top]), high: top >= 3, cards: document.querySelectorAll('.tpbx-pack.open').length }; tpBoxStageClose(); closeShop(false); return o;
  });
  assert.deepEqual(r, { best: true, high: true, cards: 5 });
});

test('the ring of a ball lies on the line of the ball, in the shop and in flight', async () => {
  const r = await g.run(() => {
    const Y = o => new THREE.Vector3(0, 1, 0).applyQuaternion(o.quaternion), out = { shop: 1, flight: 1, axis: 1, seen: 0 };
    openShop(); CS.cat = 'mbox'; csRender(); mbTry(mbOf('b:bx-blackhole')); for (let i = 0; i < 30; i++) { PV.spin = i; pvFrame(performance.now() + i * 16); out.shop = Math.min(out.shop, Y(PV.ball).dot(Y(PV.ballFx.root))); } csPreview(null); closeShop(false);
    W.ballOwn = ['bx-blackhole']; GEAR[0].ball = 'bx-blackhole'; __begin({ mode: 'cpu', lv: 1 }); GEAR[1].ball = 'bx-blackhole'; setupServe(); let n = 0, was = null; for (let i = 0; i < 60 * 40 && out.seen < 200; i++) { __play(1 / 60); if (G.phase !== 'flight' || !G.spinAxis || ballSkin !== 'bx-blackhole') { n = 0; continue; } if (was !== G.path) { was = G.path; n = 0; } if (++n < 20) continue; out.seen++; out.flight = Math.min(out.flight, Y(ball).dot(Y(BFX.rig.root))); if ((G.spinRate || 0) > .1) out.axis = Math.min(out.axis, Math.abs(Y(ball).dot(G.spinAxis.clone().normalize()))); }
    return out;
  });
  assert.ok(r.seen > 50 && r.shop > .9999 && r.flight > .9999 && r.axis > .98, JSON.stringify(r));
});

test('a trail stays short, and is gone once the other player has hit the ball', async () => {
  const r = await g.run(() => {
    const out = {}; let t = now() + 5;
    for (const id of ['v-fire-blue', 'v-bolt-black', 'r-comet']) {
      if (TFX_M) TFX_M.clear(); G.trailPts.length = 0; const fly = (style, n) => { for (let i = 0; i < n; i++) { t += 1 / 60; const p = new THREE.Vector3(0, 1, t * 5 % 100); ball.position.copy(p); G.trailPts.push(p); trailFx(style, 0xff6a3d, t, true); } };
      fly(id, 60); const H = TFX_M.H, shown = TFX_M.rib.visible, long = H[H.length - 1].t - H[0].t; fly('basic', 40);
      out[id] = [shown, long < .27, TFX_M.rib.visible, TFX_M.live];
    }
    G.trailPts.length = 0; __begin({ mode: 'cpu', lv: 1 }); let most = 0, seen = 0; for (let i = 0; i < 60 * 40 && seen < 60; i++) { __play(1 / 60); const q = G.trailPts; if (G.phase === 'flight' && q.length > 3 && q[1].at) seen++, most = Math.max(most, q[q.length - 1].at - q[1].at); } out.plain = most > .1 && most <= .24 ? 'short' : [most, seen]; return out;
  });
  assert.deepEqual(r, { 'v-fire-blue': [true, true, false, 0], 'v-bolt-black': [true, true, false, 0], 'r-comet': [true, true, false, 0], plain: 'short' });
});

test('one tab: open, exchange and wear; the reel shows what was already saved', async () => {
  const r = await g.run(async () => {
    W.bal = 5000; W.limOwn = []; W.ballOwn = []; W.tp = {}; W.tpSeen = []; W.scrap = 1500; W.bxPity = { m: 0 }; W.ballBox = 0; W.tpBox = { e: 0, g: 0 }; GEAR[0].ball = 'orange'; openShop(); const q = x => document.querySelector(x), sfx = tpBoxSfx, heard = []; tpBoxSfx = k => heard.push(k);
    const tabs = CS_CATS.map(c => c[0]); q('[data-cat=box]').click(); const views = [...document.querySelectorAll('.bxshelf [data-boxview]')].map(b => b.dataset.boxview);
    __luck(.0001, () => q('[data-boxopen][data-n="1"]').click()); const saved = JSON.parse(localStorage.getItem('tt3d-ping')).ballOwn; await new Promise(z => setTimeout(z, 1500)); const win = q('.tpbx-rcard.win .tpbx-rnm')?.textContent; q('#tpbxSkip').click(); q('[data-bx^="wear:"]').click(); const worn = CS.orig.ball; q('[data-bx=close]').click();
    q('.bxshelf [data-boxview=swap]').click(); const all = document.querySelectorAll('[data-mb]').length; q('[data-mbf=trail]').click(); const trails = document.querySelectorAll('[data-mb]').length; q('[data-mb="trail:v-fire-aurora"]').click(); const dear = q('[data-mbswap]').disabled; q('[data-mb="trail:v-fire-black"]').click(); q('[data-mbswap]').click(); q('[data-m^="mbswap:"]').click();
    const got = [W.limOwn.slice(), W.scrap]; tpBoxStageClose(); CS.cat = 'hfx'; csRender(); const colors = document.querySelectorAll('[data-mb]').length; tpBoxSfx = sfx; closeShop(false);
    return { gone: ['lim', 'ball', 'tape'].some(k => tabs.includes(k)), views, saved, win, worn, all: all === mbPool().length, trails, dear, got, colors, ticks: heard.includes('tick') };
  });
  assert.deepEqual(r, { gone: false, views: ['mbox', 'swap'], saved: ['lx-nova'], win: '???', worn: 'lx-nova', all: true, trails: 10, dear: true, got: [['trail:v-fire-black'], 100], colors: 10, ticks: true }); assert.deepEqual(g.errors, []);
});
