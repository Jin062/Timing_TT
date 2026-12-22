"""Table with net, racket, ball and the low-poly spectators.   usage: python3 gear.py <out dir>"""
import json, math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector
import mh
from parts import mat as pmat

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def obj(name, v, f, tags=None, mats=(), smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(p) for p in v], [], f)
    for m in mats:
        me.materials.append(m)
    if tags is not None:
        me.polygons.foreach_set('material_index', tags)
    me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


def box(name, lo, hi, m, bevel=0., seg=2):
    x, y, z = [(a + b) / 2 for a, b in zip(lo, hi)]
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
    o = bpy.context.object
    o.name = name
    o.scale = [b - a for a, b in zip(lo, hi)]
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments, b.harden_normals = bevel, seg, False
        bpy.ops.object.modifier_apply(modifier='b')
    for p in o.data.polygons:
        p.use_smooth = bevel > 0
    return o


def cyl(name, a, b, r, m, n=14, r2=None):
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=(b - a).length, location=(a + b) / 2)
    o = bpy.context.object
    o.name = name
    o.rotation_euler = (b - a).to_track_quat('Z', 'Y').to_euler()
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = len(p.vertices) == 4
    return o


def merge(obs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.join()
    obs[0].name = obs[0].data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return obs[0]


def save(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_animations=False, export_vertex_color='ACTIVE')


def table():
    fresh()
    top, line = pmat('TableTop', (.012, .075, .30), .38), pmat('Line', (.9, .92, .95), .5)
    frame, leg, rub = pmat('Frame', (.02, .022, .03), .45), pmat('Leg', (.80, .82, .86), .28, .85), pmat('Rubber', (.02, .02, .02), .8)
    W, L, Z = .7625, 1.37, .76
    o = [box('top', (-W, -L, Z - .025), (W, L, Z), top, .002, 1)]
    e = .0006
    for s in (-1, 1):
        o += [box('l', (s * W - (.02 if s > 0 else 0), -L, Z), (s * W + (.02 if s < 0 else 0), L, Z + e), line),
              box('l', (-W, s * L - (.02 if s > 0 else 0), Z), (W, s * L + (.02 if s < 0 else 0), Z + e), line)]
    o += [box('l', (-.0015, -L, Z), (.0015, L, Z + e), line)]
    for s in (-1, 1):   # apron, a sculpted undercarriage, wheels
        o += [box('a', (s * (W - .035) - .012, -L + .03, Z - .085), (s * (W - .035) + .012, L - .03, Z - .025), frame, .004),
              box('a', (-W + .03, s * (L - .035) - .012, Z - .085), (W - .03, s * (L - .035) + .012, Z - .025), frame, .004)]
        for t in (-1, 1):
            o += [cyl('leg', (t * .56, s * .98, Z - .06), (t * .44, s * .50, .09), .026, leg), box('ft', (t * .44 - .035, s * .50 - .16, .055), (t * .44 + .035, s * .50 + .16, .10), frame, .014)]
            for q in (-.12, .12):
                o.append(cyl('wh', (t * .44 - .018, s * .50 + q, .035), (t * .44 + .018, s * .50 + q, .035), .035, rub, 18))
        o += [cyl('x', (-.50, s * .74, .42), (.50, s * .74, .42), .018, leg)]
    o += [box('beam', (-.10, -.62, Z - .16), (.10, .62, Z - .06), frame, .02), cyl('x', (-.44, .50, .078), (-.44, -.50, .078), .016, leg), cyl('x', (.44, .50, .078), (.44, -.50, .078), .016, leg)]
    t = merge(o, 'Table')
    # net: posts, clamps, tape; the mesh itself is one card with an alpha texture painted in the game
    n = []
    for s in (-1, 1):
        n += [cyl('p', (s * .915, 0, Z - .06), (s * .915, 0, Z + .1525), .009, frame), box('c', (s * .84 - .085, -.022, Z - .06), (s * .84 + .085, .022, Z - .032), frame, .006)]
    n += [box('tape', (-.915, -.0045, Z + .1395), (.915, .0045, Z + .1545), line, .002, 1)]
    merge(n, 'NetFrame')
    v = [(x, .04 * 0, Z + z) for z in (.004, .1405) for x in np.linspace(-.912, .912, 25)]
    f = [[i, i + 1, i + 26, i + 25] for i in range(24)]
    c = obj('NetMesh', v, f, mats=[pmat('Net', (1, 1, 1), .9)])
    lay = c.data.uv_layers.new(name='UVMap')
    for li, l in enumerate(c.data.loops):
        p = v[l.vertex_index]
        lay.data[li].uv = ((p[0] + .912) / 1.824, (p[2] - Z) / .1445)
    save(f'{OUT}/table.glb')


def racket():
    """Blade in the x/z plane, handle along -z, forehand rubber on -y (Blender) = +z in Godot. Origin: centre of the blade."""
    fresh()
    wood, red, blk, grip, edge = pmat('Wood', (.52, .31, .14), .55), pmat('RubberFH', (.55, .012, .02), .33), pmat('RubberBH', (.012, .012, .014), .33), pmat('Grip', (.10, .035, .02), .5), pmat('Edge', (.02, .10, .42), .5)

    def outline(k=1., cutz=None, n=56):
        q = []
        for a in np.linspace(0, 2 * np.pi, n, endpoint=False):
            x, z = .0755 * np.sin(a), .079 * np.cos(a)
            if z < -.045:  # flows into the throat
                u = (-.045 - z) / .034
                x = x * (1 - u) + np.sign(x) * .015 * u if abs(x) > .015 else x
                z = -.045 - .040 * u
            x, z = x * k, z * k
            if cutz is not None:
                z = max(z, cutz + .010 * (x / .06) ** 2)
            q.append((x, z))
        return q

    def slab(name, q, y0, y1, m, rnd=.0):
        n = len(q)
        c = np.mean(q, 0)
        rs = [(y0, 1.), (y1, 1.)] if not rnd else [(y0, 1.), (y1 - (y1 - y0) * .3, 1.), (y1, 1 - rnd)]
        v = [(c[0] + (x - c[0]) * k, y, c[1] + (z - c[1]) * k) for y, k in rs for x, z in q]
        f = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(len(rs) - 1) for j in range(n)]
        f += [list(range(n)), list(range((len(rs) - 1) * n, len(rs) * n))[::-1]]
        o = obj(name, v, f, mats=[m])
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.to_mesh(o.data)
        bm.free()
        return o
    parts = [slab('w', outline(), -.003, .003, wood), slab('e', outline(1.012, -.046), -.0055, .0055, edge),
             slab('r', outline(.995, -.046), -.0055, -.0078, red, .02), slab('b', outline(.995, -.046), .0055, .0078, blk, .02)]
    rs = []
    for z, w, d in ((-.062, .0125, .0095), (-.075, .0135, .0112), (-.10, .0130, .0112), (-.13, .0138, .0114), (-.155, .0162, .0120), (-.166, .0170, .0122), (-.170, .0155, .0108)):
        rs.append([(w * np.sign(np.cos(a)) * abs(np.cos(a)) ** .75, d * np.sign(np.sin(a)) * abs(np.sin(a)) ** .75, z) for a in np.linspace(0, 2 * np.pi, 18, endpoint=False)])
    v = [p for r in rs for p in r]
    f = [[i * 18 + j, i * 18 + (j + 1) % 18, (i + 1) * 18 + (j + 1) % 18, (i + 1) * 18 + j] for i in range(len(rs) - 1) for j in range(18)]
    f += [list(range(18)), list(range(6 * 18, 7 * 18))[::-1]]
    h = obj('h', v, f, mats=[grip], smooth=True)
    bm = bmesh.new()
    bm.from_mesh(h.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(h.data)
    bm.free()
    merge(parts + [h], 'Racket')
    save(f'{OUT}/racket.glb')


def fans():
    """Seated and standing-cheering spectators made from the same body as the players, cut down to a few hundred triangles.
    UV and UV2 keep where a spot was on the upright body (sideways, height; depth), so the shader can draw hair, face and clothes sharply."""
    v0, uvs, faces, fuv, groups = mh.load_obj()
    from recipes import RECIPES
    v = mh.shape(v0, RECIPES['jun']['shape'])
    J = mh.rig(v)
    names, W = mh.weights(len(v))
    fl = v[:mh.BODY_END, 1].min()
    P = np.stack([v[:, 0], -v[:, 2], v[:, 1] - fl], -1) * .1
    H = {n: (np.array([b['head'][0], -b['head'][2], b['head'][1] - fl]) * .1, b['parent']) for n, b in J.items()}
    body = [f for f, g in zip(faces, groups) if g == 'body']
    top = P[:mh.BODY_END, 2].max()

    def rot(ax, d):
        return np.array(Matrix.Rotation(math.radians(d), 3, ax))

    def posed(rots):
        G = {}

        def get(n):
            if n in G:
                return G[n]
            h, p = H[n]
            R = rots.get(n, np.eye(3))
            if not p:
                G[n] = (R, h)
            else:
                Rp, tp = get(p)
                G[n] = (Rp @ R, tp + Rp @ (h - H[p][0]))
            return G[n]
        out = np.zeros_like(P)
        for j, n in enumerate(names):
            w = W[:, j:j + 1]
            i = np.nonzero(w[:, 0] > 0)[0]
            R, t = get(n)
            out[i] += w[i] * ((P[i] - H[n][0]) @ R.T + t)
        return out
    head = np.array(names)[W.argmax(1)] == 'head'
    eye = P[sorted({i for f, g in zip(faces, groups) if g == 'helper-l-eye' for i in f})].mean(0)
    print('fan marks: top %.3f neck %.3f hip %.3f shoulder %.3f elbow %.3f wrist %.3f eye %.3f %.3f %.3f' % (
        top, H['neck_01'][0][2], H['thigh_l'][0][2], H['upperarm_l'][0][0], H['lowerarm_l'][0][0], H['hand_l'][0][0], *eye))
    Rx = lambda d: rot('X', d)
    leg = lambda a, k: {f'thigh_{s}': rot('Z', (8 if s == 'l' else -8)) @ Rx(-a) for s in 'lr'} | {f'calf_{s}': Rx(k) for s in 'lr'}
    poses = {
        'FanSit': leg(84, 84) | {'upperarm_l': Rx(-24) @ rot('Y', 34), 'upperarm_r': Rx(-24) @ rot('Y', -34), 'lowerarm_l': rot('Z', -34) @ Rx(-30), 'lowerarm_r': rot('Z', 34) @ Rx(-30), 'spine_01': Rx(8)},
        'FanUp': leg(6, 8) | {'upperarm_l': rot('Y', -98) @ Rx(-22), 'upperarm_r': rot('Y', 98) @ Rx(-22), 'lowerarm_l': rot('Y', -18), 'lowerarm_r': rot('Y', 18)},
        'FanClap': leg(6, 8) | {'upperarm_l': Rx(-62) @ rot('Y', 26), 'upperarm_r': Rx(-62) @ rot('Y', -26), 'lowerarm_l': Rx(-38) @ rot('Z', -44), 'lowerarm_r': Rx(-38) @ rot('Z', 44)}}
    fresh()
    for n, r in poses.items():
        for tag, tri in (('', 620), ('Lo', 170)):
            q = posed(r)[:mh.BODY_END]
            z0 = P[:mh.BODY_END, 2]
            cloth = (z0 < H['neck_01'][0][2]) & (np.abs(P[:mh.BODY_END, 0]) < H['lowerarm_l'][0][0])
            grow = .008 + .014 * cloth + .016 * (z0 > top - .10)
            o = obj(n + tag, q, body, smooth=True)
            nn = np.array([x.normal[:] for x in o.data.vertices])
            o.data.vertices.foreach_set('co', (q + nn * grow[:, None]).ravel())
            vi = np.array([l.vertex_index for l in o.data.loops])
            for k, uv in enumerate((P[:, [0, 2]], P[:, [1, 1]])):
                o.data.uv_layers.new(name=f'UV{k}').data.foreach_set('uv', uv[vi].astype(np.float32).ravel())
            g = o.vertex_groups.new(name='face')     # spend more of the triangles on the head
            for i in range(mh.BODY_END):
                g.add([i], .45 if head[i] else 1., 'REPLACE')
            m = o.modifiers.new('d', 'DECIMATE')
            m.ratio = tri / (2 * len(body))
            m.vertex_group, m.vertex_group_factor = 'face', 1.
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier='d')
            if n == 'FanSit':
                hipz = H['thigh_l'][0][2]
                a = np.array([x.co[:] for x in o.data.vertices])
                a[:, 2] -= hipz - .52
                o.data.vertices.foreach_set('co', a.ravel())
            o.data.materials.append(pmat(n + tag, (1, 1, 1), .9))
            print(n + tag, len(o.data.polygons))
    seat = [box('s', (-.23, -.20, .38), (.23, .22, .43), pmat('Seat', (.05, .10, .26), .7)), box('b', (-.23, .20, .42), (.23, .25, .86), pmat('Seat', (.05, .10, .26), .7)),
            box('p', (-.03, .0, 0), (.03, .06, .38), pmat('SeatLeg', (.02, .02, .03), .7))]
    merge(seat, 'Seat')
    save(f'{OUT}/fans.glb')


for job in sys.argv[2:] or ['table', 'racket', 'fans']:
    dict(table=table, racket=racket, fans=fans)[job]()
