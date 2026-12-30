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
    const p = players[0], pt = G.toss, at = pt.t0 + pt.T * (pt.hk || TOSS_HIT), out = { lost: 0, face: [], roll: 0, frames: 0, wrist: 0, el: [], pace: [], brush: [], miss: 9 }; let last = null, lb = null;
    for (let i = 0; i < 170; i++) {
      CLOCK += 1 / 60; if (G.phase === 'toss' && !G.toss.q && CLOCK >= svTarget(G.toss)) G.toss.q = 'good'; tick();
      const u = CLOCK - at; if (u > .9) break; out.frames++;
      const pts = [...Object.values(p.joints), p.paddle, p.m.head, p.m.uArmL, p.m.fArmL, p.m.uArmR, p.m.fArmR];
      if (pts.some(o => !Number.isFinite(o.position.x + o.position.y + o.position.z))) out.lost++;
      const z = new T.Vector3(0, 0, 1).applyQuaternion(p.paddle.quaternion);
      if (u > -.03 && u < .35) out.face.push(z.dot(p.f));
      const J = p.joints, fa = J.haR.position.clone().sub(J.elR.position).normalize(), y = new T.Vector3(0, 1, 0).applyQuaternion(p.paddle.quaternion);
      if (u > -.45 && u < .4) out.wrist = Math.max(out.wrist, y.angleTo(fa) * 57.3);
      const ax = J.shR.position.clone().sub(J.shL.position).setY(0).normalize(), ahead = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), ax); if (ahead.dot(p.r) < 0) ahead.negate();
      out.el.push([u, J.elR.position.clone().sub(J.shR.position).dot(ahead)]);
      const b = p.bladeAt();   // the blade's middle: how fast it goes, and whether along its face (a brush) or into it (a slap)
      if (lb && u > -.1 && u < .04) { const v = b.clone().sub(lb).multiplyScalar(60), sp = v.length(); if (sp > .6) { out.pace.push(sp); out.brush.push(Math.asin(Math.min(1, Math.abs(v.dot(z)) / sp)) * 57.3); } else out.still = (out.still || 0) + 1; } lb = b;
      if (Math.abs(u) < .012) out.miss = Math.min(out.miss, b.distanceTo(tossPos(pt, pt.hk || TOSS_HIT)));
      if (last && u > 0 && u < .35) out.roll = Math.max(out.roll, z.angleTo(last)); last = z;
    }
    return out;
  }, toss);
  assert.ok(r.frames > 60); assert.equal(r.lost, 0, 'every joint and limb has a place');
  assert.ok(Math.min(...r.face) > .5, `the forehand looks to the net from the hit on (${Math.min(...r.face).toFixed(2)})`);
  const back = Math.min(...r.el.filter(e => e[0] < -.1 && e[0] > -.5).map(e => e[1])), hit = r.el.find(e => e[0] > -.03)[1];
  assert.ok(back < -.1 && hit - back > .18, `the elbow goes back, then leads forward to the ball (${back.toFixed(2)} to ${hit.toFixed(2)} m)`);
  assert.ok(r.wrist < 60, `the wrist is not bent hard to reach the ball (${r.wrist.toFixed(0)} degrees)`);
  // the game itself holds the picture for part of a frame at the hit, so one frame may be slower or still
  assert.ok(Math.min(...r.pace) > 2 && (r.still || 0) < 2, `the racket does not stop at the ball (${r.pace.map(x => x.toFixed(1)).join(' ')} m/s, still ${r.still || 0})`);
  assert.ok(Math.max(...r.brush) < 30, `it brushes the ball rather than slaps it (${Math.max(...r.brush).toFixed(0)} degrees)`);
  assert.ok(r.miss < .05, `the blade is on the ball at the hit (${(r.miss * 100).toFixed(1)} cm)`);
  assert.ok(r.roll < .35, `the racket does not flip over after the hit (${r.roll.toFixed(2)} rad in a frame)`);
});
