import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

// a pretend gamepad: pad.press('a') sets buttons, the game reads it through navigator.getGamepads()
const fakePad = () => {
  const mk = () => ({ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) });
  window.__pads = []; Object.defineProperty(navigator, 'getGamepads', { value: () => window.__pads });
  window.__plug = on => { window.__pads = on ? [mk()] : []; window.dispatchEvent(new Event(on ? 'gamepadconnected' : 'gamepaddisconnected')); };
  window.__buzz = []; Object.defineProperty(navigator, 'vibrate', { value: ms => { window.__buzz.push(ms); return true; } });
};
const N = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, start: 9, up: 12, down: 13, left: 14, right: 15 };
let app, g, phone;
const set = (b, on) => g.run((i, on) => { __pads[0].buttons[i] = { pressed: on, value: +on }; padTick(); }, N[b], on);
const tap = async b => { await set(b, true); await set(b, false); };

before(async () => {
  app = await start(); g = await open(app, { before: fakePad, width: 1280, height: 720 });
  phone = await open(app, { before: fakePad, context: await app.browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, locale: 'ko-KR' }) });
  for (const p of [g, phone]) await p.run(() => { window.__stop = true; renderer.render = () => {}; });
});
after(() => app.close());

test('gamepad: from the home screen into a match, pause and back, without a mouse', async () => {
  await g.run(() => { __plug(true); });
  const on = w => g.run(w => !!document.activeElement.closest(w), w), wait = () => g.page.waitForTimeout(400);
  const go = async (want, name) => {
    const n = await g.run((w, name) => typeof CUI !== 'undefined' && CUI.on() ? CUI.hits().findIndex(h => h.el && (h.el.matches ? h.el.matches(w) : h.el.t === name)) : null, want, name); // a screen drawn on the canvas: the highlight walks its buttons in order
    if (n !== null) { if (n < 0) return false; for (let i = 0; i <= n; i++) await tap('down'); return true; }
    for (const d of ['down', 'down', 'right', 'down', 'down', 'left', 'down', 'up', 'up']) { if (await on(want)) return true; await tap(d); } return on(want); };
  assert.ok(await go('#train, [data-go="train"]'), 'the highlight reaches practice'); await tap('a'); await wait(); assert.equal(await g.run(() => HOME.screen), 'train', 'A opens it');
  await tap('b'); await wait(); assert.equal(await g.run(() => HOME.screen), 'main', 'B goes back');
  assert.ok(await go('#versus, [data-go="versus"]')); await tap('a'); await wait(); assert.ok(await go('[data-go="cpu"]', '컴퓨터와 대전')); await tap('a'); await wait(); assert.equal(await g.run(() => HOME.screen), 'cpu');
  assert.ok(await go('.lvcard'), 'the highlight reaches a difficulty'); await tap('a'); await wait();
  assert.deepEqual(await g.run(() => [$('home').hidden, G.mode]), [true, 'cpu'], 'a match started');
  await g.run(() => { __begin({ mode: 'cpu', lv: 1 }); });
  await tap('start'); assert.equal(await g.run(() => CARD), 'pause'); await tap('start'); assert.equal(await g.run(() => $('menu').hidden), true);
});

test('gamepad: serve, aim and rally strokes match the keyboard', async () => {
  const r = await g.run(() => {
    const B = { a: 0, b: 1, x: 2, rb: 5, left: 14 }, step = (n, stop) => { for (let i = 0; i < n * 60 && !stop(); i++) { CLOCK += 1 / 60; tick(); } }, put = (b, on) => { __pads[0].buttons[B[b]] = { pressed: on, value: +on }; padTick(); };
    __begin({ mode: 'cpu', lv: 1 }); G.firstServer = 0; G.score = [0, 0]; setupServe(); step(6, () => players[0]._svReady); const kind = SVC.kind; put('rb', true); put('rb', false); const out = { kind: kind !== SVC.kind };
    put('a', true); put('a', false); step(6, () => G.phase === 'toss'); out.toss = G.phase; step(3, () => G.toss && CLOCK >= svTarget(G.toss)); put('b', true); put('b', false); out.q = G.toss && G.toss.q;
    const same = how => { AIM.latched = [0, 0]; AIM.held[0] = { l: false, r: false }; how(); return [aimOf(0), AIM.held[0].l]; };
    G.phase = 'flight'; G.receiver = 1; CHARGE[0] = null;
    out.pad = same(() => put('left', true)); put('left', false); out.free = AIM.held[0].l;
    out.key = same(() => padKeyEv('keydown', 'q')); padKeyEv('keyup', 'q');
    G.phase = 'flight'; put('a', true); out.charge = CHARGE[0] && CHARGE[0].kind; __plug(false); out.dropped = CHARGE[0]; return out;
  });
  assert.equal(r.kind, true); assert.equal(r.toss, 'toss'); assert.ok(['perfect', 'good'].includes(r.q), 'toss timing: ' + r.q);
  assert.deepEqual(r.pad, r.key); assert.equal(r.free, false); assert.equal(r.charge, 'drive'); assert.equal(r.dropped, null, 'pulling the pad out lets go');
});

test('phone buzz: only for my own hits, crisp when perfect, off in settings', async () => {
  const r = await phone.run(() => {
    const out = {}, take = f => { __buzz.length = 0; f(); return __buzz.slice(); };
    __begin({ mode: 'cpu', lv: 1 }); out.coarse = COARSE;
    out.me = take(() => hapHit(0, false, 0, false)); out.perfect = take(() => hapHit(0, true, 0, false)); out.smash = take(() => hapHit(0, true, 1, true)); out.cpu = take(() => hapHit(1, true, 1, true));
    out.rally = take(() => { G.target = 1e6; __play(60); }).length;
    SET.vib = false; out.off = take(() => { hapHit(0, true, 1, true); __play(20); }); SET.vib = true; return out;
  });
  assert.equal(r.coarse, true); assert.equal(r.me.length, 1); assert.ok(r.perfect[0] < r.me[0] && r.me[0] < r.smash[0]); assert.deepEqual(r.cpu, []); assert.ok(r.rally > 5, 'buzzes in play: ' + r.rally); assert.deepEqual(r.off, []);
});

test('spin colours: all pairs stay apart for colour-blind eyes, and off changes nothing', async () => {
  const c = await g.run(() => { const v = n => getComputedStyle(document.body).getPropertyValue(n).trim(), a = v('--drive'); SET.cvd = true; applySettings(); const b = v('--drive'); SET.cvd = false; applySettings(); return { pal: SPIN_CVD, a, b, back: v('--drive') }; });
  assert.equal(c.a, '#ff7a45'); assert.equal(c.b, '#ff6a00'); assert.equal(c.back, c.a);
  // Machado 2009 full-strength simulation, CIELAB distance
  const M = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]], [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]], [[1.255528, -.076749, -.178779], [-.078411, .930809, .147602], [.004733, .691367, .3039]]];
  const mul = (m, v) => m.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), lin = h => [16, 8, 0].map(s => (h >> s & 255) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
  const lab = l => { const f = mul([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]], l.map(x => Math.min(1, Math.max(0, x)))).map((x, i) => x / [.9505, 1, 1.089][i]).map(x => x > .008856 ? Math.cbrt(x) : 7.787 * x + 16 / 116); return [116 * f[1] - 16, 500 * (f[0] - f[1]), 200 * (f[1] - f[2])]; };
  const P = Object.values(c.pal); let low = 1e9; for (const m of M) for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) low = Math.min(low, Math.hypot(...lab(mul(m, lin(P[i]))).map((x, k) => x - lab(mul(m, lin(P[j])))[k])));
  assert.ok(low >= 25, 'closest pair ' + low.toFixed(1)); assert.deepEqual(g.errors, []); assert.deepEqual(phone.errors, []);
});
