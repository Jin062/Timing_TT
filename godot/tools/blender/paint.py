"""Paints the skin texture from 3D positions, so brows, lips and shading land exactly on the shaped face."""
import numpy as np
from PIL import Image, ImageFilter

N = 1024


def raster(P, faces, fuv, uvs, fs, n):
    """for every texel: the 3D point it covers"""
    pos = np.full((n, n, 3), np.nan, np.float32)
    for f in fs:
        for tri in ((0, 1, 2), (0, 2, 3)):
            q = uvs[[fuv[f][i] for i in tri]] * [n, -n] + [0, n]
            p = P[[faces[f][i] for i in tri]]
            x0, y0 = np.floor(q.min(0)).astype(int) - 1
            x1, y1 = np.ceil(q.max(0)).astype(int) + 1
            X, Y = np.meshgrid(np.arange(max(x0, 0), min(x1, n)), np.arange(max(y0, 0), min(y1, n)))
            if not X.size:
                continue
            d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
            if abs(d) < 1e-9:
                continue
            a = ((q[1, 1] - q[2, 1]) * (X + .5 - q[2, 0]) + (q[2, 0] - q[1, 0]) * (Y + .5 - q[2, 1])) / d
            b = ((q[2, 1] - q[0, 1]) * (X + .5 - q[2, 0]) + (q[0, 0] - q[2, 0]) * (Y + .5 - q[2, 1])) / d
            m = (a > -.05) & (b > -.05) & (a + b < 1.05)
            if m.any():
                pos[Y[m], X[m]] = (a[m][:, None] * p[0] + b[m][:, None] * p[1] + (1 - a[m] - b[m])[:, None] * p[2])
    return pos


def skin(path, P, faces, fuv, uvs, gi, J, R):
    pos = raster(P, faces, fuv, uvs, gi['body'], N)
    ok = ~np.isnan(pos[..., 0])
    p = np.nan_to_num(pos)
    ax, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]
    base = np.array(R['skin'])
    img = np.ones((N, N, 3)) * base
    rng = np.random.default_rng(3)
    low = np.asarray(Image.fromarray((rng.random((64, 64)) * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC)) / 255. - .5
    img *= (1 + .05 * low)[..., None]
    eye_ids = sorted({i for f in gi['helper-l-eye'] for i in faces[f]})
    e = P[eye_ids].mean(0)
    er = np.ptp(P[eye_ids][:, 2]) / 2
    mask = lambda name: np.asarray(Image.open(f'{__import__("mh").ROOT}/textures/{name}.jpg').convert('L').resize((N, N))) / 255.
    head = z > J['head']['head'][2] - .06
    face = head & (y < e[1] + .07)

    def blend(k, c):
        k = np.clip(k, 0, 1)[..., None]
        img[:] = img * (1 - k) + np.array(c) * k
    red = base * [1.04, .80, .78]
    g = lambda cx, cz, sx, sz: np.exp(-((ax - cx) / sx) ** 2 - ((z - cz) / sz) ** 2) * face
    blend(.32 * g(e[0] + .012, e[2] - .040, .020, .016), red)                      # cheeks
    blend(.30 * g(0, e[2] - .045, .014, .012), red)                                # tip of the nose
    lip = mask('mpfb_lips')
    lip = lip if lip[ok].mean() < .5 else 1 - lip
    blend(.55 * lip * face, base * [.90, .64, .63])
    ear = mask('mpfb_ears')
    blend(.22 * (ear if ear[ok].mean() < .5 else 1 - ear), red)
    nail = mask('mpfb_fingernails')
    blend(.5 * (nail if nail[ok].mean() < .5 else 1 - nail), base * [1.1, .92, .9])
    # soft shadow in the eye sockets, and a lash line right at the lids
    d = np.sqrt((p[..., 0] - np.sign(p[..., 0]) * e[0]) ** 2 + ((z - e[2]) * 1.25) ** 2)
    blend(.20 * np.exp(-((d - er * .7) / (er * .75)) ** 2) * face, base * [.62, .47, .43])
    dep = np.sqrt((ax - e[0]) ** 2 + (y - e[1]) ** 2 + (z - e[2]) ** 2)
    blend(np.clip((er * 1.17 - dep) / (er * .09), 0, 1) * face * (z > e[2] - er * .25) * .92, (.05, .03, .03))
    lw = .0011 + .0010 * R.get('lash', .35)                                        # the upper lashes: a line that thickens and lifts towards the temple
    lt = np.clip((ax - e[0] + er * .95) / (er * 2.1), 0, 1)
    lz = e[2] + er * (.42 * np.sin(np.pi * np.clip(lt * .92 + .04, 0, 1)) + .10 * lt)
    blend(.75 * np.exp(-((z - lz) / (lw * (.5 + .9 * lt))) ** 2) * face * ((ax > e[0] - er * .95) & (ax < e[0] + er * (1.15 + .12 * R.get('lash', 0)))), (.06, .04, .04))
    blend(.30 * np.exp(-((z - lz - er * .30) / .0009) ** 2) * face * (np.abs(ax - e[0]) < er * .95), base * [.66, .50, .46])      # the fold of the lid
    # brows: hair strokes along an arched line
    t = (ax - (e[0] - .017)) / .042
    arch = e[2] + .0205 + .0065 * np.sin(np.clip(t, 0, 1) * np.pi * .72) - .0025 * np.clip(t, 0, 1)
    half = .0043 * R['brow'] * np.clip(1.15 - np.clip(t, 0, 1) ** 1.6, 0, 1) * np.clip(t * 9 + .5, 0, 1)
    k = np.clip((half - np.abs(z - arch)) / .0014 + .5, 0, 1) * ((t > -.04) & (t < 1.02)) * face
    stroke = .90 + .10 * np.sin((ax * 1.3 + z) * 6100 + 3 * low * 6)
    blend(k * stroke * .82, np.array(R['hair_color']) * .9 + .02)
    if R.get('style') != 'perm':       # hair roots under every haircut, so its edge is soft
        from parts import bald_top, hairline_of
        hd = P[:13380][P[:13380][:, 2] > J['head']['head'][2] + .02]
        c = np.array([0, (hd[:, 1].min() + hd[:, 1].max()) / 2 + .01, hd[:, 2].max() - .098])
        v = p - c
        az, el = np.arctan2(v[..., 0], -v[..., 1]), np.arctan2(v[..., 2], np.hypot(v[..., 0], v[..., 1]))
        fuzz = .5 + .5 * np.sin(az * 190 + 9 * low) * np.sin(az * 71 + 4)
        k = np.clip((el - hairline_of(az) + .02) / .12 + .25 * (fuzz - .5) + low * .3, 0, 1) ** 1.3
        if R.get('style') == 'bald':
            k = k * np.clip((bald_top(az) - el) / .12 + .3 + low * .5, 0, 1)
        blend(k * head * (1 - (ear if ear[ok].mean() < .5 else 1 - ear)) * .95, np.array(R['hair_color']) * .7 + [.008, .009, .011])
    # moustache, lipstick, and the fine lines that come with age
    if R.get('stache'):
        zc = e[2] - .0625
        k = np.exp(-((z - zc + .10 * ax) / .0055) ** 4) * np.clip((.026 - ax) / .004, 0, 1) * face * (1 - lip)
        blend(k * R['stache'] * (.72 + .28 * np.sin((ax * 2.2 - z) * 5200 + 5 * low)), np.array(R['hair_color']) * .9 + .02)
    if R.get('lips'):
        blend(.55 * R['lips'] * lip * face, (.74, .33, .34))
    if R.get('lines'):
        A = .20 * R['lines']
        old = base * [.60, .48, .44]
        for i in range(3):           # forehead
            blend(A * np.exp(-((z - (e[2] + .040 + .009 * i + .002 * np.sin(ax * 90 + i))) / .0009) ** 2) * np.clip((.040 - ax) / .01, 0, 1) * face, old)
        fold = .017 + (e[2] - .036 - z) * .42
        blend(1.3 * A * np.exp(-((ax - fold) / .0014) ** 2) * (z < e[2] - .036) * (z > e[2] - .072) * face, old)
        for s in (-.35, 0, .35):     # crow's feet
            blend(A * np.exp(-((z - e[2] - s * (ax - e[0] - .012)) / .0008) ** 2) * np.clip((ax - e[0] - .019) / .003, 0, 1) * np.clip((e[0] + .034 - ax) / .005, 0, 1) * face, old)
        blend(1.2 * A * np.exp(-((d - er * 1.55) / (er * .28)) ** 2) * (z < e[2]) * face, old)
    # a hint of shaved beard, darker folds of the hands and knees, hair roots at the hairline
    beard = np.exp(-((z - (e[2] - .083)) / .022) ** 2) * face * (1 - lip)
    blend((.0 if R.get('lips') or R.get('style') == 'perm' else .10) * beard, base * [.62, .60, .66])
    kn = np.exp(-((z - J['calf_l']['head'][2]) / .05) ** 2) * (ax < .3) * (y < J['calf_l']['head'][1])
    blend(.18 * kn, red)
    img = np.clip(img, 0, 1)
    # grow the islands outwards so mip maps never pull in the background
    out = Image.fromarray((img * 255).astype(np.uint8))
    a = Image.fromarray((ok * 255).astype(np.uint8))
    bg = Image.new('RGB', out.size, tuple(int(c * 255) for c in base))
    bg.paste(out, mask=a)
    bg.save(path)


def planar_uv(ob, z0, z1):
    """front of the garment on the left half of the texture, back on the right half"""
    me = ob.data
    lay = me.uv_layers.new(name='UVMap') if not me.uv_layers else me.uv_layers[0]
    X = max(abs(v.co.x) for v in me.vertices)
    for p in me.polygons:
        front = p.normal.y < 0
        for li in p.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co
            u = (c.x / X * .5 + .5)
            lay.data[li].uv = ((u * .5 if front else 1 - u * .5), (c.z - z0) / (z1 - z0))


def eye(path, R, n=256):
    """iris, pupil and a soft lid shadow, laid out for the disc mapping used in parts.eyes"""
    Y, X = np.mgrid[0:n, 0:n] / (n - 1.) * 2 - 1
    r, a = np.hypot(X, Y), np.arctan2(Y, X)
    c = np.ones((n, n, 3)) * [.93, .915, .90]
    c *= (1 - .30 * np.clip((r - .45) / .5, 0, 1))[..., None]
    ir, pu = .300, .125
    fib = .5 + .5 * np.sin(a * 37 + np.sin(a * 11) * 2)
    iris = np.array(R.get('iris', (.21, .105, .05)))
    col = iris * (0.65 + .75 * fib * np.clip((r - pu) / (ir - pu), 0, 1))[..., None] * (1.25 - .9 * np.clip((r / ir - .72) / .28, 0, 1))[..., None]
    col *= (1 + .8 * np.clip(Y / ir, -1, 1) * -1 * .5)[..., None]
    k = np.clip((ir - r) / .02 + .5, 0, 1)[..., None]
    c = c * (1 - k) + col * k
    k = np.clip((pu - r) / .02 + .5, 0, 1)[..., None]
    c = c * (1 - k) + .012 * k
    c *= (1 - .42 * np.clip(-Y / .4, 0, 1))[..., None]
    d = np.hypot(X + .10, Y + .13)
    k = np.clip((.052 - d) / .015 + .5, 0, 1)[..., None]
    c = c * (1 - k) + k
    Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(path)
