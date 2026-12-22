"""The championship hall: modelled here, lit with Cycles, and saved with the light baked into its textures.
Phones then get film-like lighting for the price of one texture lookup.   usage: python3 arena.py <out dir> [samples]"""
import math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector

OUT, SPP = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 64
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
mats = {}


def mat(n, c, e=0.):
    if n in mats:
        return mats[n]
    m = bpy.data.materials.new(n)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = .9
    b.inputs['Specular IOR Level'].default_value = 0
    if e:
        b.inputs['Emission Color'].default_value = (*c, 1)
        b.inputs['Emission Strength'].default_value = e
    mats[n] = m
    return m


class Build:
    def __init__(self, name):
        self.name, self.v, self.f, self.m, self.mats = name, [], [], [], []

    def _mi(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def quad(self, pts, m):
        n = len(self.v)
        self.v += [tuple(p) for p in pts]
        self.f.append([n + i for i in range(len(pts))])
        self.m.append(self._mi(m))

    def box(self, lo, hi, m, top=None, skip=''):
        (a, b, c), (d, e, g) = lo, hi
        p = [(a, b, c), (d, b, c), (d, e, c), (a, e, c), (a, b, g), (d, b, g), (d, e, g), (a, e, g)]
        for k, q in dict(b=(3, 2, 1, 0), t=(4, 5, 6, 7), s=(0, 1, 5, 4), e=(1, 2, 6, 5), n=(2, 3, 7, 6), w=(3, 0, 4, 7)).items():
            if k not in skip:
                self.quad([p[i] for i in q], top if top and k == 't' else m)

    def bar(self, a, b, r, m, sides=6):
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        u = d.orthogonal().normalized()
        w = d.cross(u)
        ring = [(u * math.cos(2 * math.pi * i / sides) + w * math.sin(2 * math.pi * i / sides)) * r for i in range(sides)]
        for i in range(sides):
            j = (i + 1) % sides
            self.quad([a + ring[i], a + ring[j], b + ring[j], b + ring[i]], m)

    def done(self):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        for m in self.mats:
            me.materials.append(m)
        me.polygons.foreach_set('material_index', self.m)
        ob = bpy.data.objects.new(self.name, me)
        sc.collection.objects.link(ob)
        return ob


# ---- floor: a sprung red mat on a dark polished surround
CX, CY = 4.0, 7.6
fl = Build('Floor')
fl.quad([(-15, -19, 0), (15, -19, 0), (15, 19, 0), (-15, 19, 0)], mat('surround', (.055, .06, .085)))
mt = Build('Mat')
mt.quad([(-CX, -CY, .006), (CX, -CY, .006), (CX, CY, .006), (-CX, CY, .006)], mat('mat', (.46, .055, .06)))
# ---- barriers round the court
wl = Build('Walls')
dark, navy, trim = mat('dark', (.03, .034, .05)), mat('navy', (.05, .09, .26)), mat('trim', (.6, .62, .68))
for sx in (-1, 1):
    for i in range(7):
        y = -CY + .55 + i * 2.1
        x = sx * (CX - .12)
        wl.box((x - .02, y, .02), (x + .02, y + 2.0, .74), navy)
        wl.box((x - .16, y + .1, 0), (x + .16, y + .16, .03), dark)
for sy in (-1, 1):
    for i in range(3):
        x = -3.15 + i * 2.1
        if sy < 0 and i == 1:
            pass
        y = sy * (CY - .12)
        wl.box((x, y - .02, .02), (x + 2.0, y + .02, .74), navy)
# ---- stands: long sides and both ends
st = Build('Stands')
cA, cB, riser = mat('conc1', (.115, .12, .15)), mat('conc2', (.095, .10, .13)), mat('riser', (.07, .075, .10))
seats = []
ROWS, D, H = 11, .86, .44


def stand(axis, sign, near, half, rows):
    for r in range(rows):
        n0, n1, z = near + r * D, near + (r + 1) * D, 1.05 + r * H
        L = half + r * .55
        if axis == 'x':
            lo, hi = sorted((sign * n0, sign * n1))
            st.box((lo, -L, z - H if r else 0), (hi, L, z), riser, cA if r % 2 else cB, skip='b')
        else:
            lo, hi = sorted((sign * n0, sign * n1))
            st.box((-L, lo, z - H if r else 0), (L, hi, z), riser, cA if r % 2 else cB, skip='b')
        n = int(2 * L / .56)
        for i in range(n):
            a = -L + (i + .5) * 2 * L / n
            if abs(((a + 100 * 4.6) % 4.6) - 2.3) < .42:
                continue  # aisle
            q = n0 + .42
            seats.append((sign * q, a, z, 0 if axis == 'x' else 1, sign) if axis == 'x' else (a, sign * q, z, 1, sign))
    # glass-topped parapet
    if axis == 'x':
        lo, hi = sorted((sign * (near - .08), sign * near))
        st.box((lo, -half, 0), (hi, half, 1.35), dark)
        st.bar((sign * (near - .04), -half, 1.62), (sign * (near - .04), half, 1.62), .025, trim)
    else:
        lo, hi = sorted((sign * (near - .08), sign * near))
        st.box((-half, lo, 0), (half, hi, 1.35), dark)
        st.bar((-half, sign * (near - .04), 1.62), (half, sign * (near - .04), 1.62), .025, trim)


stand('x', -1, 6.2, 9.5, ROWS)
stand('x', 1, 6.2, 9.5, ROWS)
stand('y', 1, 10.6, 5.6, ROWS)     # behind the far player (Blender +y = Godot -z)
stand('y', -1, 11.6, 5.6, 7)
# ---- shell and roof steel
sh = Build('Shell')
wall, roof = mat('wall', (.05, .055, .085)), mat('roof', (.02, .022, .032))
X, Y, Z = 19.5, 24., 14.
for a, b in (((-X, -Y), (X, -Y)), ((X, -Y), (X, Y)), ((X, Y), (-X, Y)), ((-X, Y), (-X, -Y))):
    sh.quad([(*b, 0), (*a, 0), (*a, Z), (*b, Z)], wall)
sh.quad([(-X, Y, Z), (X, Y, Z), (X, -Y, Z), (-X, -Y, Z)], roof)
steel = mat('steel', (.20, .21, .25))


def truss(a, b, w=.45, n=14):
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    s = d.cross(Vector((0, 0, 1))).normalized() * w / 2
    u = Vector((0, 0, w / 2))
    cs = [s + u, s - u, -s - u, -s + u]
    for c in cs:
        sh.bar(a + c, b + c, .028, steel, 5)
    for i in range(n):
        p, q = a.lerp(b, i / n), a.lerp(b, (i + 1) / n)
        for j in range(4):
            sh.bar(p + cs[j], q + cs[(j + 1) % 4], .014, steel, 3)


TZ = 8.6
for x in (-4.4, 4.4):
    truss((x, -8.5, TZ), (x, 8.5, TZ), n=22)
for y in (-8.5, -2.9, 2.9, 8.5):
    truss((-4.4, y, TZ), (4.4, y, TZ), n=12)
for y in range(-20, 21, 5):
    truss((-X, y, 12.6), (X, y, 12.6), .8, 22)
lampb = mat('lampbody', (.03, .03, .035))
lamps = []
for y in np.linspace(-7.2, 7.2, 7):
    for x in (-4.4, 4.4):
        sh.box((x - .30, y - .34, TZ - .62), (x + .30, y + .34, TZ - .34), lampb)
        lamps.append((x, y, TZ - .63))
for x in (-2.2, 0, 2.2):
    for y in (-2.9, 2.9):
        sh.box((x - .34, y - .30, TZ - .62), (x + .34, y + .30, TZ - .34), lampb)
        lamps.append((x, y, TZ - .63))
lm = Build('Lamps')
for x, y, z in lamps:
    lm.quad([(x - .26, y + .26, z), (x + .26, y + .26, z), (x + .26, y - .26, z), (x - .26, y - .26, z)], mat('lamp', (1, .97, .9), 1.))
# hanging four-sided scoreboard, its screens are drawn live by the game
sh.box((-1.9, -1.9, 9.6), (1.9, 1.9, 9.75), lampb)
sh.box((-1.9, -1.9, 7.75), (1.9, 1.9, 7.9), lampb)
sh.box((-1.75, -1.75, 7.9), (1.75, 1.75, 9.6), lampb)
for x in (-1.5, 1.5):
    for y in (-1.5, 1.5):
        sh.bar((x, y, 9.75), (x, y, 12.6), .02, steel, 4)
# umpire desk and chair, team benches, towel boxes
pr = Build('Props')
wood, cloth, red = mat('desk', (.05, .07, .15)), mat('cloth', (.08, .09, .12)), mat('towelbox', (.5, .05, .07))
pr.box((2.75, -.55, 0), (3.2, .55, .72), wood, mat('desktop', (.75, .76, .8)))
pr.box((3.38, -.24, .02), (3.80, .24, .46), cloth)
pr.box((3.74, -.24, .46), (3.80, .24, .98), cloth)
for s in (-1, 1):
    pr.box((-3.45, s * 4.2 - .17, 0), (-3.10, s * 4.2 + .17, .50), red, mat('towel', (.8, .8, .82)))
    for k in (0, .55):
        y = s * (5.4 + k)
        pr.box((-3.72, y - .22, .05), (-3.28, y + .22, .45), cloth)
        pr.box((-3.72, y - .22, .45), (-3.66, y + .22, .92), cloth)
# the table's own shadow on the mat comes from a stand-in that is not exported
ghost = Build('Ghost')
ghost.box((-.7625, -1.37, .735), (.7625, 1.37, .76), mat('g', (.03, .08, .3)))
for s in (-1, 1):
    ghost.box((-.55, s * .62 - .05, 0), (.55, s * .62 + .05, .70), dark)

obs = {b.name: b.done() for b in (fl, mt, wl, st, sh, pr, lm)}
gh = ghost.done()

# ---- light: warm-white softboxes over the court, blue wash on the stands
def area(loc, rot, size, power, col, sy=None):
    l = bpy.data.lights.new('a', 'AREA')
    l.energy, l.size, l.color = power, size, col
    if sy:
        l.shape, l.size_y = 'RECTANGLE', sy
    o = bpy.data.objects.new('a', l)
    o.location, o.rotation_euler = loc, rot
    sc.collection.objects.link(o)


for x, y, z in lamps:
    t = Vector((x * .28, y * .72, 0)) - Vector((x, y, z))
    l = bpy.data.lights.new('s', 'SPOT')
    l.energy, l.spot_size, l.spot_blend, l.shadow_soft_size, l.color = 620, math.radians(66), .75, .30, (1, .955, .89)
    o = bpy.data.objects.new('s', l)
    o.location, o.rotation_euler = (x, y, z - .05), t.to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(o)
for s in (-1, 1):
    area((s * 12, 0, 12), (0, 0, 0), 6, 2600, (.42, .54, 1.), 26)
    area((0, s * 16, 12), (0, 0, 0), 16, 2100, (.62, .46, 1.), 6)
    area((s * 5.6, 0, 1.2), (0, s * math.radians(100), 0), .5, 200, (.2, .45, 1.), 18)
area((0, 0, 8.2), (0, 0, 0), 9, 900, (1., .95, .9), 17)
sc.world = bpy.data.worlds.new('w')
sc.world.use_nodes = True
sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0

# ---- bake
sc.render.engine = 'CYCLES'
sc.cycles.samples = SPP
sc.cycles.max_bounces = 4
sc.cycles.use_denoising = False
sc.render.bake.margin = 6
sizes = dict(Floor=1024, Mat=1024, Walls=1024, Stands=2048, Shell=1024, Props=512)


def denoise(img, k=1):
    """edge-preserving clean-up of bake noise: 3x3 median then a light blur"""
    a = np.empty(img.size[0] * img.size[1] * 4, np.float32)
    img.pixels.foreach_get(a)
    a = a.reshape(img.size[1], img.size[0], 4)
    for _ in range(k):
        st_ = np.stack([np.roll(np.roll(a[..., :3], i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)])
        a[..., :3] = np.median(st_, 0)
    img.pixels.foreach_set(a.ravel())


for n, ob in obs.items():
    if n not in sizes:
        continue
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    me = ob.data
    me.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    if n in ('Floor', 'Mat'):
        bpy.ops.uv.unwrap()
        bpy.ops.object.mode_set(mode='OBJECT')
        b = [(0, 0), (1, 0), (1, 1), (0, 1)]
        for i, l in enumerate(me.uv_layers[0].data):
            l.uv = b[i]
    else:
        bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.0015, area_weight=0)
        bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new(n, sizes[n], sizes[n], float_buffer=True)
    for m in me.materials:
        t = m.node_tree.nodes.new('ShaderNodeTexImage')
        t.image = img
        m.node_tree.nodes.active = t
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT', 'COLOR'}, margin=6)
    denoise(img, 2 if n in ('Floor', 'Mat', 'Stands') else 1)
    a = np.empty(sizes[n] ** 2 * 4, np.float32)
    img.pixels.foreach_get(a)
    print(n, 'mean', a.reshape(-1, 4)[:, :3].mean(0).round(3), 'max', a.reshape(-1, 4)[:, :3].max().round(2))
    lin = np.clip(a.reshape(sizes[n], sizes[n], 4)[::-1, :, :3], 0, 1)
    srgb = np.where(lin < .0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - .055)
    from PIL import Image
    rng = np.random.default_rng(1)
    Image.fromarray((np.clip(srgb * 255 + rng.random(srgb.shape) - .5, 0, 255)).astype(np.uint8)).save(f'{OUT}/arena_{n.lower()}.png')
    for m in me.materials:
        for t in [t for t in m.node_tree.nodes if t.type == 'TEX_IMAGE']:
            m.node_tree.nodes.remove(t)
bpy.data.objects.remove(gh)
for n, ob in obs.items():
    m = bpy.data.materials.new('Baked' + n)
    ob.data.materials.clear()
    ob.data.materials.append(m)
    ob.data.polygons.foreach_set('material_index', [0] * len(ob.data.polygons))
for o in [o for o in sc.objects if o.type == 'LIGHT']:
    bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=f'{OUT}/arena.glb', export_format='GLB', export_yup=True, export_animations=False)
import json
json.dump([[round(x, 3), round(z, 3), round(-y, 3), a, s] for x, y, z, a, s in seats], open(f'{OUT}/seats.json', 'w'))
json.dump([[round(x, 3), round(z, 3), round(-y, 3)] for x, y, z in lamps], open(f'{OUT}/lamps.json', 'w'))
print('seats', len(seats), 'tris', sum(len(p.vertices) - 2 for o in obs.values() for p in o.data.polygons))
