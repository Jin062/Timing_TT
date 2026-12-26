// Three story opponents have a strong and a weak side, and the way to beat them is the one their tip names.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

let app, g; before(async () => { app = await start(); g = await open(app); await g.run(() => { renderer.render = () => {}; }); }); after(() => app.close());

test('each plan reads its own ball, and nobody else has one', async () => {
  const r = await g.run(() => {
    const at = id => STORY.findIndex(s => s.id === id), go = id => __begin({ mode: 'cpu', lv: 3, story: { i: at(id), sub: 0 } });
    const k = (o, n, st) => { G.receiver = 1; G.server = 1; G.rally = n; G.stroke = st || 'bh'; return Math.sign(foeRead(Object.assign({ kind: 'drive', depth: 'normal' }, o), false)?.k || 0); }, out = {};
    go('b3a'); out.serve = [k({}, 2), k({}, 6), k({}, 12)];
    go('b1b'); out.chop = [k({}, 5), k({ depth: 'short', kind: 'cut' }, 5)];
    go('semi2'); out.back = [k({}, 5, 'bh'), k({}, 5, 'fh')]; out.chance = k({ chance: true }, 5, 'fh');
    go('b2a'); out.other = [k({}, 2), k({ depth: 'short' }, 12, 'fh')];
    __begin({ mode: 'cpu', lv: 3 }); out.free = k({}, 12, 'fh');
    return out;
  });
  assert.deepEqual(r, { serve: [1, 0, -1], chop: [1, -1], back: [1, -1], chance: 0, other: [0, 0], free: 0 });
});

test('aiming at the weak forehand makes the backhand specialist miss far more', async () => {
  const r = await g.run(() => {
    __begin({ mode: 'cpu', lv: 3, story: { i: STORY.findIndex(s => s.id === 'semi2'), sub: 0 } });
    __play(60, () => G.phase === 'flight' && G.receiver === 1 && G.rally >= 1); const misses = st => { let n = 0; for (let j = 0; j < 600; j++) { G.inInfo = { kind: 'drive', depth: 'normal', str: 1 }; G.stroke = st; G.rally = 4; G.breakSide = -1; planCPU(); const p = G.cpuPlan, w = windowFor(p.kind, p.power || 0), d = p.at - G.tHit; if (p.pop || d > w[1] || -d > w[2]) n++; } return n / 600; };
    return { bh: misses('bh'), fh: misses('fh') };
  });
  assert.ok(r.fh > r.bh + .15, JSON.stringify(r)); assert.deepEqual(g.errors, []);
});
