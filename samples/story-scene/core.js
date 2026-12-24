// Plays a scene: beats, camera, balloons, sound, input. The two looks only supply shots, balloons and lettering.
const Story = (() => {
const cv = document.getElementById('cv'), g = cv.getContext('2d'), Q = new URLSearchParams(location.search);
const st = { look: Q.get('look') || 'toon', scene: Q.get('scene') || 'pre', girl: Q.get('girl') === '1', i: 0, t0: 0, shot0: 0, poke0: 0, menu: false, frozen: null, touch: false };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), out = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3), now = () => performance.now() / 1000;
const CPS = 24, beats = () => SCENES[st.scene], LOOKS = {};
let W = 0, H = 0, dpr = 1, hits = [], cache = {}, snd = null, blip = -1;
function shotOf(i) { const B = beats(); while (i > 0 && !B[i].shot) i--; return B[i].shot; }
function resize() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cache = {}; }
// how the 1280x720 picture sits on the screen: whole width on a wide screen, a tighter crop above the words on an upright phone
function layout(S, cut = {}) {
  const up = H > W * 1.1; if (!up) { const k = Math.min(H / 720, W / 1120), w = Math.min(W / k, 1600), y = (H - 720 * k) / 2; return { up, k, x: 0, y, w: W, h: 720 * k, vw: w, vh: 720 }; }
  const m = 10;
  if (S.split) { const [w, h] = S.split.size, gap = 8, k = Math.min((W - m * 2) / w, H * .62 / (h * 2)), x = (W - w * k) / 2, th = h * k * 2 + gap, y = Math.max(56, (H - th - 120) / 2); return { up, k, x, y, w: W, h: th, vw: w, vh: h, parts: S.split.at.map(([x0, y0], i) => ({ x0, y0, w, h, x, y: y + i * (h * k + gap) })) }; }   // two moments of one place, stacked like a comic page
  const pw = (cut.up && cut.up[1]) || S.pw || 620, k = Math.min((W - m * 2) / pw, H * .58 / 720), h = Math.min(720 * k * (S.vh || 1), H * .6); return { up, k, x: m, y: Math.max(58, (H - h - 170) / 2) + (S.over ? 70 : 0), w: W, h, vw: W / k, vh: 720 };
}
function state(T) { // everything a shot needs to know about this moment
  const B = beats(), b = B[st.i], f = st.frozen, bt = f ? f.t : T - st.t0; let me = {}, aj = {}, a0 = st.i; while (a0 > 0 && !B[a0].shot) a0--;
  for (let j = a0; j <= st.i; j++) { if (B[j].me) me = B[j].me; if (B[j].aj) aj = B[j].aj; }
  const n = b.t ? [...b.t].length : 0, shown = b.t ? Math.min(n, Math.floor(Math.max(0, bt - .16) * CPS * (b.big ? 1.5 : 1))) : 0;
  return { now: f ? f.t + st.i * 1.7 + 1 : T, t: bt, beatT: bt, shotT: f ? f.t + (st.i - a0) * 2.5 : T - st.shot0, pokeT: f ? f.t : T - st.poke0, beat: b, cut: B[a0], line: b.t ? { who: b.who, off: b.off, t: b.t } : null, shown, typing: b.t && shown < n, girl: st.girl, win: st.scene === 'win', up: H > W * 1.1,
    me: { eye: .8, px: .5, py: 0, brow: 0, ang: 0, mouth: 'flat', ...me }, aj: { eye: .8, px: -.5, py: 0, brow: 0, ang: 0, mouth: 'flat', ...aj } };
}
function go(i) { const B = beats(); if (i >= B.length) { st.menu = true; return; } const T = now(); if (B[i].shot) st.shot0 = T; if (B[i].poke && !(B[i - 1] || {}).poke) st.poke0 = T; st.i = i; st.t0 = T; blip = -1; if (B[i].sfx) sfx(B[i].sfx); }
function start(scene) { if (scene) st.scene = scene; st.menu = false; st.frozen = null; cache = {}; go(0); }
function next() { const T = now(), b = beats()[st.i], s = state(T); if (st.menu) return; if (b.auto) { if (T - st.t0 > .5) go(st.i + 1); return; } if (s.typing) { if (T - st.t0 > .12) st.t0 = T - .2 - [...b.t].length / CPS; return; } go(st.i + 1); }
function frame() { const T = now(), b = beats()[st.i]; if (!st.menu && !st.frozen) { if (b.auto && T - st.t0 > b.auto / 1000) go(st.i + 1); const s = state(T); if (s.typing && s.shown !== blip && s.shown % 2 === 0) { blip = s.shown; if (/[가-힣]/.test(b.t[s.shown] || '')) voice(b.who); } } draw(T); requestAnimationFrame(frame); }
function draw(T) {
  const L = LOOKS[st.look], S = L.shots[shotOf(st.i)], s = state(T), V = layout(S, s.cut); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = L.ink; g.fillRect(0, 0, W, H);
  L.draw(g, { S, s, V, W, H, dpr, cache, shot: shotOf(st.i), T });
  hits = []; ui(L, s, V);
}
function ui(L, s, V) { const h = clamp(Math.min(W, H) * .075, 30, 42), pad = Math.max(10, h * .35), y = pad; let x = W - pad;
  const chip = (t, on, f) => { const w = L.chip(g, t, x, y, h, on); hits.push([x - w - 4, y - 6, w + 8, h + 12, f]); x -= w + h * .25; };
  if (st.menu) { g.fillStyle = 'rgba(20,14,24,.78)'; g.fillRect(0, 0, W, H); const bh = clamp(H * .1, 44, 64), items = [[st.scene === 'pre' ? '이긴 뒤 장면 보기' : '처음부터 보기', () => start(st.scene === 'pre' ? 'win' : 'pre')], ['이 장면 다시 보기', () => start()], [st.look === 'toon' ? '픽셀로 다시 보기' : '카툰으로 다시 보기', () => { look(st.look === 'toon' ? 'pixel' : 'toon'); start(); }]]; items.forEach(([t, f], i) => { const yy = H / 2 + (i - 1.5) * bh * 1.25, w = L.chip(g, t, W / 2, yy, bh, i === 0, 'center'); hits.push([W / 2 - w / 2, yy, w, bh, f]); }); return; }
  chip('건너뛰기', false, () => { st.menu = true; }); chip(st.girl ? '여' : '남', false, () => { st.girl = !st.girl; }); chip('픽셀', st.look === 'pixel', () => look('pixel')); chip('카툰', st.look === 'toon', () => look('toon')); st.chipX = x; st.chipB = y + h;
}
function look(l) { st.look = l; cache = {}; }
// ---------- sound: small, all made here ----------
let ac = null, mst, noise;
function audio() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || webkitAudioContext)(); mst = ac.createGain(); mst.gain.value = .5; mst.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { ac = null; } }
const tone = (f, dt, dur, v, type = 'sine', f2) => { if (!ac) return; const t = ac.currentTime + dt, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .004); a.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(a).connect(mst); o.start(t); o.stop(t + dur + .02); };
const hiss = (f, q, dt, dur, v, f2) => { if (!ac) return; const t = ac.currentTime + dt, n = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(); n.buffer = noise; n.loop = true; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .008); a.gain.exponentialRampToValueAtTime(.0004, t + dur); n.connect(b).connect(a).connect(mst); n.start(t); n.stop(t + dur + .02); };
const ball = (dt, v = .4) => { tone(1180, dt, .07, v, 'triangle', 900); hiss(3200, 2, dt, .02, v * .5); };
function voice(w) { const f = { aj: 128, me: st.girl ? 290 : 205, dv: 170 }[w]; tone(f * (1 + (Math.random() - .5) * .16), 0, .055, .05, 'triangle', f * .86); }
function sfx(k) { if (!ac) return;
  if (k === 'bell') { hiss(420, 1.2, 0, .3, .12, 240); for (const d of [.12, .3, .52]) { tone(2093, d, .7, .11); tone(3340, d, .4, .05); } }
  else if (k === 'pop') tone(320, 0, .1, .16, 'sine', 760); else if (k === 'zip') hiss(900, 3, 0, .38, .2, 4200); else if (k === 'flake') { hiss(1800, 3, .28, .05, .3); hiss(2600, 4, .85, .04, .1); }
  else if (k === 'think') { tone(196, .2, .12, .14, 'square'); tone(196, 1.1, .12, .14, 'square'); tone(196, 1.95, .12, .14, 'square'); for (let i = 0; i < 7; i++) tone(90 + (i % 3) * 26, 2.2 + i * .09, .13, .22, 'sawtooth', 62); }
  else if (k === 'serve') { ball(.5, .3); ball(1.05, .6); } else if (k === 'slurp') { hiss(700, 2, .5, .9, .1, 1300); tone(110, 1.5, .2, .3, 'sine', 60); } else if (k === 'can') { hiss(2600, 1, .3, .06, .4); tone(1400, .3, .12, .1, 'square', 700); hiss(5200, 1, .42, .5, .12); } else if (k === 'grab') { hiss(500, 1.5, .1, .16, .4, 200); hiss(1500, 2, .32, .12, .2); } else if (k === 'vend') { hiss(3000, 3, .35, .03, .3); tone(130, .95, .12, .4, 'triangle', 70); hiss(900, 2, .95, .1, .35); tone(150, 1.2, .07, .2, 'triangle', 90); } else if (k === 'dawn') { for (const [d, f] of [[.1, 2900], [.25, 3300], [.6, 3000], [.72, 3400]]) tone(f, d, .09, .05, 'sine', f * 1.2); hiss(1400, 1, 1.05, .14, .25, 3200); ball(1.2, .8); } else if (k === 'hush') hiss(180, 1, 0, 1.4, .1); }
// ---------- input ----------
cv.addEventListener('pointerdown', e => { audio(); for (const [x, y, w, h, f] of hits) if (e.clientX >= x && e.clientX <= x + w && e.clientY >= y && e.clientY <= y + h) { f(); return; } next(); });
addEventListener('keydown', e => { audio(); if (e.key === 'Escape') { st.menu = true; return; } if (e.repeat) return; if ([' ', 'Enter', 'ArrowRight'].includes(e.key)) { e.preventDefault(); if (st.menu) hits[0] && hits[0][4](); else next(); } });
addEventListener('resize', resize);
return { LOOKS, st, clamp, out, start, resize, frame, draw, state, shotOf, freeze(scene, i, t, lk, girl) { st.scene = scene; st.i = i; st.frozen = { t }; st.look = lk || st.look; st.girl = !!girl; st.menu = false; cache = {}; draw(now()); }, boot() { resize(); start(); frame(); } };
})();
// words broken into lines at spaces
function wrapWords(m, t, max) { const full = wrapAt(m, t, max); for (let w = max; w > max * .4; w -= max * .04) { const L = wrapAt(m, t, w); if (L.length > full.length || L.some(r => m(r) > w)) break; full.splice(0, 9, ...L); } return full; }   // lines of even length
function wrapAt(m, t, max) { const L = []; let cur = ''; for (const w of t.split(' ')) { const n = cur ? cur + ' ' + w : w; if (m(n) > max && cur) { L.push(cur); cur = w; } else cur = n; } if (cur) L.push(cur); return L; }

// ---------- the cartoon look on screen ----------
// a close-up is the same set with the camera moved in
const focusOf = (S, s) => s.cut.up ? s.cut.up[0] : S.focus;   // upright: which part of the picture to keep
function camOf(S, s) { const c = s.cut; if (!c.close) return S.cam(s.shotT, s.up); const [x, y, z] = c.close; return { x: x + (s.up && c.shot === 'aj' ? 36 : 0), y, z: z + (c.push ? Math.min(s.shotT, 4) * .05 : s.shotT * .008), close: 1 }; }
Story.LOOKS.toon = { shots: ToonShots, ink: Toon.INK,
  draw(g, o) { const { S, s, V, W, H, dpr, cache } = o, B = S.tall ? [-160, -300, 1440, 800] : [-160, -20, 1440, 740], cam = camOf(S, s), res = Math.min(V.k * dpr * Math.ceil(cam.z * 4) / 4, 2.4), key = o.shot + res.toFixed(1);
    const mk = () => { const c = document.createElement('canvas'); c.width = Math.ceil((B[2] - B[0]) * res); c.height = Math.ceil((B[3] - B[1]) * res); return c; };
    const paint = (c, fn, fr, j) => { const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(res, 0, 0, res, -B[0] * res, -B[1] * res); Toon.begin(x, fr, j); fn(); };
    if (cache.key !== key) { cache.key = key; cache.bg = cache.bg && cache.bg.width === Math.ceil((B[2] - B[0]) * res) && cache.bg.height === Math.ceil((B[3] - B[1]) * res) ? cache.bg : mk(); paint(cache.bg, () => S.bg(s), 3, .8); cache.fr = null; cache.fg = cache.fg && cache.fg.width === cache.bg.width && cache.fg.height === cache.bg.height ? cache.fg : mk(); }
    const fr = Math.floor(s.now * 12); if (cache.fr !== fr) { cache.fr = fr; paint(cache.fg, () => S.fg(s), Math.floor(fr / 3) % 4, 1); }   // drawn on twos, the line boils slower
    const fx = V.up && !cam.close ? focusOf(S, s) : 640; if (V.up) this.page(g, W, H); if (V.parts) { this.parts(g, V, [cache.bg, cache.fg], B, res, cam); } else { g.save(); g.beginPath(); g.rect(V.x, V.y, V.w - V.x * 2, V.h); g.clip(); const put = (c, z) => { const k = V.k * z; g.drawImage(c, V.w / 2 + (B[0] - cam.x - (fx - 640)) * k, V.y + V.h / 2 + (B[1] - cam.y) * k, (B[2] - B[0]) * k, (B[3] - B[1]) * k); };
    put(cache.bg, cam.z); put(cache.fg, cam.z); g.restore(); if (V.up) { Toon.begin(g, Math.floor(s.now * 3) % 3, .7); Toon.box(V.x, V.y, V.w - V.x * 2, V.h, null, 7); } }
    const pt = V.parts && V.parts[s.line && s.line.who === 'aj' ? 1 : 0], sc = (x, y) => pt ? [pt.x + (x - pt.x0) * V.k, pt.y + (y - pt.y0) * V.k] : [V.w / 2 + (x - cam.x - (fx - 640)) * V.k * cam.z, V.y + V.h / 2 + (y - cam.y) * V.k * cam.z];
    if (s.line) this.balloon(g, o, sc); },
  parts(g, V, L, B, res, cam) { for (const p of V.parts) { const w = p.w * V.k, h = p.h * V.k; g.save(); g.beginPath(); g.rect(p.x, p.y, w, h); g.clip(); for (const c of L) g.drawImage(c, p.x + (B[0] - p.x0 - cam.x + 640) * V.k, p.y + (B[1] - p.y0) * V.k, (B[2] - B[0]) * V.k, (B[3] - B[1]) * V.k); g.restore(); Toon.begin(g, Math.floor(Story.st.now * 3) % 3 || 0, .7); Toon.box(p.x, p.y, w, h, null, 7); } },
  page(g, W, H) { const C = Toon.C; g.fillStyle = C.must; g.fillRect(0, 0, W, H); g.fillStyle = C.mustD; const d = 15; for (let y = 0, r = 0; y < H + d; y += d * .87, r++) { const k = Math.pow(Math.abs(y / H - .42) * 1.7, 1.5) * d * .52; if (k > .6) for (let x = r % 2 ? d / 2 : 0; x < W + d; x += d) { g.beginPath(); g.arc(x, y, k, 0, 7); g.fill(); } } },
  balloon(g, { S, s, V, W, H }, sc) { const L = s.line, big = s.beat.big, fs = V.up ? Math.min(W * .066, 34) : Math.max(17, 39 * V.k), F = `${fs * (big ? 1.12 : 1)}px Jua`; g.font = F; const lh = fs * 1.36 * (big ? 1.1 : 1), max = V.up ? W * .74 : Math.min(470 * V.k, W * .42), rows = wrapWords(t => g.measureText(t).width, L.t, max), tw = Math.max(...rows.map(r => g.measureText(r).width)), w = tw + fs * 1.7, h = rows.length * lh + fs * 1.15;
    let [bx, by] = V.up ? [W / 2, V.y + V.h + h / 2 + fs * .9] : (s.cut.close ? (L.who === 'aj' ? [W * .24, V.y + V.h * .26] : [W * .76, V.y + V.h * .28]) : sc(...(s.beat.bal || S.bal[L.who]))); bx = Story.clamp(bx, w / 2 + 14, W - w / 2 - 14); by = Story.clamp(by, h / 2 + (V.up ? 0 : 14 + (bx + w / 2 > (Story.st.chipX || 1e9) - 10 ? Story.st.chipB : 0)), H - h / 2 - 14); if (V.up) by = S.over ? V.y - h / 2 - fs * .8 : Math.min(by, H - h / 2 - 20);
    let [mx, my] = sc(...(s.beat.mouth || S.mouth[L.who])); mx = Story.clamp(mx, 6, W - 6); my = Math.max(my, 6); if (V.up) { if (!S.over) my = V.y + V.h - fs * 1.6; mx = Story.clamp(mx, W * .14, W * .86); }
    const q = s.t / .16, z = q < 1 ? .6 + .52 * q : 1 + .12 * Math.exp(-(q - 1) * 3) * Math.cos((q - 1) * 5) * (q < 4 ? 1 : 0); const fr = Math.floor(s.now * 4) % 4;
    g.save(); g.translate(bx, by); g.scale(z, z); const u = fs / 39; Toon.begin(g, fr, u);
    const a = Math.atan2(my - by, mx - bx), D = Math.hypot(mx - bx, my - by), reach = L.off ? D : D * (V.up ? .8 : .92), P = [], n = big ? 26 : 16, tail = [];
    for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, e = .62, x = Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), e) * w / 2, y = Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), e) * h / 2, k = big ? (i % 2 ? 1.2 : 1.0) : 1; P.push([x * (big ? 1 + (k - 1) * .5 : 1), y * k, big ? 1 : 0]); }
    // body and tail as one outline: tail first with a line, body over it, then the seam painted out
    const bw = Math.min(h, w) * .2, nx = -Math.sin(a), ny = Math.cos(a), ex = Math.cos(a) * Math.min(w, h) * .3, ey = Math.sin(a) * Math.min(w, h) * .3, tx = Math.cos(a) * reach, ty = Math.sin(a) * reach, bend = 14 * u, T3 = [[ex + nx * bw, ey + ny * bw, 1], [(ex + tx) / 2 + nx * (bw * .55 + bend), (ey + ty) / 2 + ny * (bw * .55 + bend)], [tx, ty, 1], [(ex + tx) / 2 - nx * (bw * .55 - bend), (ey + ty) / 2 - ny * (bw * .55 - bend)], [ex - nx * bw, ey - ny * bw, 1]];
    const col = '#fffaf0', lw = 5.5 * u; Toon.blob(T3, col, lw); Toon.begin(g, fr, u); Toon.blob(P, col, lw); g.save(); g.beginPath(); const sh = P.map(p => [p[0] * .985, p[1] * .985]); g.restore(); Toon.begin(g, fr, 0); Toon.flat([[ex * .4 + nx * bw * .82, ey * .4 + ny * bw * .82, 1], [ex + (tx - ex) * .5 + nx * (bw * .55 + bend) - nx * lw, ey + (ty - ey) * .5 + ny * (bw * .55 + bend) - ny * lw], [ex + (tx - ex) * .5 - nx * (bw * .55 - bend) + nx * lw, ey + (ty - ey) * .5 - ny * (bw * .55 - bend) + ny * lw], [ex * .4 - nx * bw * .82, ey * .4 - ny * bw * .82, 1]], col);
    g.font = F; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = Toon.INK; let k = s.shown; rows.forEach((r, i) => { const c = [...r], v = c.slice(0, Math.max(0, k)).join(''); k -= c.length + 1; g.fillText(v, -g.measureText(r).width / 2, (i - (rows.length - 1) / 2) * lh + fs * .04); });
    if (!s.typing) { const d = Math.sin(s.now * 6) * 2 * u; Toon.begin(g, 0, 0); Toon.poly([[w / 2 - fs * .95, h / 2 - fs * .62 + d], [w / 2 - fs * .5, h / 2 - fs * .62 + d], [w / 2 - fs * .725, h / 2 - fs * .3 + d]], Toon.C.red, 0); } g.restore(); },
  chip(g, t, x, y, h, on, al) { g.font = `${h * .46}px Jua`; const w = g.measureText(t).width + h * .8, x0 = al ? x - w / 2 : x - w; g.fillStyle = on ? Toon.C.must : 'rgba(29,20,32,.8)'; g.beginPath(); g.roundRect(x0, y, w, h, h * .28); g.fill(); g.lineWidth = 2; g.strokeStyle = on ? Toon.INK : 'rgba(253,246,230,.5)'; g.stroke(); g.fillStyle = on ? Toon.INK : Toon.C.white; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x0 + w / 2, y + h * .53); return w; } };
