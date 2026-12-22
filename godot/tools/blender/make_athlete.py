"""Builds one athlete (skinned body, kit, shoes, hair, painted textures) and writes a .glb for Godot.
usage: python3 make_athlete.py <recipe name> <out.glb> [preview.png]"""
import math, os, sys
import numpy as np
import bpy, bmesh
from mathutils import Matrix, Vector
import mh
import paint
from recipes import RECIPES, HAIRCUTS

S = .1  # MakeHuman works in decimetres


def bl(p, floor):  # MakeHuman (y up, faces +z) -> Blender metres (z up, faces -y)
    p = np.asarray(p, float)
    return np.stack([p[..., 0], -p[..., 2], p[..., 1] - floor], -1) * S


def new_mesh(name, verts, faces, uvs=None, fuv=None, W=None, names=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    if uvs is not None:
        lay = me.uv_layers.new(name='UVMap')
        lay.data.foreach_set('uv', np.concatenate([uvs[c] for c in fuv]).ravel())
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    if W is not None:
        for j, n in enumerate(names):
            idx = np.nonzero(W[:, j] > .004)[0]
            if len(idx):
                g = ob.vertex_groups.new(name=n)
                for i in idx:
                    g.add([int(i)], float(W[i, j]), 'REPLACE')
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return ob


def submesh(v, faces, fuv, keep):
    used = sorted({i for f in keep for i in faces[f]})
    m = {i: k for k, i in enumerate(used)}
    return v[used], [[m[i] for i in faces[f]] for f in keep], ([fuv[f] for f in keep] if fuv else None), used


def material(name, color=(1, 1, 1), rough=.7, img=None, metal=0., normal=None, double=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = not double
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if img is not None:
        t = m.node_tree.nodes.new('ShaderNodeTexImage')
        t.image = img
        m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m


def activate(ob):
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob


def apply_mods(ob):
    activate(ob)
    for m in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def cut(ob, co, no):  # removes what lies on the side the normal points to
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=Vector(co), plane_no=Vector(no), clear_outer=True)
    bm.to_mesh(ob.data)
    bm.free()


def cut_local(ob, co, no, sel):  # the same, only for vertices chosen by sel(co)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    fs = [f for f in bm.faces if sel(f.calc_center_median())]
    vs = list({v for f in fs for v in f.verts})
    es = list({e for f in fs for e in f.edges})
    bmesh.ops.bisect_plane(bm, geom=vs + es + fs, dist=1e-5, plane_co=Vector(co), plane_no=Vector(no), clear_outer=False)
    n, c = Vector(no), Vector(co)
    kill = [f for f in bm.faces if sel(f.calc_center_median()) and (f.calc_center_median() - c).dot(n) > 0]
    bmesh.ops.delete(bm, geom=kill, context='FACES')
    bm.to_mesh(ob.data)
    bm.free()


def near_arm(c, a, b):
    d = (b - a) / np.linalg.norm(b - a)
    q = np.array(c) - a
    return q @ d > .03 and np.linalg.norm(q - d * (q @ d)) < .10


def largest_island(ob):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    seen, best = set(), []
    for v in bm.verts:
        if v in seen:
            continue
        st, isl = [v], []
        seen.add(v)
        while st:
            a = st.pop()
            isl.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b not in seen:
                    seen.add(b)
                    st.append(b)
        if len(isl) > len(best):
            best = isl
    keep = set(best)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in keep], context='VERTS')
    bm.to_mesh(ob.data)
    bm.free()


def co_array(ob):
    a = np.empty(len(ob.data.vertices) * 3)
    ob.data.vertices.foreach_get('co', a)
    return a.reshape(-1, 3)


def set_co(ob, a):
    ob.data.vertices.foreach_set('co', a.ravel())
    ob.data.update()


def nrm_array(ob):
    return np.array([v.normal[:] for v in ob.data.vertices])


def neighbours_smooth(ob, a, it, k=.5, pin=None):
    e = np.empty(len(ob.data.edges) * 2, int)
    ob.data.edges.foreach_get('vertices', e)
    e = e.reshape(-1, 2)
    n = len(a)
    deg = np.bincount(e.ravel(), minlength=n)[:, None]
    for _ in range(it):
        s = np.zeros_like(a)
        np.add.at(s, e[:, 0], a[e[:, 1]])
        np.add.at(s, e[:, 1], a[e[:, 0]])
        b = a + (s / np.maximum(deg, 1) - a) * k
        if pin is not None:
            b[pin] = a[pin]
        a = b
    return a


def rim(ob, width, inward=.004):  # folds the open edges of a garment inwards so cloth has a visible thickness
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.normal_update()
    edges = [e for e in bm.edges if e.is_boundary]
    vs = {v for e in edges for v in e.verts}
    src = {v: (v.co.copy(), v.normal.copy()) for v in vs}
    r = bmesh.ops.extrude_edge_only(bm, edges=edges)
    for v in [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]:
        o = min(src.values(), key=lambda q: (q[0] - v.co).length_squared)
        v.co = v.co - o[1] * width
    bm.to_mesh(ob.data)
    bm.free()


def build(name, out, preview=None):
    name, _, haircut = name.partition('@')            # 'jun@bob': the same person with another haircut (the web game lets the player choose)
    R = dict(RECIPES[name], **HAIRCUTS[haircut]) if haircut else RECIPES[name]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    v0, uvs, faces, fuv, groups = mh.load_obj()
    v = mh.shape(v0, R['shape'])
    floor = v[:mh.BODY_END, 1].min()
    J = mh.rig(v)
    names, W = mh.weights(len(v))
    P = bl(v, floor)
    J = {n: dict(b, head=bl(b['head'], floor), tail=bl(b['tail'], floor)) for n, b in J.items()}
    gi = {}
    for i, g in enumerate(groups):
        gi.setdefault(g, []).append(i)

    # ---- skeleton
    arm = bpy.data.armatures.new('Rig')
    rig = bpy.data.objects.new('Rig', arm)
    bpy.context.collection.objects.link(rig)
    activate(rig)
    bpy.ops.object.mode_set(mode='EDIT')
    for n, b in J.items():
        e = arm.edit_bones.new(n)
        e.head, e.tail, e.roll = b['head'], b['tail'], b['roll']
    for n, b in J.items():
        if b['parent']:
            arm.edit_bones[n].parent = arm.edit_bones[b['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')

    # ---- clothes, cut out of the smooth "tights" helper
    def from_tights():
        vv, ff, _, used = submesh(P, faces, None, gi['helper-tights'])
        ob = new_mesh('t', vv, ff, W=W[used], names=names)
        return ob
    hip, sh = J['thigh_l']['head'], {s: (J['upperarm_' + s]['head'], J['lowerarm_' + s]['head']) for s in 'lr'}
    knee = J['calf_l']['head']
    ankle = J['foot_l']['head']

    def finish(ob, sub=1):
        m = ob.modifiers.new('s', 'SUBSURF')
        m.levels = m.render_levels = sub
        apply_mods(ob)

    shorts = from_tights()
    top = hip[2] + .10
    cut(shorts, (0, 0, top), (0, 0, 1))
    cut(shorts, (0, 0, knee[2] + .105), (0, 0, -1))
    largest_island(shorts)
    finish(shorts)
    c, n = co_array(shorts), nrm_array(shorts)
    dn = np.clip((hip[2] + .04 - c[:, 2]) / (hip[2] + .04 - knee[2] - .105), 0, 1)
    nn = n.copy()
    nn[:, 2] = 0
    nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), .2)
    inner = np.clip(1 - np.abs(c[:, 0]) / .05, 0, 1)
    c = c + nn * (.003 + .040 * dn ** .8 * (1 - .75 * inner))[:, None]
    ang = np.arctan2(c[:, 1] - hip[1], np.abs(c[:, 0]) - abs(hip[0]))
    c += nn * (np.sin(ang * 5 + np.sign(c[:, 0])) * .0045 * dn)[:, None]
    c = neighbours_smooth(shorts, c, 3)
    c[:, 0] = np.where(np.abs(c[:, 0]) < .004, c[:, 0], c[:, 0])
    set_co(shorts, c)

    shirt = from_tights()
    hem = hip[2] - .035
    cut(shirt, (0, 0, hem), (0, 0, -1))
    for s, sx in (('l', 1), ('r', -1)):
        a, b = sh[s]
        cut_local(shirt, a + (b - a) * .56, (b - a) / np.linalg.norm(b - a), lambda c, a=a, b=b: near_arm(c, a, b))
    nk = J['neck_01']['head']
    cut(shirt, (0, nk[1] - .06, nk[2] - .03), (0, -.62, .78))
    largest_island(shirt)
    finish(shirt)
    c, n = co_array(shirt), nrm_array(shirt)
    a, b = sh['l']
    d = (b - a) / np.linalg.norm(b - a)
    ax = np.stack([np.abs(c[:, 0]), c[:, 1], c[:, 2]], 1)
    armt = np.clip(((ax - a) @ d) / np.linalg.norm(b - a), 0, 1)
    low = np.clip((nk[2] - .12 - c[:, 2]) / (nk[2] - .12 - hem), 0, 1)
    F = R['fit']
    off = .006 + F * (.012 * low + .030 * np.clip(armt * 1.7, 0, 1))
    c = c + n * off[:, None]
    c = neighbours_smooth(shirt, c, 6)
    c += n * (.006 * np.clip(low * 3 - 2, 0, 1) * (armt < .02))[:, None]
    waist = np.exp(-((c[:, 2] - (hem + .20)) / .10) ** 2) * (armt < .02)
    c[:, 0] *= 1 + .05 * waist * F
    set_co(shirt, c)
    drape(shirt, P, faces, gi['body'], a, nk, armt, R, shorts)

    socks = from_tights()
    cut(socks, (0, 0, ankle[2] + .115), (0, 0, 1))
    c, n = co_array(socks), nrm_array(socks)
    cut(socks, (0, 0, .078), (0, 0, -1))
    finish(socks)
    c, n = co_array(socks), nrm_array(socks)
    set_co(socks, c + n * .0035)

    for ob, w in ((shirt, .010), (shorts, .010), (socks, .004)):
        rim(ob, w)

    # ---- body: only what can be seen
    bf = gi['body']
    ctr = np.array([P[faces[f]].mean(0) for f in bf])
    axc = np.stack([np.abs(ctr[:, 0]), ctr[:, 1], ctr[:, 2]], 1)
    t = ((axc - a) @ d) / np.linalg.norm(b - a)
    on_arm = (axc[:, 0] > a[0] - .01) & (t > .34) & (ctr[:, 2] > hip[2] - .25)
    legs = (ctr[:, 2] < knee[2] + .20) & (ctr[:, 2] > ankle[2] + .075) & (axc[:, 0] < .40)
    headp = ctr[:, 2] > nk[2] - .075 + np.clip((ctr[:, 1] - nk[1]) * .5, -.05, .05)
    hands = (axc[:, 0] > a[0] + .16) & (ctr[:, 2] > hip[2] - .25)
    keep = [f for f, k in zip(bf, on_arm | legs | headp | hands) if k]
    bv, bfc, bfu, used = submesh(P, faces, fuv, keep)
    body = new_mesh('Body', bv, bfc, uvs, bfu, W[used], names)

    objs = dict(Body=body, Shirt=shirt, Shorts=shorts, Socks=socks)
    from parts import eyes, hair, shoes, collar, wear
    objs['Shoes'] = shoes(new_mesh, J, P, W, names, R)
    objs['Eyes'] = eyes(new_mesh, P, gi, faces, J, names, R)
    objs['Hair'] = hair(new_mesh, P, gi, faces, J, names, R)
    if R.get('wear'):
        objs['Wear'] = wear(new_mesh, P, gi, faces, J, names, R)
    objs['Collar'] = collar(new_mesh, shirt, co_array, names, J)

    tex = os.path.splitext(out)[0]
    paint.skin(tex + '_skin.png', P, faces, fuv, uvs, gi, J, R)
    paint.eye(tex + '_eye.png', R)
    paint.planar_uv(shirt, hem, nk[2] + .05)
    paint.planar_uv(shorts, knee[2] + .09, top + .01)
    img = lambda f: bpy.data.images.load(f)
    mats = dict(
        Body=material('Skin', rough=.52, img=img(tex + '_skin.png')),
        Shirt=material('Jersey', rough=.8, double=True), Shorts=material('Shorts', (.03, .032, .045), .8, double=True),
        Socks=material('Socks', (.85, .86, .88), .9), Eyes=material('Eyes', (1, 1, 1), .12, img=img(tex + '_eye.png')), Hair=material('Hair', R['hair_color'], .5),
        Collar=material('Trim', (.9, .9, .92), .8))
    for k, ob in objs.items():
        ob.name = ob.data.name = k
        if k in mats:
            ob.data.materials.clear()
            ob.data.materials.append(mats[k])
        for p in ob.data.polygons:
            p.use_smooth = True
        ob.parent = rig
        m = ob.modifiers.new('Rig', 'ARMATURE')
        m.object = rig
    occlusion(objs, mouth=P[[i for i in range(mh.BODY_END) if abs(P[i, 0]) < .004 and abs(P[i, 2] - (P[sorted({i for f in gi['helper-l-eye'] for i in faces[f]})][:, 2].mean() - .068)) < .006 and P[i, 1] < J['head']['head'][1] - .04]].mean(0))
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    if preview:
        from preview import render
        render(preview, J)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_skins=True, export_animations=False,
                              export_apply=False, export_tangents=False, export_vertex_color='ACTIVE', export_image_format='WEBP' if False else 'AUTO')
    print('tris', {k: sum(len(p.vertices) - 2 for p in o.data.polygons) for k, o in objs.items()})


def occlusion(objs, rays=56, reach=.16, mouth=None):
    """Vertex colour red: how open a spot is to the light, so chin, eye sockets, ears, fringe and folds keep a soft shade."""
    from mathutils.bvhtree import BVHTree
    V, F = [], []
    for o in objs.values():
        if o.name == 'Hair' and 'press' in o:        # the same face wears every haircut, so none may leave its shade on it
            continue
        n = len(V)
        V += [v.co.copy() for v in o.data.vertices]
        F += [[i + n for i in p.vertices] for p in o.data.polygons]
    tree = BVHTree.FromPolygons(V, F)
    k = np.arange(rays) + .5
    r, a = np.sqrt(k / rays), k * 2.399963
    local = np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(1 - k / rays)], 1)     # cosine-weighted
    for name, o in objs.items():
        val = np.ones(len(o.data.vertices))
        for i, v in enumerate(o.data.vertices):
            n = np.array(v.normal[:])
            t = np.cross(n, (1, 0, 0) if abs(n[0]) < .7 else (0, 1, 0))
            t /= max(1e-6, np.linalg.norm(t))
            D = local @ np.array([t, np.cross(n, t), n])
            p = v.co + v.normal * .0015
            lost = 0.
            for d in D:
                hit = tree.ray_cast(p, Vector(d), reach)[3]
                if hit is not None:
                    lost += 1 - hit / reach
            val[i] = 1 - lost / rays
            if name == 'Body' and abs(v.co.x) > .22:       # creases between the fingers
                near = sum(tree.ray_cast(p, Vector(d), .022)[3] is not None for d in D[::2])
                val[i] *= 1 - .55 * near / len(D[::2])
            elif name == 'Body' and mouth is not None and np.linalg.norm(np.array(v.co) - mouth) < .035:      # the inside of the mouth must not darken the lips of a light model
                val[i] = max(val[i], .80)
        c = np.ones((len(val), 4), np.float32)
        c[:, :3] = val[:, None]
        if 'press' in o:
            c[:, 1] = np.array(o['press']) / .045
        o.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', c.ravel())
        o.data.color_attributes.active_color = o.data.color_attributes[0]


def drape(shirt, P, faces, bodyf, a, nk, armt, R, shorts):
    """Lets the jersey fall on the body with Blender's cloth solver, so the folds are real ones."""
    bv, bfc, _, _ = submesh(P, faces, None, bodyf)
    q = co_array(shorts)
    bfc = bfc + [[i + len(bv) for i in p.vertices] for p in shorts.data.polygons]
    col = new_mesh('col', np.concatenate([bv, q]), bfc)
    m = col.modifiers.new('c', 'COLLISION')
    col.collision.thickness_outer = .004
    col.collision.cloth_friction = 12
    c = co_array(shirt)
    g = shirt.vertex_groups.new(name='PIN')
    for i, p in enumerate(c):
        k = np.clip((p[2] - (nk[2] - .055)) / .03, 0, 1) if armt[i] < .1 else 0
        if k > 0:
            g.add([i], float(k), 'REPLACE')
    m = shirt.modifiers.new('cl', 'CLOTH')
    s = m.settings
    s.quality = 8
    s.mass = .18
    s.tension_stiffness = s.compression_stiffness = 14
    s.shear_stiffness = 6
    s.bending_stiffness = .12
    s.vertex_group_mass = 'PIN'
    s.shrink_min = -.035
    m.collision_settings.distance_min = .004
    m.collision_settings.use_self_collision = False
    m.point_cache.frame_start, m.point_cache.frame_end = 1, 32
    sc = bpy.context.scene
    for f in range(1, 33):
        sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get()
    e = shirt.evaluated_get(dg)
    q = np.empty(len(e.data.vertices) * 3)
    e.data.vertices.foreach_get('co', q)
    shirt.modifiers.clear()
    shirt.vertex_groups.remove(g)
    q = q.reshape(-1, 3)
    if np.isfinite(q).all() and np.abs(q - c).max() < .15:
        set_co(shirt, q)
    else:
        print('drape skipped', np.abs(q - c).max())
    bpy.data.objects.remove(col)


if __name__ == '__main__':
    build(*sys.argv[1:4])
