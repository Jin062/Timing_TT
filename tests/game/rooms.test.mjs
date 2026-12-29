// Friendly rooms and the ranked search, played by several browser windows with the real supabase-js library against a stand-in
// Realtime server (supa.mjs) and supabase/rooms.sql on a real PostgreSQL (db.mjs).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';
import { relay } from './supa.mjs';
import { startDb } from './db.mjs';

const wait = ms => new Promise(r => setTimeout(r, ms));
let app, db; before(async () => { [app, db] = await Promise.all([start(), startDb()]); }); after(async () => { await app.close(); await db?.close(); });
async function player(R, name, { context, url } = {}) {
  if (!context) { context = await app.browser.newContext({ viewport: { width: 640, height: 360 }, locale: 'ko-KR' }); await R.attach(context); }
  const q = await open(url ? { ...app, url } : app, { context, before: () => { window.RTCPeerConnection = undefined; } });
  await q.run(n => { renderer.render = () => {}; PROF.name = n; }, name);
  q.until = async (f, ...a) => { for (let i = 0; i < 150; i++) { const v = await q.run(f, ...a); if (v) return v; await wait(100); } assert.fail('timed out: ' + f + ' ' + await q.run(() => JSON.stringify([ROOMS.ok, ROOMS.view, $('onStatus').textContent, G.mode, G.phase]))); };
  q.close = () => context.close(); await q.until(() => !!ACC.sb); return q;
}
const friend = q => q.run(() => showScreen('friend')), sees = (q, name) => q.until(n => [...document.querySelectorAll('.frrow b')].some(b => b.textContent.startsWith(n)), name);
const sign = (q, id, r) => q.run((id, r) => { RK.ok = true; RK.uid = id; ACC.user = { id, user_metadata: {} }; Object.assign(ME, { uid: id, rating: r, wins: 5, losses: 4, games: 9, loaded: true }); AIRK.placed = true; showScreen('ranked'); renderMe(); }, id, r);
const NO_DB = 'PostgreSQL is not installed here';

test('a password room: seen in the list, closed to a wrong password, played with the right one, and found again after a reload', async t => {
  if (!db) return t.skip(NO_DB);
  const R = relay((n, a) => db.rpc(n, a)); let [A, B] = await Promise.all([player(R, 'Host One'), player(R, 'Guest')]);
  await friend(A); await A.page.click('#onCreate'); await A.page.click('#frLock'); await A.page.click('#frOpen'); assert.equal(await A.run(() => !!NET.sub), false);   // a password was asked for but not typed
  await A.page.fill('#frPass', 'spin 9'); await A.page.click('#onOpts [data-o="tg"] [data-v="7"]'); await A.page.click('#frOpen'); await A.until(() => ROOMS.view === 'room' && NET.sub);
  await friend(B); await sees(B, 'Host One'); const [code, chan] = await A.run(() => [NET.code, NET.chan]); assert.notEqual(chan, code);
  assert.equal((await B.run(() => JSON.stringify(ROOMS.list) + $('frRooms').innerHTML)).includes(code), false);
  await B.page.click('.frrow'); await B.page.waitForSelector('#frPwIn', { state: 'visible' }); await B.page.fill('#frPwIn', 'nope'); await B.page.press('#frPwIn', 'Enter');
  await B.until(() => $('frPwMsg').classList.contains('bad')); assert.equal(await B.run(() => !!NET.sub), false);
  await B.page.fill('#frPwIn', 'spin 9'); await B.page.press('#frPwIn', 'Enter'); await A.until(() => NET.opp && !$('start').disabled); await B.until(() => NET.opp && NET.opts.tg === 7);
  await A.page.click('#start'); for (const q of [A, B]) await q.until(() => G.mode === 'online' && G.target === 7 && G.phase === 'serveWait');
  await A.run(() => { G.score = [3, 2]; G.pts = [3, 2]; }); await B.run(() => { G.score = [2, 3]; G.pts = [2, 3]; liveSave(); }); const ctx = B.page.context(); await B.page.close();
  B = await player(R, 'Guest', { context: ctx }); await B.until(() => G.mode === 'online' && !HOLD.on && G.score[0] === 2 && G.score[1] === 3); await A.until(() => !HOLD.on && G.phase !== 'pause');
  assert.deepEqual([...A.errors, ...B.errors], []); await Promise.all([A.close(), B.close()]);
});

test('an open room: a third player is turned away, a removed one stays out, and leaving closes the room', async t => {
  if (!db) return t.skip(NO_DB);
  const R = relay((n, a) => db.rpc(n, a)), [A, B, C] = await Promise.all([player(R, 'Open Host'), player(R, 'Second'), player(R, 'Third')]);
  await friend(A); await A.page.click('#onCreate'); await A.page.click('#frOpen'); await A.until(() => NET.sub); const code = await A.run(() => NET.code);
  await friend(B); await B.page.fill('#onCode', code); await B.page.click('#onJoin'); await A.until(() => NET.opp);
  await friend(C); await C.page.fill('#onCode', code); await C.page.click('#onJoin'); await C.until(() => $('onStatus').textContent.includes('두 사람')); assert.equal(await C.run(() => !!NET.sub), false);
  await C.run(c => netJoin(c, false), code); await C.until(() => !NET.sub && $('onStatus').textContent.includes('두 사람')); assert.equal(await A.run(() => NET.opp.presence.nm), 'Second');   // past the server too
  await A.page.click('#frKick'); await B.until(() => !NET.sub && ROOMS.view === 'list'); await A.until(() => !NET.opp);
  await B.page.click('#onJoin'); await B.until(() => $('onStatus').textContent.includes('다시 들어갈 수 없')); 
  await A.page.click('#frLeave'); await A.until(() => !NET.sub); await C.run(() => roomPoll()); await C.until(() => ROOMS.ok && !$('frRooms').textContent.includes('Open Host'));
  assert.deepEqual([...A.errors, ...B.errors, ...C.errors], []); await Promise.all([A.close(), B.close(), C.close()]);
});

test('before the server is set up, codes work as before and nothing offers a list or a password', async () => {
  const R = relay(() => undefined), [A, B] = await Promise.all([player(R, 'A'), player(R, 'B')]);
  await friend(A); await A.until(() => ROOMS.ok === false && $('frRooms').textContent.includes('준비 중')); await A.page.click('#onCreate');
  assert.equal(await A.page.isVisible('#frLock'), false); await A.page.click('#frOpen'); await A.until(() => NET.sub); const [code, chan] = await A.run(() => [NET.code, NET.chan]); assert.equal(chan, code);
  await friend(B); await B.page.fill('#onCode', code.toUpperCase()); await B.page.click('#onJoin'); await A.until(() => NET.opp); await A.page.click('#start'); await B.until(() => G.mode === 'online');
  assert.deepEqual([...A.errors, ...B.errors], []); await Promise.all([A.close(), B.close()]);
});

test('the ranked search: found and started on both sides; if the opponent vanishes before the start, the search goes on', async () => {
  const R = relay(() => undefined), [A, B, C] = await Promise.all([player(R, 'Ace'), player(R, 'Gone'), player(R, 'Real')]);
  await sign(A, 'u1', 1100); await sign(B, 'u2', 1120); await sign(C, 'u3', 1150);
  await A.page.click('#mmBtn'); assert.equal(await A.page.isVisible('#mmFx'), true); await A.page.keyboard.press('Escape'); await A.until(() => !MX.on && !MM.queued); await A.page.click('#mmBtn');
  await B.page.click('#mmBtn'); await A.until(() => MX.ph === 'found' && NET.opp && $('mxOp').textContent.includes('Gone')); await B.close();
  await A.until(() => MX.on && MX.ph === 'seek' && MM.queued && !NET.sub);
  await C.page.click('#mmBtn'); for (const q of [A, C]) await q.until(() => G.mode === 'online' && NET.ranked && !MX.on && $('mmFx').hidden);
  assert.deepEqual([...A.errors, ...C.errors], []); await Promise.all([A.close(), C.close()]);
});
