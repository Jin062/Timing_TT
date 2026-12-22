"""Hair as a sculpted cap with layers of thin strand cards over it.

Every haircut is described by where its hair grows from, which way it flows over the skull and how thick it lies. The cap
gives the mass; the cards break up its outline. The game's shader draws the strands (uv: u across, its whole number names
the piece; v from root to tip) and cuts them off at different lengths, so tips and hairline end in single hairs:
  u 20..39  cap, thinned out at the hairline (v = 0)      u 40..63  card, thinned out at the tip (v = 1; 1 unit = 5.5 cm,
            so a long card starts below 0 and is frayed no further up than a short one)
The vertex colour's green channel says how far a spot stands off the skull, which lets a headband press the hair down.
"""
import os
import numpy as np
from mathutils import Vector

CENTRE_DROP = .098
LOD = os.environ.get('HAIR') == 'low'
BANDW = .27         # how far (radians) a headband's pressure reaches


def unit(d):
    return d / np.maximum(np.linalg.norm(d, axis=-1, keepdims=True), 1e-9)


def direction(az, el):
    az, el = np.broadcast_arrays(np.asarray(az, float), np.asarray(el, float))
    return np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], -1)


def angles(d):
    return np.arctan2(d[..., 0], -d[..., 1]), np.arcsin(np.clip(d[..., 2], -1, 1))


def ramp(a, b, x):
    x = np.clip((x - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


class Skull:
    """The head without its ears, as a radius for every direction."""
    def __init__(self, tree, P, J):
        hd = P[:13380][P[:13380][:, 2] > J['head']['head'][2] + .02]
        self.C = np.array([0, (hd[:, 1].min() + hd[:, 1].max()) / 2 + .01, hd[:, 2].max() - CENTRE_DROP])
        self.az, self.el = np.linspace(-np.pi, np.pi, 73), np.linspace(-1.2, np.pi / 2, 45)
        r = np.zeros((73, 45))
        for i, a in enumerate(self.az):
            for k, e in enumerate(self.el):
                d = direction(a, e)
                hit = tree.ray_cast(Vector(self.C + d * .3), Vector(-d))[0]
                r[i, k] = np.linalg.norm(np.array(hit) - self.C) if hit is not None else .1
        ear = (np.abs(np.abs(self.az) - 1.62) < .42)[:, None] & (self.el < .22)[None]
        for k in range(45):                              # bridge the ears from before to behind them
            if ear[:, k].any():
                r[ear[:, k], k] = np.minimum(r[ear[:, k], k], np.interp(self.az[ear[:, k]], self.az[~ear[:, k]], r[~ear[:, k], k]) + .002)
        for _ in range(3):
            q = np.vstack([r[-2:-1], r, r[1:2]])
            r = (q[:-2] + 2 * r + q[2:]) / 4
            r[:, 1:-1] = (r[:, :-2] + 2 * r[:, 1:-1] + r[:, 2:]) / 4
        self.r = r

    def radius(self, d):
        a, e = angles(d)
        x = np.clip((a + np.pi) / (2 * np.pi) * 72, 0, 71.999)
        y = np.clip((e + 1.2) / (np.pi / 2 + 1.2) * 44, 0, 43.999)
        i, k = x.astype(int), y.astype(int)
        u, v = x - i, y - k
        r = self.r
        return (r[i, k] * (1 - u) + r[i + 1, k] * u) * (1 - v) + (r[i, k + 1] * (1 - u) + r[i + 1, k + 1] * u) * v

    def at(self, d, h):
        return self.C + d * (self.radius(d) + h)[..., None]


def hairline(az):
    a = np.abs((az + np.pi) % (2 * np.pi) - np.pi)
    return np.interp(a, [0, .5, .85, 1.02, 1.22, 1.36, 1.52, 1.72, 1.95, 2.3, np.pi], [.70, .67, .54, .28, .00, -.14, .08, .06, -.36, -.68, -.80])


def band_level(az):
    return .54 + .17 * np.cos(az)


class Build:
    def __init__(self, sk, rng):
        self.sk, self.rng = sk, rng
        self.v, self.n, self.uv, self.f, self.h = [], [], [], [], []
        self.count, self.piece = 0, 0

    def add(self, v, n, uv, h, rows, cols):
        o = self.count
        self.v.append(v.reshape(-1, 3))
        self.n.append(unit(n).reshape(-1, 3))
        self.uv.append(uv.reshape(-1, 2))
        self.h.append(np.broadcast_to(h, (rows, cols)).ravel())
        g = np.cross(v[:-1, 1:] - v[:-1, :-1], v[1:, :-1] - v[:-1, :-1])          # faces look the way their normals do
        turn = (g * n[:-1, :-1]).sum() < 0
        for i in range(rows - 1):
            for j in range(cols - 1):
                a = o + i * cols + j
                self.f.append([a, a + cols, a + cols + 1, a + 1] if turn else [a, a + 1, a + cols + 1, a + cols])
        self.count += rows * cols

    def cap(self, pole, height, low=lambda az: 0., grooves=.10, strands=9., edge=.12):
        """the mass of the hair: from the hairline up to the whorl"""
        m, k = (37, 9) if LOD else (73, 18)
        az = np.linspace(-np.pi, np.pi, m)
        end = direction(az, hairline(az) + np.vectorize(low)(az))
        q = np.linspace(0, 1, k) ** 1.15
        d = unit(end[None] * (1 - q)[:, None, None] + pole * q[:, None, None])
        lump = self.rng.random(m)
        lump[-1] = lump[0]
        h = height(d) * (ramp(-.02, edge, q) * .92 + .08)[:, None] * (1 - grooves * lump[None] * ramp(1., .8, q)[:, None])
        h[-1] = h[-1].mean()
        v = self.sk.at(d, h + .0030)
        n = normals(v)
        n[-1] = pole
        n[:, 0] = n[:, -1] = unit(n[:, 0] + n[:, -1])
        n = np.where((n * d).sum(-1, keepdims=True) < 0, -n, n)
        u = np.linspace(0, strands, m)
        self.add(v[:, ::-1], n[:, ::-1], np.stack([np.broadcast_to(20.5 + u, (k, m)), np.broadcast_to(q[:, None], (k, m))], -1)[:, ::-1], h[:, ::-1], k, m)

    def ribbon(self, p, nrm, w, h=0., bow=.22, side=None):
        """a strand card along the points p"""
        n = len(p)
        t = np.gradient(p, axis=0)
        s = unit(np.cross(nrm, t)) if side is None else side
        nr = unit(np.cross(t, s))
        x = np.array([-1., 1.]) if LOD else np.array([-1., 0., 1.])
        w = np.broadcast_to(w, n)
        v = p[:, None] + s[:, None] * (w[:, None] * x)[..., None] + nr[:, None] * (w[:, None] * bow * (1 - x ** 2))[..., None]
        nn = unit(nrm[:, None] * .8 + nr[:, None] * .4 + s[:, None] * x[None, :, None] * .45)
        self.piece = (self.piece + 7) % 23
        size = np.linalg.norm(np.diff(p, axis=0), axis=1).sum()
        uv = np.stack(np.broadcast_arrays(40 + self.piece + .5 + x[None] * .48, np.linspace(min(0., 1 - size / .055), 1, n)[:, None]), -1)
        self.add(v, nn, uv, np.asarray(h)[:, None] if np.ndim(h) else h, n, len(x))

    def comb(self, d, flow, length, w, height, lift=(1., 1.), stop=None, fall=None, n=None):
        """a card that grows at d and follows the flow over the skull; fall: below this elevation it hangs straight down"""
        n = n or (4 if LOD else 7)
        sub = 4
        ds = length / (n - 1) / sub
        P, N, H = [], [], []
        p, out = None, None
        for i in range((n - 1) * sub + 1):
            u = i / ((n - 1) * sub)
            if out is None:
                h = float(height(d)) * (lift[0] + (lift[1] - lift[0]) * u)
                r = float(self.sk.radius(d))
                q, nn = self.sk.C + d * (r + h), d
                if fall is not None and d[2] < np.sin(fall):
                    out, z0 = unit(d * [1, 1, 0]), u
            else:
                p = p - np.array([0, 0, ds]) + out * ds * (.02 - .55 * max(0, u - .72) / .28)
                q, nn, h = p, out, 0.
            if i % sub == 0:
                P.append(q); N.append(nn); H.append(h)
            p = q
            f = flow(d)
            f = unit(f - d * (f @ d))
            d = unit(d + f * ds / (r + h))
            if stop is not None and out is None and stop(d):
                d = unit(d - f * ds / (r + h) * .9)
        ww = w * (.72 + .28 * np.sin(np.pi * np.linspace(.1, .9, n)))
        self.ribbon(np.array(P), np.array(N), ww, np.array(H))


def normals(v):
    a, b = np.gradient(v, axis=1), np.gradient(v, axis=0)
    return unit(np.cross(a, b))


def spread(n):
    """evenly spread directions"""
    k = np.arange(n) + .5
    z, a = 1 - 2 * k / n, k * 2.399963
    return np.stack([np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z], 1)


def make(tree, P, J, R):
    rng = np.random.default_rng(R.get('seed', 7))
    sk = Skull(tree, P, J)
    B = Build(sk, rng)
    style, side = R.get('style', 'short'), R.get('part', 1)
    many = lambda n: int(n * (.42 if LOD else 1))
    wide = 1.5 if LOD else 1.
    whorl = direction(np.pi, 1.12)
    grown = lambda d, off=0.: angles(d)[1] > hairline(angles(d)[0]) + off
    jit = lambda s: rng.normal(0, s, 3)
    top = lambda d: ramp(.45, 1.0, angles(d)[1])
    front = lambda d: ramp(.0, .75, -d[..., 1])

    if style == 'buzz':
        B.cap(whorl, lambda d: .0045 + .0015 * top(d), strands=13., grooves=0., edge=.10)
    elif style == 'short':              # a textured crop: grows out of the whorl, the top is pushed forward and to one side
        vol = lambda d: .009 + .015 * top(d) + .004 * top(d) * front(d)
        B.cap(whorl, lambda d: vol(d) * .80)
        sweep = np.array([side * .55, -1., .0])
        fr = R.get('fringe', 1.)

        def flow(d, j):
            away = unit(d - whorl * (d @ whorl))
            k = float(top(d) * .75 + front(d) * .2)
            return away * (1 - k) + sweep * k + np.array([0, 0, -.35 * (1 - k)]) + j
        for d in spread(many(640)):
            if not grown(d, .05):
                continue
            t, f, j = float(top(d)), float(front(d)), jit(.22)
            L = (.034 + .030 * t) * rng.uniform(.85, 1.15) * (fr if t * f > .2 else 1)
            B.comb(d, lambda x: flow(x, j), L, rng.uniform(.0060, .0090) * wide, vol, (.75, 1.05 + .30 * t * rng.random()))
        for a in np.linspace(-.80, .80, many(26)):          # the fringe
            j = jit(.12)
            B.comb(direction(a, .92 + rng.uniform(-.05, .05)), lambda x: np.array([side * .42, -.6, -1.]) + j, .074 * fr * rng.uniform(.80, 1.15), .0075 * wide, vol, (.95, .75))
    elif style == 'twoblock':           # clipped sides and back, the long top falls over them
        B.cap(whorl, lambda d: .0035 + .020 * ramp(.62, .95, angles(d)[1]), strands=13., grooves=.05, edge=.10)
        vol = lambda d: .0045 + .027 * ramp(.38, .95, angles(d)[1])
        fr = R.get('fringe', 1.)
        for d in spread(many(760)):
            el = angles(d)[1]
            if el < .70 or not grown(d, .02):
                continue
            j, f = jit(.16), float(front(d))
            go = np.array([side * .5, -1., 0]) * f + (unit(d * [1, 1, 0]) + np.array([side * .25, 0, 0])) * (1 - f)
            B.comb(d, lambda x: go + j, (.060 + .018 * rng.random()) * (fr if f > .3 else .9), rng.uniform(.0070, .0100) * wide, vol, (.80, 1.05 + .25 * rng.random()))
        for a in np.linspace(-.85, .85, many(26)):
            j = jit(.12)
            B.comb(direction(a, .96 + rng.uniform(-.06, .06)), lambda x: np.array([side * .5, -.6, -1.]) + j, .076 * fr * rng.uniform(.85, 1.15), .0085 * wide, vol, (1., .95))
    elif style == 'part':               # parted on one side, combed across and back
        px = -side * .36
        vol = lambda d: .010 + .020 * top(d) * ramp(.0, .22, np.abs(d[..., 0] - px)) + .008 * top(d) * front(d)
        B.cap(whorl, lambda d: vol(d) * .80)

        def flow(d, j):
            s = 1. if d[0] > px else -1.
            t = float(top(d))
            return np.array([s * (1.1 * t + .15), .30 + .35 * (1 - t) - .75 * float(front(d)) * (1 - t) * 0, -.9 * (1 - t) - .1]) + j
        for d in spread(many(700)):
            if not grown(d, .05):
                continue
            t, j = float(top(d)), jit(.13)
            B.comb(d, lambda x: flow(x, j), (.036 + .040 * t) * rng.uniform(.9, 1.15), rng.uniform(.0065, .0095) * wide, vol, (.80, 1.05 + .12 * rng.random()))
        for a in np.linspace(-.95, .95, many(30)):           # the front rolls up and to the side
            s = 1. if np.sin(a) > px else -1.
            j = jit(.10)
            B.comb(direction(a, .80 + rng.uniform(-.04, .04)), lambda x: np.array([s * 1.2, .15, .12]) + j, .064 * rng.uniform(.9, 1.1), .0085 * wide, vol, (.55, 1.12))
    elif style in ('ponytail', 'bun'):
        knot = direction(np.pi, .62)
        vol = lambda d: .0065 + .006 * top(d)
        # combed back: the cap itself runs into the knot
        B.cap(knot, lambda d: vol(d) + .004 * ramp(.86, .98, d @ knot), strands=11., grooves=.16, edge=.10)
        for d in spread(many(430)):
            if not grown(d, .06) or d @ knot > .9:
                continue
            j = jit(.05)
            B.comb(d, lambda x: knot + j, .050 * rng.uniform(.8, 1.2), .0085 * wide, vol, (1.02, 1.12), stop=lambda x: x @ knot > .985)
        for s in (-1, 1):                                   # loose hair by the temples
            for a, L in ((1.02, .085), (1.10, .070), (.95, .060)):
                B.comb(direction(s * a, hairline(a) + .16), lambda x: np.array([s * .12, -.10, -1.]) + jit(.05), L, .0034 * wide, lambda x: .009, (1., 1.), fall=.05)
        k0 = sk.at(knot, np.float64(.008))
        if style == 'bun':
            m, k, r0 = (15, 8, .037) if LOD else (29, 15, .037)
            e1 = np.array([1., 0, 0])
            e2 = np.cross(knot, e1)
            a, b = np.linspace(0, 2 * np.pi, m), np.linspace(.15, np.pi - .12, k)
            dd = (np.cos(a)[None, :, None] * e1 + np.sin(a)[None, :, None] * e2) * np.sin(b)[:, None, None] - knot * np.cos(b)[:, None, None]
            rr = r0 * (1 + .07 * np.sin(3 * a[None] + b[:, None] * 5))
            v = k0 + knot * r0 * .55 + dd * rr[..., None] * (1 - .2 * np.abs(dd @ knot))[..., None]
            u = 27.5 + a[None] / (2 * np.pi) * 6 + b[:, None] * 1.1
            B.add(v, dd, np.stack([u, np.broadcast_to(.4 + .5 * b[:, None] / np.pi, u.shape)], -1), 0., k, m)
            for i in range(many(22)):                       # strands wound round it
                a0, tw = rng.uniform(0, 2 * np.pi), rng.uniform(.8, 1.6)
                b = np.linspace(.5, 2.5, 4 if LOD else 8)
                q = a0 + tw * (b - .5)
                dd = (np.cos(q)[:, None] * e1 + np.sin(q)[:, None] * e2) * np.sin(b)[:, None] - knot * np.cos(b)[:, None]
                B.ribbon(k0 + knot * r0 * .55 + dd * (r0 * rng.uniform(1.03, 1.14)) * (1 - .2 * np.abs(dd @ knot))[:, None], dd, .0085 * wide)
        else:
            n, L = (9 if LOD else 11), .235
            u = np.linspace(0, 1, n)
            line = k0 + np.stack([0 * u, .060 * np.sin(np.minimum(1, u * 2.1) * np.pi / 2) - .018 * u ** 2, .024 * np.sin(np.pi * np.minimum(1, u * 2.6)) - L * u ** 1.45], 1)
            t = unit(np.gradient(line, axis=0))
            e1 = np.array([1., 0, 0])
            a = np.linspace(0, 2 * np.pi, 7 if LOD else 13)                 # a solid core, so the tail is never see-through
            e2 = np.cross(t, e1)
            o = np.cos(a)[None, :, None] * e1 + np.sin(a)[None, :, None] * e2[:, None]
            r = .72 * (.009 + .019 * np.sin(np.pi * np.clip(u * .82 + .14, 0, 1)) ** .8) * (1 - .75 * u ** 3)
            B.add(line[:, None] + o * r[:, None, None], o, np.stack(np.broadcast_arrays(21 + a[None] / (2 * np.pi) * 5, .3 + .6 * u[:, None]), -1), 0., n, len(a))
            for lay, (cnt, rad) in enumerate(((12, .55), (20, 1.))):
                for a in np.linspace(0, 2 * np.pi, many(cnt) + 2, endpoint=False):
                    a += rng.uniform(-.1, .1)
                    e2 = np.cross(t, e1)
                    o = np.cos(a) * e1 + np.sin(a) * e2
                    r = rad * (.009 + .019 * np.sin(np.pi * np.clip(u * .82 + .14, 0, 1)) ** .8) * (1 - .55 * u ** 3)
                    B.ribbon(line * 1. + o * r[:, None] + np.array([0, 0, -1]) * (rng.uniform(-.02, .02) * u ** 2)[:, None], o, .0085 * wide * (1 - .3 * u))
    elif style == 'bob':                # falls from a middle parting to the jaw, with a light fringe
        px = side * .10
        vol = lambda d: .015 + .006 * top(d) * ramp(.0, .35, np.abs(d[..., 0] - px)) + .006 * ramp(.8, .0, angles(d)[1]) + .006 * np.exp(-((np.abs(angles(d)[0]) - 1.6) / .40) ** 2) * ramp(.55, .10, angles(d)[1])      # clear of the ears

        B.cap(direction(np.pi, 1.30), lambda d: vol(d) * .80)

        def flow(d, j):
            s = 1. if d[0] > px else -1.
            back = float(ramp(-.1, .7, d[1]))
            return np.array([s * (1 - back * .8), -.12 + back, -1.1 * (1 - float(top(d))) - .1]) + j
        for lay, (n, a0, a1, l) in enumerate(((52, .42, 1.05, .9), (46, .85, 1.35, 1.0))):
            for a in np.linspace(.80 if lay == 0 else .62, 2 * np.pi - (.80 if lay == 0 else .62), many(n) + 6):
                j = jit(.05)
                d = direction(a + rng.uniform(-.03, .03), rng.uniform(a0, a1))
                drop = (angles(d)[1] - .02) * .11                    # what it needs to get down to the ears
                B.comb(d, lambda x: flow(x, j), drop + rng.uniform(.088, .100) * l, rng.uniform(.0095, .0125) * wide, vol, (.9, 1.12 + .10 * lay), fall=.06, n=9 if LOD else 11)
        for d in spread(many(330)):                                 # the top
            if angles(d)[1] < .62 or not grown(d, .05):
                continue
            j = jit(.07)
            B.comb(d, lambda x: flow(x, j), .055 * rng.uniform(.85, 1.2), .0090 * wide, vol, (.95, 1.12), stop=lambda x: angles(x)[1] < .3)
        for a in np.linspace(-.80, .80, many(28)):
            j = jit(.06)
            B.comb(direction(a * .75, 1.10 + rng.uniform(-.05, .05)), lambda x: np.array([a * .22, -.55, -1.]) + j, .098 * rng.uniform(.86, 1.06), .0080 * wide, vol, (1.05, .85))
    v, n, uv, h = (np.concatenate(x) for x in (B.v, B.n, B.uv, B.h))
    # how much a headband may take off: only where it runs
    d = unit(v - sk.C)
    az, el = angles(d)
    free = np.maximum(np.linalg.norm(v - sk.C, axis=1) - sk.radius(d) - .0035, 0)
    press = np.minimum(1, 1.45 * np.exp(-((el - band_level(az)) / BANDW) ** 2)) * np.minimum(free / np.clip((n * d).sum(1), .5, 1), .045)       # (it is taken off along the normal)
    if {'cap', 'capback', 'visor'} & set(R.get('wear', ())):            # flat under a cap for good
        v = v - d * (np.maximum(free - .002, 0) * ramp(-.12, .02, el - .50 - .12 * np.cos(az)))[:, None]
    return v, n, uv, B.f, press, sk
