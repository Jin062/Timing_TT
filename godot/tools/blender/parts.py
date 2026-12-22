"""Shoes, eyes, hair and collar: shapes MakeHuman does not provide."""
import numpy as np
import bmesh, bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def one_bone(n, names, bone):
    W = np.zeros((n, len(names)), np.float32)
    W[:, names.index(bone)] = 1
    return W


def loft(rings, close=True):
    m = len(rings[0])
    v = np.concatenate(rings)
    f = []
    for i in range(len(rings) - 1):
        for j in range(m if close else m - 1):
            k = (j + 1) % m
            f.append([i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j])
    return v, f


def join(parts):
    V, F, T, n = [], [], [], 0
    for v, f, t in parts:
        V.append(v)
        F += [[i + n for i in q] for q in f]
        T += [t] * len(f)
        n += len(v)
    return np.concatenate(V), F, T


def mat(name, c, rough, metal=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    return m


def shoes(new_mesh, J, P, W, names, R):
    """A court shoe per foot: gum outsole, sculpted midsole, upper with a toe cap, a tongue and laces."""
    parts, weights = [], []
    for s in 'lr':
        ank, ball, toe = J['foot_' + s]['head'], J['ball_' + s]['head'], J['ball_' + s]['tail']
        fwd = toe - ank
        fwd[2] = 0
        fwd /= np.linalg.norm(fwd)
        side = np.array([-fwd[1], fwd[0], 0]) * (1 if s == 'l' else -1)  # towards the outside of the foot
        if side[0] * (1 if s == 'l' else -1) < 0:
            side = -side
        body = P[:13380]
        near = body[(np.linalg.norm(body[:, :2] - ank[:2], axis=1) < .26) & (body[:, 2] < .09) & (np.sign(body[:, 0]) == np.sign(ank[0]))]
        u = (near - ank) @ fwd
        heel, tip = u.min() - .009, u.max() + .012
        L = tip - heel
        # half widths inside/outside and heights along the foot, heel (0) to toe (1)
        t = np.array([0, .02, .06, .14, .26, .40, .54, .68, .80, .89, .95, .985, 1.])
        wo = np.array([.004, .018, .027, .033, .034, .036, .043, .049, .046, .037, .026, .014, .003]) * L / .27
        wi = np.array([.004, .018, .027, .032, .030, .030, .036, .043, .043, .036, .026, .014, .003]) * L / .27
        base = lambda k: ank * [1, 1, 0] + fwd * (heel + k * L)
        toe_up = lambda k: .012 * max(0, (k - .78) / .22) ** 2
        n = 28
        th = np.linspace(0, 2 * np.pi, n, endpoint=False)

        def outline(grow, z, spring=1.):
            tt = np.concatenate([t, t[::-1][1:-1]])
            ww = np.concatenate([wo + grow, -(wi[::-1][1:-1] + grow)])
            return np.array([base(k + (grow * 3 * (1 if k > .5 else -1) if k in (0, 1) else 0)) + side * w + [0, 0, z + toe_up(k) * spring] for k, w in zip(tt, ww)])
        # soles: outline rings from the ground up, capped underneath
        def slab(rs, flip):
            v, f = loft(rs)
            m = len(rs[0])
            f.append(list(range(m)))
            f.append([len(v) - 1 - i for i in range(m)])
            return v, [q[::-1] for q in f] if flip else f
        flip = s == 'l'
        v1, f1 = slab([outline(-.004, .0), outline(0, .002), outline(0, .008), outline(-.001, .009)], flip)
        v2, f2 = slab([outline(-.001, .009), outline(.003, .013), outline(.002, .021), outline(-.003, .027), outline(-.004, .028)], flip)
        parts += [(v1, f1, 0), (v2, f2, 1)]
        # upper: cross sections along the foot
        hz = np.interp(np.linspace(0, 1, 26), [0, .03, .1, .2, .3, .36, .45, .6, .72, .84, .93, .98, 1.], [.086, .094, .096, .092, .096, .104, .096, .078, .062, .051, .043, .034, .024])
        rs = []
        for k, h in zip(np.linspace(.012, .985, 26), hz):
            a, b = np.interp(k, t, wo) + .0015, np.interp(k, t, wi) + .0015
            opening = np.clip(1 - abs(k - .17) / .16, 0, 1)
            z0 = .024 + toe_up(k)
            q = []
            for x in np.linspace(0, np.pi, 15):
                cx, cz = np.cos(x), np.sin(x)
                w = (a if cx > 0 else b) * np.sign(cx) * abs(cx) ** .62
                if k < .36:
                    w *= 1 - .20 * cz ** 2 * (k > .05)
                q.append(base(k) + side * w + [0, 0, z0 + (h - .024) * cz ** .75])
            rs.append(np.array(q))
        v, f = loft(rs, close=False)
        f = [q for q in f if not (all(np.linalg.norm((v[i] - ank)[:2]) < .030 for i in q) and all(v[i][2] > .07 for i in q))]
        f.append(list(range(15)))   # closes the heel
        parts.append((v, [q[::-1] for q in f] if not flip else f, 2))
        # padded collar round the ankle
        rr = []
        for x in np.linspace(0, 2 * np.pi, 20, endpoint=False):
            c0 = ank * [1, 1, 0] + fwd * (.044 * np.cos(x) + .004) + side * (.037 * np.sin(x)) + [0, 0, .088 + .014 * max(0, np.cos(x)) + .010 * max(0, -np.cos(x)) ** 3]
            out = fwd * np.cos(x) + side * np.sin(x)
            rr.append(np.array([c0 + out * (.0075 * np.cos(y)) + [0, 0, .010 * np.sin(y)] for y in np.linspace(0, 2 * np.pi, 8, endpoint=False)]))
        rr.append(rr[0])
        v, f = loft(rr)
        parts.append((v, [q[::-1] for q in f] if flip else f, 3))
        # laces: five short bars over the instep
        for k in np.linspace(.40, .62, 5):
            h = np.interp(k, np.linspace(.012, .985, 26), hz) + toe_up(k) + .001
            w = .021 - (k - .4) * .02
            bar = [np.array([base(k) + side * x + [0, 0, h - 5.5 * x * x] + fwd * (.0032 * np.cos(y)) + [0, 0, .0030 * np.sin(y)] for y in np.linspace(0, 2 * np.pi, 6, endpoint=False)]) for x in np.linspace(-w, w, 6)]
            v, f = loft(bar)
            parts.append((v, [q[::-1] for q in f] if not flip else f, 1))
    v, f, tag = join(parts)
    W2 = np.zeros((len(v), len(names)), np.float32)
    for s, sx in (('l', 1), ('r', -1)):
        m = v[:, 0] * sx > 0
        b, tl = J['ball_' + s]['head'], J['ball_' + s]['tail']
        d = (tl - b) * [1, 1, 0]
        d /= np.linalg.norm(d)
        k = np.clip(((v - b) @ d + .012) / .03, 0, 1)
        W2[m, names.index('ball_' + s)] = k[m]
        W2[m, names.index('foot_' + s)] = 1 - k[m]
    ob = new_mesh('Shoes', v, f, W=W2, names=names)
    for m in (mat('Gum', (.36, .17, .07), .75), mat('Midsole', (.88, .89, .9), .55), mat('Upper', (.10, .11, .14), .6), mat('ShoeCollar', (.03, .03, .04), .85)):
        ob.data.materials.append(m)
    ob.data.polygons.foreach_set('material_index', tag)
    fix_normals(ob)
    return ob


def fix_normals(ob):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(ob.data)
    bm.free()


def eyes(new_mesh, P, gi, faces, J, names, R):
    """Two balls behind the lids. uv = view-aligned disc, so one small texture paints iris and pupil."""
    parts, uv = [], []
    for g in ('helper-l-eye', 'helper-r-eye'):
        idx = sorted({i for f in gi[g] for i in faces[f]})
        q = P[idx]
        c = (q.min(0) + q.max(0)) / 2
        r = (q[:, 2].max() - q[:, 2].min()) / 2
        rings = []
        for a in np.linspace(.02, np.pi * .62, 12):
            rings.append(np.array([c + r * np.array([np.sin(a) * np.cos(b), -np.cos(a), np.sin(a) * np.sin(b)]) for b in np.linspace(0, 2 * np.pi, 20, endpoint=False)]))
            uv += [(.5 + .5 * a / (np.pi * .62) * np.cos(b), .5 + .5 * a / (np.pi * .62) * np.sin(b)) for b in np.linspace(0, 2 * np.pi, 20, endpoint=False)]
        v, f = loft(rings)
        f.append(list(range(20)))
        parts.append((v, f, 0))
    v, f, _ = join(parts)
    ob = new_mesh('Eyes', v, f, np.array(uv), f, one_bone(len(v), names, 'head'), names)
    fix_normals(ob)
    return ob


def scalp(P, faces, gi, J):
    f = gi['body']
    used = sorted({i for q in f for i in faces[q]})
    m = {i: k for k, i in enumerate(used)}
    return BVHTree.FromPolygons([Vector(P[i]) for i in used], [[m[i] for i in faces[q]] for q in f])


def hairline_of(az):  # lowest elevation with hair, by angle round the head (0 = face)
    a = np.abs((az + np.pi) % (2 * np.pi) - np.pi)
    return np.interp(a, [0, .5, .85, 1.05, 1.28, 1.42, 1.62, 1.85, 2.3, np.pi], [.80, .74, .52, .20, -.20, -.22, .06, -.30, -.56, -.62])


def bald_top(az):      # where a horseshoe of hair ends
    return np.interp(np.abs((az + np.pi) % (2 * np.pi) - np.pi), [1.2, 1.5, 2., np.pi], [-.3, .22, .40, .42])


def hair(new_mesh, P, gi, faces, J, names, R):
    """Hair as many tapered, slightly curved locks laid over a close cap; each lock is a rounded wedge."""
    rng = np.random.default_rng(R.get('seed', 7))
    mir = R.get('part', 1)
    tree = scalp(P, faces, gi, J)
    hd = P[:13380][P[:13380][:, 2] > J['head']['head'][2] + .02]
    top, front, back = hd[:, 2].max(), hd[:, 1].min(), hd[:, 1].max()
    top_y = (front + back) / 2 + .01
    C = np.array([0, top_y, top - .098])
    eye = J['head']['head'][2] + .035

    def on(d, h=0.):  # point on the scalp in direction d from the skull centre, lifted by h
        d = d / np.linalg.norm(d)
        hit, nn, _, _ = tree.ray_cast(Vector(C + d * .3), Vector(-d))
        p = np.array(hit) if hit is not None else C + d * .1
        return p + d * h, d
    dirv = lambda az, el: np.array([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)])

    hairline = hairline_of
    parts = []
    # cap
    rings = []
    for k in np.linspace(0, 1, 16):
        rings.append(np.array([on(dirv(az, hairline(az) + (np.pi / 2 - .02 - hairline(az)) * k), .0015 + .0085 * min(1, k * 5))[0] for az in np.linspace(0, 2 * np.pi, 56, endpoint=False)]))
    v, f = loft(rings)
    f.append(list(range(len(v) - 56, len(v))))
    parts.append((v, f, 0))

    def lock(az, el, daz, length, w, lift, tipup, crop):
        """root direction (az, el), sweep direction (daz, down) on the skull, length in metres"""
        n = 6
        pts, ups = [], []
        a, e = az, el
        for i in range(n):
            u = i / (n - 1)
            h = .004 + lift * np.sin(np.pi * min(1, u * .85 + .12)) + tipup * u ** 2
            p, d = on(dirv(a, e), h)
            pts.append(p)
            ups.append(d)
            st = length / .105 / (n - 1)
            a += daz[0] * st / max(.35, np.cos(e))
            e += daz[1] * st
        pts, ups = np.array(pts), np.array(ups)
        rs = []
        for i in range(n):
            u = i / (n - 1)
            tan = pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]
            tan /= np.linalg.norm(tan)
            sd = np.cross(ups[i], tan)
            sd /= np.linalg.norm(sd)
            up = np.cross(tan, sd)
            ww = w * .74 * (1 - u ** 2.6) ** .8 * (.55 + .45 * min(1, u * 4)) + .0004
            tt = ww * .36
            rs.append(np.array([pts[i] + sd * ww * x + up * tt * y for x, y in ((-1, -.2), (-.45, .75), (.45, .75), (1, -.2))]))
        v, f = loft(rs, close=False)
        parts.append((v, f, 0))
    style = R.get('style', 'short')
    if style in ('bald', 'perm', 'bob', 'buzz', 'ponytail', 'bun', 'twoblock'):
        parts.clear()

    def shell(low, high, lift, az0=-np.pi, az1=np.pi, m=56, k=14):
        rs = []
        full = az1 - az0 > 6.28
        for q in np.linspace(0, 1, k):
            rs.append(np.array([on(dirv(az, low(az) + (high(az) - low(az)) * q), .0012 + lift * min(1, q * 5) * (1 if full else min(1, (1 - q) * 5 + .1)))[0] for az in np.linspace(az0, az1, m, endpoint=not full)]))
        v, f = loft(rs, close=full)
        if full:
            f.append(list(range(len(v) - m, len(v))))
        parts.append((v, f, 0))
    crown = lambda az: np.pi / 2 - .02
    if style == 'buzz':
        shell(lambda az: hairline(az) + .10, crown, .0040)
    elif style == 'bald':          # a horseshoe of hair round the back
        shell(lambda az: hairline(az) + .10, lambda az: bald_top(az) - .06, .0045, np.pi - 1.55, np.pi + 1.55, 48, 10)
    elif style == 'perm':
        shell(hairline, crown, .010)
        ico = [(np.cos(x) * np.cos(y), np.sin(x) * np.cos(y), np.sin(y)) for y in np.linspace(-1.2, 1.2, 5) for x in np.linspace(0, 2 * np.pi, 7, endpoint=False)]
        for el in np.linspace(-.5, 1.5, 11):
            m = max(3, int(26 * np.cos(el)))
            for j in range(m):
                az = -np.pi + 2 * np.pi * (j + rng.uniform(-.25, .25)) / m
                if el < hairline(az) + .02:
                    continue
                q, d = on(dirv(az, el), .012)
                r0 = rng.uniform(.0125, .0165)
                v = np.array([q + np.array(i) * r0 for i in ico])
                f = [[y * 7 + x, y * 7 + (x + 1) % 7, (y + 1) * 7 + (x + 1) % 7, (y + 1) * 7 + x] for y in range(4) for x in range(7)] + [list(range(7))[::-1], list(range(28, 35))]
                parts.append((v, f, 0))
    elif style == 'bob':           # a fringe in front, the rest falls straight to the jaw
        shell(hairline, crown, .012)
        for lay, (el0, out, ln) in enumerate(((.25, .010, .125), (.60, .015, .150), (1.0, .020, .185))):
            for az in np.linspace(.62 + .1 * lay, 2 * np.pi - .62 - .1 * lay, 46):
                az2 = az + rng.uniform(-.03, .03)
                p0, d = on(dirv(az2, el0), out * .6)
                p1, _ = on(dirv(az2, el0 * .35 + .02), out)
                away = np.array([np.sin(az2), -np.cos(az2), 0.])
                rs = []
                L = ln * rng.uniform(.95, 1.05)
                side = np.array([np.cos(az2), np.sin(az2), 0.])
                for i in range(7):
                    u = i / 6
                    z = p0[2] - L * u
                    q = p0 * (1 - min(1, u * 2.2)) + np.array([p1[0], p1[1], 0]) * min(1, u * 2.2)
                    q = q + away * (.006 * np.sin(np.pi * u) - .010 * max(0, u - .7) / .3)
                    q[2] = z
                    w = .0135 * (.75 + .25 * np.sin(np.pi * min(1, u + .2))) * (1 if i < 6 else .45)
                    rs.append(np.array([q + side * w * x + away * .0055 * y for x, y in ((-1, -.2), (-.5, .7), (0, 1), (.5, .7), (1, -.2), (0, -.5))]))
                v, f = loft(rs)
                parts.append((v, f, 0))
        for az in np.linspace(-.72, .72, 17):
            lock(az * .8, 1.15, (az * .12, -1.), .082, .0115, .010, .003, False)
    elif style in ('ponytail', 'bun'):      # combed back, tied high
        shell(hairline, crown, .007)
        for el in (.62, .85, 1.1):
            for az in np.linspace(-1.25, 1.25, 15):
                lock(az, el - .25 * abs(az), (.45 * np.sign(az) * min(1, abs(az)), .9), .062, .011, .004, .0, False)
        knot, d = on(dirv(np.pi, .45), .016)
        if style == 'bun':
            up_ = np.cross(d, [1., 0, 0])
            for j in range(18):               # strands wound round the knot
                a0 = 2 * np.pi * j / 18
                rs = []
                for i in range(9):
                    b = np.pi * (i / 8 * .92 + .04)
                    t = a0 + b * .7
                    rad = np.array([1., 0, 0]) * np.cos(t) + up_ * np.sin(t)
                    q = knot + d * .012 + (rad * np.sin(b) - d * np.cos(b)) * .036
                    nrm, sd = (rad * np.sin(b) - d * np.cos(b)), -np.array([1., 0, 0]) * np.sin(t) + up_ * np.cos(t)
                    w = .0085 * np.sin(b) + .0012
                    rs.append(np.array([q + sd * w * x + nrm * .005 * y for x, y in ((-1, -.3), (-.5, .6), (.5, .6), (1, -.3))]))
                v, f = loft(rs, close=False)
                parts.append((v, f, 0))
        for j in range(16 if style == 'ponytail' else 0):
            a0 = 2 * np.pi * j / 16
            rs = []
            for i in range(8):
                u = i / 7
                c0 = knot + np.array([0, .075 * np.sin(min(1, u * 1.4) * 1.5), .022 * np.sin(np.pi * min(1, u * 1.6)) - .19 * u ** 1.5])
                r0 = .006 + .018 * np.sin(np.pi * min(1, .12 + u * .8)) * (1 - u ** 4)
                q = c0 + r0 * np.array([np.cos(a0), .5 * np.sin(a0), .5 * np.sin(a0)])
                w = .0075 * (1 - u ** 3) + .0008
                rs.append(np.array([q + w * np.array([np.cos(t), np.sin(t) * .8, np.sin(t) * .4]) for t in np.linspace(0, 2 * np.pi, 6, endpoint=False)]))
            v, f = loft(rs)
            parts.append((v, f, 0))
    else:
        if style == 'twoblock':         # clipped sides and back, the top left long
            shell(lambda az: hairline(az) + .10, crown, .0035)
        for row, el in enumerate(np.linspace(.68, 1.44, 13)):
            if style == 'twoblock' and el < .86:
                continue
            m = int(34 * np.cos(el) + 7)
            for j in range(m):
                az = -np.pi + 2 * np.pi * (j + .5 * (row % 2) + rng.uniform(-.2, .2)) / m
                fr = np.cos(az)
                if fr > .15:   # the fringe falls forward and to one side
                    lock(az, el, (mir * .42 + rng.uniform(-.15, .25), -.85), rng.uniform(.050, .074) * R.get('fringe', 1.), rng.uniform(.0095, .0135), rng.uniform(.006, .013), rng.uniform(.0, .012), False)
                else:
                    lock(az, el, (.25 * np.sign(az) + rng.uniform(-.25, .25), -.95), rng.uniform(.050, .070), rng.uniform(.010, .014), rng.uniform(.004, .009), rng.uniform(-.001, .006), False)
        for az in np.linspace(-np.pi, np.pi, 54 if style != 'twoblock' else 0, endpoint=False):
            for lv in (.08, .28, .48, .70):
                hl = hairline(az)
                if hl < .55:
                    lock(az + rng.uniform(-.05, .05), hl + (.95 - hl) * lv + .15, (rng.uniform(-.2, .2), -1), .034 + .012 * lv, rng.uniform(.0075, .0105), .002, 0, False)
    v, f, _ = join(parts)
    # u runs across a lock (its whole number tells the locks apart), v from root to tip: the shader draws the strands with them
    uv = []
    for k, (pv, pf, _) in enumerate(parts):
        m, i = pf[0][3], np.arange(len(pv))
        uv.append(np.stack([k % 61 + .05 + .9 * (i % m) / m, .02 + .96 * (i // m) / max(1, len(pv) // m - 1)], 1))
    ob = new_mesh('Hair', v, f, np.concatenate(uv), f, one_bone(len(v), names, 'head'), names)
    fix_normals(ob)
    return ob


def collar(new_mesh, shirt, co_array, names, J):
    """A ribbed tube along the neck opening of the jersey, weighted like the cloth under it."""
    bm = bmesh.new()
    bm.from_mesh(shirt.data)
    dl = bm.verts.layers.deform.active
    es = [e for e in bm.edges if e.is_boundary and min(q.co.z for q in e.verts) > J['neck_01']['head'][2] - .12 and abs(e.verts[0].co.x) < .12]
    nxt = {}
    for e in es:
        a, b = e.verts
        nxt.setdefault(a, []).append(b)
        nxt.setdefault(b, []).append(a)
    start = next(iter(nxt))
    loop, prev, cur = [start], None, start
    while True:
        n = [x for x in nxt[cur] if x is not prev]
        if not n or n[0] is start:
            break
        prev, cur = cur, n[0]
        loop.append(cur)
    pts = np.array([q.co[:] for q in loop])
    gn = [g.name for g in shirt.vertex_groups]
    W0 = np.zeros((len(loop), len(names)), np.float32)
    for i, q in enumerate(loop):
        for g, w in q[dl].items():
            if gn[g] in names:
                W0[i, names.index(gn[g])] = w
    bm.free()
    c = pts.mean(0)
    for _ in range(3):
        pts = (np.roll(pts, 1, 0) + pts * 2 + np.roll(pts, -1, 0)) / 4
    rs = []
    for i in range(len(pts)):
        out = pts[i] - c
        out[2] *= .2
        out /= np.linalg.norm(out)
        rs.append(np.array([pts[i] + out * .0055 * np.cos(y) + np.array([0, 0, .009]) * np.sin(y) for y in np.linspace(0, 2 * np.pi, 8, endpoint=False)]))
    m = len(rs)
    rs.append(rs[0])
    v, f = loft(rs)
    W2 = np.repeat(np.concatenate([W0, W0[:1]]), 8, 0)
    ob = new_mesh('Collar', v, f, W=W2, names=names)
    fix_normals(ob)
    return ob


def wear(new_mesh, P, gi, faces, J, names, R):
    """Things on the head: headband, glasses, cap or visor. One mesh, one or two materials."""
    tree = scalp(P, faces, gi, J)
    hd = P[:13380][P[:13380][:, 2] > J['head']['head'][2] + .02]
    top, front, back = hd[:, 2].max(), hd[:, 1].min(), hd[:, 1].max()
    C = np.array([0, (front + back) / 2 + .01, top - .098])
    ey = [P[sorted({i for f in gi[g] for i in faces[f]})] for g in ('helper-l-eye', 'helper-r-eye')]
    E = [(q.min(0) + q.max(0)) / 2 for q in ey]
    er = np.ptp(ey[0][:, 2]) / 2
    parts, W = [], R['wear']
    col = R.get('wear_color', (.8, .8, .82))

    def on(az, el, h):
        d = np.array([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)])
        hit, _, _, _ = tree.ray_cast(Vector(C + d * .3), Vector(-d))
        return (np.array(hit) if hit is not None else C + d * .1) + d * h
    AZ = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    if 'band' in W:
        lv = lambda az: .50 + .10 * np.cos(az)
        up = .011 if R.get('style', 'short') in ('short', 'twoblock') else 0.   # over the locks, not under them
        rs = [np.array([on(az, lv(az) + e, h + (up if h > .005 else 0)) for az in AZ]) for e, h in ((-.115, .003), (-.10, .0100), (0, .0115), (.10, .0100), (.115, .003))]
        v, f = loft(rs)
        parts.append((v, f, 0))
    if 'cap' in W or 'capback' in W or 'visor' in W:
        turn = np.pi if 'capback' in W else 0.
        low = lambda az: .50 + .12 * np.cos(az)
        ring = lambda k, h: np.array([on(az, low(az) + (np.pi / 2 - .01 - low(az)) * k, h) for az in AZ])
        if 'visor' in W:
            rs = [ring(k, h) for k, h in ((-.03, .012), (0., .026), (.10, .028), (.20, .026), (.23, .014))]
            v, f = loft(rs)
        else:
            rs = [ring(k, h) for k, h in ((-.03, .008), (0., .017), (.12, .021), (.3, .023), (.5, .024), (.7, .023), (.87, .021), (.99, .020))]
            for _ in range(2):       # cloth spans the hollows of the hair
                rs = [rs[0]] + [(np.roll(q, 1, 0) + 2 * q + np.roll(q, -1, 0)) / 4 for q in rs[1:]]
            v, f = loft(rs)
            f.append(list(range(len(v) - 48, len(v))))
        parts.append((v, f, 0))
        br, m = [], 19
        for lay in (0, .0035):
            for k in np.linspace(0, 1, 6):
                row = []
                for x in np.linspace(-1, 1, m):
                    q = on(turn + x * .98, low(turn + x * .98) + .02, .017)
                    d = np.array([np.sin(turn + x * .5), -np.cos(turn + x * .5), 0])
                    row.append(q + d * (.072 * k * np.sqrt(max(0, 1 - (x * .93) ** 2))) + [0, 0, lay - .012 * k - .016 * x * x * k])
                br.append(np.array(row))
        v, f = loft(br, close=False)
        parts.append((v, f, 0))
    if 'glasses' in W:
        def tube(pts, r, close):
            pts = np.array(pts)
            rs, n = [], len(pts)
            for i in range(n):
                t = pts[(i + 1) % n if close else min(n - 1, i + 1)] - pts[(i - 1) % n if close else max(0, i - 1)]
                t /= np.linalg.norm(t)
                a = np.cross(t, [0, .3, 1.] if abs(t[2]) < .8 else [0, 1., 0])
                a /= np.linalg.norm(a)
                b = np.cross(t, a)
                rs.append(np.array([pts[i] + r * (a * np.cos(q) + b * np.sin(q)) for q in np.linspace(0, 2 * np.pi, 6, endpoint=False)]))
            if close:
                rs.append(rs[0])
            v, f = loft(rs)
            parts.append((v, f, 1))
        # the frame sits just in front of the brow and the bridge of the nose
        near = hd[(np.abs(hd[:, 2] - E[0][2]) < .022) & (np.abs(hd[:, 0]) < abs(E[0][0]) + .02)]
        y = near[:, 1].min() + .004
        w, h = .0245, .0185
        for s in (1, -1):
            cx = s * (abs(E[0][0]) + .001)
            tube([(cx + w * np.sign(np.cos(t)) * abs(np.cos(t)) ** .75, y + .10 * abs(cx + w * np.cos(t)) ** 1.6 * 1., E[0][2] - .003 + h * np.sign(np.sin(t)) * abs(np.sin(t)) ** .75) for t in np.linspace(0, 2 * np.pi, 26, endpoint=False)], .0013, True)
            x0 = abs(cx) + w
            y0 = y + .10 * x0 ** 1.6
            side = hd[(np.abs(hd[:, 2] - E[0][2]) < .012) & (hd[:, 1] > y + .03) & (hd[:, 1] < C[1] + .01)]
            x1 = np.abs(side[:, 0]).max() + .001
            tube([(s * (x0 + (x1 - x0) * k), y0 + (C[1] - .004 - y0) * u, E[0][2] + .004 + .001 * k) for u, k in ((0, 0), (.04, .22), (.3, .62), (.65, .9), (1, 1))], .0014, False)
        tube([(-(abs(E[0][0]) - w), y + .001, E[0][2]), (0, y - .001, E[0][2] + .004), (abs(E[0][0]) - w, y + .001, E[0][2])], .0013, False)
    v, f, tag = join(parts)
    ob = new_mesh('Wear', v, f, W=one_bone(len(v), names, 'head'), names=names)
    ob.data.materials.append(mat('Band' if 'band' in W else 'Cap', col, .85))
    ob.data.materials.append(mat('Frame', (.02, .02, .025), .35))
    ob.data.polygons.foreach_set('material_index', tag)
    fix_normals(ob)
    return ob
