// supabase/rooms.sql on a real PostgreSQL started just for this test: the list, the password and who may do what.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startDb } from './game/db.mjs';

let db; before(async () => { db = await startDb(); }); after(() => db?.close());
const skip = () => !db && 'PostgreSQL is not installed here';
const open = (o = {}) => db.rpc('tt_room_open', { p_name: 'Host', ...o });

test('a locked room shows in the list without its code, channel or password, and opens only for the right one', async t => {
  if (skip()) return t.skip(skip());
  const r = await open({ p_pw: 'ping77', p_note: 2, p_bo: 3, p_tg: 7 }); assert.equal(r.ok, true); assert.match(r.code, /^[a-z2-9]{5}$/); assert.match(r.chan, /^x[0-9a-f]{32}$/);
  const list = await db.rpc('tt_room_list'), row = list.find(x => x.id === r.id), text = JSON.stringify(list);
  assert.deepEqual(row, { id: r.id, host: 'Host', note: 2, rating: null, bo: 3, tg: 7, locked: true, busy: false });
  for (const secret of [r.code, r.chan, r.token, 'ping77', '$2a$']) assert.equal(text.includes(secret), false);
  assert.deepEqual(await db.rpc('tt_room_enter', { p_id: r.id }), { ok: false, why: 'pw' });
  assert.deepEqual(await db.rpc('tt_room_enter', { p_code: r.code }), { ok: false, why: 'pw' });
  assert.deepEqual(await db.rpc('tt_room_enter', { p_id: r.id, p_pw: 'ping78' }), { ok: false, why: 'wrong' });
  const e = await db.rpc('tt_room_enter', { p_code: r.code.toUpperCase(), p_pw: 'ping77', p_key: 'a' }); assert.equal(e.ok, true); assert.equal(e.chan, r.chan);
  assert.equal((await db.rpc('tt_room_enter', { p_id: r.id, p_pw: 'ping77', p_key: 'b' })).why, 'full');   // the seat is kept for the first
  assert.equal((await db.rpc('tt_room_enter', { p_id: r.id, p_pw: 'ping77', p_key: 'a' })).ok, true);
});

test('guessing is cut off after a few tries, for that place only', async t => {
  if (skip()) return t.skip(skip());
  const r = await open({ p_pw: '1234' });
  for (let i = 0; i < 6; i++) assert.equal((await db.rpc('tt_room_enter', { p_id: r.id, p_pw: '000' + i }, { ip: '9.9.9.9' })).why, 'wrong');
  assert.equal((await db.rpc('tt_room_enter', { p_id: r.id, p_pw: '1234' }, { ip: '9.9.9.9' })).why, 'slow');
  assert.equal((await db.rpc('tt_room_enter', { p_id: r.id, p_pw: '1234' }, { ip: '8.8.8.8' })).ok, true);
});

test('an open room keeps the old channel name, a hidden one is not listed, and only the host can change or close it', async t => {
  if (skip()) return t.skip(skip());
  const r = await open(), h = await open({ p_listed: false }); assert.equal(r.chan, r.code);
  let ids = (await db.rpc('tt_room_list')).map(x => x.id); assert.equal(ids.includes(r.id), true); assert.equal(ids.includes(h.id), false);
  assert.equal((await db.rpc('tt_room_enter', { p_code: h.code })).ok, true);
  assert.equal(await db.rpc('tt_room_beat', { p_id: r.id, p_token: 'no', p_busy: true }), false); assert.equal(await db.rpc('tt_room_close', { p_id: r.id, p_token: 'no' }), false);
  assert.equal(await db.rpc('tt_room_beat', { p_id: r.id, p_token: r.token, p_busy: true, p_bo: 5 }), true);
  const row = (await db.rpc('tt_room_list')).find(x => x.id === r.id); assert.equal(row.busy, true); assert.equal(row.bo, 5);
  assert.equal((await db.rpc('tt_room_enter', { p_id: r.id })).why, 'full');
  assert.equal(await db.rpc('tt_room_close', { p_id: r.id, p_token: r.token }), true); ids = (await db.rpc('tt_room_list')).map(x => x.id); assert.equal(ids.includes(r.id), false);
});

test('a room whose host has gone silent disappears, one place cannot flood the list, and the tables cannot be read', async t => {
  if (skip()) return t.skip(skip());
  const r = await open(); await db.sql(`update public.tt_rooms set beat = now() - interval '2 minutes' where id = '${r.id}'`);
  assert.equal((await db.rpc('tt_room_list')).some(x => x.id === r.id), false); assert.equal((await db.rpc('tt_room_enter', { p_id: r.id })).why, 'none');
  for (let i = 0; i < 10; i++) assert.equal((await db.rpc('tt_room_open', { p_name: '<b>x' + i }, { ip: '7.7.7.7' })).ok, true);
  assert.equal((await db.rpc('tt_room_open', { p_name: '' }, { ip: '7.7.7.7' })).why, 'many');
  assert.equal((await db.rpc('tt_room_list')).some(x => /[<>]/.test(x.host)), false);
  for (const q of ['select * from public.tt_rooms', 'select * from public.tt_room_miss', 'delete from public.tt_rooms']) await assert.rejects(db.sql('set role anon; ' + q), /permission denied/);
});

test('the rollback leaves nothing behind, and the setup can be run twice', async t => {
  if (skip()) return t.skip(skip());
  await db.file('rooms.sql'); await db.file('rooms_rollback.sql');
  assert.equal(await db.sql("select (select count(*) from pg_proc where proname like '%tt_room%') + (select count(*) from pg_class where relname like 'tt_room%')"), '0');
  await db.file('rooms.sql'); assert.deepEqual(await db.rpc('tt_room_list'), []);
});
