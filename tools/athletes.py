#!/usr/bin/env python3
"""Pack the skinned players (godot/art/athletes/*.glb) for the web game: public/models/<name>.bin + <name>.jpg (skin).

The .bin holds a JSON header and small typed arrays that src/mods/50-athlete.js reads without a glTF loader:
  magic 'TTA1', u32 header length, header, then the arrays (offsets in the header, 4-byte aligned)
Everything that has one plain colour is one draw call ("plain", coloured by slot). The shirt and the shorts get the texture
layout of the original game's kits (u goes round the body from the chest, v from hem to neck), so every kit just fits.
The shoes stay the original game's (they carry its shoe shop), so they are left out here.
usage: python3 tools/athletes.py <folder with .glb files> [low]
  low: the lightened versions (godot/tools/blender/lighten.py), written to public/models/low
  a file called <who>@<haircut>.glb only gives that person's hair and headband
"""
import io, json, pathlib, struct, sys
import numpy as np
from PIL import Image
from glb import ROOT, load
SRC, LOW = pathlib.Path(sys.argv[1]), 'low' in sys.argv[2:]
OUT = ROOT / 'public/models' / ('low' if LOW else '')
PLAIN = ['Trim', 'Cap', 'Frame']     # slot numbers, shared with the game
SEAM = 140.5        # share of the upper arm (0-255) where the shirt stops and the sleeve begins; the game's shader cuts at the same number
# heights of the rows of the original torso mesh (its v counts rows, not height)
ROWS = [0, .06, .14, .3, .52, .7, .8, .86, .9, .935, .962, .984, 1]


def round_uv(p, tri, u, v):
    """texture coordinates that go round something: vertices on the seam are doubled so that no triangle runs backwards"""
    tu = u[tri]
    shift = (tu.max(1, keepdims=True) - tu > .5).astype(int)
    keys, inv = np.unique((tri * 2 + shift).ravel(), return_inverse=True)
    old = keys // 2
    return old, inv.reshape(-1, 3), np.stack([u[old] + keys % 2, v[old]], 1)


def weld(p):
    """vertices that share a place: index of the place, for work across texture seams"""
    return np.unique(np.round(p, 5), axis=0, return_inverse=True)[1].ravel()


def smooth(g, f, times):
    times = max(2, times // 4) if LOW else times
    at = weld(g['p'])
    n, e = at.max() + 1, at[np.concatenate([g['t'][:, [0, 1]], g['t'][:, [1, 2]], g['t'][:, [2, 0]]])]
    e = np.concatenate([e, e[:, ::-1]])
    cnt = np.bincount(e[:, 0], minlength=n)[:, None]
    q = np.zeros((n, f.shape[1]))
    q[at] = f
    for _ in range(times):
        s = np.zeros_like(q)
        np.add.at(s, e[:, 0], q[e[:, 1]])
        q = .5 * q + .5 * s / np.maximum(cnt, 1)
    return q[at]


def hang(g, arm, at):
    """cloth spans hollows instead of clinging to them: every slice of the shirt is drawn out towards its convex outline"""
    p, waist, chest = g['p'].copy(), at['spine_01'][1], at['spine_03'][1]
    push = np.zeros((len(p), 3))
    ang = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    ray = np.stack([np.sin(ang), np.cos(ang)], 1)
    body = arm < .25
    ys = np.arange(p[:, 1].min(), at['upperarm_r'][1], .012)
    c = np.array([0, at['spine_01'][2]])
    sup = np.stack([((p[body & (np.abs(p[:, 1] - y) < .02)][:, [0, 2]] - c) @ ray.T).max(0) for y in ys])      # how far the slice reaches in each direction
    d = p[:, [0, 2]] - c
    k = np.clip((p[:, 1] - ys[0]) / .012, 0, len(ys) - 1.001)
    lo = k.astype(int)
    S = sup[lo] + (sup[np.minimum(lo + 1, len(ys) - 1)] - sup[lo]) * (k - lo)[:, None]
    r = np.maximum(np.linalg.norm(d, axis=1), 1e-6)
    u = d / r[:, None]
    dots = u @ ray.T
    hull = np.where(dots > .05, S / np.maximum(dots, .05), 9).min(1)          # distance to the outline along this vertex's own ray
    y = p[:, 1]
    amount = np.interp(y, [waist, chest, at['upperarm_r'][1] - .06, at['upperarm_r'][1]], [.92, .72, .35, 0]) * np.clip(1 - arm / .25, 0, 1)
    push[:, [0, 2]] = u * (np.clip(hull - r, 0, .06) * amount)[:, None]
    push = smooth(g, push, 3)
    g['p'] = p + push
    at_ = weld(p)
    t = g['t']
    fn = np.cross(g['p'][t[:, 1]] - g['p'][t[:, 0]], g['p'][t[:, 2]] - g['p'][t[:, 0]])
    n = np.zeros((at_.max() + 1, 3))
    for j in range(3):
        np.add.at(n, at_[t[:, j]], fn)
    n = n[at_]
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    sign = np.sign((n * g['n']).sum(1).mean())
    moved = np.clip(np.linalg.norm(push, axis=1) / .002, 0, 1)[:, None]
    n = g['n'] * (1 - moved) + sign * n * moved
    g['n'] = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def soften(g, bones, times):
    """cloth bends in wider curves than the body under it: spread the bone weights, so the armpit does not fold into spikes"""
    W = np.zeros((len(g['p']), bones))
    np.add.at(W, (np.arange(len(W))[:, None], g['j'].astype(int)), g['w'])
    W = smooth(g, W, times)
    j = np.argsort(-W, 1)[:, :4]
    g['j'], g['w'] = j, np.take_along_axis(W, j, 1)


def share(g, bones, rest):
    """the upper arm turns about its own length little by little: near the shoulder its weight goes to a second bone that only swings"""
    W = np.zeros((len(g['p']), len(bones)))
    np.add.at(W, (np.arange(len(W))[:, None], g['j'].astype(int)), g['w'])
    for s in 'rl':
        up, lo, sw = (bones.index(f'{b}_{s}') for b in ('upperarm', 'lowerarm', 'upswing'))
        d = rest[lo] - rest[up]
        t = np.clip((g['p'] - rest[up]) @ d / (d @ d), 0, 1)
        W[:, sw] = W[:, up] * (1 - t)
        W[:, up] *= t
    j = np.argsort(-W, 1)[:, :4]
    g['j'], g['w'] = j, np.take_along_axis(W, j, 1)


def covered(g, cloths, hip):
    """body triangles that lie right under cloth all round: never seen, and they would poke through when the arm moves"""
    p, n, hid = g['p'], g['n'] / np.linalg.norm(g['n'], axis=1, keepdims=True), np.zeros(len(g['p']), bool)
    for c, thick in cloths:
        tri = c['p'][c['t']]
        box = (p > tri.min((0, 1)) - .03).all(1) & (p < tri.max((0, 1)) + .03).all(1)
        a, e1, e2 = tri[:, 0], tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]
        mid = tri.mean(1)
        for i in np.flatnonzero(box):
            near = np.flatnonzero(((mid - p[i]) ** 2).sum(1) < (thick + .02) ** 2)
            o, d = p[i] - n[i] * .012, n[i]
            h = np.cross(d, e2[near])
            det = (e1[near] * h).sum(1)
            det = np.where(np.abs(det) < 1e-12, 1e-12, det)
            s = o - a[near]
            u = (s * h).sum(1) / det
            q = np.cross(s, e1[near])
            v = q @ d / det
            t = (e2[near] * q).sum(1) / det
            hid[i] |= bool(((u > -.02) & (v > -.02) & (u + v < 1.04) & (t > 0) & (t < thick)).any())
    at, t = weld(p), g['t']
    for k in range(2):                                    # stay clear of the edge of the cloth (the light mesh: one wide ring, at the legs only)
        open_ = np.zeros(at.max() + 1, bool)
        open_[at[t[(~hid[t]).any(1)]]] = True
        hid &= ~open_[at] if not LOW else ~open_[at] | (p[:, 1] > hip) | (k > 0)
    return hid[t].all(1)


def srgb(c):
    c = np.array(c[:3])
    return [round(float(x), 4) for x in np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)]


def pack(name):
    j, view, acc = load(SRC / f'{name}.glb')
    skin = j['skins'][0]
    ibm = acc(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    bones = [j['nodes'][i]['name'] for i in skin['joints']]
    up = {c: i for i, n in enumerate(j['nodes']) for c in n.get('children', [])}
    parent = [bones.index(j['nodes'][up[i]]['name']) if j['nodes'][up[i]]['name'] in bones else -1 for i in skin['joints']]
    rest = np.linalg.inv(ibm)[:, :3, 3]
    at = {b: rest[i] for i, b in enumerate(bones)}
    for b in 'rl':
        i = bones.index(f'upperarm_{b}')
        bones.append(f'upswing_{b}')
        parent.append(parent[i])
        rest = np.vstack([rest, rest[i]])
    parts, colours = {}, {}
    for m in j['meshes']:
        for p in m['primitives']:
            mat = j['materials'][p['material']]
            a = {k: acc(i) for k, i in p['attributes'].items()}
            g = dict(p=a['POSITION'], n=a['NORMAL'], o=a['COLOR_0'][:, 0], j=a['JOINTS_0'], w=a['WEIGHTS_0'], g=a['COLOR_0'][:, 1],
                     uv=a.get('TEXCOORD_0', np.zeros((len(a['POSITION']), 2))), t=acc(p['indices']).reshape(-1, 3).astype(int))
            colours[mat['name']] = srgb(mat['pbrMetallicRoughness'].get('baseColorFactor', [1, 1, 1]))
            parts[mat['name']] = g
    for n in ('Gum', 'Midsole', 'Upper', 'ShoeCollar'):
        parts.pop(n)
    who, _, cut = name.partition('@')
    if cut:
        parts = {n: g for n, g in parts.items() if n in ('Hair', 'Band')}
    out = {}

    def add(key, g, uv=None, tri=None, slot=0):
        g = dict(g, uv=g['uv'] if uv is None else uv, t=g['t'] if tri is None else tri)
        g['s'] = np.broadcast_to(np.asarray(slot, float), len(g['uv'])).copy()
        if key in out:
            o, k = out[key], len(out[key]['uv'])
            out[key] = {q: np.concatenate([o[q], g[q] + k if q == 't' else g[q]]) for q in o}
        else:
            out[key] = g

    def take(g, idx):
        return {k: v[idx] if k != 't' else v for k, v in g.items()}

    if not cut:
        q, hip = parts['Jersey']['p'].copy(), at['thigh_r'][1]          # the shirt ends at the hips: longer, it would drape between the thighs of a crouching player
        low, end = q[:, 1].min(), hip - .005
        top = at['spine_01'][1]
        if low < end:
            q += parts['Jersey']['n'] * [1, 0, 1] * (np.clip((top - q[:, 1]) / (top - low), 0, 1) * (.02 if LOW else .014))[:, None]
            q[:, 1] = np.where(q[:, 1] < top, top - (top - q[:, 1]) * (top - end) / (top - low), q[:, 1])
        w, t = weld(q), parts['Jersey']['t']                    # a straight hem (thinning the mesh out leaves it in teeth)
        e = np.sort(w[np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])], 1)
        edge, times = np.unique(e, axis=0, return_counts=True)
        rim = np.isin(w, edge[times == 1]) & (q[:, 1] < (end + top) / 2)
        q[rim, 1] = end
        parts['Jersey']['p'] = q
        for b in 'rl':                                          # and it hangs from the hips: half of what follows the thighs goes to the pelvis
            g, th = parts['Jersey'], bones.index(f'thigh_{b}')
            g['w'], g['j'] = np.where(g['j'] == th, .5, 1) * g['w'], g['j'].astype(int)
            lost = 1 - g['w'].sum(1)
            k = g['w'].argmin(1)
            on = (lost > 1e-3) & (g['w'][np.arange(len(k)), k] < 1e-3)
            g['j'][on, k[on]], g['w'][on, k[on]] = bones.index('pelvis'), lost[on]
            g['w'] = g['w'] / g['w'].sum(1, keepdims=True)
        for n in ('Jersey', 'Shorts'):
            soften(parts[n], len(bones), (32 if LOW else 14) if n == 'Jersey' else 4)
        for n in ('Jersey', 'Skin'):
            share(parts[n], bones, rest)
        hid = covered(parts['Skin'], [(parts['Jersey'], .06), (parts['Shorts'], .07), (parts['Socks'], .03)], hip)
        parts['Skin']['t'] = parts['Skin']['t'][~hid]
    for n, g in parts.items():
        if n in ('Skin', 'Eyes'):
            g['uv'] = np.stack([g['uv'][:, 0], 1 - g['uv'][:, 1]], 1)
            add(n.lower(), g)
        elif n == 'Jersey':
            arm = np.zeros((len(g['p']), 2))
            for k, s in enumerate('rl'):
                ids = [i for i, b in enumerate(bones) if b in (f'upperarm_{s}', f'upswing_{s}', f'lowerarm_{s}')]
                arm[:, k] = (np.isin(g['j'], ids) * g['w']).sum(1)
            arm = np.round(smooth(g, arm, 14) * 255)
            hang(g, arm.max(1) / 255, at)
            # triangles on the shoulder seam are in both pieces; the game cuts each piece where the arm's share passes SEAM
            wt = arm[g['t']]
            in_arm = [wt[:, :, k].max(1) > SEAM for k in (0, 1)]
            trunk = arm.max(1)[g['t']].min(1) < SEAM
            # trunk
            hem, neck, sh = g['p'][:, 1].min(), at['neck_01'][1] - .01, at['upperarm_r'][1]
            h = np.interp(g['p'][:, 1], [hem, sh, neck + .02], [.02, .86, 1])
            v = np.interp(h, ROWS, (1 + 4 * np.arange(len(ROWS))) / (4 * len(ROWS) - 2))
            cz = np.interp(g['p'][:, 1], [hem, at['spine_03'][1], neck], [at['pelvis'][2], at['spine_03'][2], at['neck_01'][2]])
            u = np.arctan2(g['p'][:, 0], (g['p'][:, 2] - cz) * 1.25) / (2 * np.pi) % 1
            old, tri, uv = round_uv(g['p'], g['t'][trunk], u, v)
            add('shirt', take(g, old), uv, tri, slot=arm.max(1)[old])
            for k, s in enumerate('rl'):
                a0, a1 = at[f'upperarm_{s}'], at[f'lowerarm_{s}']
                y = (a1 - a0) / np.linalg.norm(a1 - a0)
                out_ = np.array([1. if s == 'l' else -1., 0, 0])
                z = np.array([0., 0, 1]) - y * y[2]
                z /= np.linalg.norm(z)
                x = np.cross(y, z)
                q = g['p'] - a0
                t = q @ y
                sel = g['t'][in_arm[k]]
                L = t[np.unique(sel)].max()
                u = np.arctan2(q @ x, q @ z) / (2 * np.pi) % 1
                old, tri, uv = round_uv(g['p'], sel, u, np.clip((t + .02) / (L + .02), 0, 1) * .97 + .015)
                add('sleeve' + s.upper(), take(g, old), uv, tri, slot=arm[old, k])
        elif n == 'Hair':
            add('hair', g, np.stack([g['uv'][:, 0], 1 - g['uv'][:, 1]], 1), slot=g['g'] * 255 if g['uv'][:, 0].max() >= 20 else 0)
        elif n == 'Band':
            q = g['p'] - (g['p'].min(0) + g['p'].max(0)) / 2
            tilt = np.polyfit(q[:, 2], q[:, 1], 1)[0]
            v = q[:, 1] - tilt * q[:, 2]
            old, tri, uv = round_uv(g['p'], g['t'], np.arctan2(q[:, 0], q[:, 2]) / (2 * np.pi) % 1, (v - v.min()) / np.ptp(v))
            add('band', take(g, old), uv, tri)
        elif n == 'Socks':
            y, side = g['p'][:, 1], np.sign(g['p'][:, 0])
            u = np.arctan2(np.abs(g['p'][:, 0]) - at['foot_l'][0], g['p'][:, 2] - at['foot_l'][2]) / (2 * np.pi) % 1
            old, tri, uv = round_uv(g['p'], g['t'], u, 1 - np.clip((y - at['foot_l'][1]) / (y.max() - at['foot_l'][1]), 0, 1))   # the sock pictures have the cuff at 0
            add('socks', take(g, old), uv, tri)
        elif n == 'Shorts':
            y = g['p'][:, 1]
            # round each leg on the outside; the inside of the thigh takes the plain cloth of the front and the back, not a side stripe
            crotch = at['thigh_l'][1] - .10
            cx = at['thigh_l'][0] * np.interp(y, [crotch, y.max()], [1, 0])
            th = np.arctan2(np.maximum(np.abs(g['p'][:, 0]) - cx, 0), g['p'][:, 2] - at['pelvis'][2]) / (2 * np.pi)
            u = np.where(g['p'][:, 0] >= 0, th, 1 - th)
            old, tri, uv = round_uv(g['p'], g['t'], u, (y - y.min()) / np.ptp(y))
            add('shorts', take(g, old), uv, tri)
        else:
            if n not in PLAIN:
                sys.exit(f'{name}: material {n} is not in PLAIN')
            add('plain', g, slot=PLAIN.index(n))
    blob, head = b'', dict(parts={}) if cut else dict(bones=bones, parent=parent, rest=[[round(float(x), 5) for x in r] for r in rest], colours=colours, parts={})
    lo = min(g['p'].min() for g in out.values())
    hi = max(g['p'].max() for g in out.values())
    head['range'] = [float(lo), float(hi)]

    def put(a):
        nonlocal blob
        blob += b'\0' * (-len(blob) % 4)
        o = len(blob)
        blob += a.tobytes()
        return o
    for k, g in out.items():
        use, t = np.unique(g['t'], return_inverse=True)
        g = {q: (t.reshape(-1, 3) if q == 't' else a[use]) for q, a in g.items()}
        w = np.round(g['w'] / g['w'].sum(1, keepdims=True) * 255)
        w[np.arange(len(w)), w.argmax(1)] += 255 - w.sum(1)
        us = float(max(1e-6, np.abs(g['uv']).max()))
        head['parts'][k] = dict(n=len(g['p']), i=g['t'].size, us=us,
            p=put(np.round((g['p'] - lo) / (hi - lo) * 65535).astype('<u2')), nm=put(np.round(np.c_[g['n'], np.zeros(len(g['n']))] * 127).astype(np.int8)),
            uv=put(np.round(g['uv'] / us * 32767).astype('<i2')), j=put(g['j'].astype(np.uint8)), w=put(w.astype(np.uint8)),
            o=put(np.round(np.c_[g['o'] * 255, g['s']]).astype(np.uint8)), x=put(g['t'].astype('<u2').ravel()))
        assert len(g['p']) < 65536
    h = json.dumps(head, separators=(',', ':')).encode()
    h += b' ' * (-(len(h) + 8) % 4)
    (OUT / f'{name}.bin').write_bytes(b'TTA1' + struct.pack('<I', len(h)) + h + blob)
    for m in [] if cut else j['materials']:
        t = m['pbrMetallicRoughness'].get('baseColorTexture')
        if not t:
            continue
        im = Image.open(io.BytesIO(view(j['images'][j['textures'][t['index']]['source']]['bufferView']))).convert('RGB')
        if LOW:
            im = im.resize((im.width * 3 // 4, im.height * 3 // 4) if m['name'] == 'Skin' else (im.width // 2, im.height // 2), Image.LANCZOS)
        im.save(OUT / (f'{name}.jpg' if m['name'] == 'Skin' else 'eye.jpg'), quality=86)
        print(name, m['name'], im.size, end=' ')
    print((OUT / f'{name}.bin').stat().st_size // 1024, 'KB', {k: g['t'].shape[0] for k, g in out.items()})


OUT.mkdir(parents=True, exist_ok=True)
for name in sorted(p.stem for p in SRC.glob('*.glb')):
    pack(name)
