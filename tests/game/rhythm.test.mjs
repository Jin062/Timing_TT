// Rhythm rally: every ball has to reach the player exactly on a note and the coach on his beat, whatever the player does.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { start, open } from './harness.mjs';

let app, g;
before(async () => { app = await start(); g = await open(app); });
after(async () => { await app.close(); });

// plays one whole song on the stepped clock; off(i) = how far from note i the press is (null: no press)
const song = (lv, mode) => g.run((lv, mode) => {
  window.__stop = true; players.forEach(p => { p.pose = () => {}; }); renderer.render = () => {};
  CLOCK = window.__rc = (window.__rc || 5000) + 300; PAUSE.at = 0; rhyOpen(); RHY.sel = lv; rhyGo();
  const off = i => mode === 'none' ? null : mode === 'gaps' && i % 5 === 3 ? null : mode === 'loose' ? (i % 2 ? .1 : -.1) : 0;
  let far = 0, coach = 0, hop = 0, bad = 0, end = CLOCK + 80;
  while (CLOCK < end && RHY.st === 'play') {
    CLOCK += 1 / 60; const n = RHY.notes[RHY.i], d = n && off(RHY.i), p = G.path;
    if (n && d != null && rhyT() >= n.t + d) press(0, n.kind === 'cut' ? 'cut' : 'drive');
    tick(); if (!ball.position.toArray().every(Number.isFinite)) bad++;
    if (G.path && G.path !== p && G.receiver === 0) { const q = RHY.notes[RHY.f - 1]; far = Math.max(far, Math.abs(G.tHit - rhyAt(q.t))); coach = Math.max(coach, Math.abs(G.pathStart - rhyAt(q.cb))); hop = Math.max(hop, Math.abs(G.pathStart + pathBounceT(G.path) - rhyAt((q.t + q.cb) / 2))); }
  }
  const r = { st: RHY.st, notes: RHY.notes.length, n: RHY.n, max: RHY.max, res: RHY.res, far, coach, hop, bad, score: G.score.slice() };
  goHome(); return { ...r, on: RHY.on, lights: !!RHY.fx, tut: G.tut };
}, lv, mode);

test('the charts are the ones the song was made from', async () => {
  const C = JSON.parse(await readFile(new URL('../../tools/rhythm/chart.json', import.meta.url), 'utf8'));
  const mine = await g.run(() => [0, 1, 2].map(lv => { const N = rhyChart(lv); return { notes: N.map(n => n.b), smash: N.filter(n => n.kind === 'smash').map(n => n.b), cut: N.filter(n => n.kind === 'cut').map(n => n.b), coach: N.map(n => n.cbeat) }; }));
  assert.deepEqual(mine, C.levels); assert.equal(await g.run(() => RHY_SONG.bpm), C.bpm);
});

for (const lv of [0, 1, 2]) test(`level ${lv}: on the beat from the first note to the last`, async () => {
  const r = await song(lv, 'exact');
  assert.equal(r.st, 'end'); assert.deepEqual(r.n, [r.notes, 0, 0]); assert.equal(r.res.gr, 'S'); assert.equal(r.bad, 0);
  assert.ok(r.far < .001, `a ball reaches the player ${r.far}s off the note`); assert.ok(r.coach < .035, `the coach hits ${r.coach}s off the beat`);
  assert.ok(r.hop < .001, `the bounce is ${r.hop}s off the half beat`);
  assert.deepEqual([r.on, r.lights, r.tut], [false, false, false]);
});

test('missed notes break the combo, the next ball still comes on time', async () => {
  const r = await song(2, 'gaps');
  assert.equal(r.st, 'end'); assert.ok(r.n[2] > 5); assert.equal(r.n[0] + r.n[2], r.notes); assert.equal(r.max, 4); assert.ok(r.far < .001);
  assert.deepEqual(r.score, [0, 0]);
  const z = await song(1, 'none'); assert.equal(z.n[2], z.notes); assert.equal(z.res.acc, 0);
});

test('a press off the beat counts less, never ends the rally', async () => {
  const r = await song(1, 'loose');
  assert.deepEqual(r.n, [0, r.notes, 0]); assert.equal(r.res.acc, 60);
  assert.deepEqual(g.errors, []);
});
