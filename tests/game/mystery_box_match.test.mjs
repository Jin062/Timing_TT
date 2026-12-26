// The Mystery Box's balls and trails in a match (apart from mystery_box.test.mjs so that the two can run at the same time).
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { open, start } from './harness.mjs';

let app, g;
before(async () => { app = await start(); g = await open(app); await g.run(() => { walInit(); wsOp = () => {}; renderer.render = (scene, cam) => { scene.updateMatrixWorld(); if (!cam.parent) cam.updateMatrixWorld(); }; /* only positions and states are read here: drawing every step takes minutes without a graphics card */ }); });
after(async () => { await app?.close(); });

test('the star heats up in a rally, bursts on its owner\'s point and leaves an ordinary ball alone', async () => {
  const r = await g.run(() => {
    W.ballOwn = ['lx-nova']; GEAR[0].ball = 'lx-nova'; __begin({ mode: 'cpu', lv: 1 }); GEAR[1].ball = 'orange'; setupServe(); /* the computer's ball is drawn at random, and some have a skin of their own */ const first = ball.material.__sec || null, server = G.server; let hot = 0, bad = 0, plain = 0;
    for (let i = 0; i < 800 && (hot < .5 || !plain); i++) { bad += __play(.25); hot = Math.max(hot, SECX.H.value); if (!ball.material.__sec) plain++; }
    // the point is given out by hand: who wins one in self-play is luck
    const point = (server, w) => { SECX.boom.visible = false; G.score = [0, 0]; G.firstServer = server; setupServe(); const skin = ball.material.__sec || null; G.pendingPoint = w; awardPoint(); const on = SECX.boom.visible; bad += __play(.3); return [skin, on]; };
    const own = point(0, 0), lost = point(0, 1), other = point(1, 0);
    return { ok: hot >= .5 && plain > 0, own, lost, other, first: server === 0 ? first === 'nova' : first === null, bad };
  });
  assert.deepEqual(r, { ok: true, own: ['nova', true], lost: ['nova', false], other: [null, false], first: true, bad: 0 }); assert.deepEqual(g.errors, []);
});

test('the ring of a ball lies on the line of the ball, in the shop and in flight', async () => {
  const r = await g.run(() => {
    const Y = o => new THREE.Vector3(0, 1, 0).applyQuaternion(o.quaternion), out = { shop: 1, flight: 1, axis: 1, seen: 0 };
    openShop(); CS.cat = 'mbox'; csRender(); mbTry(mbOf('b:bx-blackhole')); for (let i = 0; i < 30; i++) { PV.spin = i; pvFrame(performance.now() + i * 16); out.shop = Math.min(out.shop, Y(PV.ball).dot(Y(PV.ballFx.root))); } csPreview(null); closeShop(false);
    W.ballOwn = ['bx-blackhole']; GEAR[0].ball = 'bx-blackhole'; __begin({ mode: 'cpu', lv: 1 }); GEAR[1].ball = 'bx-blackhole'; setupServe(); let n = 0, was = null; for (let i = 0; i < 60 * 40 && out.seen < 200; i++) { __play(1 / 60); if (G.phase !== 'flight' || !G.spinAxis || ballSkin !== 'bx-blackhole') { n = 0; continue; } if (was !== G.path) { was = G.path; n = 0; } if (++n < 20) continue; out.seen++; out.flight = Math.min(out.flight, Y(ball).dot(Y(BFX.rig.root))); if ((G.spinRate || 0) > .1) out.axis = Math.min(out.axis, Math.abs(Y(ball).dot(G.spinAxis.clone().normalize()))); }
    return out;
  });
  assert.ok(r.seen > 50 && r.shop > .9999 && r.flight > .9999 && r.axis > .98, JSON.stringify(r));
});

test('a trail stays short, and is gone once the other player has hit the ball', async () => {
  const r = await g.run(() => {
    const out = {}; let t = now() + 5;
    for (const id of ['v-fire-blue', 'v-bolt-black', 'r-comet']) {
      if (TFX_M) TFX_M.clear(); G.trailPts.length = 0; const fly = (style, n) => { for (let i = 0; i < n; i++) { t += 1 / 60; const p = new THREE.Vector3(0, 1, t * 5 % 100); ball.position.copy(p); G.trailPts.push(p); trailFx(style, 0xff6a3d, t, true); } };
      fly(id, 60); const H = TFX_M.H, shown = TFX_M.rib.visible, long = H[H.length - 1].t - H[0].t; fly('basic', 40);
      out[id] = [shown, long < .27, TFX_M.rib.visible, TFX_M.live];
    }
    G.trailPts.length = 0; __begin({ mode: 'cpu', lv: 1 }); let most = 0, seen = 0; for (let i = 0; i < 60 * 40 && seen < 60; i++) { __play(1 / 60); const q = G.trailPts; if (G.phase === 'flight' && q.length > 3 && q[1].at) seen++, most = Math.max(most, q[q.length - 1].at - q[1].at); } out.plain = most > .1 && most <= .24 ? 'short' : [most, seen]; return out;
  });
  assert.deepEqual(r, { 'v-fire-blue': [true, true, false, 0], 'v-bolt-black': [true, true, false, 0], 'r-comet': [true, true, false, 0], plain: 'short' });
});
