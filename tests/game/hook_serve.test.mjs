import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

let app, g;
before(async () => { app = await start(); g = await open(app); await g.run(() => { SET.quality = 'low'; applySettings(); renderer.render = () => {}; }); });
after(() => app.close());

for (const toss of ['mid', 'high', 'low']) test(`hook serve, ${toss} toss: no part of the body goes missing and the forehand face meets the ball`, async () => {
  const r = await g.run(toss => {
    __begin({ mode: 'local', lv: 1 }); G.firstServer = 0; setupServe();
    let k = 0; while (!(G.phase === 'serveWait' && players[0]._svReady) && k++ < 900) { CLOCK += 1 / 60; tick(); }
    SET.svMot = ['hook', 'hook']; SET.svToss = [toss, toss]; serve(0, 'side', 0, 'long', 0, 'spin');
    const p = players[0], pt = G.toss, at = pt.t0 + pt.T * (pt.hk || TOSS_HIT), out = { lost: 0, face: [], roll: 0, frames: 0 }; let last = null;
    for (let i = 0; i < 170; i++) {
      CLOCK += 1 / 60; if (G.phase === 'toss' && !G.toss.q && CLOCK >= svTarget(G.toss)) G.toss.q = 'good'; tick();
      const u = CLOCK - at; if (u > .9) break; out.frames++;
      const pts = [...Object.values(p.joints), p.paddle, p.m.head, p.m.uArmL, p.m.fArmL, p.m.uArmR, p.m.fArmR];
      if (pts.some(o => !Number.isFinite(o.position.x + o.position.y + o.position.z))) out.lost++;
      const z = new T.Vector3(0, 0, 1).applyQuaternion(p.paddle.quaternion);
      if (u > -.03 && u < .35) out.face.push(z.dot(p.f));
      if (last && u > 0 && u < .35) out.roll = Math.max(out.roll, z.angleTo(last)); last = z;
    }
    return out;
  }, toss);
  assert.ok(r.frames > 60); assert.equal(r.lost, 0, 'every joint and limb has a place');
  assert.ok(Math.min(...r.face) > .5, `the forehand looks to the net from the hit on (${Math.min(...r.face).toFixed(2)})`);
  assert.ok(r.roll < .35, `the racket does not flip over after the hit (${r.roll.toFixed(2)} rad in a frame)`);
});
