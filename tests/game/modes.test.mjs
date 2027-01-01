import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

let app, g;
before(async () => { app = await start(); g = await open(app, { width: 1100, height: 700 }); await g.run(() => { renderer.render = () => {}; }); });
after(() => app.close());

test('V is a trade on every stroke: speed is quicker with a narrower window, spin is heavier and safer', async () => {
  const r = await g.run(() => ['spin', 'speed'].map(f => {
    __begin({ mode: 'cpu', lv: 1 }); G.receiver = 0; G.stroke = 'fh'; G.inKind = 'drive'; G.inInfo = { str: 1 }; G.path = null; G.sFocus[0] = f;
    return { ok: windowFor('drive', 0)[1], perf: windowFor('drive', 0)[0], ...fmOf(0), cpu: fmOf(1) };
  }));
  const [spin, speed] = r;
  assert.ok(speed.ok < spin.ok * .9 && speed.perf < spin.perf); assert.ok(speed.sp < spin.sp * .85); assert.ok(spin.str > speed.str * 1.5); assert.ok(speed.risk > spin.risk);
  assert.equal(spin.cpu, null);
});

test('a ball hit in the tutorial is not a point: nobody celebrates', async () => {
  const r = await g.run(() => {
    const cele = () => players.some(p => p.react), clear = () => players.forEach(p => { p.react = null; });
    __begin({ mode: 'cpu', lv: 0 }); const hit = tut => { clear(); G.tut = tut; G.phase = 'flight'; G.pendingPoint = 0; const s = G.score[0]; awardPoint(); return { cele: cele(), ph: G.phase, pts: G.score[0] - s }; };
    const tut = hit(true), match = hit(false); clear(); return { tut, match };
  });
  assert.deepEqual(r, { tut: { cele: false, ph: 'pause', pts: 0 }, match: { cele: true, ph: 'pause', pts: 1 } });
});

test('serve sniper is gone, the other practice games are not', async () => {
  assert.deepEqual(await g.run(() => ['sniper', 'blitz', 'survival'].map(k => PRAC_DRILLS.some(d => d.k === k || d[k]))).then(a => a.slice(0, 2)), [false, true]);
});

test('rally survival climbs gently to three times the speed', async () => {
  const s = await g.run(() => ({ a: SURV.pace0, k: SURV.step, m: SURV.min }));
  const hits = Math.ceil(Math.log(s.m / s.a) / Math.log(s.k)); assert.ok(1.25 / s.m >= 2.9); assert.ok(hits > 60 && hits < 85, String(hits));
});

test('the tower: a floor is climbed, a card is picked, and giving up says the ping stays', async () => {
  await g.run(() => { window.__stop = false; goHome('tower'); document.getElementById('twStartNew').click(); });
  await g.page.waitForSelector('.twk canvas'); await g.page.waitForFunction(() => document.getElementById('twCardDlg').hidden, null, { timeout: 20000 });
  await g.run(() => { window.__stop = true; if (VS.on) closeVS(true); G.winner = 0; G.phase = 'over'; towerAfter(); window.__stop = false; towerAgain(); });
  await g.page.waitForSelector('.twc-slot', { timeout: 20000 });
  assert.equal(await g.page.locator('.twc-slot').count(), 3); assert.equal(await g.page.locator('.twc-desc:empty,.twc-stamp:empty').count(), 0);
  await g.page.click('#twCardLater'); await g.page.click('#twDropAsk');
  const txt = await g.page.locator('.tw-drop').innerText(); assert.match(txt, /15핑/); assert.match(txt, /그대로 남/);
  await g.page.click('#twDropNo'); await g.page.click('#twResume'); await g.page.waitForSelector('.twc-slot');
  await g.page.locator('.twc-hit').first().click({ force: true });
  await g.page.waitForFunction(() => document.getElementById('twCardDlg').hidden, null, { timeout: 20000 });
  assert.equal(await g.run(() => !!G.tower && G.tower.floor), 2);
  assert.deepEqual(g.errors, []);
});

test('the menu guide points at the drawn menu, with the old menu markup kept out of sight', async () => {
  await g.run(() => { window.__stop = false; if (!$('twCardDlg').hidden) $('twCardDlg').hidden = true; goHome('main'); });
  await g.page.waitForFunction(() => document.body.classList.contains('cui'), null, { timeout: 10000 });
  const r = await g.run(() => { mtourStart(); const seen = []; while (MT.on) { seen.push([$('mtT').textContent, getComputedStyle($('home')).visibility, MT.tg.getBoundingClientRect().width > 0]); mtourGo(1); } return seen; });
  assert.equal(r.length, 5); for (const s of r) assert.deepEqual(s.slice(1), ['hidden', true], s[0]);
});

test('a court skin recolours the table, and comes off again', async () => {
  const r = await g.run(() => { const was = GEAR[0].arena, n = W.own.length, out = {}, look = () => [topMat.color.getHex(), legMat.color.getHex(), white.color.getHex(), !!topMat.map]; walInit(); GEAR[0].arena = 'std'; applyArenaSkin(); const std = look();
    W.own.push('acc:arena:midnight'); GEAR[0].arena = 'midnight'; applyArenaSkin(); const k = ARENA_SKINS.midnight; out.on = look().join() === [k.top, k.leg, k.line, true].join(); out.net = COURT_NET.material === netMat;
    W.own.length = n; applyArenaSkin(); out.notOwned = look().join() === std.join(); GEAR[0].arena = was; applyArenaSkin(); return out; });
  assert.deepEqual(r, { on: true, net: true, notOwned: true });
});

test('what the Mystery Box gives is listed in the exchange and nowhere else in the shop', async () => {
  const r = await g.run(() => { openShop(); const n = {}; for (const c of CS_CATS.map(x => x[0]).concat('mbox', 'swap')) { if (c === 'box') continue; CS.cat = c; CS.bk = 'std'; csRender(); n[c] = $('csList').querySelectorAll('[data-mb]').length; } CS.cat = 'mbox'; CS.bk = 'up'; csRender(); const K = [...$('csList').querySelectorAll('[data-mb]')], up = K.map(e => e.dataset.mb).join() === mbUp().keys.join(); K[0].click(); n.up = up && CS.cat === 'swap' && CS.sel === 'mb:' + mbUp().keys[0] ? 0 : 1; /* the raised box names its two secrets, and they open in the fitting room */ closeShop(); return n; });
  assert.ok(r.swap > 50); for (const c in r) if (c !== 'swap') assert.equal(r[c], 0, c);
});

test('the way drawn on the serve card is the way the serve goes', async () => {
  const r = await g.run(async () => {
    const out = []; goHome('main');
    for (const [kind, aim, dep] of [['cut', 0, -1], ['drive', 1, 1], ['cut', -1, 0], ['knuckle', 1, -1]]) {
      __begin({ mode: 'cpu', lv: 1 }); G.server = 0; G.receiver = 1; G.phase = 'serveWait'; Object.assign(SVC, { kind, aim, dep, roll: null }); svcRoll();
      const m = svcMot(), from = svcFrom(m), a = svcPath(); G.toss = { side: 0, motion: m }; const b = svcSeeded(() => servePath(0, from, kind, aim, dep > 0 ? 'long' : dep < 0 ? 'short' : null, 0, 0, G.sFocus[0])); if (MC.on) condFlight(b); tunePath(b, 0); G.toss = null;
      const x = posAt(a, a.segs[0].T + a.segs[1].T).x; out.push([Math.abs(posAt(a, a.tHit).x - posAt(b, b.tHit).x) < 1e-6, Math.round(x / .51) === aim]);
    } return out;
  });
  assert.deepEqual(r, [[true, true], [true, true], [true, true], [true, true]]);
});

test('the picture on each serve motion ends where that motion really sends the ball', async () => {
  const r = await g.run(() => { const out = []; __begin({ mode: 'cpu', lv: 1 }); G.server = 0; G.receiver = 1; G.phase = 'serveWait'; const ways = new Set();
    for (const kind of SVC_KINDS) for (const m of ['pend', 'rpend', 'bhserve']) { Object.assign(SVC, { kind, aim: 0, dep: 1, roll: null }); svcRoll(); const P = svcPath(m), h = posAt(P, P.tHit), s = svcMotPic(m).svg; ways.add(s); out.push(s.includes('L' + (17 + h.x * 14).toFixed(1) + ' ' + (32 + h.z * 14).toFixed(1))); }
    return [out.every(Boolean), out.length, ways.size]; });
  assert.deepEqual(r, [true, 9, 9]);
});

test('every court skin has its own colours and a picture, and its lines stand out from the table', async () => {
  const r = await g.run(() => { const ids = Object.keys(ARENA_SKINS).filter(id => id !== 'std'), own = W.own.slice(), was = GEAR[0].arena, bad = [], tops = new Set(), lum = h => ((h >> 16 & 255) * 3 + (h >> 8 & 255) * 6 + (h & 255)) / 10; walInit();
    for (const id of ids) { const k = ARENA_SKINS[id]; W.own.push('acc:arena:' + id); GEAR[0].arena = id; applyArenaSkin(); tops.add(topMat.color.getHex()); if (topMat.color.getHex() !== k.top || !topMat.map) bad.push(id + ' match'); if (lum(k.line) - lum(k.top) < 100) bad.push(id + ' lines'); const it = csItem('acc:arena:' + id); if (!it || csThumb(it).length < 1000) bad.push(id + ' picture'); }
    W.own = own; GEAR[0].arena = was; applyArenaSkin(); return [ids.length, tops.size, bad]; });
  assert.ok(r[0] > 0); assert.equal(r[1], r[0]); assert.deepEqual(r[2], []);
});

test('a challenge guide does not stay on the pause card of the next match', async () => {
  const r = await g.run(() => { $('starNote').hidden = false; __begin({ mode: 'cpu', lv: 1 }); showCard('pause', 'x', ''); const o = [$('starNote').hidden, !!document.querySelector('[data-pq-tog]')]; closePause(); return o; });
  assert.deepEqual(r, [true, false]);
});

test('the opponent on the VS screen has a drawn picture in every match against the computer', async () => {
  const r = await g.run(() => { const bad = []; for (let i = 0; i < 40; i++) { __begin({ mode: 'cpu', lv: i % 4 }); if (!artSrc(vsOpp().id)) bad.push(i); } __begin({ mode: '2p', lv: 1 }); return [bad, !!artSrc(vsOpp().id)]; });
  assert.deepEqual(r, [[], true]);
});

test('every Streak Tower opponent stands behind one and the same outline, and nobody else does', async () => {
  const r = await g.run(() => { G.mode = 'cpu'; const look = () => { const o = vsOpp(); vs3Set({ id: artMe() }, o); return [artSrc(o.id), $('vsPic1').classList.contains('shade'), $('vsPic0').classList.contains('shade')].join(); }, s = new Set();
    for (const art of ['beg1', 'b3a', 'semi1', 'team7c', 'pro2']) { G.tower = { art, storyIdx: 0, boss: art === 'pro2' }; s.add(look()); } G.tower = null; return [[...s], look()]; });
  assert.equal(r[0].length, 1, r[0].join(' ')); assert.match(r[0][0], /webp.*,true,false$/); assert.match(r[1], /,false,false$/);
});

test('no title card and no sign-in offer appears over a story scene', async () => {
  const r = await g.run(async () => { const n = () => document.querySelectorAll('.achtoast').length, a = { id: 'x', name: 'x', title: 'x', rw: ['x'] }; document.body.classList.add('stxon'); achToast(a); const during = n(); document.body.classList.remove('stxon'); await new Promise(r => setTimeout(r, 1100)); return [during, n() > 0]; });
  assert.deepEqual(r, [0, true]);
});

test('the first-person view hardly turns during a rally, and the serve gauge is in the middle', async () => {
  const r = await g.run(() => { const was = SET.cam, rnd = renderer.render, T0 = tick, D = new T.Vector3(), turn = [], mid = []; let last = null; SET.cam = 'pov'; renderer.render = () => {}; __begin({ mode: 'cpu', lv: 0 }); const t0 = performance.now();
    tick = function () { T0(); camera.getWorldDirection(D); const y = Math.atan2(D.x, -D.z) * 57.3; if (last !== null) turn.push(Math.abs(y - last) * 60); last = y; if (G.phase === 'toss' && G.toss && !isCPU(G.toss.side) && !$('svMeter').hidden) mid.push(SVM.x / stW()); };
    __play(40, () => performance.now() - t0 > 12000 || G.phase === 'over'); tick = T0; renderer.render = rnd; SET.cam = was; turn.sort((a, b) => a - b); return { n: turn.length, turn: turn[Math.floor(turn.length * .95)], mid }; });
  assert.ok(r.n > 300 && r.turn < 12, JSON.stringify([r.n, r.turn])); assert.ok(r.mid.length && r.mid.every(x => Math.abs(x - .5) < .06), JSON.stringify(r.mid.slice(0, 5)));
});
