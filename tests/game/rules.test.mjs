import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

let app, g;
before(async () => { app = await start(); g = await open(app); await g.run(() => { renderer.render = () => {}; }); });
after(() => app.close());

test('serve changes every two points, and every point from 10:10', async () => {
  const r = await g.run(() => { G.tut = false; G.target = 11; G.firstServer = 0; return [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [10, 10], [11, 10], [11, 11]].map(s => { G.score = s; return computeServer(); }); });
  assert.deepEqual(r, [0, 0, 1, 1, 0, 0, 1, 0]);
});

test('a game needs 11 points and two clear', async () => {
  const r = await g.run(() => [[9, 5], [10, 5], [10, 10], [11, 10]].map(s => { __begin({ mode: 'cpu', lv: 1 }); G.score = s.slice(); G.pendingPoint = 0; awardPoint(); return [G.score.join(':'), G.phase === 'over']; }));
  assert.deepEqual(r, [['10:5', false], ['11:5', true], ['11:10', false], ['12:10', true]]);
});

test('best of three: the next game starts at 0:0 with the other server', async () => {
  const r = await g.run(() => { __begin({ mode: 'cpu', lv: 1 }); G.bestOf = 3; G.games = [0, 0]; G.firstServer = 0; G.score = [10, 3]; G.pendingPoint = 0; awardPoint(); const a = [G.games.join(':'), G.score.join(':'), G.firstServer, G.phase]; G.score = [10, 3]; G.pendingPoint = 0; awardPoint(); return [...a, G.phase]; });
  assert.deepEqual(r, ['1:0', '0:0', 1, 'pause', 'over']);
});

test('points are played out: one point at a time, no stuck rally, no script error', async () => {
  const r = await g.run(() => {
    __begin({ mode: 'cpu', lv: 2 }); G.target = 1e6; let bad = 0, odd = 0, slow = 0; const wins = [0, 0];
    for (let i = 0; i < 40; i++) { const s = G.score.slice(), t = CLOCK; bad += __play(90, () => G.score[0] + G.score[1] > s[0] + s[1]); const d = [G.score[0] - s[0], G.score[1] - s[1]]; if (d[0] + d[1] !== 1) odd++; else wins[d[1]]++; if (CLOCK - t > 85) slow++; }
    return { bad, odd, slow, wins };
  });
  assert.equal(r.bad, 0, 'ball position is always a number'); assert.equal(r.odd, 0); assert.equal(r.slow, 0);
  assert.ok(r.wins[0] > 0 && r.wins[1] > 0, 'both sides win points: ' + r.wins); assert.deepEqual(g.errors, []);
});

test('the computer reads a habit, and is wrong-footed when it is broken', async () => {
  const r = await g.run(() => {
    __begin({ mode: 'cpu', lv: 3 }); mindReset(); const ball = x => { G.rally = 3; return { bounce: { x }, info: {}, stroke: 'fh', segs: [] }; };
    const see = x => { mindGuess({ stroke: 'fh' }); return mindSee(ball(x)); }; for (let i = 0; i < 8; i++) see(.5);
    const lean = mindGuess({ stroke: 'fh' }), same = mindSee(ball(.5)); mindGuess({ stroke: 'fh' }); const other = mindSee(ball(-.5));
    G.mode = '2p'; const two = mindK(); return { lean, same, other, two };
  });
  assert.ok(r.lean >= .1, 'leans to the usual side'); assert.ok(r.same > 0); assert.ok(r.other < 0); assert.equal(r.two, 0, 'never in a two-player game');
});

test('every way to play starts and runs', async () => {
  for (const [name, p, s] of [['two players', { mode: '2p', lv: 1 }, 12], ['easiest computer', { mode: 'cpu', lv: 0 }, 12], ['tutorial', { mode: 'cpu', lv: 1, tut: true }, 6], ['first story match', { mode: 'cpu', lv: 3, story: { i: 0, sub: 0 } }, 12], ['last story match', { mode: 'cpu', lv: 3, story: { i: -1, sub: 0 } }, 12]]) {
    const bad = await g.run((p, s) => { if (p.story && p.story.i < 0) p.story.i = STORY.length - 1; __begin(p); return __play(s); }, p, s);
    assert.equal(bad, 0, name); assert.deepEqual(g.errors, [], name);
  }
});
