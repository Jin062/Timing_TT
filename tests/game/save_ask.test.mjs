// Guests are asked to sign in back on the menu after the first win, and when a good box is closed, and signing in keeps what they had.
// The account server is a stand-in: one table kept in the test, with Google sign-in as a page reload.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './harness.mjs';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const wait = ms => new Promise(r => setTimeout(r, ms));
let app; before(async () => { app = await start(); }); after(() => app.close());

const LIB = `(() => { const me = () => localStorage.getItem('fake-user'), sess = () => me() ? { user: { id: me(), email: 'a@b.c', user_metadata: {} } } : null; let cb = () => {};
  window.supabase = { createClient: () => ({
    auth: { onAuthStateChange(f) { cb = f; }, getSession: async () => ({ data: { session: sess() } }), signOut: async () => { localStorage.removeItem('fake-user'); cb('SIGNED_OUT', null); return {}; },
      signInWithOAuth: async () => { localStorage.setItem('fake-user', 'u1'); setTimeout(() => location.reload(), 50); return {}; } },
    rpc: async () => ({ error: { code: 'PGRST202', message: 'none' } }),
    from: t => ({ select: () => ({ eq: () => ({ maybeSingle: async () => t === 'tt_saves' ? await window.__dbGet() : { data: null } }), limit: async () => ({ error: { message: 'none' } }) }),
      upsert: async row => { await window.__dbPut(row.save); return {}; } }) }) }; })();`;

async function visit({ ua, width = 390, height = 664, save = null } = {}) {
  const db = { save, fail: false, delay: 0, writes: 0 };
  const context = await app.browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, locale: 'ko-KR', userAgent: ua });
  await context.route('**/vendor/supabase*', r => r.fulfill({ contentType: 'text/javascript', body: LIB }));
  await context.route('**/auth/v1/settings', r => r.fulfill({ json: { external: { google: true } }, headers: { 'access-control-allow-origin': '*' } }));
  await context.route('**/rest/v1/**', r => { db.writes++; return r.fulfill({ json: {}, headers: { 'access-control-allow-origin': '*' } }); });
  await context.exposeFunction('__dbGet', async () => { await wait(db.delay); return db.fail ? { error: { message: 'offline' } } : { data: db.save ? { save: db.save } : null }; });
  await context.exposeFunction('__dbPut', s => { db.writes++; db.save = s; });
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { for (const k of ['tut', 'gtour', 'mtour']) localStorage.setItem('tt3d-' + k, 'done'); localStorage.setItem('tt3d-welcome', 'never'); });
  const ready = async () => {
    await page.waitForFunction(() => document.getElementById('boot')?.classList.contains('ready') && window.__ev?.('ACC.google===true'), null, { timeout: 60000 });
    await page.touchscreen.tap(width / 2, height / 2); await page.evaluate(() => { __ev("SET.quality='low';SET.sound=false;applySettings()"); });
  };
  await page.goto(app.url, { waitUntil: 'domcontentloaded' }); await ready();
  const run = (fn, ...args) => page.evaluate(([f, a]) => window.__ev('(' + f + ')')(...a), [fn.toString(), args]);
  // a finished match and back to the main menu; a box with this item opened and closed
  const finish = async (won, mode = 'cpu') => { await run((won, mode) => { pick = { mode, lv: 0 }; startGame(); G.story = null; G.score = won ? [11, 4] : [4, 11]; G.winner = won ? 0 : 1; G.phase = 'over'; showOver(); }, won, mode); assert.equal(await page.isVisible('#saveAsk'), false); await run(() => goHome('main')); await wait(3000);
    assert.equal(await page.isVisible('#saveAsk') && await page.isVisible('#achFx,#loginFx'), false);   // the day's reward and a new achievement come first
    await run(() => { window.__tidy ||= setInterval(() => { for (const k of ['achFx', 'loginFx']) if ($(k)) $(k).hidden = true; }, 200); }); await wait(2500); };
  const box = (rar, dup = false) => run((rar, dup) => { const L = mbPool().filter(x => x.rar === rar), it = L.find(x => mbOwned(x) === dup) || L[0]; if (dup && !mbOwned(it)) { mbAdd(it); walSave(); } W.bal = 9999;
    const odds = Math.random, draw = mbDraw; mbDraw = () => it; const O = MBOX_ODDS.slice(); MBOX_ODDS.length = 0; MBOX_ODDS.push([rar, 1]); const res = mbRoll(1); mbDraw = draw; MBOX_ODDS.length = 0; MBOX_ODDS.push(...O);
    if (res.picks[0].rar !== rar) throw new Error(res.picks[0].rar); tpBoxStageOpen(); TPBX.res = res; tpBoxShowResult(res); if (!$('saveAsk').hidden) throw new Error('over the reveal'); tpBoxStageClose(); return mbKey(it); }, rar, dup);
  const shown = () => page.waitForSelector('#saveAsk', { state: 'visible', timeout: 20000 });
  const no = () => page.tap('#saNo');
  return { page, run, finish, box, no, shown, db, errors, ready, context, ask: () => page.isVisible('#saveAsk') };
}

test('the first win on an iPhone brings one offer, back on the menu, that names the 7 days', async () => {
  const g = await visit({ ua: IPHONE });
  await g.finish(false); assert.equal(await g.ask(), false);
  await g.finish(true); await g.shown();
  assert.match(await g.page.locator('#saveAsk').innerText(), /첫 승리[\s\S]*7일/);
  await g.no(); assert.equal(await g.ask(), false);
  await g.finish(true); assert.equal(await g.ask(), false);
  assert.deepEqual(g.errors, []); await g.context.close();
});

test('other browsers are not told about 7 days, and chat apps, where Google refuses, are not asked', async () => {
  const g = await visit(); await g.finish(true); await g.shown();
  const t = await g.page.locator('#saveAsk').innerText(); assert.match(t, /이 브라우저에만/); assert.doesNotMatch(t, /7일/); await g.context.close();
  const k = await visit({ ua: IPHONE + ' KAKAOTALK 11.0' }); await k.finish(true); assert.equal(await k.ask(), false); await k.context.close();
});

test('a good box brings the offer when it is closed, a common item or a repeat does not, and it stops after four', async () => {
  const g = await visit({ ua: IPHONE });
  await g.box('common'); assert.equal(await g.ask(), false);
  await g.box('epic', true); assert.equal(await g.ask(), false);
  await g.box('epic'); await g.shown(); await g.no();
  await g.box('epic'); assert.equal(await g.ask(), false);
  for (let i = 0; i < 3; i++) { await g.box('leg'); await g.shown(); await g.no(); }
  await g.box('leg'); assert.equal(await g.ask(), false);
  assert.deepEqual(g.errors, []); await g.context.close();
});

test('signing in from the offer puts the record in the account and says so; a wiped browser gets it back', async () => {
  const g = await visit({ ua: IPHONE }); const key = await g.box('leg');
  await Promise.all([g.page.waitForEvent('framenavigated'), g.page.tap('#saIn')]); await g.ready();
  await g.page.waitForFunction(() => document.querySelector('.toast2')?.textContent.includes('계정에 저장'), null, { timeout: 15000 });
  assert.ok(g.db.save['tt3d-ping'].includes(key.split(':')[1])); await g.finish(true); assert.equal(await g.ask(), false);
  const h = await visit({ ua: IPHONE, save: g.db.save }); await login(h);
  assert.equal(await h.run(k => mbOwned(mbOf(k)), key), true);
  assert.deepEqual([...g.errors, ...h.errors], []); await g.context.close(); await h.context.close();
});

const wallet = (o = {}) => ({ 'tt3d-ping': JSON.stringify({ bal: 5000, own: [], ballOwn: ['world'], limOwn: [], tp: {}, scrap: 70, ts: 1000, ...o }) });
const login = async g => { await Promise.all([g.page.waitForEvent('framenavigated'), g.run(() => { accSignIn(); })]);
  // a sign-in that brings a save back loads the page once more: wait for the page after that, however slow the machine is
  await g.page.waitForFunction(() => window.__ev?.("!!ACC.user&&(ACC.read===ACC.user.id||!!ACC.err)&&sessionStorage.getItem('tt3d-acc-push')!=='1'"), null, { timeout: 60000 }); await g.ready(); await wait(1000); };

test('a guest with a new item signs in to an account with a save: the item joins it, Ping stays the account\'s', async () => {
  const g = await visit({ save: wallet() }); const key = await g.box('sec'); await login(g);
  const r = await g.run(k => ({ bal: W.bal, world: W.ballOwn.includes('world'), won: mbOwned(mbOf(k)) }), key);
  assert.deepEqual(r, { bal: 5000, world: true, won: true }); await g.context.close();
});

test('signing out and in again keeps the account\'s items', async () => {
  const g = await visit({ save: wallet() }); await login(g);
  assert.equal(await g.run(() => W.ballOwn.includes('world')), true);
  await Promise.all([g.page.waitForEvent('framenavigated'), g.run(() => { document.getElementById('accBtn').click(); })]); await g.ready();
  assert.equal(await g.run(() => W.ballOwn.includes('world')), false);
  await g.run(() => { W.bal += 5; walSave(); }); await login(g);
  assert.deepEqual(await g.run(() => [W.bal, W.ballOwn.includes('world')]), [5000, true]); await g.context.close();
});

test('an account\'s save that could not be read is never written over', async () => {
  const g = await visit({ save: wallet() }); g.db.fail = true; await login(g); const n = g.db.writes;
  await g.run(() => { W.bal = 1; walSave(); }); await wait(3500);
  await g.run(() => { W.bal = 2; walSave(); accPushLeave(); }); await wait(500);
  assert.equal(g.db.writes, n); assert.ok(g.db.save['tt3d-ping'].includes('world'));
  g.db.fail = false; await wait(200); await g.run(() => { W.bal = 3; walSave(); });
  await g.page.waitForEvent('framenavigated', { timeout: 8000 }).catch(() => {}); await wait(2500); await g.ready();
  assert.equal(await g.run(() => W.ballOwn.includes('world')), true); await g.context.close();
});
