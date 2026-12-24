// Cartoon look: everything is drawn in code with a brush line that changes width and "boils" a little, on flat two-tone colour.
const Toon = (() => {
let c, boil = 0, amp = 1, nseq = 0;
const INK = '#1d1420';
const C = { cream:'#f4e2ba', creamD:'#dcc08c', mint:'#7fb8a4', mintD:'#5d9486', teal:'#1f5458', tealD:'#153b42', red:'#d8432f', redD:'#a82c2a', must:'#eba92f', mustD:'#c07f1e',
  sky:'#8ecbd0', skinA:'#e2a274', skinAD:'#c27e56', skinM:'#f0c39a', skinMD:'#d49b72', hair:'#2a1f2c', white:'#fdf6e6', whiteD:'#d9cdb9', navy:'#2f3e63', navyD:'#212b49', grey:'#a7a39a', greyD:'#827d78', wood:'#c68a4d', woodD:'#9a6233', green:'#2f7a5c', greenD:'#205843' };
const hsh = (a, b) => { let h = Math.imul(a * 374761 + b * 668265 + 1013, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 - .5; };
function begin(ctx, frame, jitter) { c = ctx; boil = frame; amp = jitter ?? 1; nseq = 0; c.lineJoin = c.lineCap = 'round'; }
// a smooth curve through the points; a third value of 1 makes that point a corner
function curve(P, closed) {
  const id = ++nseq, n = P.length, Q = P.map((p, i) => [p[0] + hsh(id * 31 + i, boil) * 1.7 * amp, p[1] + hsh(id * 57 + i, boil + 9) * 1.7 * amp, p[2] || 0]), out = [];
  const at = i => closed ? Q[(i + n) % n] : Q[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i), b = at(i + 1), p = a[2] ? a : at(i - 1), q = b[2] ? b : at(i + 2);
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(3, Math.min(14, d / 9 | 0));
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, s = .5;
      out.push([0, 1].map(m => (2 * t3 - 3 * t2 + 1) * a[m] + (t3 - 2 * t2 + t) * s * (b[m] - p[m]) + (-2 * t3 + 3 * t2) * b[m] + (t3 - t2) * s * (q[m] - a[m]))); }
  }
  if (!closed) out.push(at(n - 1).slice(0, 2)); return out;
}
function trace(S, closed) { c.beginPath(); S.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (closed) c.closePath(); }
// the brush: heavier on the lower right, thin where the light falls
function brush(S, w, closed, col) {
  const n = S.length, L = [], R = []; let area = 0;
  if (closed) for (let i = 0; i < n; i++) { const a = S[i], b = S[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const sg = area < 0 ? -1 : 1, W = [];
  for (let i = 0; i < n; i++) { const a = closed ? S[(i + n - 1) % n] : S[Math.max(0, i - 1)], b = closed ? S[(i + 1) % n] : S[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; const nx = dy / d, ny = -dx / d;
    let k; if (closed) k = .62 + .62 * Math.max(0, (nx * .45 + ny * .89) * sg); else { const t = i / (n - 1); k = .3 + .85 * Math.sin(Math.PI * Math.min(1, .12 + t * .8)); }
    W.push([S[i], nx, ny, k]); }
  for (let i = 0; i < n; i++) { let k = 0; for (let j = -2; j <= 2; j++) k += W[closed ? (i + j + n) % n : Math.max(0, Math.min(n - 1, i + j))][3]; k = k / 5 * w / 2; const [p, nx, ny] = W[i]; L.push([p[0] + nx * k, p[1] + ny * k]); R.push([p[0] - nx * k, p[1] - ny * k]); }
  c.fillStyle = col || INK; c.beginPath();
  const run = A => A.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
  if (closed) { run(L); c.closePath(); run(R.reverse()); c.closePath(); c.fill('evenodd'); c.strokeStyle = col || INK; c.lineWidth = w * .3; trace(S, true); c.stroke(); }
  else { run(L); R.reverse().forEach(p => c.lineTo(p[0], p[1])); c.closePath(); c.fill(); }
}
// a filled shape with a brush outline. inner(): anything drawn clipped inside it (shadow, pattern) before the line goes on
function blob(P, fill, w = 5, inner) { const S = curve(P, true); trace(S, true); if (fill) { c.fillStyle = fill; c.fill(); }
  if (inner) { c.save(); trace(S, true); c.clip(); inner(); c.restore(); } if (w) brush(S, w, true); }
const line = (P, w = 4, col) => brush(curve(P, false), w, false, col);
const flat = (P, fill) => { trace(curve(P, true), true); c.fillStyle = fill; c.fill(); };
const ell = (x, y, rx, ry, fill, w = 5, rot = 0, inner) => { const P = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, u = Math.cos(a) * rx, v = Math.sin(a) * ry; P.push([x + u * Math.cos(rot) - v * Math.sin(rot), y + u * Math.sin(rot) + v * Math.cos(rot)]); } w ? blob(P, fill, w, inner) : flat(P, fill); };
const box = (x, y, w, h, fill, lw = 5, inner) => blob([[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]], fill, lw, inner);
const poly = (P, fill, lw = 5, inner) => blob(P.map(p => [p[0], p[1], 1]), fill, lw, inner);
// an arm or a leg: a bent tube with an outline
function limb(P, w0, w1, fill, lw = 5, sh) {
  const S = curve(P, false), n = S.length, L = [], R = [];
  for (let i = 0; i < n; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / d, ny = -(b[0] - a[0]) / d, k = (w0 + (w1 - w0) * i / (n - 1)) / 2; L.push([S[i][0] + nx * k, S[i][1] + ny * k]); R.push([S[i][0] - nx * k, S[i][1] - ny * k]); }
  const cap = (p, a, r) => [-.9, -.45, 0, .45, .9].map(k => [p[0] + Math.cos(a + k * 1.45) * r, p[1] + Math.sin(a + k * 1.45) * r]);
  const e = S[n - 1], f = S[Math.max(0, n - 3)], g = S[0], h = S[Math.min(n - 1, 2)];
  const T = L.concat(cap(e, Math.atan2(e[1] - f[1], e[0] - f[0]), w1 / 2), R.reverse(), cap(g, Math.atan2(g[1] - h[1], g[0] - h[0]), w0 / 2)); trace(T, true); c.fillStyle = fill; c.fill();
  if (sh) { c.save(); trace(T, true); c.clip(); c.translate(0, w1 * .42); trace(T, true); c.fillStyle = sh; c.fill(); c.restore(); }
  if (lw) brush(T, lw, true);
}
const at = (x, y, s, r, f) => { c.save(); c.translate(x, y); if (r) c.rotate(r); if (s !== 1) Array.isArray(s) ? c.scale(s[0], s[1]) : c.scale(s, s); f(); c.restore(); };

// ---------- hands ----------  four fat fingers, as in old TV cartoons. kind: fist, open, hold, point
function hand(x, y, r, s, kind, skin, sd) { at(x, y, s, r, () => {
  if (kind === 'open') { for (const [a, l] of [[-.55, 38], [-.18, 46], [.18, 44]]) limb([[14 * Math.cos(a), 14 * Math.sin(a) * 1.6], [(14 + l) * Math.cos(a), (14 + l) * Math.sin(a) * 1.1]], 17, 15, skin, 4); limb([[2, -16], [14, -40]], 17, 14, skin, 4); ell(4, 0, 27, 25, skin, 4); flat([[-14, -20], [18, -20], [24, 14], [-10, 20]], skin); line([[16, -4], [8, 6], [6, 16]], 2.5); }
  else if (kind === 'hold') { ell(4, 0, 27, 27, skin, 4.5); for (const [yy, l] of [[-15, 24], [1, 27], [16, 22]]) blob([[l - 26, yy - 7], [l, yy - 8], [l + 9, yy], [l, yy + 8], [l - 26, yy + 7]], skin, 3.5); }
  else if (kind === 'point') { limb([[8, -10], [58, -14]], 17, 13, skin, 4); ell(2, 0, 26, 24, skin, 4); line([[14, 0], [22, 4]], 3); line([[10, 12], [18, 15]], 3); flat([[0, -18], [20, -16], [18, -5], [2, -4]], skin); }
  else { ell(4, 0, 27, 24, skin, 4.5); line([[18, -9], [28, -8]], 3); line([[19, 2], [30, 3]], 3); line([[17, 12], [26, 13]], 3); }
}); }

// ---------- eyes ----------
function eye(x, y, rx, ry, o, px, py, pr, skin, lidW = 5, bag) { // o: 0 closed .. 1 open, more than 1: wide
  if (o < .12) { line([[x - rx, y], [x, y + ry * .35], [x + rx, y]], lidW + .5); return; }
  const h = ry * Math.min(o, 1.35);
  ell(x, y, rx, Math.max(h, 5), C.white, lidW * .75, 0, () => { c.fillStyle = INK; c.beginPath(); c.ellipse(x + px * rx * .55, y + py * h * .5, pr, pr * 1.08, 0, 0, 7); c.fill(); c.fillStyle = C.white; c.beginPath(); c.arc(x + px * rx * .55 + pr * .35, y + py * h * .5 - pr * .4, pr * .28, 0, 7); c.fill(); });
  if (o < .85) { line([[x - rx - 3, y - h * .75], [x, y - h - 1], [x + rx + 3, y - h * .75]], lidW + 2); }
  if (bag) line([[x - rx * .8, y + h + 7], [x, y + h + 11], [x + rx * .7, y + h + 6]], 2.6);
}
function mouth(x, y, kind, s = 1, dir = 1) { at(x, y, [s * dir, s], 0, () => {
  const inside = (P, tongue) => blob(P, '#6d1f2b', 4, () => { flat(tongue, '#d8625b'); });
  if (kind === 'a') inside([[-24, -6], [0, -10], [26, -8], [22, 18], [2, 28], [-18, 18]], [[-14, 20], [4, 10], [20, 18], [4, 34]]);
  else if (kind === 'e') blob([[-28, -6], [0, -5], [30, -9], [24, 9], [0, 13], [-24, 8]], C.white, 4, () => { c.fillStyle = '#6d1f2b'; c.fillRect(-40, 3, 80, 20); });
  else if (kind === 'o') inside([[-10, -8], [8, -9], [14, 5], [4, 17], [-9, 11]], [[-6, 12], [4, 8], [10, 14], [2, 20]]);
  else if (kind === 'grin') { blob([[-40, -8], [0, 0], [42, -14], [32, 14], [2, 24], [-28, 14]], C.white, 4.5, () => { c.fillStyle = INK; c.fillRect(-50, 6, 110, 2.5); for (const q of [-18, 0, 18]) c.fillRect(q, -12, 2, 40); }); }
  else if (kind === 'smile') { line([[-26, -5], [0, 8], [28, -8]], 5); line([[25, -14], [32, -6]], 3); }
  else if (kind === 'wave') line([[-26, 2], [-12, -5], [0, 3], [13, -4], [26, 3]], 4.5);
  else if (kind === 'side') { line([[-20, 4], [4, 3], [26, -7]], 5); }
  else if (kind === 'frown') line([[-24, 7], [0, -5], [24, 6]], 5);
  else line([[-20, 1], [0, 2], [20, -1]], 5);
}); }

// ---------- the man from the hall: a pear with a moustache. head faces left ----------
function ajHead(o) { // o: eye, px, py, brow, tilt, mouth, chew
  const e = { eye: 1, px: -.4, py: 0, brow: 0, ang: 0, mouth: 'flat', ...o }, S = C.skinA, D = C.skinAD; e.ang = -e.ang;   // ang: above 0 angry, below 0 worried
  // ear
  blob([[84, -140], [112, -150], [124, -122], [108, -92], [86, -96]], S, 5, () => flat([[100, -140], [130, -130], [118, -92], [92, -96]], D)); line([[96, -132], [109, -126], [101, -110]], 3);
  // head
  blob([[-4, -248], [52, -238], [84, -196], [92, -132], [108, -76], [104, -28], [56, 6], [-22, 10], [-82, -10], [-102, -50], [-92, -100], [-86, -168], [-58, -230]], S, 6.5, () => {
    flat([[70, -240], [130, -200], [130, 20], [-20, 40], [-90, 14], [-60, -6], [20, -12], [72, -46], [70, -130]], D); });
  // stubble
  c.fillStyle = 'rgba(70,40,40,.28)'; for (let i = 0; i < 26; i++) { const a = hsh(i, 5) * 150, b = hsh(i, 8) * 34; c.beginPath(); c.arc(-4 + a, -12 + b, 1.7, 0, 7); c.fill(); }
  // back hair and the famous comb-over
  blob([[60, -226], [92, -196], [104, -150], [98, -112], [82, -120], [78, -160], [62, -188]], C.hair, 4);
  for (const [a, b, d] of [[-236, -262, -226], [-224, -250, -208], [-212, -236, -192]]) line([[76, a + 26], [30, b + 6], [-30, b + 10], [-74, d + 20]], 6.5, C.hair);
  line([[20, -250], [2, -276], [-22, -272]], 4.5, C.hair);
  // eyes and brows
  const by = -186 - e.brow * 16;
  eye(-58, -150, 22, 25, e.eye, e.px, e.py, 7.5, S, 5, true); eye(6, -150, 25, 27, e.eye, e.px, e.py, 7.5, S, 5, true);
  if (e.eye < .12) { line([[24, -146], [40, -152]], 3); line([[26, -141], [42, -140]], 3); }
  blob([[-84, by + 6 + e.ang * 9], [-62, by - 7], [-36, by - 1 - e.ang * 9], [-38, by + 9 - e.ang * 9], [-62, by + 6], [-82, by + 14 + e.ang * 9]], C.hair, 2);
  blob([[-18, by + 0 - e.ang * 9], [8, by - 9], [40, by + 4 + e.ang * 9], [38, by + 12 + e.ang * 9], [8, by + 4], [-17, by + 10 - e.ang * 9]], C.hair, 2);
  // mouth under the moustache, then nose
  const M = { a: 'a', e: 'e', o: 'o', grin: 'grin' }[e.mouth]; mouth(-34, -38, M || e.mouth, .95, -1);
  blob([[-34, -74], [-6, -70], [24, -48], [18, -42], [-10, -48], [-34, -52], [-62, -46], [-86, -38], [-90, -46], [-66, -68]], C.hair, 3);
  blob([[-34, -146, 0], [-50, -128], [-92, -118], [-108, -92], [-92, -68], [-60, -64], [-34, -72], [-28, -90]], S, 5.5, () => flat([[-100, -80], [-60, -84], [-30, -100], [-20, -60], [-60, -50], [-110, -60]], D));
  flat([[-40, -146], [-28, -140], [-26, -84], [-42, -78], [-56, -112]], S); line([[-46, -82], [-38, -92], [-40, -102]], 3.4);
  flat([[-92, -106], [-82, -112], [-78, -104], [-88, -98]], '#f3c39b');
}
// from behind, a little bald spot
function ajBack() { const S = C.skinA; blob([[-108, -140], [-86, -146], [-88, -98], [-106, -96]], S, 5); blob([[108, -140], [86, -146], [88, -98], [106, -96]], S, 5);
  blob([[0, -248], [56, -236], [88, -190], [96, -120], [100, -40], [54, 4], [0, 8], [-54, 4], [-100, -40], [-96, -120], [-88, -190], [-56, -236]], S, 6.5, () => flat([[40, -260], [130, -200], [130, 40], [-60, 40], [30, -10], [66, -90]], C.skinAD));
  blob([[0, -196], [54, -214], [88, -180], [96, -110], [78, -84], [40, -92], [0, -84], [-40, -92], [-78, -84], [-96, -110], [-88, -180], [-54, -214]], C.hair, 4); for (const a of [-250, -238, -226]) line([[-62, a + 28], [0, a], [66, a + 26]], 5, C.hair); line([[-40, -30], [0, -22], [40, -30]], 3); line([[-30, -12], [0, -6], [30, -12]], 3); }
// torso from the neck down to the lap; origin at the neck
function ajTorso(o = {}) { const T = '#9ba7ad', D = '#77848e';
  blob([[-40, -4], [40, -4], [104, 18], [142, 70], [164, 190], [176, 310], [150, 392], [60, 420], [-50, 420], [-146, 396], [-182, 316], [-168, 196], [-134, 76], [-100, 20]], T, 6.5, () => {
    flat([[60, -20], [180, 40], [210, 440], [-120, 450], [-130, 398], [30, 380], [118, 280], [106, 120]], D); if (!o.back) { } });
  if (!o.back) { line([[-30, 330], [-6, 338], [18, 332]], 3.5); 
    // the shirt of some club outing
    c.save(); c.fillStyle = '#5b6670'; c.font = '700 27px Jua'; c.textAlign = 'center'; c.rotate(-.03); c.fillText('한마음 산악회', -10, 214); c.restore(); }
  // towel
  if (!o.back) { blob([[-60, -16], [-20, 12], [30, 10], [66, -18], [92, 0], [74, 40], [66, 150], [24, 152], [30, 52], [-6, 54], [-44, 46], [-46, 126], [-88, 122], [-84, 34], [-88, 4]], C.white, 5, () => { flat([[70, -20], [100, 0], [70, 170], [44, 160], [52, 40]], C.whiteD); c.fillStyle = C.red; c.fillRect(-100, 100, 60, 7); c.fillRect(16, 128, 60, 7); }); }
  else blob([[-84, -14], [0, 12], [84, -14], [104, 16], [50, 46], [0, 52], [-50, 46], [-104, 16]], C.white, 5, () => flat([[20, 30], [110, 0], [100, 60], [0, 60]], C.whiteD));
}

// ---------- the player: a beanpole in a hoodie. head faces right. girl: a ponytail ----------
function meHead(o) {
  const e = { eye: .8, px: .4, py: 0, brow: 0, ang: 0, mouth: 'flat', girl: false, ...o }, S = C.skinM, D = C.skinMD, H = C.hair; e.ang = -e.ang;
  if (e.girl) blob([[-44, -226], [-90, -250], [-142, -214], [-152, -140], [-132, -74], [-118, -88], [-104, -150], [-70, -186]], H, 5);
  blob([[-60, -130], [-86, -136], [-94, -108], [-78, -84], [-58, -92]], S, 5); line([[-80, -122], [-68, -114], [-74, -102]], 3);
  blob([[4, -232], [50, -214], [72, -166], [74, -118], [76, -70], [58, -26], [26, 0], [-14, -2], [-48, -34], [-66, -90], [-70, -160], [-44, -216]], S, 6, () => flat([[-80, -200], [-52, -110], [-40, -60], [4, -14], [40, -10], [30, 14], [-90, 10]], D));
  const by = -164 - e.brow * 15;
  eye(6, -124, 20, 23, e.eye, e.px, e.py, 6.8, S, 5); eye(58, -124, 16, 22, e.eye, e.px, e.py, 6.8, S, 5);
  line([[-18, by + 6 + e.ang * 8], [6, by - 3], [28, by + 1 - e.ang * 8]], 9); line([[46, by + 1 - e.ang * 8], [60, by - 3], [76, by + 5 + e.ang * 8]], 9);
  // nose, blush, mouth
  line([[42, -112], [62, -88], [50, -78], [38, -80]], 4.6); flat([[-26, -84], [-8, -90], [2, -80], [-14, -72]], 'rgba(214,90,70,.28)');
  mouth(32, -42, e.mouth, .78, 1);
  if (e.sweat) for (const [x, y] of [[-34, -128], [70, -52], [-20, -44]]) blob([[x, y - 13, 1], [x + 8, y + 2], [x, y + 9], [x - 8, y + 2]], '#a9dce4', 3);
  // hair: one big flat mass with a few cut-outs, bed hair on top
  if (e.girl) { blob([[-72, -98], [-90, -170], [-66, -232], [-6, -256], [54, -240], [88, -196], [86, -150], [70, -186], [40, -200], [46, -172], [14, -196], [-14, -190], [-34, -158], [-52, -150], [-56, -108]], H, 5); blob([[-58, -236], [-38, -252], [-28, -232], [-44, -218]], C.must, 4); }
  else { blob([[-66, -98], [-88, -150], [-84, -206], [-104, -222, 1], [-70, -236], [-62, -266, 1], [-26, -252], [-8, -284, 1], [18, -254], [62, -258, 1], [76, -226], [104, -206, 1], [84, -188], [80, -150, 1], [58, -186], [44, -158, 1], [22, -190], [0, -160, 1], [-22, -186], [-44, -152], [-50, -112]], H, 5); }
  line([[-52, -206], [-30, -224], [-4, -228]], 4, '#5a4660');
}
function meTorso(o = {}) { const T = C.red, D = C.redD;
  // backpack behind
  if (!o.noPack) blob([[-70, 40], [-130, 60], [-158, 150], [-150, 300], [-110, 350], [-60, 340]], C.must, 6, () => flat([[-170, 200], [-100, 220], [-60, 360], [-170, 380]], C.mustD));
  blob([[-34, 0], [34, 0], [72, 20], [94, 74], [98, 220], [102, 400], [-92, 400], [-94, 220], [-98, 80], [-74, 22]], T, 6, () => flat([[-110, 40], [-58, 60], [-50, 410], [-120, 420]], D));
  // pocket, hood, strings, strap
  blob([[-38, 292], [66, 288], [88, 372], [-58, 376]], T, 4); blob([[-66, 20], [-40, -18], [0, 4], [40, -18], [66, 16], [46, 54], [6, 66], [-40, 56]], T, 5, () => flat([[-30, 6], [0, 14], [34, 4], [26, 44], [6, 52], [-20, 44]], D));
  line([[-8, 56], [-12, 118]], 5, C.white); line([[22, 56], [26, 106]], 5, C.white);
  if (!o.noPack) blob([[-72, 26], [-50, 18], [-40, 90], [-44, 250], [-66, 250], [-66, 100]], C.must, 4.5);
}
function meBack(girl) { const T = C.red, D = C.redD, S = C.skinM, H = C.hair;
  blob([[-34, 0], [34, 0], [84, 24], [112, 90], [116, 240], [112, 420], [-112, 420], [-116, 240], [-112, 90], [-84, 24]], T, 6);
  blob([[-70, 96], [0, 78], [70, 96], [92, 180], [90, 330], [60, 372], [-60, 372], [-90, 330], [-92, 180]], C.must, 6, () => flat([[20, 60], [130, 100], [120, 400], [-60, 390], [40, 330]], C.mustD)); blob([[-56, 236], [56, 236], [60, 320], [-60, 320]], C.must, 4.5); line([[-62, 150], [0, 140], [62, 150]], 4);
  blob([[-62, 10], [-30, -22], [30, -22], [62, 10], [70, 66], [0, 100], [-70, 66]], T, 5.5, () => flat([[10, 0], [80, 0], [90, 110], [-30, 100]], D));
  blob([[-70, -128], [-92, -130], [-88, -92], [-70, -88]], S, 5); blob([[70, -128], [92, -130], [88, -92], [70, -88]], S, 5); blob([[-46, -70], [46, -70], [40, 4], [-40, 4]], S, 5, () => flat([[0, -80], [60, -80], [50, 20], [-20, 20]], C.skinMD));
  if (girl) { blob([[-74, -110], [-82, -180], [-50, -236], [0, -250], [50, -236], [82, -180], [74, -110], [40, -54], [-40, -54]], H, 5.5); blob([[-28, -214], [26, -216], [44, -120], [26, -20], [0, 16], [-28, -20], [-46, -120]], H, 5.5); blob([[-24, -222], [22, -222], [18, -196], [-22, -196]], C.must, 4); line([[-14, -170], [-18, -90], [-8, -30]], 4, '#5a4660'); }
  else { blob([[-74, -92], [-88, -150], [-82, -204], [-102, -220, 1], [-68, -236], [-58, -266, 1], [-24, -252], [-4, -284, 1], [20, -254], [64, -258, 1], [76, -226], [102, -206, 1], [84, -188], [82, -130], [70, -80], [46, -48, 1], [28, -62], [10, -40, 1], [-10, -60], [-34, -42, 1], [-48, -62]], H, 5.5); line([[-50, -200], [-24, -222], [10, -226]], 4, '#5a4660'); } }
return { meBack, begin, curve, brush, blob, line, flat, ell, box, poly, limb, at, hand, eye, mouth, ajHead, ajBack, ajTorso, meHead, meTorso, C, INK, hsh, get c() { return c; } };
})();
