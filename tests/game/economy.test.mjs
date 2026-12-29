// What play pays and what the shop charges: the day's limits hold, a lost match earns little, and the server knows every price and reward.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { start, open } from './harness.mjs';

const read = f => readFile(new URL('../../' + f, import.meta.url), 'utf8');
let app, g, prices; before(async () => {
  app = await start(); g = await open(app);
  prices = Object.fromEntries([...(await read('supabase/wallet_prices.sql')).matchAll(/^\s*\('([^']+)','\w+',(\d+),/gm)].map(m => [m[1], +m[2]]));
  await g.run(() => {
    renderer.render = () => {}; window.__stop = true;
    window.__pay = (won, o = {}) => { Object.assign(G, { mode: 'cpu', lv: 3, story: null, tour: null, scen: null, tower: null, tut: false, target: 11, winner: won ? 0 : 1, mt: { courseHits: 40 } }, o); return pingAward(); };
    window.__fresh = () => { walInit(); DAYP.day = ''; W.day = ''; W.bal = 0; SET.spin = true; };
  });
}); after(() => app.close());

test('a lost match pays little, a short one half, and the day has a limit', async () => {
  const r = await g.run(() => {
    __fresh(); const lose = __pay(false).a, first = __pay(true).a, win = __pay(true).a, short = __pay(true, { target: 5 }).a; let last; for (let i = 0; i < 30; i++) last = __pay(true);
    return { lose, first, win, short, bal: W.bal, last };
  });
  assert.equal(r.lose, 20); assert.equal(r.win, 150); assert.equal(r.first, 250); assert.equal(r.short, 90);
  assert.equal(r.bal, 700); assert.deepEqual(r.last, { a: 0, parts: [['오늘 경기 보상은 다 받았어요', 0]] });
});

test('a first story win still pays after the limit, and only once', async () => {
  const r = await g.run(() => {
    __fresh(); dayTake('match', 1e9); SP.cleared = -1; SP.stars = {}; W.dayWin = false;
    const s = { mode: 'cpu', story: { i: 0, sub: 0 }, hard: false, pts: [7, 6], stat: { perf: [0, 0], maxR: 0 } }, a = __pay(true, s).parts; SP.cleared = 0; return [a, __pay(true, s).parts];
  });
  assert.deepEqual(r[0], [['첫 격파', 50], ['오늘 첫 승리', 100], ['오늘 경기 보상은 다 받았어요', 0]]);
  assert.deepEqual(r[1], [['오늘 경기 보상은 다 받았어요', 0]]);
});

test('a set is bought part by part at prices the server accepts', async () => {
  const r = await g.run(() => {
    const sent = [], ids = SET_ORDER, was = wsOp; walInit(); W.own = W.own.filter(x => !x.startsWith('acc:'));
    ACC.user = { id: 'u' }; WS.uid = 'u'; WS.on = false; WS.q = []; const out = [];
    for (const id of ids) { W.bal = 1e5; const i = setBundleInfo(id); WS.q = []; setBuy(id); out.push({ id, paid: 1e5 - W.bal, price: i.price, full: i.fullPrice, ops: WS.q.filter(q => q.f === 'buy').map(q => [q.a.p_item, q.a.p_price]) }); }
    WS.uid = null; ACC.user = null; WS.q = []; return out;
  });
  for (const s of r) {
    assert.equal(s.ops.length, 5, s.id); assert.equal(s.ops.reduce((n, o) => n + o[1], 0), s.paid, s.id); assert.equal(s.paid, s.price);
    for (const [id, p] of s.ops) assert.ok(prices[id] && p <= prices[id] && p >= Math.round(prices[id] * .7 / 10) * 10, `${id} ${p} of ${prices[id]}`);
  }
});

test("the server's list has every item at the game's price", async () => {
  const list = await g.run(() => ACC_LIST.map(a => [accId(a), a.price || 0]));
  for (const [id, p] of list) assert.equal(prices[id], p, id + ': run node tools/wallet_prices.cjs');
});

test('the server knows every reward the game asks for', async () => {
  const html = await read('public/index.html'), sql = (await read('supabase/wallet.sql')) + (await read('supabase/season.sql')) + (await read('supabase/economy.sql'));
  const known = new Set([...sql.matchAll(/^\s*\('(\w+)',\s*\d+,\s*\d+,\s*\d+\)/gm)].map(m => m[1]));
  const asked = [...html.matchAll(/p_reason:'(\w+)',p_amt/g)].map(m => m[1]).concat([...html.matchAll(/grantWallet\(add\w+, add\w+, add\w+, '(\w+)'/g)].map(m => m[1]), ['win1', 'first', 'pass', 'rank']);
  const spend = new Set(['tpbox', 'tour_retry']); for (const k of new Set(asked)) if (!spend.has(k)) assert.ok(known.has(k), k);
  assert.ok(asked.includes('tower') && asked.includes('scen')); assert.deepEqual(g.errors, []);
});
