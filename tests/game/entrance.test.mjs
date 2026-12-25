import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open } from './harness.mjs';

// The bought entrance (public/index.html, ENT and EN): who gets it, that it changes nothing but the picture, and that it lets go.
let app, g;
before(async () => { app = await start(); g = await open(app); await g.run(() => {
  renderer.render = () => {}; walInit(); __begin({ mode: 'cpu', lv: 1 }); __play(.3);
  window.__own = on => { W.own = W.own.filter(x => x !== 'acc:ent:walk'); if (on) W.own.push('acc:ent:walk'); GEAR[0].ent = 'walk'; delete GEAR[1].ent; };
  window.__go = (then) => { if (FIN.on) finEnd(); G.phase = 'serveWait'; G.score = [0, 0]; entPlay(then); for (let i = 0; i < 4; i++) tick(); return FIN.t0; };
  window.__to = t => { while (CLOCK < t) { CLOCK += 1 / 60; tick(); } };
}); });
after(() => app.close());

test('only an owner who wears it has one; without it the start goes on at once', async () => {
  const r = await g.run(() => { const o = []; let n = 0; __own(false); __go(() => n++); o.push(FIN.on, n); __own(true); __go(() => n++); o.push(FIN.on, n); finEnd(); o.push(n); delete GEAR[0].ent; __go(() => n++); o.push(FIN.on, n); GEAR[0].ent = 'nope'; __go(() => n++); o.push(FIN.on, n); return o; });
  assert.deepEqual(r, [false, 1, true, 1, 2, false, 3, false, 4]); assert.deepEqual(g.errors, []);
});

test('at most 4.5 seconds each, the opponent first, and everything put back', async () => {
  const r = await g.run(() => { __own(true); GEAR[1].ent = 'walk'; if (FIN.on) finEnd(); const idle = () => { G.phase = 'serveWait'; G.serveAt = 1e9; for (let i = 0; i < 90; i++) { CLOCK += 1 / 60; tick(); } }, snap = () => ({ bal: W.bal, score: G.score.join(), server: G.server, phase: G.phase, bg: scene.background && scene.background.uuid, fog: Math.round(scene.fog.far - scene.fog.near), sun: [sun.intensity, sun.color.getHex(), ...sun.position.toArray()], hemi: hemi.intensity, cel: CEL_U.celD.value.toArray(), rim: CEL_U.olC.value.toArray().map(v => +v.toFixed(3)), vis: scene.children.filter(o => o.visible).map(o => o.id).join(), y: players.map(p => p.root.position.y), mc: players.map(p => !!p.mc), pos: players.map(p => p.pos.toArray().map(v => +v.toFixed(2))) });
    enStage(); idle(); const a = snap(), T0 = CLOCK, seen = []; entPlay(); let n = 0; while (FIN.on && n++ < 900) { if (seen.at(-1) !== FIN.w) seen.push(FIN.w); CLOCK += 1 / 60; tick(); } const s = CLOCK - T0; idle(); const b = snap(); delete GEAR[1].ent; return { a, b, s, seen, dur: EN.walk.dur }; });
  assert.ok(r.dur <= 4.5, 'lasts ' + r.dur); assert.ok(r.s <= 9.1, 'both last ' + r.s); assert.deepEqual(r.seen, [1, 0]); assert.deepEqual(r.b, r.a);
});

test('a key ends it at once, at any moment, and does not serve', async () => {
  const r = await g.run(() => { __own(true); G.server = 0; return [.05, .5, 1.4, 2.2, 3.12, EN.walk.dur - .05].map(t => { __to(__go() + t); dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { key: ' ', code: 'Space', bubbles: true })); const at = CLOCK; let n = 0; while (FIN.on && n++ < 60) { CLOCK += 1 / 60; tick(); } return [FIN.on, CLOCK - at <= .3, players[0].mc, G.phase]; }); });
  for (const x of r) assert.deepEqual(x, [false, true, null, 'serveWait']);
});

test('nobody serves while it plays; not played with reduced effects or once the match has begun', async () => {
  const r = await g.run(() => { __own(true); const o = []; G.server = 0; __go(); serve(0, 'topspin', 0, 'long', 0, 'spin'); o.push(G.phase); G.server = 1; __to(CLOCK + 3); o.push(G.phase, FIN.on); finEnd();
    G.phase = 'serveWait'; G.score = [3, 2]; entPlay(); o.push(FIN.on); G.score = [0, 0]; const m = window.matchMedia, f = SET.reduceFx; SET.reduceFx = true; window.matchMedia = q => /reduce/.test(q) ? { matches: true, addEventListener() {}, addListener() {} } : m.call(window, q); const calm = finCalm(); entPlay(); o.push(calm, FIN.on); window.matchMedia = m; SET.reduceFx = f; return o; });
  assert.deepEqual(r, ['serveWait', 'serveWait', true, false, true, false]);
});

// measured within each shot: at a cut the camera and the ground under the feet both change
for (const id of ['walk', 'calm', 'lamp', 'tunnel', 'floor']) test('the feet stay where they are put and never sink: ' + id, async () => {
  const r = await g.run(id => { W.own.push('acc:ent:' + id); GEAR[0].ent = id; const o = {}; for (const lefty of [false, true]) { players[0].setGearHand(lefty); __go(); const p = players[0], M = p.mc, K = EN[id], d = .025; let low = 9;
      const at = t => { M.t = t; p.pose(CLOCK, 0, 0); p.root.updateMatrixWorld(true); return [0, 1].map(i => { const q = p.root.getWorldQuaternion(new T.Quaternion()).multiply(M.foot[i]), b = p.root.localToWorld(M.an[i].clone()); return b.clone().add(new T.Vector3(0, -.07, .12).applyQuaternion(q)); }); };
      const cuts = [K.cut, K.cut2, K.cut3], shot = t => cuts.filter(c => t >= c).length, F = [], N = []; for (let t = 0; t < K.dur - .03; t += d) { F.push(at(t + .0005)); N.push(shot(t + .0005)); } let slip = 0; for (const i of [0, 1]) { let a = null; for (let k = 1; k < F.length; k++) { low = Math.min(low, F[k][i].y); if (N[k] !== N[k - 1]) { a = null; continue; } const dn = F[k][i].y < .025 && Math.abs(F[k][i].y - F[k - 1][i].y) < .003; if (!dn) { a = null; continue; } if (!a) a = F[k][i]; const s = Math.hypot(F[k][i].x - a.x, F[k][i].z - a.z); slip = Math.max(slip, s); } } o[lefty ? 'L' : 'R'] = { slip, low }; finEnd(); } players[0].setGearHand(false); return o; }, id);
  console.log(JSON.stringify(r));
  for (const k of ['R', 'L']) { assert.ok(r[k].slip <= .03, k + ' feet ' + r[k].slip); assert.ok(r[k].low >= -.02, k + ' floor ' + r[k].low); }
});

// a steady walk: the body goes forward evenly, hardly rises, and the knees bend straight ahead between hip and foot
for (const id of ['walk', 'calm', 'lamp', 'tunnel', 'floor']) test('walks out without wobbling: ' + id, async () => {
  const r = await g.run(id => { W.own.push('acc:ent:' + id); GEAR[0].ent = id; players[0].setGearHand(false); __go(); const p = players[0], M = p.mc, K = EN[id], z = [], y = []; let knee = 0, sway = 0;
    for (let t = .2; t < K.cut - .03; t += .05) { M.t = t; p.pose(CLOCK, 0, 0); z.push(M.P.z); y.push(M.P.y); sway = Math.max(sway, Math.abs(M.P.x));
      for (const i of [0, 1]) { const a = M.an[i], k = M.kn[i], h = (i ? -1 : 1) * .12; knee = Math.max(knee, Math.abs(k.x - (a.x + h) / 2)); } }
    finEnd(); const v = z.slice(1).map((q, i) => (q - z[i]) / .05); return { v: [Math.min(...v), Math.max(...v)], y: Math.max(...y) - Math.min(...y), sway, knee }; }, id);
  console.log(JSON.stringify(r));
  assert.ok(r.v[0] > .8 && r.v[1] < 1.35 * r.v[0], 'speed ' + r.v); assert.ok(r.y < .04, 'rises ' + r.y); assert.ok(r.sway < .03, 'sways ' + r.sway); assert.ok(r.knee < .09, 'knee ' + r.knee);
});

for (const id of ['lamp', 'tunnel', 'floor']) test('the fitting room plays it without an error: ' + id, async () => {
  const g = await open(app, { width: 1280, height: 720 });
  await g.run((id) => { walInit(); openShop(); CS.cat = 'ent'; CS.sel = 'acc:ent:' + id; csRender(); csPreview(CS.sel); csDetail(); }, id);
  let seen; for (let i = 0; i < 100 && !(seen && seen.on && seen.a > .3); i++) { await g.page.waitForTimeout(200); seen = await g.run((id) => ({ on: !!(PV.enCache[id] && PV.enCache[id].g.visible), a: PV.finW ? PV.finW.a : 0 }), id); }
  assert.equal(seen.on, true); assert.ok(seen.a > .3);
  assert.deepEqual(g.errors, []);
  await g.page.close();
});

test('sold for ping, worn, translated, and shown to an opponent only if it is a real one', async () => {
  const r = await g.run(() => { __own(false); delete GEAR[0].ent; W.bal = 20000; const a = ACC_LIST.find(x => x.key === 'ent'), pr = accPrice(a), ok = accBuy(a), again = accBuy(a), paid = 20000 - W.bal === pr; const base = { blade: GEAR[0].blade, fh: GEAR[0].fh, bh: GEAR[0].bh, fhCol: 'red', bhCol: 'black', ball: 'white', trail: 'none', kit: 'white' };
    takeOppGear({ ...base, ent: 'walk', fin: 'flip' }); const x = [GEAR[1].ent, GEAR[1].fin]; takeOppGear({ ...base, ent: '<b>', fin: 'constructor' }); return { price: a.price, paid, ok, again, x, y: [GEAR[1].ent, GEAR[1].fin] }; });
  assert.deepEqual(r, { price: 7500, paid: true, ok: true, again: false, x: ['walk', 'flip'], y: [undefined, undefined] });
  for (const l of ['en', 'ja', 'zh', 'zht']) assert.equal(await g.run(l => ['입장 연출', '경기를 시작할 때', '상대가 입장 장면을 보고 있어요', ...Object.values(ENT_SHOP).flatMap(f => [f.name, f.desc])].every(t => I18N[l].t[t]), l), true, l);
  assert.deepEqual(g.errors, []);
});

test('an entrance taken out of the game does no harm to someone who owns or wears it', async () => {
  const r = await g.run(() => { const own = W.own; W.own = ['acc:ent:crown', 'acc:ent:neon', 'acc:ent:eclipse']; const o = [];
    for (const id of ['crown', 'neon', 'eclipse', 'random']) { GEAR[0].ent = id; __go(); o.push(FIN.on, enOf(0)); }
    GEAR[0].ent = 'crown'; takeOppGear({ ...GEAR[0] }); o.push('ent' in GEAR[1], ownedCosIds('ent').length); openGear(); gearTab = 'kit'; renderGear(); o.push([...document.querySelectorAll('[data-ent][aria-pressed="true"]')].map(b => b.dataset.ent).join()); closeGear(); W.own = own; delete GEAR[0].ent; return o; });
  assert.deepEqual(r, [false, null, false, null, false, null, false, null, false, 0, '']);
  await g.page.waitForTimeout(300); assert.deepEqual(g.errors, []);
});

test('the character window shows owned entrances, celebrations and skins as the shop does: picture and rarity', async () => {
  const r = await g.run(async () => { const own = W.own; W.own = ACC_LIST.map(accId); delete GEAR[0].ent; openGear(false, 'style'); gearTab = 'pose'; renderGear(); for (let i = 0; i < 100 && document.querySelector('#gearItems img[data-lk]'); i++) await new Promise(r => setTimeout(r, 30));
    const q = s => [...document.querySelectorAll('#gearItems ' + s)], o = { bare: q('.lkc').filter(b => { const i = b.querySelector('img'); return !i || i.src === CS_BLANK; }).map(b => b.textContent) };
    o.rar = ['ent', 'fin'].every(k => q(`[data-${k}]`).filter(b => (k === 'ent' ? ENT_SHOP : FIN_SHOP)[b.dataset[k]]).every(b => b.querySelector('.k2rar').textContent === trS(K2RAR[(k === 'ent' ? ENT_SHOP : FIN_SHOP)[b.dataset[k]].rar][0])));
    o.n = ['ent', 'fin', 'snd', 'arena', 'banner'].map(k => q(`[data-${k}]`).length > 1); q('[data-ent="tunnel"] img')[0].click(); o.worn = [GEAR[0].ent, q('[data-ent="tunnel"]')[0].getAttribute('aria-pressed')]; closeGear(); W.own = own; delete GEAR[0].ent; return o; });
  assert.deepEqual(r, { bare: [], rar: true, n: [true, true, true, true, true], worn: ['tunnel', 'true'] }); assert.deepEqual(g.errors, []);
});

test('hair and outfit pictures are fixed files, and there is one for every item', async () => {
  const r = await g.run(async () => { const bare = [], load = {}; for (const k of ['hair', 'band', 'shorts', 'socks', 'shoes']) { for (const x of OUTFIT[k]) if (!OF_SHEET[k] || !OF_SHEET[k].includes(x.id)) bare.push(k + ':' + x.id);
      load[k] = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i.naturalWidth === 8 * 272 && i.naturalHeight >= 163 * Math.ceil(OF_SHEET[k].length / 8)); i.onerror = () => ok(false); i.src = `kits/of-${k}.webp?${OF_V}`; }); }
    const pic = kit => { GEAR[0].kit = kit; openGear(false, 'style'); gearTab = 'outfit'; renderGear(); const h = [...document.querySelectorAll('#gearItems .ofvis')].map(e => e.innerHTML).join(); closeGear(); return h; }, was = GEAR[0].kit, [a, b] = KITS.filter(k => k.v2), same = pic(a.id) === pic(b.id); GEAR[0].kit = was; return { bare, load, same }; });
  assert.deepEqual(r, { bare: [], load: { hair: true, band: true, shorts: true, socks: true, shoes: true }, same: true }); assert.deepEqual(g.errors, []);
});

test('balls, trails and hit effects are one list each, and tapes you have come before tapes to buy', async () => {
  const r = await g.run(() => { const o = {}, ach = REC.ach, q = s => [...document.querySelectorAll('#gear ' + s)]; REC.ach = Object.fromEntries(Object.keys(ACH_BY).map(k => [k, 1])); openGear(false, 'main'); gearTab = 'ball'; renderGear();
    for (const [sub, key, L] of [['ball', 'ball', BALLS], ['trail', 'trail', TRAILS]]) { q(`[data-ballsub="${sub}"]`)[0].click(); const ids = q(`#gearItems [data-${key}]`).map(b => b.dataset[key]); const want = L.filter(x => achGot(x.reward) && (sub === 'ball' ? ballOpen(x) : !x.price || trailOwn(x))).map(x => x.id); o[sub] = [ids.length > 1, ids.slice().sort().join() === want.sort().join(), ids.some(id => L.find(x => x.id === id).reward)].join(); }
    o.reward = $('gearItems').textContent.includes('보상 아이템'); gearTab = 'deco'; renderGear(); o.tape = [];
    for (const k of ['edge', 'grip']) { q(`[data-tapesub="${k}"]`)[0].click(); o.tape.push([$('edgeRow').hidden, $('gripRow').hidden].join()); const kk = k === 'edge' ? 'e' : 'g', have = q(`#${k}Row [data-deco]`).map(b => b.dataset.v === 'none' || b.getAttribute('aria-pressed') === 'true' || tpHave(kk, b.dataset.v) > 0); o.tape.push(have.lastIndexOf(true) < (have.indexOf(false) < 0 ? 1e9 : have.indexOf(false))); }
    closeGear(); REC.ach = ach; return o; });
  assert.deepEqual(r, { ball: 'true,true,true', trail: 'true,true,true', reward: false, tape: ['false,true', true, 'true,false', true] }); assert.deepEqual(g.errors, []);
  for (const l of ['en', 'ja', 'zh', 'zht']) assert.deepEqual(await g.run(l => ['보유 중', '사서 감기', '1개 써서 감기', '테이프 떼기', '꼬리 효과', '타격 효과', ...EDGES.concat(GRIPS).filter(x => !x.brand).map(x => x.name)].filter(t => !I18N[l].t[t]), l), [], l);
});
