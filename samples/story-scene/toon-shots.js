// Cartoon shots. World is 1280 x 720 with 160 of bleed on each side for wide phones.
const ToonShots = (() => {
const T = Toon, { C, INK, blob, line, flat, ell, box, poly, limb, at, hand } = T, R = (x, y, w, h, f) => { T.c.fillStyle = f; T.c.fillRect(x, y, w, h); };
const text = (s, x, y, size, col, o = {}) => { const c = T.c; c.save(); c.translate(x, y); if (o.r) c.rotate(o.r); if (o.sx) c.scale(o.sx, 1); c.font = `${size}px ${o.f || 'Jua'}`; c.textAlign = o.a || 'center'; c.textBaseline = 'middle'; if (o.st) { c.lineWidth = o.lw || size * .2; c.strokeStyle = o.st; c.lineJoin = 'round'; c.strokeText(s, 0, 0); } c.fillStyle = col; c.fillText(s, 0, 0); c.restore(); };
const osc = (t, hz, ph = 0) => Math.sin((t * hz + ph) * Math.PI * 2), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const out = x => 1 - Math.pow(1 - clamp(x), 3), back = x => { x = clamp(x) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; };

// ---------- sets ----------
function fan(x, y, t, s = 1) { at(x, y, s, 0, () => { limb([[0, 60], [10, 96], [44, 100]], 13, 13, C.greyD, 4); ell(0, 0, 66, 66, '#dfe6dc', 5); const a = t * 9; for (let i = 0; i < 3; i++) at(0, 0, 1, a + i * 2.094, () => flat([[0, -6], [24, -30], [52, -22], [50, 4], [18, 8]], '#6fa7b3')); for (let i = 0; i < 10; i++) { const q = i * .628; line([[Math.cos(q) * 12, Math.sin(q) * 12], [Math.cos(q) * 62, Math.sin(q) * 62]], 2.2); } ell(0, 0, 14, 14, C.red, 4); }); }
function hallBack() { // the wall and the floor of the hall
  R(-600, -500, 2500, 840, C.cream); R(-600, 330, 2500, 170, C.mint); R(-600, 484, 2500, 18, C.mintD); R(-600, 500, 2500, 700, C.green);
  // lamp glow and floor tiles
  flat([[-200, -40, 1], [1500, -40, 1], [1500, 40, 1], [-200, 60, 1]], C.creamD); T.c.strokeStyle = C.greenD; T.c.lineWidth = 3; T.c.beginPath(); for (let i = -8; i < 26; i++) { T.c.moveTo(640 + (i - 8) * 90, 502); T.c.lineTo(640 + (i - 8) * 210, 800); } for (const y of [528, 572, 640]) { T.c.moveTo(-200, y); T.c.lineTo(1500, y); } T.c.stroke();
  line([[-190, 331], [600, 329], [1480, 332]], 6); line([[-190, 501], [500, 502], [1480, 500]], 7);
  // damp stain, crack
  flat([[1010, 0], [1080, -10], [1130, 14], [1090, 44], [1040, 30]], C.creamD); line([[330, 10], [344, 44], [334, 66], [350, 96]], 3);
}
function windowB(x, y, w, h, ch) { box(x, y, w, h, C.greyD, 6); box(x + 11, y + 11, w - 22, h - 22, C.sky, 4, () => { flat([[x, y + h * .75], [x + w * .3, y + h * .55], [x + w * .6, y + h * .7], [x + w + 20, y + h * .5], [x + w + 20, y + h + 20], [x - 10, y + h + 20]], '#7ab0a4'); flat([[x + 14, y + h, 1], [x + w * .45, y, 1], [x + w * .65, y, 1], [x + w * .32, y + h, 1]], 'rgba(255,255,255,.28)'); });
  // the letters face the street, so from in here they are backwards
  T.c.save(); T.c.translate(x + w / 2, y + h / 2); T.c.scale(-1, 1); text(ch, 0, 4, h * .62, C.red); T.c.restore(); }
function sign(x, y, w, h, L, bg, fg, size, r = 0) { at(x, y, 1, r, () => { box(0, 0, w, h, bg, 5); L.forEach((s, i) => text(s, w / 2, h * (i + .5) / L.length + (L.length > 1 ? (i ? -5 : 6) : 2), size, fg)); ell(w / 2, 8, 3, 3, INK, 0); }); }
function vending(x, y) { box(x, y, 170, 330, C.redD, 7, () => R(x + 128, y, 60, 340, '#7d1f22')); box(x + 16, y + 18, 104, 150, '#dff0ec', 5, () => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const cc = [C.must, '#4f8fc4', C.red, C.green][(i + r) % 4]; R(x + 25 + i * 24, y + 32 + r * 46, 15, 28, cc); R(x + 25 + i * 24, y + 32 + r * 46, 15, 5, C.white); } }); box(x + 22, y + 262, 92, 34, INK, 4); box(x + 132, y + 60, 24, 60, C.grey, 4); text('음료수', x + 68, y + 212, 32, C.white); }
function doorSet(x, y, open) { // aluminium door, opening inward
  box(x - 14, y - 16, 218, 376, C.greyD, 6); R(x, y, 190, 360, '#c9b98d'); flat([[x, y, 1], [x + 190, y, 1], [x + 190, y + 360, 1], [x, y + 360, 1]], '#6b5a55'); R(x, y + 250, 190, 110, '#54464a'); line([[x + 10, y + 250], [x + 180, y + 250]], 4); line([[x + 10, y + 290], [x + 180, y + 290]], 3);
  const w = 190 * (1 - open * .78), k = open * 26; poly([[x, y], [x + w, y - k], [x + w, y + 360 + k], [x, y + 360]], C.grey, 6); poly([[x + w * .12, y + 18], [x + w * .88, y + 12 - k * .8], [x + w * .88, y + 226 + k * .4], [x + w * .12, y + 222]], 'rgba(190,226,222,.92)', 4); if (open < .3) { text('당기세요', x + w * .5, y + 262, 25, C.white); } line([[x + w * .8, y + 170], [x + w * .8, y + 214]], 8); }
function clock(x, y) { ell(x, y, 38, 38, C.white, 6); line([[x, y], [x + 2, y - 26]], 4); line([[x, y], [x + 18, y + 6]], 5); }
function tableSet(x, y, w) { const h = w * .15, k = w * .07; // the table, seen a little from above
  for (const q of [x + w * .12, x + w * .86]) limb([[q, y + h], [q - 4, y + h + w * .24]], 15, 13, C.greyD, 4);
  poly([[x + k * 1.6, y], [x + w - k * 1.6, y], [x + w, y + h], [x, y + h]], '#27628f', 6, () => { flat([[x, y + h * .6, 1], [x + w, y + h * .2, 1], [x + w, y + h * 2, 1], [x, y + h * 2, 1]], '#1f527b'); }); box(x, y + h, w, 14, '#173f60', 5);
  line([[x + k * 1.4, y + h * .5], [x + w - k * 1.4, y + h * .5]], 3, C.white); poly([[x + w * .5 - 4, y - 34], [x + w * .5 + 6, y - 34], [x + w * .5 + 8, y + h + 2], [x + w * .5 - 8, y + h - 8]], '#e8e6da', 4); line([[x + w * .5 - 4, y - 32], [x + w * .5 + 6, y - 32]], 7, C.white); }
function basket(x, y) { for (const [a, b] of [[-26, -8], [-8, -16], [12, -14], [28, -6], [2, -26]]) ell(x + a, y + b, 12, 12, C.must, 3); poly([[x - 48, y - 4], [x + 48, y - 4], [x + 38, y + 52], [x - 38, y + 52]], '#5b8fb0', 5); for (const q of [-22, 0, 22]) line([[x + q, y + 2], [x + q * .8, y + 48]], 3); line([[x - 44, y + 22], [x + 44, y + 22]], 3); }
function bench(x, y, w) { for (const q of [x + 26, x + w - 26]) limb([[q, y + 16], [q, y + 88]], 14, 14, C.greyD, 4); box(x, y, w, 24, C.wood, 5, () => R(x, y + 14, w, 12, C.woodD)); }
const sun = () => { T.c.save(); T.c.globalCompositeOperation = 'soft-light'; flat([[330, 500, 1], [560, 500, 1], [470, 760, 1], [150, 760, 1]], 'rgba(255,226,140,.95)'); flat([[600, 500, 1], [800, 500, 1], [820, 760, 1], [560, 760, 1]], 'rgba(255,226,140,.95)'); T.c.restore(); };
function hall(o = {}) { hallBack(); windowB(360, 96, 170, 178, '구'); windowB(560, 96, 170, 178, '탁'); clock(806, 120); sign(884, 172, 224, 116, ['음식물', '반입 금지'], C.must, INK, 40, -.03); sign(276, 356, 66, 92, ['회비', '5천'], C.white, INK, 24, .04); vending(1130, 158); if (!o.noDoor) doorSet(56, 150, o.door || 0); sun(); }
// shade the far edges so the eye goes to the faces
const vig = (a = .34) => { const c = T.c, g = c.createRadialGradient(640, 330, 330, 640, 360, 900); g.addColorStop(0, 'rgba(29,20,32,0)'); g.addColorStop(1, `rgba(29,20,32,${a})`); c.fillStyle = g; c.fillRect(-200, -40, 1700, 820); };

// ---------- whole figures, feet at 0,0 ----------
function shoe(x, y, d) { blob([[x - 24 * d, y - 20], [x + 10 * d, y - 26], [x + 50 * d, y - 6], [x + 52 * d, y + 6], [x - 26 * d, y + 6]], C.white, 5, () => R(x - 60, y - 1, 120, 10, C.red)); }
function meFull(o) { const b = o.bow ? .14 : 0; limb([[-32, -250], [-34, -130], [-38, -16]], 62, 46, C.navy, 6, C.navyD); limb([[40, -250], [46, -130], [44, -16]], 62, 46, C.navy, 6); shoe(-40, -4, 1); shoe(44, -4, 1);
  at(0, -250, 1, b, () => at(0, -372, 1, 0, () => { T.meTorso(); if (o.arm !== 0) { limb([[-74, 60], [-104, 170], [-70, 262]], 54, 42, C.red, 6, C.redD); hand(-62, 276, 1.2, .95, 'fist', C.skinM); limb([[78, 60], [104, 160], [76, 236]], 54, 42, C.red, 6); hand(66, 250, 2.2, .95, 'hold', C.skinM); } at(4, 0, 1, b * .8 + (o.tilt || 0), () => T.meHead(o)); })); }
function slipper(x, y, d) { limb([[x, y - 60], [x + 4 * d, y - 14]], 36, 36, C.white, 5); blob([[x - 22 * d, y - 16], [x + 14 * d, y - 26], [x + 50 * d, y - 8], [x + 50 * d, y + 6], [x - 24 * d, y + 6]], C.navy, 5); for (const q of [6, 16, 26]) line([[x + q * d, y - 22 + q * .2], [x + (q + 5) * d, y - 2]], 5, C.white); }
function ajSitBack(o) { limb([[-70, -160], [-96, -140], [-92, -50]], 64, 50, C.skinA, 6); limb([[76, -160], [100, -140], [96, -50]], 64, 50, C.skinA, 6); slipper(-94, -4, -1); slipper(98, -4, 1);
  blob([[-150, -190], [150, -190], [140, -120], [0, -108], [-140, -120]], C.navy, 6); at(0, -560, 1, 0, () => { T.ajTorso({ back: 1 }); limb([[-128, 74], [-176, 190], [-140, 282]], 66, 50, C.skinA, 6, C.skinAD); limb([[126, 74], [178, 180], [196, 260]], 66, 50, C.skinA, 6, C.skinAD); blob([[-150, 60], [-104, 40], [-120, 150], [-196, 146]], '#9ba7ad', 5); blob([[150, 60], [104, 40], [122, 150], [198, 146]], '#77848e', 5); at(0, 0, 1, o.nod || 0, () => T.ajBack()); }); }

// paint out the seam where a sleeve meets the shirt, so the shoulder reads as one shape
const seamL = () => flat([[-90, 44], [-134, 66], [-140, 112], [-112, 130], [-86, 100]], '#9ba7ad'), seamR = () => flat([[96, 48], [124, 60], [138, 104], [120, 134], [98, 100]], '#77848e'), seamM = () => flat([[62, 60], [84, 58], [96, 90], [86, 118], [62, 110]], C.red);
const lean = (s, who) => (s[who].lean || 0) * back(s.beatT / .3) + (s.line && s.line.who === who && s.typing ? osc(s.t, 1.1) * .012 : 0);
function sticks(x, y, r) { at(x, y, 1, r, () => { limb([[0, 30], [-8, -150]], 9, 6, C.must, 3.5); limb([[14, 30], [18, -150]], 9, 6, C.must, 3.5); }); }
function cupBowl(x, y, s, t, stand) { // the palm is under the bowl, the thumb hooked over the rim
  at(x, y, s, 0, () => { blob([[-92, 40], [-60, 62], [30, 66], [46, 82], [20, 104], [-50, 108], [-104, 84]], C.skinA, 5, () => flat([[-110, 86], [40, 78], [40, 120], [-110, 120]], C.skinAD)); }); bowl(x, y, s, t, stand);
  at(x, y, s, 0, () => { blob([[-116, 62], [-108, 20], [-86, -10], [-66, -12], [-62, 4], [-78, 26], [-84, 58]], C.skinA, 4.5); line([[-80, -6], [-70, -2]], 2.5); for (const q of [-20, 4, 26]) line([[q, 72], [q + 3, 92]], 3); }); }
const talk = (s, who, m) => { const p = s[who]; if (s.line && s.line.who === who && s.typing && !s.line.off) { const q = Math.floor(s.t * 9) % 4; return ['a', p.mouth === 'grin' ? 'grin' : 'flat', 'e', 'o'][q]; } return p.mouth || m; };
const blink = (p, s, k) => p.eye > .3 && ((s.now + k) % 3.7) < .13 ? 0 : p.eye;
const face = (s, who) => { const p = s[who], b = s.line && s.line.who === who && s.typing ? osc(s.t, 3.2) : 0; return { ...p, eye: blink(p, s, who === 'me' ? 1.3 : 0), mouth: talk(s, who, 'flat'), girl: s.girl, sweat: who === 'me' && s.win && p.racket && p.mouth !== 'smile', bob: b }; };

// ---------- shots ----------
const S = {};
S.ext = { focus: 640, pw: 930, vh: 1.3, bal: {}, cam: (t, up) => up ? { x: 640, y: 330 - 170 * out((t - .5) / 2.1), z: 1.2 } : ({ x: 640, y: 420 - 385 * (t => t * t * (3 - 2 * t))(clamp((t - .5) / 2.1)), z: 1.2 }), tall: 1,
  bg() { R(-200, -300, 1700, 1100, C.sky); for (const [x, y, s] of [[180, -160, 1.2], [980, -210, 1], [1260, 20, .8]]) at(x, y, s, 0, () => flat([[-90, 20], [-60, -14], [-20, -34], [30, -26], [70, -8], [100, 20], [0, 26]], '#d8ede6'));
    // neighbours
    R(-200, 40, 330, 760, '#c98f6a'); for (let i = 0; i < 4; i++) box(-100, 90 + i * 130, 120, 80, '#6d8f95', 5); line([[130, 40], [130, 800]], 7); R(1130, -60, 400, 900, '#b9ae97'); for (let i = 0; i < 5; i++) box(1200, -10 + i * 130, 130, 76, '#6d8f95', 5); line([[1130, -60], [1130, 800]], 7);
    // the building: stone panels
    box(150, -180, 960, 900, '#e6cf9f', 7, () => { for (let r = 0; r < 12; r++) for (let i = 0; i < 9; i++) if ((r * 7 + i * 3) % 5 === 0) R(150 + i * 110, -180 + r * 80, 110, 80, '#dbc18c'); }); R(150, -180, 960, 34, C.creamD); line([[150, -146], [1110, -146]], 5);
    // upstairs: one letter to a window
    ['탁', '구', '장'].forEach((ch, i) => { const x = 236 + i * 276; box(x, -60, 236, 210, C.greyD, 7); box(x + 13, -47, 210, 184, '#2c5a63', 4, () => { flat([[x + 10, 150, 1], [x + 100, -60, 1], [x + 150, -60, 1], [x + 60, 150, 1]], 'rgba(255,255,255,.13)'); }); text(ch, x + 118, 48, 150, C.must, { st: INK, lw: 12 }); });
    box(906, 168, 110, 66, '#d9d8cc', 5); ell(944, 201, 24, 24, C.greyD, 4); line([[1000, 234], [1004, 300], [1030, 330]], 5);
    // the shops below
    box(170, 262, 440, 78, C.red, 6); text('엄마손 분식', 390, 303, 54, C.white); box(650, 262, 440, 78, '#4b6aa8', 6); text('은하 미용실', 870, 303, 54, C.white);
    poly([[170, 340], [610, 340], [634, 396], [146, 396]], C.white, 5, () => { for (let i = 0; i < 7; i += 2) flat([[170 + i * 63, 340, 1], [233 + i * 63, 340, 1], [220 + i * 70, 400, 1], [146 + i * 70, 400, 1]], C.red); });
    box(190, 396, 400, 260, '#6b4a3c', 6); box(214, 416, 170, 220, '#f0c873', 5); text('떡볶이', 298, 470, 40, C.redD); text('순대', 298, 520, 40, C.redD); text('김밥', 298, 570, 40, C.redD); box(410, 416, 160, 240, '#3f5f66', 5);
    box(836, 360, 236, 296, '#42656c', 6, () => flat([[850, 660, 1], [960, 350, 1], [1010, 350, 1], [900, 660, 1]], 'rgba(255,255,255,.14)')); at(1096, 452, 1, 0, () => { box(-14, -60, 28, 120, C.white, 5, () => { for (let i = -3; i < 5; i++) flat([[-20, i * 30, 1], [20, i * 30 - 24, 1], [20, i * 30 - 10, 1], [-20, i * 30 + 14, 1]], i % 2 ? C.red : '#4b6aa8'); }); });
    // the stairwell up
    box(656, 360, 156, 296, INK, 6); for (let i = 0; i < 7; i++) R(676 + i * 6, 626 - i * 34, 116 - i * 12, 9, '#6d5a5c'); sign(676, 372, 116, 52, ['2층 ↑'], C.must, INK, 34, -.02);
    R(-200, 656, 1700, 200, '#a79c93'); line([[-190, 657], [1480, 656]], 7); R(-200, 740, 1700, 80, '#6d6468');
    line([[-200, -120], [400, 10], [1500, -150]], 4); line([[-200, -80], [420, 46], [1500, -120]], 3); },
  fg(s) { const up = clamp((s.t - .3) / .6); at(560, 742, .42, 0, () => meFull({ girl: s.girl, eye: .9, px: .3, py: -up, brow: up * .6, mouth: 'flat', tilt: -.16 * up }));
    const q = clamp((s.t - 2.05) / .35); if (q > 0) [...'탁구장 첫날'].forEach((ch, i) => { const k = back(q * 1.7 - i * .12); if (k > 0) text(ch, 306 + i * 92, 206 + (i % 2) * 5, 92 * k, C.white, { st: INK, lw: 24, r: (i % 2 ? .04 : -.04) }); }); } };

const wideMe = s => { const k = out(s.shotT / .8); at(330 - (s.line0door ? (1 - k) * 90 : 0), 660, .5, 0, () => meFull({ ...face(s, 'me') })); };
S.wide = { focus: 620, split: { size: [680, 490], at: [[10, 30], [600, 190]] }, bal: { aj: [700, 118], me: [420, 90] }, mouth: { aj: [905, 330], me: [350, 400] }, cam: t => ({ x: 640 + t * 5, y: 368, z: 1.03 + t * .006 }),
  bg() { hall({ noDoor: 1 }); tableSet(470, 432, 380); basket(446, 560); bench(860, 588, 280); },
  fg(s) { const op = s.beat.door ? out(s.shotT / .45) : 1; doorSet(56, 150, op); if (op > .5) { const b = Math.sin(s.shotT * 22) * Math.exp(-s.shotT * 1.6) * .6; at(150, 132, 1, b, () => { blob([[-13, 0], [13, 0], [18, 28], [-18, 28]], C.must, 4); ell(0, 32, 5, 5, INK, 0); }); if (s.beat.door && s.shotT < 1.5) text('딸랑', 268, 96 - 14 * out(s.shotT), 58, C.must, { r: -.12, st: INK, lw: 13 }); }
    fan(806, 236, s.aj.stop ? s.t * .25 : s.now, .62); wideMe({ ...s, line0door: s.beat.door });
    const nod = s.aj.stop && s.shotT > .7 ? -.16 * back((s.shotT - .7) / .25) : osc(s.now, .35) * .015; at(1000, 690, .5, 0, () => ajSitBack({ nod }));
    // his phone propped on the bench: baseball
    at(1096, 556, 1, .1, () => { box(-24, -38, 52, 74, INK, 5); R(-18, -31, 40, 60, '#6fae57'); flat([[2, -14], [16, 0], [2, 14], [-12, 0]], '#d9b27a'); }); vig(); } };

S.me = { focus: 560, pw: 520, bal: { me: [930, 190] }, mouth: { me: [590, 300] }, cam: t => ({ x: 640, y: 360, z: 1.02 + t * .008 }),
  bg(s) { if (s.win || s.cut.inside) at(640, 360, 1.55, 0, () => at(-640, -330, 1, 0, () => { hall({ noDoor: 1 }); tableSet(660, 432, 380); })); else at(640, 360, 1.9, 0, () => at(-250, -270, 1, 0, () => { hall({ door: 1 }); })); vig(.4); },
  fg(s) { const f = face(s, 'me'), m = s.me, br = osc(s.now, .28) * 4, yk = s.beat.yank, go = yk ? clamp((s.shotT - .62) / .5) : 0, tug = yk && s.shotT > .3 ? back((s.shotT - .3) / .18) : 0, px = tug * 34 + go * go * 900, tr = m.away ? back(s.beatT / .3) : 0;
    at(500 + px + (m.away ? 60 : 0), 730, m.away ? [-1.06, 1.06] : 1.06, tug * .13 + go * .25 + lean(s, 'me') * 1.2 + (m.away ? .05 * tr : 0), () => at(0, -390 + br, [1 - br * .001, 1 + br * .0012], 0, () => {
      if (m.away) { limb([[-70, 90], [-150, 40], [-140, -60]], 56, 44, C.red, 6, C.redD); hand(-140, -92, -1.7 + osc(s.t, 2) * .25, 1.1, 'open', C.skinM); }
      T.meTorso({ noPack: s.win }); if (yk && tug) for (const [a, b] of [[[70, 118], [10, 90]], [[66, 138], [-6, 146]], [[72, 160], [20, 196]]]) line([a, b], 5);
      at(6, 0, 1, -lean(s, 'me') * .6 + (f.bob || 0) * .016 + (m.ang < -.5 ? -.05 : 0) - tug * .12, () => T.meHead(f));
      if (m.racket) { const u = m.py > .5 && !s.win ? 1 : 0; limb([[80, 90], [170, 210 - u * 20], [150, 300 - u * 70]], 58, 44, C.red, 6, C.redD); at(150, 250 - u * 80, .62, .5 - u * .3, () => racketOld(0)); hand(150, 312 - u * 76, -.9, 1.15, 'hold', C.skinM); }
      else if (m.can) { limb([[80, 90], [176, 230], [150, 250]], 58, 44, C.red, 6, C.redD); can(150, 196, .95); hand(150, 236, -.3, 1.15, 'hold', C.skinM); }
      else if (yk) { limb([[80, 80], [170, 150], [230, 90 - tug * 30]], 58, 44, C.red, 6, C.redD); hand(244, 62 - tug * 30, -1.2, 1.15, 'open', C.skinM); }
      else { limb([[80, 80], [112, 220], [40, 292]], 58, 44, C.red, 6, C.redD); hand(6, 268, -1.9, 1.15, 'hold', C.skinM); }
      if (!yk) seamM(); }));
    if (yk) { const u = clamp(s.shotT / .16); at(588 + (1 - u) * 560 + px * 1.02, 480, 1, 0, () => { limb([[900, 40], [420, 96], [250, 70], [24, 4]], 150, 74, C.skinA, 7, C.skinAD); line([[396, 40], [420, 66], [414, 96]], 4); at(0, 0, [-1, 1], 0, () => hand(14, 0, 0, 2, 'hold', C.skinA)); if (tug) blob([[-24, -36], [-44, -10], [-40, 34], [-18, 44], [-22, 0]], C.red, 4); }); } vig(.22); } };
function can(x, y, s = 1, c = '#4f8fc4', d = '#3a6f9e') { at(x, y, s, .05, () => { box(-26, -48, 52, 96, c, 5, () => { R(8, -60, 30, 130, d); R(-30, -14, 60, 24, C.white); }); ell(0, -48, 26, 7, C.grey, 4); }); }

const ajBg = () => { at(640, 360, 1.75, 0, () => at(-970, -236, 1, 0, () => { hall({ noDoor: 1 }); })); vig(.42); };
function bowl(x, y, s = 1, t = 0, stand) { at(x, y, s, 0, () => { ell(0, -8, 96, 26, '#f7efe0', 5); ell(0, -10, 80, 19, '#2b1a18', 3); for (let i = 0; i < 5; i++) line([[-56 + i * 22, -14 - (i % 2) * 5], [-40 + i * 22, -20], [-24 + i * 22, -10]], 5, '#6d4a35'); for (const [a, b] of [[-18, -18], [22, -12], [44, -16]]) flat([[a, b - 4], [a + 12, b - 3], [a + 10, b + 3], [a - 2, b + 2]], '#7fae52');
    if (stand) { limb([[6, -14], [2, -150]], 8, 6, C.wood, 3.5); limb([[22, -14], [26, -150]], 8, 6, C.wood, 3.5); }
    blob([[-96, -6], [-70, 14], [0, 20], [70, 14], [96, -6], [72, 52], [36, 70], [-36, 70], [-72, 52]], '#f7efe0', 6, () => flat([[20, 80], [80, 60], [110, -10], [60, 14], [40, 44]], '#d8c9b0')); line([[-70, 26], [0, 34], [70, 26]], 4, C.red);
    if (!stand) for (const [a, k] of [[-30, 0], [10, .4], [44, .8]]) { const u = (t * .5 + k) % 1; T.c.globalAlpha = Math.sin(u * Math.PI) * .75; line([[a, -40 - u * 60], [a + 14, -66 - u * 60], [a - 6, -94 - u * 60], [a + 8, -122 - u * 60]], 8, C.white); T.c.globalAlpha = 1; } }); }
S.aj = { focus: 740, pw: 560, bal: { aj: [330, 180] }, mouth: { aj: [672, 330] }, cam: t => ({ x: 640, y: 360, z: 1.02 + t * .008 }), bg: ajBg,
  fg(s) { const f = face(s, 'aj'), a = s.aj, k = back(s.beatT / .22), br = osc(s.now, .24) * 4, L = lean(s, 'aj'); fan(238, 356, s.now, 1.05);
    at(790 + L * 60, 740, 1.02, (a.reach ? -.09 * k : 0) + L, () => at(0, -400 + br, [1 - br * .0012, 1 + br * .0014], 0, () => {
      const right = (P, w = 54) => limb([[118, 96], ...P], 72, w, C.skinA, 6, C.skinAD);
      if (a.reach) right([[196, 150], [178, 250]], 58);
      T.ajTorso(); if (a.bill) { right([[214, 180], [196, 70]]); bill(200, -20, .2); hand(196, 30, -1.4, 1.3, 'hold', C.skinA); } else if (a.rub) { right([[226, 40], [150, -120]]); hand(122 + osc(s.now, 3) * 10, -150, -2.6, 1.3, 'open', C.skinA); } else if (!a.reach && !a.bowl && !a.stand) right([[184, 200], [150, 320]], 56);
      blob([[104, 40], [152, 70], [188, 150], [116, 168], [100, 100]], '#77848e', 5); seamR();
      const left = P => limb([[-118, 96], ...P], 72, 56, C.skinA, 6, C.skinAD);
      if (a.reach) { left([[-230, 130], [-360 + 60 * (1 - k), 60]]); hand(-390 + 60 * (1 - k), 50, Math.PI + .25, 1.5, 'open', C.skinA); }
      else if (a.can) { const c = a.lean ? 1 : 0; left([[-216, 220], [-150, 268 - c * 40]]); can(-150, 214 - c * 40, 1.05); at(-150, 258 - c * 40, [-1, 1], 0, () => hand(0, 0, -.2, 1.35, 'hold', C.skinA)); }
      else if (a.bowl || a.stand) { left([[-214, 230], [-124, 318]]); cupBowl(-30, 236, 1.05, s.now, a.stand); const j = a.jab ? Math.max(0, osc(s.beatT, 2.2)) * 30 * Math.exp(-s.beatT * .8) : 0; if (a.stand) { right([[206, 220], [150, 316]], 56); } else if (a.jab) { right([[216, 214], [262 - j, 66]]); sticks(256 - j, 24, -.5 - j * .012); hand(262 - j, 42, -1.7, 1.3, 'hold', C.skinA); } else { right([[212, 226], [252, 120]]); sticks(250, 76, .1); hand(254, 94, -1.5, 1.3, 'hold', C.skinA); } }
      else left([[-186, 200], [-150, 320]]);
      blob([[-104, 40], [-152, 70], [-190, 150], [-118, 170], [-96, 100]], '#9ba7ad', 5); seamL(); if (a.bowl || a.stand || a.rub || a.bill) { blob([[104, 40], [152, 70], [188, 150], [116, 168], [100, 100]], '#77848e', 5); seamR(); }
      at(0, 0, 1, (f.bob || 0) * .02 - L * .8 + (a.reach ? -.06 : 0) + (a.eye > 1.28 ? -.05 * k : 0), () => T.ajHead(f)); })); vig(.22); } };
function bill(x, y, r) { at(x, y, 1, r, () => { box(-24, -56, 48, 104, '#6fa37c', 5, () => { R(-14, -44, 28, 80, '#a9cbb0'); }); ell(0, -8, 12, 15, '#5b8a68', 3); text('10000', 0, -40, 14, INK); }); }
S.ajback = { focus: 740, pw: 620, bal: { aj: [235, 110] }, mouth: { aj: [640, 300] }, cam: t => ({ x: 640, y: 360, z: 1.02 + t * .01 }), bg: ajBg,
  fg(s) { const k = back(s.shotT / .3), w = osc(s.now, 1.6) * .05 * clamp(s.shotT - .5); fan(238, 356, s.now, 1.05); at(820, 760, 1.06, 0, () => at(0, -390, 1, 0, () => {
      limb([[126, 90], [184, 200], [170, 330]], 74, 56, C.skinA, 6, C.skinAD); T.ajTorso({ back: 1 }); limb([[-124, 96], [-236, 150], [-262, 10 + (1 - k) * 160]], 74, 54, C.skinA, 6, C.skinAD); at(-262, -30 + (1 - k) * 160, 1, w, () => { bill(4, -50, -.1); hand(0, 0, -1.7, 1.35, 'hold', C.skinA); }); blob([[-104, 40], [-152, 70], [-196, 156], [-124, 172], [-96, 100]], '#9ba7ad', 5); blob([[104, 40], [152, 70], [188, 150], [116, 168], [100, 100]], '#77848e', 5); seamL(); seamR(); at(0, 0, 1, (s.typing ? osc(s.t, 3) * .012 : 0), () => T.ajBack()); })); vig(.22); } };

function racketOld(flake) { // red rubber gone brown, bald in the middle, one corner lifting
  limb([[0, 96], [0, 224]], 46, 52, C.wood, 6, C.woodD); for (const y of [130, 156, 182, 206]) line([[-26, y + 5], [26, y - 5]], 4); 
  blob([[0, -132], [74, -112], [112, -46], [106, 26], [66, 84], [26, 108], [-26, 108], [-66, 84], [-106, 26], [-112, -46], [-74, -112]], C.wood, 6.5);
  blob([[0, -124], [70, -104], [104, -44], [98, 22], [60, 74], [-60, 74], [-98, 22], [-104, -44], [-70, -104]], '#a8493a', 4.5, () => { flat([[10, -70], [50, -50], [58, 0], [20, 34], [-30, 20], [-44, -30]], '#bd6a52'); flat([[60, -130], [130, -40], [100, 90], [40, 90], [80, 10]], '#8a3730'); });
  flat([[-88, 12], [-48, 34], [-40, 76], [-66, 78], [-98, 26]], '#d8b27c'); blob([[-48, 34], [-38, 78], [-24 - 6, 60], [-30, 44]], '#caa7a0', 4); line([[20, -80], [34, -66], [30, -50]], 3); line([[-20, -96], [-34, -84]], 3);
  if (flake > 0) at(-86, 60 + flake * flake * 330, 1, flake * 5, () => poly([[-14, -10], [12, -14], [16, 10], [-8, 14]], '#a8493a', 4)); }
S.racket = { focus: 610, pw: 620, bal: { aj: [1010, 150], me: [250, 560] }, mouth: { aj: [1420, 60], me: [-120, 640] }, cam: t => ({ x: 640, y: 360, z: 1.02 + t * .01 }),
  bg() { R(-200, -40, 1700, 820, C.green); T.c.strokeStyle = C.greenD; T.c.lineWidth = 6; T.c.beginPath(); for (let i = -2; i < 12; i++) { T.c.moveTo(i * 200 - 200, -40); T.c.lineTo(i * 200 - 420, 800); T.c.moveTo(-200, i * 190 - 60); T.c.lineTo(1500, i * 190 - 160); } T.c.stroke(); flat([[200, -40, 1], [760, -40, 1], [500, 780, 1], [-100, 780, 1]], 'rgba(255,226,140,.2)');
    // his slippers and socks at the top edge
    for (const x of [960, 1130]) at(x, 40, 2.1, 3.14, () => slipper(0, 0, 1)); vig(.45); },
  fg(s) { const k = back(s.shotT / .35), pk = s.beat.poke ? 1 : 0, u = pk ? clamp(s.pokeT / .2) : 0;
    // the open bag
    blob([[90, 470], [240, 420], [470, 440], [540, 560], [520, 780], [40, 780], [40, 560]], C.must, 8, () => flat([[30, 640], [300, 700], [560, 600], [560, 800], [20, 800]], C.mustD)); blob([[130, 500], [260, 462], [440, 478], [480, 540], [300, 580], [140, 556]], INK, 6);
    at(610, 380 + (1 - k) * 260, 1.62, .42 + osc(s.now, .3) * .01, () => { racketOld(pk ? clamp((s.pokeT - .25) / .8) : 0); });
    limb([[210, 800], [320, 700], [470, 690 + (1 - k) * 200]], 120, 92, C.red, 8, C.redD); hand(500, 672 + (1 - k) * 200, -.5, 2.5, 'hold', C.skinM);
    if (pk) { const d = 200 * (1 - out(u)) - (s.pokeT > .2 && s.pokeT < .32 ? 10 : 0); at(830 + d, 440 - d * .3, [-1, 1], 0, () => { limb([[-760, -420], [-420, -230], [-200, -90], [-20, 0]], 150, 100, C.skinA, 8, C.skinAD); hand(0, 0, .25, 2.4, 'point', C.skinA); }); } vig(.2); } };

S.door = { focus: 700, pw: 660, bal: { dv: [960, 170] }, mouth: { dv: [700, 300] }, cam: t => ({ x: 640, y: 360, z: 1.06 - .05 * out(t / .25) }),
  bg() { at(640, 360, 1.7, 0, () => at(-330, -290, 1, 0, () => { hall({ door: 1 }); })); vig(.4); },
  fg(s) { const k = back(s.shotT / .28), g = C.green; at(560, 740, 1, (1 - k) * -.12, () => { // helmet down over the eyes: all we get is a chin
      limb([[90, -330], [250, -260], [300, -330]], 74, 58, '#3b4a7a', 6); blob([[-60, -400], [60, -400], [120, -350], [136, -180], [130, 40], [-140, 40], [-140, -180], [-118, -350]], '#4b5f9c', 7, () => flat([[50, -420], [160, -380], [160, 60], [10, 60], [90, -140]], '#3b4a7a')); line([[4, -392], [0, 20]], 5); text('북경반점', -62, -236, 30, C.must, { r: -.04 });
      at(0, -400, 1, osc(s.t, 3) * .02, () => { blob([[-66, -110], [70, -110], [76, -40], [44, 0], [-30, 2], [-66, -36]], C.skinA, 6); T.mouth(20, -40, s.typing ? ['a', 'e', 'a', 'o'][Math.floor(s.t * 9) % 4] : 'grin', .9); blob([[-104, -92], [-108, -170], [-60, -236], [10, -248], [80, -228], [112, -164], [108, -92], [40, -104], [-40, -104]], C.white, 7, () => { flat([[60, -260], [140, -200], [120, -80], [60, -100], [84, -170]], C.whiteD); R(-120, -190, 260, 22, C.red); }); blob([[-20, -128], [60, -138], [118, -122], [132, -92], [60, -98], [-16, -96]], INK, 5); });
      limb([[-120, -320], [-200, -200], [-190, -60]], 74, 58, '#4b5f9c', 6);
      // the steel box
      at(330, -190 - 20 * Math.abs(osc(s.t, 1.4)) * Math.exp(-s.t), 1, 0, () => { limb([[-60, -96], [-60, -140], [60, -140], [60, -96]], 13, 13, C.greyD, 5); box(-100, -100, 200, 210, '#c3cbd0', 7, () => { flat([[30, -110, 1], [110, -110, 1], [110, 120, 1], [-20, 120, 1]], '#98a3ab'); flat([[-90, -90, 1], [-60, -90, 1], [-84, 60, 1], [-90, 60, 1]], '#eef3f3'); }); line([[-90, 0], [92, 0]], 4); text('짜장', 0, 58, 50, C.red); text('배달', 0, -48, 40, C.red); hand(0, -142, 1.57, 1.3, 'hold', C.skinA); }); }); vig(.2); } };

S.ecu = { focus: 640, pw: 740, bal: {}, cam: () => ({ x: 640, y: 360, z: 1 }), bg() { R(-200, -40, 1700, 820, INK); },
  fg(s) { const c = T.c, t = s.shotT, look = t < 1 ? 0 : t < 1.9 ? 1 : 2, pan = (x, y, w, h, k, bg, f) => { if (k <= 0) return; const q = back(k / .22); c.save(); c.translate(x + w / 2, y + h / 2 + (1 - q) * 60); c.scale(.8 + .2 * q, .8 + .2 * q); c.translate(-w / 2, -h / 2); c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = bg; c.fillRect(0, 0, w, h); f(); c.restore(); c.strokeStyle = C.white; c.lineWidth = 9; c.strokeRect(0, 0, w, h); c.restore(); };
    pan(-150, 34, 1580, 306, t + .3, C.skinA, () => at(790 + 40, 640, 3.1, 0, () => { const g = [[-.75, .95], [.75, .95], [-.95, .1]][look]; T.ajHead({ eye: look === 2 ? .7 : 1, px: g[0], py: g[1], ang: look === 2 ? .9 : .2, brow: look === 2 ? -.4 : .3, mouth: 'flat' }); }));
    pan(290, 372, 340, 316, t - .35, C.must, () => { for (let i = 0; i < 12; i++) flat([[170, 190, 1], [170 + 400 * Math.cos(i * .5236), 190 + 400 * Math.sin(i * .5236), 1], [170 + 400 * Math.cos(i * .5236 + .2), 190 + 400 * Math.sin(i * .5236 + .2), 1]], C.mustD); bowl(170, 220, 1.45, s.now); });
    pan(650, 372, 340, 316, t - 1.15, C.mint, () => { R(0, 210, 340, 120, C.green); tableSet(14, 150, 312); }); 
    if (t > 2.15) { const q = back((t - 2.15) / .2); text('꼬르륵', 640, 366, 92 * q, C.white, { st: INK, lw: 22, r: -.06 + osc(t, 5) * .015 }); } } };

// over the player's shoulder
S.ots = { focus: 640, pw: 940, bal: { aj: [600, 116] }, mouth: { aj: [812, 300] }, cam: t => ({ x: 640, y: 360, z: 1.03 + t * .008 }), bg: () => { at(640, 360, 1.5, 0, () => at(-960, -262, 1, 0, () => { hall({ noDoor: 1 }); })); vig(.42); },
  fg(s) { const f = face(s, 'aj'), a = s.aj; fan(470, 250, s.now, .92); at(910, 730, .9, 0, () => at(0, -400 + osc(s.now, .24) * 3, 1, 0, () => { limb([[126, 90], [184, 200], [150, 320]], 74, 56, C.skinA, 6, C.skinAD); limb([[-126, 90], [-186, 200], [-150, 320]], 74, 56, C.skinA, 6, C.skinAD); T.ajTorso();
      if (a.thumb) { limb([[124, 90], [230, 150], [250, 20]], 74, 54, C.skinA, 6, C.skinAD); hand(256, -14, -.9, 1.35, 'point', C.skinA); }
      blob([[104, 40], [152, 70], [188, 150], [116, 168], [100, 100]], '#77848e', 5); blob([[-104, 40], [-152, 70], [-190, 150], [-118, 170], [-96, 100]], '#9ba7ad', 5); seamL(); seamR(); at(0, 0, 1, (f.bob || 0) * .02, () => T.ajHead(f)); }));
    at(200, 800, 1.45, .03, () => at(0, -330 + osc(s.now, .28) * 3, 1, 0, () => T.meBack(s.girl))); vig(.3); } };

S.versus = { focus: 645, split: { size: [650, 510], at: [[0, 6], [640, 120]] }, bal: {}, cam: t => ({ x: 640, y: 360, z: 1.12 - .1 * out(t / .5) }),
  bg() { at(640, 360, 1.35, 0, () => at(-640, -290, 1, 0, () => { hall({ noDoor: 1 }); })); vig(.5); },
  fg(s) { const t = s.shotT, k = back(t / .35), f = face(s, 'me'), j = face(s, 'aj');
    at(1010, 470, .5, 0, () => { bench(-190, 40, 330); bowl(-40, 0, 1, s.now); });
    const U = s.up; at(150 - (1 - k) * 220, 720, .92, .16 + osc(t, .8) * .015, () => at(0, -330, 1, 0, () => { T.meTorso({ noPack: 1 }); limb([[84, 90], [190, 170], [270, 70]], 58, 44, C.red, 6, C.redD); at(292, -20, .62, .35, () => racketOld(0)); hand(272, 52, -1.2, 1.2, 'hold', C.skinM); seamM(); at(6, 0, 1, -.1, () => T.meHead({ ...f, eye: .85, ang: .9, brow: -.3, px: .8, mouth: 'flat' })); }));
    at(1120 + (1 - k) * 240, 730, .92, -.13 - osc(t, .8) * .015, () => at(0, -350, 1, 0, () => { T.ajTorso(); limb([[-124, 90], [-240, 160], [-290, 50]], 74, 56, C.skinA, 6, C.skinAD); at(-306, -30, .62, -.35, () => { limb([[0, 96], [0, 210]], 46, 50, C.wood, 6); ell(0, -10, 108, 116, C.wood, 6); ell(0, -16, 100, 104, '#2b2630', 5); }); hand(-292, 40, -1.7, 1.4, 'hold', C.skinA); blob([[-104, 40], [-152, 70], [-190, 150], [-118, 170], [-96, 100]], '#9ba7ad', 5); seamL(); at(0, 0, 1, .06, () => T.ajHead({ ...j, eye: .75, ang: 1, brow: -.5, px: -.9, mouth: 'grin' })); }));
    // the table, close to the lens
    poly([[-220, 720], [250, 560], [1030, 560], [1500, 720], [1500, 1100], [-220, 1100]], '#27628f', 8, () => { flat([[640, 540, 1], [1100, 540, 1], [1600, 800, 1], [660, 800, 1]], '#1f527b'); flat([[634, 556, 1], [646, 556, 1], [656, 800, 1], [622, 800, 1]], C.white); }); line([[-220, 722], [250, 562], [1030, 562], [1500, 722]], 9, C.white);
    // the ball, one bounce into the lens
    const u = clamp((t - .5) / 1.1), by = u < .5 ? 380 + 300 * (u * 2) ** 2 : 680 - 420 * (1 - (1 - (u - .5) * 2) ** 2), bx = 900 - 330 * u, r = 13 + 46 * u * u; if (t > .5) { ell(bx, 700 + 20 * u, r * 1.1, r * .3, 'rgba(20,20,40,.4)', 0); ell(bx, by, r, r * (Math.abs(u - .5) < .05 ? .75 : 1), C.must, 6, 0, () => flat([[bx - r, by + r * .3], [bx, by + r * .7], [bx + r, by], [bx + r, by + r * 1.3], [bx - r, by + r * 1.3]], C.mustD)); }
    if (t > .3) { const q = back((t - .3) / .25); text('7점 내기!', s.up ? 325 : 640, U ? 76 : 120, (U ? 116 : 124) * q, C.must, { st: INK, lw: 26, r: -.04 }); } vig(.15); } };

S.noodle = { focus: 610, pw: 860, bal: {}, cam: t => ({ x: 640, y: 360, z: 1 + t * .02 }), bg() { R(-200, -40, 1700, 820, C.wood); for (const y of [90, 260, 430, 610]) line([[-200, y], [500, y + 8], [1500, y - 6]], 5, C.woodD); vig(.5); },
  fg(s) { const t = s.shotT, k = out((t - .5) / 1) * 210, sh = t > 1.5 ? osc(t, 3) * 5 : 0; at(640, 560, 1, 0, () => { ell(0, 96, 380, 66, 'rgba(60,30,30,.35)', 0);
      blob([[-360, -60], [-250, -120], [0, -140], [250, -120], [360, -60], [250, 0], [0, 14], [-250, 0]], '#e9dcc4', 8); ell(0, -62, 310, 62, '#2b1a18', 5);
      at(sh, -k, 1, sh * .004, () => { // the whole thing comes up in one piece, shaped like the bowl
        blob([[-262, -70], [-150, -128], [0, -142], [150, -128], [262, -70], [226, 30], [130, 92], [0, 108], [-130, 92], [-226, 30]], '#5a3626', 8, () => { for (let i = 0; i < 24; i++) line([[-270 + i * 22, -120 + (i % 3) * 22], [-240 + i * 22, -60 + (i % 4) * 16], [-262 + i * 22, 6 + (i % 3) * 18], [-236 + i * 20, 90]], 8, i % 3 ? '#7d5039' : '#94664a'); flat([[-280, 40], [0, 70], [280, 20], [280, 130], [-280, 130]], 'rgba(30,14,16,.4)'); });
        for (let i = 0; i < 15; i++) { const x = -196 + i * 28, y = 92 - Math.abs(i - 7) * 11, l = [58, 24, 84, 40, 100, 30, 66, 112, 34, 78, 26, 92, 44, 70, 30][i]; line([[x, y - 26], [x + 7, y + l * .4], [x - 5, y + l]], 8, i % 3 ? '#5a3626' : '#7d5039'); } line([[-262, -66], [-300, -30], [-286, 26], [-256, 30]], 8, '#5a3626'); line([[256, -80], [304, -40], [282, 20]], 8, '#7d5039');
        for (const [a, b] of [[-120, -104], [40, -118], [130, -92], [-30, -90]]) flat([[a, b - 9], [a + 34, b - 6], [a + 30, b + 8], [a - 4, b + 6]], '#7fae52'); flat([[-70, -122], [-38, -132], [-22, -110], [-54, -100]], '#d49a7a');
        limb([[-40, -96], [150, -560]], 22, 17, C.must, 6); limb([[40, -96], [210, -545]], 22, 17, C.must, 6); });
      blob([[-360, -60], [-250, -4], [0, 14], [250, -4], [360, -60], [300, 90], [170, 150], [-170, 150], [-300, 90]], '#f7efe0', 9, () => flat([[80, 170], [280, 120], [380, -70], [250, 0], [190, 80]], '#d8c9b0')); line([[-296, 36], [0, 66], [296, 36]], 8, C.red); });
    at(sh, -k * 1, 1, 0, () => { at(748, 236, 1, 0, () => { limb([[620, 60], [300, 60], [30, 6]], 170, 104, C.skinA, 8, C.skinAD); hand(0, 0, 3.05, 2.4, 'hold', C.skinA); }); });
    if (t > 1.5) text('덩어리', 372, 128, 96 * back((t - 1.5) / .2), C.white, { st: INK, lw: 22, r: -.12 }); vig(.2); } };

S.bench = { focus: 652, pw: 690, over: 1, bal: { aj: [690, 90], me: [290, 100] }, mouth: { aj: [790, 236], me: [440, 250] }, cam: t => ({ x: 640, y: 372, z: 1.04 + Math.min(t, 20) * .004 }),
  bg() { at(640, 360, 1.25, 0, () => at(-800, -300, 1, 0, () => { hall({ noDoor: 1 }); tableSet(300, 432, 380); })); bench(330, 598, 640); vig(.4); },
  fg(s) { const f = face(s, 'me'), j = face(s, 'aj'), a = s.aj, sip = a.sip ? out(s.beatT / .35) * (1 - out((s.beatT - 2.8) / .4)) : 0, up = s.beat.auto ? out((s.shotT - .3) / .3) : 1;
    // the player: hips on the bench, thighs forward, knees bent over the edge
    at(452, 604, .66, 0, () => { limb([[-20, -34], [92, -44], [170, -30]], 74, 60, C.navyD, 6); limb([[166, -34], [176, 50], [160, 128]], 58, 42, C.navyD, 6); shoe(166, 146, 1);
      at(-6, 0, [1, .8], .05 + lean(s, 'me'), () => at(0, -392 + osc(s.now, .28) * 3, 1, 0, () => T.meTorso({ noPack: 1 })));
      limb([[-24, -14], [70, -22], [146, 0]], 84, 66, C.navy, 6, C.navyD); limb([[140, -6], [146, 76], [118, 140]], 62, 44, C.navy, 6); shoe(120, 158, 1); line([[116, -34], [136, -16]], 4);
      limb([[68, -236], [122, -130], [92, -84]], 56, 42, C.red, 6, C.redD); can(108, -128, .9); hand(106, -92, -.2, 1.05, 'hold', C.skinM); flat([[52, -262], [74, -262], [86, -234], [74, -208], [52, -216]], C.red);
      at(14, -314, 1, (f.bob || 0) * .018 + lean(s, 'me'), () => T.meHead(f)); });
    // the man: belly resting on wide thighs, slippers apart
    at(842, 604, .68, lean(s, 'aj'), () => { limb([[104, -260], [176, -140], [110, -30]], 72, 56, C.skinA, 6, C.skinAD);
      at(0, 0, [1, .78], 0, () => at(0, -412 + osc(s.now, .24) * 3, 1, 0, () => T.ajTorso()));
      for (const d of [1, -1]) { limb([[d * 92, 10], [d * 104, 90], [d * 96, 116]], 54, 42, C.skinA, 6, C.skinAD); limb([[d * 97, 92], [d * 96, 124]], 42, 42, C.white, 5); slipper(d * 96, 152, d); blob([[d * 20, -28], [d * 70, -58], [d * 136, -44], [d * 154, 0], [d * 132, 34], [d * 70, 40], [d * 26, 18]], C.navy, 6, () => flat([[d * 10, 8], [d * 160, -6], [d * 150, 60], [d * 10, 60]], C.navyD)); ell(d * 98, 22, 33, 26, C.skinA, 5); line([[d * 84, 16], [d * 98, 10], [d * 112, 17]], 3); }
      blob([[104, -286], [152, -262], [184, -196], [116, -182], [100, -240]], '#77848e', 5); at(0, -320, 1, 0, seamR);
      const hx = -146 + sip * 84, hy = -92 - sip * 210 + (1 - up) * 70; limb([[-112, -240], [-206 - sip * 20, -130 - sip * 40], [hx, hy + 14]], 72, 56, C.skinA, 6, C.skinAD); blob([[-104, -286], [-152, -262], [-190, -190], [-118, -176], [-96, -240]], '#9ba7ad', 5); at(0, -326, 1, 0, seamL); const fore = sip > .3; 
      at(0, -322, 1, (f.bob || 0) * 0 + (j.bob || 0) * .016 + sip * .16, () => T.ajHead({ ...j, eye: sip > .5 ? 0 : j.eye }));
      if (fore) { limb([[-206 - sip * 20, -130 - sip * 40], [-150, -214], [hx - 4, hy + 20]], 62, 50, C.skinA, 6, C.skinAD); }
      at(hx, hy, 1, sip * 1.1, () => { can(0, -44, 1); at(0, 0, [-1, 1], 0, () => hand(0, 0, -.2, 1.35, 'hold', C.skinA)); }); });
    vig(.2); } };

// the bowl goes past the sign
S.sign = { focus: 640, pw: 700, bal: {}, cam: t => ({ x: 640, y: 360, z: 1 + t * .02 }), bg() { at(640, 330, 3.1, 0, () => at(-996, -200, 1, 0, () => { hall({ noDoor: 1 }); })); vig(.4); },
  fg(s) { const k = out(s.shotT / 1.1); at(1360 - 720 * k, 560 + Math.abs(osc(s.shotT, 1.6)) * 8 * (1 - k), 1.7, 0, () => { limb([[420, 210], [200, 190], [-40, 92]], 100, 70, C.skinA, 5, C.skinAD); cupBowl(0, 0, 1, s.now); }); vig(.15); } };
// his treat
S.vend = { focus: 640, pw: 700, bal: {}, cam: t => ({ x: 640, y: 360, z: 1.02 + t * .01 }), bg() { R(-600, -500, 2500, 1700, C.cream); box(170, -120, 940, 1100, C.red, 10, () => R(900, -200, 300, 1300, C.redD)); box(230, -60, 620, 420, '#dff0ec', 8, () => { for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const x = 290 + i * 124, y = 50 + r * 200; at(x, y, 1.5, 0, () => can(0, 0, 1, ...[[C.red, C.redD], [C.must, C.mustD], ['#3f9a72', '#2c7355'], ['#4f8fc4', '#3a6f9e'], [C.red, C.redD]][(i + (r ? 0 : 2)) % 5])); R(230, y + 74, 640, 10, C.grey); box(x - 34, y + 92, 68, 26, i === 3 && r ? C.must : C.white, 4); } }); box(300, 470, 480, 170, INK, 8, () => R(300, 600, 480, 40, '#3a2c3c')); box(920, 90, 110, 200, C.grey, 7, () => R(960, 120, 14, 100, INK)); text('음료수', 540, 418, 74, C.white); vig(.3); },
  fg(s) { const t = s.shotT, press = clamp(t / .35), hold = t > .35 && t < .6 ? 1 : 0, gone = out((t - .75) / .3); at(662 + 300 * (1 - out(press)) + 700 * gone, 354 + 60 * (1 - press) + 200 * gone - hold * 6, [-1, 1], 0, () => { limb([[-640, 330], [-300, 170], [-20, 10]], 150, 92, C.skinA, 8, C.skinAD); hand(14, 0, .15, 2.2, 'point', C.skinA); });
    const d = clamp((t - .8) / .22), b = d >= 1 ? Math.abs(osc(t - 1.02, 2.4)) * 26 * Math.exp(-(t - 1.02) * 5) : 0; if (d > 0) { T.c.save(); T.c.beginPath(); T.c.rect(306, 476, 468, 158); T.c.clip(); at(540, 420 + 156 * d * d - b, 1.5, 0, () => at(0, 0, 1, 1.5 + (1 - d), () => can(0, 0, 1))); T.c.restore(); } if (t > 1.02) { const q = back((t - 1.02) / .15); text('덜컹', 868, 440, 96 * q, C.white, { st: INK, lw: 22, r: .1 }); } vig(.15); } };
// six in the morning, the spring in the park
S.spring = { focus: 850, pw: 760, bal: {}, cam: t => ({ x: 640 - t * 8, y: 360, z: 1.12 - Math.min(t, 4) * .02 }),
  bg() { const g = T.c.createLinearGradient(0, -100, 0, 560); g.addColorStop(0, '#24365a'); g.addColorStop(.55, '#b8607a'); g.addColorStop(1, '#ffb866'); R(-600, -500, 2500, 1200, g); ell(850, 430, 128, 128, '#ffe9ae', 0); flat([[-600, 420], [-200, 330], [160, 400], [460, 300], [760, 390], [1100, 290], [1500, 390], [1900, 330], [1900, 900], [-600, 900]], '#7a4a6e'); flat([[-600, 500], [-100, 450], [400, 490], [900, 440], [1400, 500], [1900, 460], [1900, 900], [-600, 900]], '#4d3558'); R(-600, 566, 2500, 700, '#2a2038');
    for (const [x, k] of [[60, 1.2], [1230, 1.5], [1420, 1]]) at(x, 580, k, 0, () => { limb([[0, 0], [6, -120], [0, -230]], 30, 18, '#1d1626', 0); for (const [a, b, r] of [[-40, -230, 80], [40, -270, 90], [0, -330, 74], [70, -210, 60]]) ell(a, b, r, r * .8, '#1d1626', 0); }); },
  fg(s) { const t = s.shotT, D = '#1a1322', w = clamp((t - 1.1) / .16), sw = w >= 1 ? 1 : w; R(330, 520, 560, 20, D); R(380, 540, 18, 90, D); R(820, 540, 18, 90, D); R(604, 476, 12, 50, D);
    // small and stooped: sun visor, tight perm, one hand on her hip, the bat already out in front. Drawn twice, the first time as a rim of dawn light
    const gran = c => { const a = Math.PI + .7 - sw * .85, hx = -34 + Math.cos(a) * 118, hy = -240 - Math.sin(a) * 118; limb([[36, -246], [98, -196], [52, -140]], 28, 20, c, 0);
      for (const [x, d] of [[-8, -30], [30, 34]]) { limb([[x, -134], [x + d * .5, -66], [x + d, -14]], 46, 22, c, 0); blob([[x + d - 34, -4], [x + d - 26, -18], [x + d + 10, -18], [x + d + 14, 0], [x + d - 20, 2]], c, 0); }
      blob([[-50, -262], [-4, -288], [46, -260], [62, -190], [52, -112], [-28, -108], [-34, -176]], c, 0); limb([[-24, -262], [-50, -296]], 34, 30, c, 0); ell(-58, -314, 33, 37, c, 0); ell(-90, -308, 8, 7, c, 0);
      for (const [x, y, r] of [[-78, -350, 15], [-54, -358, 18], [-30, -348, 18], [-16, -326, 17], [-20, -302, 14]]) ell(x, y, r, r, c, 0); blob([[-76, -342], [-142, -324], [-140, -314], [-80, -322]], c, 0);
      limb([[-34, -248], [(hx - 34) / 2 + 6, (hy - 240) / 2 + 18], [hx, hy]], 30, 20, c, 0); at(hx, hy, 1, -1.9 + sw * .9, () => { limb([[0, 8], [0, -26]], 13, 13, c, 0); ell(0, -60, 35, 40, c, 0); }); };
    at(1006, 638, 1, 0, () => gran('#ff9d62')); at(1012, 640, 1, 0, () => gran(D));
    if (w > 0 && w < 1.0001 && t < 1.5) { T.c.save(); T.c.globalAlpha = 1 - clamp((t - 1.2) / .3); flat([[800, 340], [500, 440], [-200, 520], [500, 452], [802, 364]], '#fff3cf'); T.c.restore(); }
    if (t > 1.25) for (let i = 0; i < 9; i++) { const q = t - 1.25, x = 200 + i * 60 - q * (260 + i * 30), y = 600 - Math.sin(Math.min(q * 1.7 + i * .1, 3)) * (60 + i * 16); at(x, y, 1, q * 5 + i, () => flat([[-10, 0], [0, -6], [12, 0], [0, 6]], i % 2 ? '#ffb866' : '#b8607a')); }
    if (t > 1.2) text('탁', 640, 200, 170 * back((t - 1.2) / .16), '#fff3cf', { st: D, lw: 26, r: -.12 }); } };
return S;
})();
