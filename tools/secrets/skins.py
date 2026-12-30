#!/usr/bin/env python3
"""Paints the skins of the secret balls and tapes: public/kits/skin-<theme>-<ball|edge|grip>.webp and, beside each, ...-d.webp, which tells the
   game's shader what may shine (SECX in index.html). Then the creatures of a won point.   python3 tools/secrets/skins.py      needs numpy scipy scikit-image pillow"""
import subprocess, tempfile, sys, numpy as np
from pathlib import Path
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, map_coordinates
R = Path(__file__).resolve().parents[2]; D = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(tempfile.mkdtemp()); OUT = R / 'public/kits'
if not (D / 'wolf.hdr').exists(): subprocess.run([sys.executable, str(R / 'tools/secrets/sculpt.py'), str(D)], check=True)
BEAST = ('phoenix', 'wolf', 'helm')
def shot(k, *wh): f = D / f'{k}.png'; return f, subprocess.Popen(['node', str(R / 'tools/secrets/render.mjs'), str(D), k, str(f), *map(str, wh)])
J = [shot('ballpearl'), shot('ballprism'), shot('goldrun', 1024, 200), shot('goldclimb', 1536, 522), *[shot(f'cut{b}{l}', 1400, 1000) for b in BEAST for l in (0, 1)]]; [p.wait() for _, p in J]
rd = lambda k: np.asarray(Image.open(D / f'{k}.png').convert('RGBA')).astype(np.float32) / 255
def size(a, w, h): return np.stack([np.asarray(Image.fromarray(a[..., i]).resize((w, h), Image.LANCZOS)) for i in range(a.shape[2])], -1).clip(0, 1)
def wrapped(a):      # cylinder photo (height = y, from 1.32 down to -1.32) to a ball's skin (height = latitude)
    H, W = 1024, 2048; y = np.cos((np.arange(H) + .5) / H * np.pi); row = (1.32 - y) / 2.64 * a.shape[0]; X, Y = np.meshgrid(np.arange(W) + .0, row)
    return size(np.stack([map_coordinates(a[..., i], [Y, X], order=1, mode='grid-wrap') for i in range(4)], -1), 1024, 512)
rng = np.random.default_rng(7); L = rng.random((64, 64, 64), np.float32)
def fbm(p, f, o=5, s=0):
    v = 0; a = .5
    for i in range(o): v = v + a * map_coordinates(L, [c * f * 2 ** i + 7.3 * i + s + 20 for c in p], order=1, mode='grid-wrap'); a *= .5
    return v
u, v = np.meshgrid((np.arange(1024) + .5) / 1024, (np.arange(512) + .5) / 512); A, B = u * 2 * np.pi, v * np.pi; BALL = [np.sin(B) * np.sin(A), np.cos(B), np.sin(B) * np.cos(A)]
def roll(w, h, r, k): u, v = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); return [np.cos(u * 2 * np.pi) * r, np.sin(u * 2 * np.pi) * r, v * k]
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); mix = lambda a, b, t: a + (b - a) * t[..., None]; C = lambda *q: np.array(q, np.float32)
def save(n, c, d):
    for e, x in (('', c), ('-d', d)): Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8)).save(OUT / f'skin-{n}{e}.webp', quality=90 if not e else 84, method=6)
def over(c, a, sh=6):
    al = a[..., 3]; s = np.stack([gaussian_filter(np.roll(al, 3, 0), sh, mode=('nearest', 'wrap'))] * 3, -1); c = c * (1 - .85 * s); rgb = np.where(al[..., None] > .02, a[..., :3], 0); return c * (1 - al[..., None]) + rgb * al[..., None]
# ---- the dragon's pearl: fire inside dark red glass, a gold dragon round it
def ember(p, f): w = fbm(p, f, 4); q = fbm([p[0] + w * .9, p[1] * 1.6 + w * .6, p[2] + w * .4], f * 1.5, 5, 5); l = 1 - np.abs(2 * ((q * 3.2 + w) % 1) - 1); return st(.45, 1, l), np.clip((q * 2 + w) / 3, 0, 1)
def pearl(n, p, a, f, sh):
    k, ph = ember(p, f); c = mix(C(.17, .008, .030), C(.44, .020, .055), st(.3, .7, fbm(p, f * 1.2, 4, 9))); c = mix(c, C(.98, .16, .14), k * .75); c = over(c, a, sh); g = a[..., 3]; save(n, c, np.stack([k * (1 - g), ph, g], -1))
pearl('pearl-ball', BALL, wrapped(rd('ballpearl')), 1.5, 7)
run = size(rd('goldrun'), 512, 100)[2:98]; pearl('pearl-edge', roll(2560, 96, 3.2, .5), np.tile(run, (1, 5, 1)), 1.6, 3)
up = np.rot90(size(rd('goldclimb'), 740, 251)).copy(); g = np.zeros((768, 600, 4), np.float32); g[14:754, 175:426] = up; g = np.roll(g, -300, 1) + g; pearl('pearl-grip', roll(600, 768, .55, 2.6), g, 1.6, 5)
# ---- the crystal palace: a ring of towers under an aurora
def prism(n, p, a, h, f):
    w = fbm(p, f, 4); q = fbm([p[0], p[1] * .4 + w * .5, p[2]], f * 2.2, 4, 3); c = mix(C(.55, .16, .80), C(.05, .05, .34), st(-.45, .75, h)); c = mix(c, C(.10, .55, .90), st(-.35, -.9, h) * .9); au = st(.50, .72, q) * st(-.25, .25, h); c = mix(c, C(.25, .95, .90), au * .55)
    c = over(c, a, 5); al = a[..., 3]; lum = a[..., :3].mean(-1) * al; e = st(.50, .85, lum); s = (rng.random(al.shape) > .9985).astype(np.float32); s = np.clip(gaussian_filter(s, .8) * 5, 0, 1) * (1 - al) * st(-.2, .2, h); save(n, c, np.stack([np.clip(e + au * .25 * (1 - al), 0, 1), np.clip((w * 2 + h * .3 + .3) / 2.6, 0, 1), s], -1))
BP = rd('ballprism'); prism('prism-ball', BALL, wrapped(BP), BALL[1], 1.4)
hp = np.linspace(1, -1, 77)[:, None] * np.ones((1, 2048)); band = size(BP[int(1600 * .26):int(1600 * .78)], 512, 77); prism('prism-edge', roll(2048, 77, 2.4, .4), np.tile(band, (1, 4, 1)), hp, 1.5)
hp = np.linspace(1, -1, 614)[:, None] * np.ones((1, 480)); band = BP[int(1600 * .16):int(1600 * .80), :760]; prism('prism-grip', roll(480, 614, .5, 2.4), size(np.concatenate([band[:, :380], band[:, 379::-1]], 1), 480, 614), hp, 1.5)
# ---- the star: broken plates of dark crust, the light comes up between them
def nova(n, p, pts, px, wrapx):      # px = height of one pixel in the units of p
    q = np.stack(p, -1); w = np.stack([fbm(p, 2.6, 4, k) for k in (0, 40, 80)], -1) - .47; q = q + w * .34; T = cKDTree(pts); d, i = T.query(q.reshape(-1, 3), 2); P1, P2 = pts[i[:, 0]], pts[i[:, 1]]; m = P2 - P1
    e = np.abs(((q.reshape(-1, 3) - (P1 + P2) / 2) * m).sum(-1) / np.linalg.norm(m, axis=1)).reshape(q.shape[:2]); r = np.random.default_rng(3).random((len(pts), 4)); R1 = r[i[:, 0]].reshape(*e.shape, 4); wide = .020 + .030 * fbm(p, 1.1, 2, 21)
    top = st(wide * .8, wide * .8 + .10, e); h = top * (.075 + .05 * R1[..., 0]) + ((q - P1.reshape(q.shape)) * (R1[..., 1:] - .5)).sum(-1) * .55 * top + (fbm(p, 5, 6, 60) - .5) * .11 * top; mode = 'wrap' if wrapx else 'nearest'; h = gaussian_filter(h, .8, mode=('nearest', mode))
    gy = np.gradient(np.pad(h, ((0, 0), (1, 1)), mode=mode), axis=0)[:, 1:-1] / px[0]; gx = np.gradient(np.pad(h, ((0, 0), (1, 1)), mode=mode), axis=1)[:, 1:-1] / px[1]; N = np.stack([-gx, -gy, np.ones_like(h)], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True)
    l = np.clip((N * C(-.42, -.62, .66)).sum(-1), 0, 1); v = np.clip((N * C(.7, .5, .5)).sum(-1), 0, 1); c = C(.035, .026, .060) + C(.30, .26, .40) * (l ** 2.2)[..., None] + C(.20, .05, .34) * (v ** 3)[..., None] * .8; c = c * (.55 + .45 * top)[..., None]
    crack = 1 - st(wide * .35, wide, e); glow = np.exp(-np.clip(e - wide * .5, 0, None) / .045) * .62; k = np.maximum(crack, glow); c = mix(c, C(.60, .08, .72), crack); s = (rng.random(e.shape) > .9975).astype(np.float32) * (1 - k); save(n, c, np.stack([k, fbm(p, 2.6, 5), s], -1))
g = np.random.default_rng(12); sp = g.normal(size=(58, 3)); sp /= np.linalg.norm(sp, axis=1, keepdims=True)
for _ in range(3): d = sp[:, None] - sp[None]; f = d / (np.square(d).sum(-1, keepdims=True) + .02) ** 1.5; sp = sp + f.sum(1) * .004; sp /= np.linalg.norm(sp, axis=1, keepdims=True)      # not too even, not too clumped
nova('nova-ball', BALL, sp, (np.pi / 512, np.maximum(np.sin(B), .05) * 2 * np.pi / 1024), True)
def cyl(r, k, n): a, y = g.random(n) * 2 * np.pi, g.random(n) * k * 1.2 - .1 * k; return np.stack([np.cos(a) * r, np.sin(a) * r, y], -1)
nova('nova-edge', roll(2048, 77, 2.4, .56), cyl(2.4, .56, 95), (.56 / 77, 2.4 * 2 * np.pi / 2048), True); nova('nova-grip', roll(480, 614, .5, 2.6), cyl(.5, 2.6, 60), (2.6 / 614, .5 * 2 * np.pi / 480), True)
# ---- the creatures that rise when the owner of a trail or hit secret wins a point: public/kits/beast-<name>.webp, plain on the left, lit on the right
for b in BEAST:
    a = [Image.open(D / f'cut{b}{l}.png').convert('RGBA') for l in (0, 1)]; x0, y0, x1, y1 = a[0].getchannel('A').point(lambda v: 255 * (v > 20)).getbbox(); f = min(620 / (x1 - x0), 500 / (y1 - y0)); wh = (round((x1 - x0) * f), round((y1 - y0) * f)); o = Image.new('RGBA', (1280, 512))
    for l in (0, 1): o.paste(a[l].crop((x0, y0, x1, y1)).resize(wh, Image.LANCZOS), (640 * l + (640 - wh[0]) // 2, (512 - wh[1]) // 2))
    o.save(OUT / f'beast-{b}.webp', quality=88, method=6)
