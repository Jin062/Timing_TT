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

    def hairline(az):  # lowest elevation with hair, by angle round the head (0 = face)
        a = abs((az + np.pi) % (2 * np.pi) - np.pi)
        return np.interp(a, [0, .5, .85, 1.05, 1.28, 1.42, 1.62, 1.85, 2.3, np.pi], [.80, .74, .52, .20, -.20, -.22, .06, -.30, -.56, -.62])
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
            ww = w * (1 - u ** 2.2) ** .8 * (.55 + .45 * min(1, u * 4)) + .0004
            tt = ww * .42
            rs.append(np.array([pts[i] + sd * ww * x + up * tt * y for x, y in ((-1, -.2), (-.55, .65), (0, 1), (.55, .65), (1, -.2), (0, -.5))]))
        v, f = loft(rs)
        parts.append((v, f, 0))
    for row, el in enumerate(np.linspace(.70, 1.42, 9)):
        m = int(26 * np.cos(el) + 6)
        for j in range(m):
            az = -np.pi + 2 * np.pi * (j + .5 * (row % 2) + rng.uniform(-.2, .2)) / m
            fr = np.cos(az)
            if fr > .15:   # the fringe falls forward and to one side
                lock(az, el, (mir * .42 + rng.uniform(-.15, .25), -.85), rng.uniform(.050, .074) * R.get('fringe', 1.), rng.uniform(.0095, .0135), rng.uniform(.006, .013), rng.uniform(.0, .012), False)
            else:
                lock(az, el, (.25 * np.sign(az) + rng.uniform(-.25, .25), -.95), rng.uniform(.050, .070), rng.uniform(.010, .014), rng.uniform(.004, .009), rng.uniform(-.001, .006), False)
    for az in np.linspace(-np.pi, np.pi, 40, endpoint=False):
        for lv in (.10, .36, .66):
            hl = hairline(az)
            if hl < .55:
                lock(az + rng.uniform(-.05, .05), hl + (.95 - hl) * lv + .15, (rng.uniform(-.2, .2), -1), .034 + .012 * lv, rng.uniform(.0075, .0105), .002, 0, False)
    v, f, _ = join(parts)
    ob = new_mesh('Hair', v, f, W=one_bone(len(v), names, 'head'), names=names)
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
