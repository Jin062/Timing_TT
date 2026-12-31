// The Mystery Box: one box for balls, tapes, trail and hit colours; a repeat turns into shards, and shards buy a chosen item.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { open, start } from './harness.mjs';

let app, g;
before(async () => { app = await start(); g = await open(app); await g.run(() => { walInit(); renderer.render = () => {}; /* no picture is looked at here, and drawing is slow without a graphics card */ mbClock = () => MB_T0 + 5 * MB_SPAN + 1000; /* the two weeks of 초신성 */ wsOp = (...a) => { (window.__ops = window.__ops || []).push(a); }; window.__luck = (v, f) => { const r = Math.random; Math.random = () => v; try { return f(); } finally { Math.random = r; } }; }); });
after(async () => { await app?.close(); });

test('a box is paid once and saved before it is shown; a repeat gives shards; too little ping opens nothing', async () => {
  const r = await g.run(() => {
    const clear = () => { W.ballOwn = []; W.limOwn = []; W.tp = {}; W.tpSeen = []; W.scrap = 0; W.bxPity = { m: 0 }; }, saved = () => JSON.parse(localStorage.getItem('tt3d-ping'));
    clear(); W.bal = 2000; W.ballBox = 0; W.tpBox = { e: 0, g: 0 }; window.__ops = [];
    const a = __luck(.0001, () => mbRoll(1)), one = { bal: saved().bal, rar: a.picks[0].rar, own: saved().ballOwn, scrap: saved().scrap };
    mbPool().filter(x => x.rar === 'sec' && !mbOwned(x)).forEach(mbAdd); const b = __luck(.0001, () => mbRoll(1)); const two = { scrap: saved().scrap, got: b.picks[0].scrap, own: saved().ballOwn.length };
    mbRoll(5); const five = W.bal; W.bal = 279; return { one, two, five, poor: mbRoll(1), ops: __ops.map(o => [o[0], o[1].p_reason, o[1].p_amt]) };
  });
  assert.deepEqual(r, { one: { bal: 1720, rar: 'sec', own: ['lx-nova'], scrap: 0 }, two: { scrap: 2000, got: 2000, own: 3 }, five: 190, poor: null, ops: [['spend', 'tpbox:m x1', 280], ['spend', 'tpbox:m x1', 280], ['spend', 'tpbox:m x5', 1250]] });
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

test('tapes seldom take the place of a better prize: no single tape is legendary, and few epics are tapes', async () => {
  const r = await g.run(() => {
    W.ballOwn = []; W.limOwn = []; W.tp = {}; W.tpSeen = []; const share = rar => { let n = 0; for (let i = 0; i < 6000; i++) if ('egs'.includes(mbDraw(rar).t)) n++; return n / 6000; };
    return { single: mbPool().filter(x => x.rar === 'leg' && (x.t === 'e' || x.t === 'g')).length, epic: share('epic'), leg: share('leg') };
  });
  assert.equal(r.single, 0); assert.ok(r.epic > .11 && r.epic < .19, String(r.epic)); assert.ok(r.leg > .03 && r.leg < .085, String(r.leg));
});

test('the box in the shop turns by hand, and the opening starts from the side it was left on', async () => {
  await g.run(() => { W.bal = 5000; W.ballBox = 0; W.tpBox = { e: 0, g: 0 }; openShop(); CS.cat = 'mbox'; csRender(); });
  const p = g.page; await p.waitForSelector('.mb3'); await p.locator('.mb3').scrollIntoViewIfNeeded(); const b = await p.locator('.mb3').boundingBox(), at = () => g.run(() => MB3.get().yaw), y0 = await at(), y = b.y + b.height / 2;
  await p.mouse.move(b.x + b.width * .3, y); await p.mouse.down(); await p.mouse.move(b.x + b.width * .7, y, { steps: 4 }); const y1 = await at(); await p.mouse.up();
  const r = await g.run(() => { tpBoxOpenUI(1); const im = ['body', 'lid'].map(k => document.querySelector('.tpbx-' + k).src.slice(0, 11)); tpBoxStageClose(); CS.cat = 'rec'; csRender(); const off = MB3.get().on; closeShop(false); return { im, off }; });
  assert.ok(y1 - y0 > .6, `${y0} ${y1}`); assert.deepEqual(r, { im: ['data:image/', 'data:image/'], off: false });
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

test('a secret stays ??? in the shop and in the reel until it is won', async () => {
  const r = await g.run(async () => {
    W.bal = 5000; mbClock = () => MB_T0 + 4 * MB_SPAN; W.ballOwn = []; W.limOwn = []; W.scrap = 9000; W.bxPity = { m: 0 }; W.ballBox = 0; W.tpBox = { e: 0, g: 0 }; GEAR[0].ball = 'orange'; openShop(); const names = mbPool().filter(x => x.rar === 'sec' && !mbIsUp(x)).map(mbName), shown = () => names.filter(n => document.getElementById('csList').textContent.includes(n) || document.getElementById('csDetail').textContent.includes(n));
    const out = {}; for (const c of ['rec', 'mbox', 'swap', 'trail', 'hfx']) { CS.cat = c; csRender(); const e = document.querySelector('[data-mb="b:lx-nova"]'); if (e) e.click(); out[c] = shown().length; } const worn = GEAR[0].ball; CS.cat = 'mbox';
    __luck(.0001, () => tpBoxOpenUI(1)); await new Promise(z => setTimeout(z, 1500)); const reel = document.querySelector('.tpbx-rcard.win .tpbx-rnm').textContent; tpBoxStageClose(); CS.cat = 'swap'; csRender(); const after = shown(); closeShop(false); mbClock = () => MB_T0 + 5 * MB_SPAN + 1000; return { out, worn, reel, after };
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

test('one tab: open, exchange and wear; the reel shows what was already saved', async () => {
  const r = await g.run(async () => {
    W.bal = 5000; W.limOwn = []; W.ballOwn = []; W.tp = {}; W.tpSeen = []; W.scrap = 1500; W.bxPity = { m: 0 }; W.ballBox = 0; W.tpBox = { e: 0, g: 0 }; GEAR[0].ball = 'orange'; openShop(); const q = x => document.querySelector(x), sfx = tpBoxSfx, heard = []; tpBoxSfx = k => heard.push(k);
    const tabs = CS_CATS.map(c => c[0]); CS.bk = undefined; CS.box = 'mbox'; q('[data-cat=box]').click(); const views = [...document.querySelectorAll('.bxshelf [data-boxview]')].map(b => b.dataset.boxview);
    __luck(.0001, () => q('[data-boxopen][data-n="1"]').click()); const saved = JSON.parse(localStorage.getItem('tt3d-ping')).ballOwn; await new Promise(z => setTimeout(z, 1500)); const win = q('.tpbx-rcard.win .tpbx-rnm')?.textContent; q('#tpbxSkip').click(); q('[data-bx^="wear:"]').click(); const worn = CS.orig.ball; q('[data-bx=close]').click();
    q('.bxshelf [data-boxview=swap]').click(); const all = document.querySelectorAll('[data-mb]').length; q('[data-mbf=trail]').click(); const trails = document.querySelectorAll('[data-mb]').length; q('[data-mb="trail:v-fire-aurora"]').click(); const dear = q('[data-mbswap]').disabled; q('[data-mb="trail:v-fire-black"]').click(); q('[data-mbswap]').click(); q('[data-m^="mbswap:"]').click();
    const got = [W.limOwn.slice(), W.scrap]; tpBoxStageClose(); CS.cat = 'hfx'; csRender(); const colors = document.querySelectorAll('[data-mb]').length; tpBoxSfx = sfx; closeShop(false);
    return { gone: ['lim', 'ball', 'tape'].some(k => tabs.includes(k)), views, saved, win, worn, all: all === mbPool().length, trails, dear, got, colors, ticks: heard.includes('tick') };
  });
  assert.deepEqual(r, { gone: false, views: ['up', 'mbox', 'swap'], saved: ['lx-nova'], win: '???', worn: 'lx-nova', all: true, trails: 11, dear: true, got: [['trail:v-fire-black'], 800], colors: 0, ticks: true }); assert.deepEqual(g.errors, []);
});

test('the raised box: only its own secret, at 1%, the missing one first, and for certain at the 120th', async () => {
  const r = await g.run(() => {
    const save = walSave; walSave = () => {}; W.ballBox = 0; W.tpBox = { e: 0, g: 0 }; const themes = []; for (let i = 0; i < 7; i++) { mbClock = () => MB_T0 + i * MB_SPAN; themes.push(mbUp().id); } mbClock = () => MB_T0 + MB_SPAN - 1; const last = mbUp(), odd = [];
    try {
      const U = mbUp().keys; let sec = 0, gap = 0, max = 0; const n = 30000; W.bxPity = { m: 0 }; for (let i = 0; i < n; i++) { W.bal = 9999; W.ballOwn = []; W.limOwn = []; gap++; const p = mbRoll(1, 'up').picks[0]; if (p.rar === 'sec') { sec++; max = Math.max(max, gap); gap = 0; if (!U.includes(mbKey(p.it))) odd.push(mbKey(p.it)); } }
      W.ballOwn = []; W.limOwn = []; W.bal = 1e6; const pair = []; W.bxPity = { m: 0, f: 119 }; pair.push(mbKey(mbRoll(1, 'up').picks[0].it)); const zero = W.bxPity.f; W.bxPity.f = 119; pair.push(mbKey(mbRoll(1, 'up').picks[0].it)); W.bxPity.f = 119; const s0 = W.scrap, third = (mbRoll(1, 'up'), W.scrap - s0);
      W.bxPity = { m: 0, f: 57 }; __luck(.99, () => mbRoll(1)); const std = W.bxPity.f; mbClock = () => MB_T0 + MB_SPAN; const kept = mbUpCount();
      return { themes, end: new Date(last.end).toISOString(), odd, rate: sec / n, max, pair: pair.sort(), want: [...U].sort(), zero, third, std, kept, sum: MBOX_ODDS_UP.reduce((a, x) => a + x[1], 0), op: __ops.at(-2)[1].p_reason, merge: walMerge({ ts: 2, bxPity: { m: 3, f: 5 } }, { ts: 1, bxPity: { m: 1, f: 60 } }, {}).bxPity };
    } finally { walSave = save; mbClock = () => MB_T0 + 5 * MB_SPAN + 1000; }
  });
  assert.deepEqual(r.themes, ['pearl', 'firea', 'prism', 'bolta', 'glitch', 'nova', 'pearl']); assert.equal(r.end, '2027-01-10T15:00:00.000Z'); assert.deepEqual(r.odd, []);
  assert.ok(Math.abs(r.sum - 1) < 1e-9); assert.ok(r.rate > .0125 && r.rate < .0165, String(r.rate)); /* 1% a box, and the certain one lifts it to 1.43% */ assert.equal(r.max, 120); assert.deepEqual(r.pair, r.want); assert.deepEqual([r.zero, r.third, r.std, r.kept], [0, 2000, 57, 57]); assert.equal(r.op, 'tpbox:up x1'); assert.deepEqual(r.merge, { m: 3, f: 60 });
});

test('the scoring effect of a uniform is shown standing straight: only the free arm goes up, and no racket', async () => {
  const r = await g.run(async () => {
    W.bal = 9e4; openShop(); const it = ACC_LIST.find(a => a.key === 'kit' && a.kit && a.kit.rar === 'myth'); GEAR[0].kit = it.id; gearTab = 'acc'; PV.sw = null; pvRefresh(); const a = PV.ath; a.attn = true; const t0 = performance.now() / 1000; for (let i = 0; i < 60; i++) a.update(t0 + i / 60, 1 / 60);
    const leg = () => [a.pos.y, a.m.torso.position.y], hand = () => a.joints.elL.position.y, l0 = leg(), h0 = hand(); a.react = null; a.pump = t0 + 1; for (let i = 60; i < 95; i++) a.update(t0 + i / 60, 1 / 60); const l1 = leg(), h1 = hand(), react = a.react; for (let i = 95; i < 240; i++) a.update(t0 + i / 60, 1 / 60); const end = a.pump; closeShop(false);
    return { drop: Math.max(...l0.map((v, i) => Math.abs(v - l1[i]))), up: h1 - h0, react, end };
  });
  assert.ok(r.drop < .02, String(r.drop)); assert.ok(r.up > .1, String(r.up)); assert.deepEqual([r.react, r.end], [null, null]);
});

test('a ball marks the table and a tape marks the swing: more the rarer it is, nothing on plain gear, all gone on the menu', async () => {
  const r = await g.run(() => {
    const seen = (b, e) => { SIG.clear(); const B = sigBall(b), E = sigTape(e), t = CLOCK, p = { x: 0, y: TH, z: .5 }; SIG.bounce(p, B, t, false); SIG.shot(new THREE.Vector3(0, 1, 1), { x: 0, y: 0, z: -1 }, E, t);
      SIG.step(t + .05, .016, camera); return [SIG.marks.filter(m => m.m.visible).length, SIG.drakes.filter(d => d.m.visible).length, SIG.C.some(c => c.l > 0), SIG.S.some(s => s.l > 0)]; };
    const out = { plain: seen('orange', 'none'), pearl: seen('lx-pearl', 'lx-pearl'), prism: seen('lx-prism', 'lx-prism'), leg: seen('bx-blackhole', 'lx-koi') };
    const secs = BALLS.filter(b => b.rar === 'sec').map(b => !!(sigBall(b.id) || {}).sec), pale = BALLS.filter(b => b.rar === 'leg').every(b => sigBall(b.id)); SIG.win({ x: 0, y: TH, z: 0 }, 'pearl', CLOCK); SIG.clear();
    return { ...out, secs, pale, left: [...SIG.marks, ...SIG.drakes, ...SIG.arcs].filter(x => x.m.visible).length + SIG.C.concat(SIG.S).filter(o => o.l > 0).length };
  });
  assert.deepEqual(r.plain, [0, 0, false, false]); assert.deepEqual(r.leg, [1, 0, false, false]); assert.equal(r.pearl[0], 1); assert.equal(r.pearl[1], 1); assert.ok(r.prism[2] && r.prism[3]);
  assert.ok(r.secs.length >= 3 && r.secs.every(Boolean)); assert.ok(r.pale); assert.equal(r.left, 0);
});
