"""The web game's three everyday venues, rebuilt and lit with Cycles: 'shabby' (the neighbourhood club), 'hall' (the timing
club) and 'outdoor' (the park).   usage: python3 rooms.py <room> <out dir> [samples]     The light is baked, as in arena.py."""
import math, os, random, sys
import bpy
import numpy as np
from mathutils import Vector, noise
from PIL import Image, ImageDraw, ImageFont

# with a fourth argument only the named parts are baked again, e.g. Props,Walls
ROOM, OUT, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 32
ONLY = sys.argv[4].split(',') if len(sys.argv) > 4 else None
os.makedirs(OUT, exist_ok=True)
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../art/fonts/Pretendard-Black.otf')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
rnd = random.Random(5)
mats, builds = {}, {}


def mat(n, c, e=0., second=None, scale=1., kind='noise'):
    """flat colour, or two colours mixed by a pattern in world space: noise, checker"""
    if n in mats:
        return mats[n]
    m = bpy.data.materials.new(n)
    m.use_nodes = True
    N, L = m.node_tree.nodes, m.node_tree.links
    b = N['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = .9
    b.inputs['Specular IOR Level'].default_value = 0
    if second:
        g = N.new('ShaderNodeNewGeometry')
        mix = N.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.inputs['A'].default_value, mix.inputs['B'].default_value = (*c, 1), (*second, 1)
        t = N.new('ShaderNodeTexChecker' if kind == 'checker' else 'ShaderNodeTexNoise')
        t.inputs['Scale'].default_value = scale
        L.new(g.outputs['Position'], t.inputs['Vector'])
        L.new(t.outputs['Fac'], mix.inputs['Factor'])
        L.new(mix.outputs['Result'], b.inputs['Base Color'])
    if e:
        b.inputs['Emission Color'].default_value = (*c, 1)
        b.inputs['Emission Strength'].default_value = e
    mats[n] = m
    return m


class Build:
    def __init__(self, name):
        self.name, self.v, self.f, self.m, self.mats, self.uv = name, [], [], [], [], []
        builds[name] = self

    def quad(self, pts, m, uv=None):
        if m not in self.mats:
            self.mats.append(m)
        n = len(self.v)
        self.v += [tuple(p) for p in pts]
        self.f.append([n + i for i in range(len(pts))])
        self.m.append(self.mats.index(m))
        self.uv += uv or [(0, 0)] * len(pts)

    def box(self, lo, hi, m, top=None, skip=''):
        (a, b, c), (d, e, g) = lo, hi
        p = [(a, b, c), (d, b, c), (d, e, c), (a, e, c), (a, b, g), (d, b, g), (d, e, g), (a, e, g)]
        for k, q in dict(b=(3, 2, 1, 0), t=(4, 5, 6, 7), s=(0, 1, 5, 4), e=(1, 2, 6, 5), n=(2, 3, 7, 6), w=(3, 0, 4, 7)).items():
            if k not in skip:
                self.quad([p[i] for i in q], top if top and k == 't' else m)

    def rod(self, a, b, r, m, sides=8, r2=None, caps=False):
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        u = d.orthogonal().normalized()
        w = d.cross(u)
        ring = lambda c, q: [c + (u * math.cos(2 * math.pi * i / sides) + w * math.sin(2 * math.pi * i / sides)) * q for i in range(sides)]
        A, B = ring(a, r), ring(b, r if r2 is None else r2)
        for i in range(sides):
            j = (i + 1) % sides
            self.quad([A[i], A[j], B[j], B[i]], m)
        if caps:
            self.quad(B, m)

    def blob(self, c, r, m, seed=0, rough=.25, nu=12, nv=8):
        """a lumpy ball: tree crowns, cushions, plants"""
        def pt(i, j):
            a, b = 2 * math.pi * i / nu, math.pi * j / nv
            d = Vector((math.sin(b) * math.cos(a), math.sin(b) * math.sin(a), math.cos(b)))
            k = 1 + rough * noise.noise(d * 2.2 + Vector((seed * 7.3, seed, 0))) * 2
            return Vector(c) + Vector((d.x * r[0], d.y * r[1], d.z * r[2])) * k
        for i in range(nu):
            for j in range(nv):
                q = [pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)]
                self.quad(q[1:] if j == 0 and False else q, m)

    def done(self, smooth=False):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        for m in self.mats:
            me.materials.append(m)
        me.polygons.foreach_set('material_index', self.m)
        lay = me.uv_layers.new(name='UVMap')
        lay.data.foreach_set('uv', np.array(self.uv, float).ravel())
        ob = bpy.data.objects.new(self.name, me)
        sc.collection.objects.link(ob)
        return ob


# ---- signs: one picture with everything that has lettering, placed as flat cards
SW, SH = 1024, 1024
sheet = Image.new('RGB', (SW, SH), '#808080')
dr = ImageDraw.Draw(sheet)
cards, cur = {}, [4, 4, 0]


def card(name, w, h, bg, items):
    """items: (text, size, colour, x, y); returns nothing, the card is looked up by name"""
    if cur[0] + w + 4 > SW:
        cur[0], cur[1], cur[2] = 4, cur[1] + cur[2] + 6, 0
    x, y = cur[0], cur[1]
    dr.rectangle([x - 2, y - 2, x + w + 2, y + h + 2], fill=bg)
    for t, s, c, tx, ty in items:
        if t.startswith('#'):          # a coloured block: '#rrggbb', (w, h)
            dr.rectangle([x + tx, y + ty, x + tx + s[0], y + ty + s[1]], fill=t)
        else:
            dr.text((x + tx, y + ty), t, font=ImageFont.truetype(FONT, s), fill=c, anchor='mm')
    cards[name] = (x, y, w, h)
    cur[0] += w + 6
    cur[2] = max(cur[2], h)


signs = Build('Signs')
paper = mat('paper', (.6, .6, .6))


def put(name, centre, right, height, up=(0, 0, 1)):
    """hangs a card with its text running along `right`"""
    x, y, w, h = cards[name]
    r, u, c = Vector(right).normalized() * height * w / h / 2, Vector(up) * height / 2, Vector(centre)
    a, b, p, q = x / SW, (x + w) / SW, 1 - (y + h) / SH, 1 - y / SH
    signs.quad([c - r - u, c + r - u, c + r + u, c - r + u], paper, [(a, p), (b, p), (b, q), (a, q)])


def ttable(b, x, y, top, line, leg, turn=False):
    """a table in the background"""
    X, Y = (.7625, 1.37) if not turn else (1.37, .7625)
    b.box((x - X, y - Y, .72), (x + X, y + Y, .75), leg, top)
    b.box((x - X, y - Y, .75), (x - X + .02, y + Y, .752), line)
    b.box((x + X - .02, y - Y, .75), (x + X, y + Y, .752), line)
    b.box((x - X, y - Y, .75), (x + X, y - Y + .02, .752), line)
    b.box((x - X, y + Y - .02, .75), (x + X, y + Y, .752), line)
    if turn:
        b.box((x - .01, y - Y - .12, .75), (x + .01, y + Y + .12, .90), line)
    else:
        b.box((x - X - .12, y - .01, .75), (x + X + .12, y + .01, .90), line)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.box((x + sx * X * .8 - .025, y + sy * Y * .75 - .025, 0), (x + sx * X * .8 + .025, y + sy * Y * .75 + .025, .72), leg)


lights = []


def area(loc, rot, sx, sy, power, col=(1, .96, .9)):
    lights.append((loc, rot, sx, sy, power, col))


fl, wl, pr, lm = Build('Floor'), Build('Walls'), Build('Props'), Build('Lamps')
lamp = mat('lamp', (1, .98, .94), 1.)
white, black, steel = mat('white', (.72, .72, .70)), mat('black', (.03, .03, .035)), mat('steel', (.33, .34, .37))


def shell(X, Y, Z, wall, ceil, dado=None, dh=0., planks=0.):
    fc = {'s': ((-X, -Y), (X, -Y)), 'e': ((X, -Y), (X, Y)), 'n': ((X, Y), (-X, Y)), 'w': ((-X, Y), (-X, -Y))}
    for k, (a, b) in fc.items():
        wl.quad([(*b, dh), (*a, dh), (*a, Z), (*b, Z)], wall)
        if dado:
            wl.quad([(*b, 0), (*a, 0), (*a, dh), (*b, dh)], dado)
            A, B = Vector((*a, 0)), Vector((*b, 0))
            d = (B - A).normalized()
            inn = Vector((-d.y, d.x, 0))
            pr_ = mat('rail', tuple(c * .7 for c in dado.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3]))
            p, q = A + inn * .03, B + inn * .03
            wl.quad([q + Vector((0, 0, dh - .05)), p + Vector((0, 0, dh - .05)), p + Vector((0, 0, dh + .02)), q + Vector((0, 0, dh + .02))], pr_)
            wl.quad([q + Vector((0, 0, dh + .02)), p + Vector((0, 0, dh + .02)), A + Vector((0, 0, dh + .02)), B + Vector((0, 0, dh + .02))], pr_)
            if planks:
                L, i = (B - A).length, 0
                while i * planks < L:
                    s = A + d * (i * planks) + inn * .008
                    wl.quad([s + d * .012, s, s + Vector((0, 0, dh - .05)), s + d * .012 + Vector((0, 0, dh - .05))], pr_)
                    i += 1
    wl.quad([(-X, Y, Z), (X, Y, Z), (X, -Y, Z), (-X, -Y, Z)], ceil)


world = (0, 0, 0, 0)
sun = None
if ROOM == 'shabby':
    X, Y, Z = 6.6, 8.2, 3.9
    fl.quad([(-X, -Y, 0), (X, -Y, 0), (X, Y, 0), (-X, Y, 0)], mat('lino', (.50, .49, .33), second=(.42, .43, .28), scale=1.1, kind='checker'))
    shell(X, Y, Z, mat('plaster', (.60, .53, .36), second=(.44, .36, .22), scale=1.3), mat('ceil', (.42, .39, .32)), mat('wainscot', (.21, .085, .035), second=(.15, .055, .022), scale=6.), 1.12, .14)
    for y in (-5.4, -1.8, 1.8, 5.4):
        for x in (-3.0, 0, 3.0):
            pr.box((x - .75, y - .13, Z - .16), (x + .75, y + .13, Z), white, skip='t')
            for o in (-.06, .06):
                lm.quad([(x - .7, y + o + .03, Z - .165), (x + .7, y + o + .03, Z - .165), (x + .7, y + o - .03, Z - .165), (x - .7, y + o - .03, Z - .165)], lamp)
            if not (x == 3.0 and y == 5.4):          # one tube has been dead for years
                area((x, y, Z - .2), (0, 0, 0), 1.4, .2, 62, (1, .95, .80))
    ttable(pr, -4.3, 4.6, mat('t2', (.05, .42, .50)), white, black)
    red = mat('sofa', (.33, .045, .03))
    pr.box((-6.45, -.6, .12), (-5.75, 1.5, .44), red); pr.box((-6.55, -.6, .3), (-6.25, 1.5, .88), red)
    for y in (-.75, 1.5):
        pr.box((-6.5, y, .1), (-5.75, y + .16, .62), red)
    wood = mat('bench', (.42, .25, .11))
    pr.box((1.7, 7.55, .42), (4.6, 7.95, .47), wood)
    for x in (1.85, 4.4):
        pr.box((x, 7.6, 0), (x + .07, 7.9, .42), wood)
    pr.box((2.0, 7.58, .47), (2.75, 7.92, .80), mat('bag', (.03, .07, .20)))
    pr.box((3.6, 7.62, 0), (4.2, 7.92, .28), black)
    for i, c in enumerate(((.75, .75, .72), (.75, .10, .05), (.08, .2, .55))):
        pr.rod((3.1 + i * .16, 7.75, .47), (3.1 + i * .16, 7.75, .70), .035, mat(f'bot{i}', c), caps=True)
    pr.rod((5.4, 7.4, 0), (5.4, 7.4, .34), .15, mat('pot', (.36, .12, .05)), 14, .20)
    for i in range(16):
        a = i * 2.4; pr.rod((5.4, 7.4, .3), (5.4 + math.cos(a) * .26, 7.4 + math.sin(a) * .26, .75 + .25 * rnd.random()), .02, mat('leaf', (.07, .24, .05)), 4, .004)
    pr.box((4.2, 5.2, 0), (5.0, 5.9, .42), mat('box', (.42, .20, .05))); pr.blob((4.6, 5.55, .46), (.36, .32, .10), mat('cush', (.55, .26, .07)), 2, .1)
    for x, y, c, n in ((-5.2, -3.4, (.04, .26, .08), 'bk1'), (5.7, 4.0, (.55, .36, .08), 'bk2')):
        pr.rod((x, y, 0), (x, y, .38), .24, mat(n, c), 18, .33); pr.rod((x, y, .30), (x, y, .345), .30, white, 18, .0)
    pr.rod((-5.7, 7.3, 0), (-5.7, 7.3, .75), .26, mat('bin', (.05, .09, .22)), 16, .29); pr.rod((-5.7, 7.3, .75), (-5.7, 7.3, .85), .30, black, 16, .05)
    for i in range(5):
        pr.box((6.0, 1.6 + .0 * i, .42 + i * .07), (6.42, 2.05, .47 + i * .07), mat('stool', (.62, .05, .04)))
    for x in (6.03, 6.36):
        pr.box((x, 1.63, 0), (x + .03, 1.66, .42), steel); pr.box((x, 1.99, 0), (x + .03, 2.02, .42), steel)
    pr.box((5.2, -4.4, .42), (6.4, -3.7, .48), mat('blue', (.04, .15, .45)))
    for x in (5.25, 6.32):
        for y in (-4.35, -3.78): pr.box((x, y, 0), (x + .04, y + .04, .42), black)
    for y in (-3, 3.3): pr.rod((-X, y, Z - .35), (X, y, Z - .35), .05, black)
    card('name', 460, 110, '#efe6cf', [('명성탁구장', 78, '#b3261e', 230, 55)]); card('callig', 330, 110, '#f1ead8', [('일구일념', 72, '#1c1a18', 165, 54)])
    card('green', 170, 230, '#1c4a34', [('이용 안내', 30, '#e9efe2', 85, 34), ('1시간 8천원', 24, '#e9efe2', 85, 90), ('실내화 착용', 24, '#e9efe2', 85, 130), ('음식물 금지', 24, '#e9efe2', 85, 170)])
    card('post', 150, 200, '#e8f0ea', [('회원 모집', 30, '#17734a', 75, 40), ('초보 환영', 26, '#333333', 75, 100), ('레슨 상담', 26, '#333333', 75, 140)])
    card('cal', 130, 170, '#f3f0e8', [('12', 74, '#b3261e', 65, 60), ('송년 리그전', 20, '#333333', 65, 130)])
    card('trophy', 260, 170, '#3a2413', [('#7b1f1a', (40, 80), 0, 24, 50), ('#7b1f1a', (40, 80), 0, 84, 50), ('#7b1f1a', (40, 80), 0, 144, 50), ('#c79a3a', (40, 60), 0, 204, 60)])
    f = Y - .02
    put('name', (.6, f, 2.75), (1, 0, 0), .62); put('callig', (3.6, f, 2.35), (1, 0, 0), .55); put('green', (-1.9, f, 2.2), (1, 0, 0), .8); put('trophy', (-3.6, f, 2.0), (1, 0, 0), .55); put('post', (5.4, f, 2.1), (1, 0, 0), .7)
    put('cal', (-X + .02, 3.6, 2.0), (0, 1, 0), .6); put('post', (X - .02, .2, 2.1), (0, -1, 0), .7)
elif ROOM == 'hall':
    X, Y, Z = 12.5, 15., 6.2
    fl.quad([(-X, -Y, 0), (X, -Y, 0), (X, Y, 0), (-X, Y, 0)], mat('redmat', (.50, .045, .04), second=(.42, .035, .032), scale=1.5))
    navy, orange = mat('navy', (.018, .035, .15)), mat('orange', (.70, .22, .04))
    shell(X, Y, Z, mat('cream', (.56, .53, .48)), mat('ceil', (.55, .54, .52)), navy, 1.5)
    for y in range(-14, 15, 4):
        for x in (-9, -5, 0, 5, 9):
            lm.quad([(x - .75, y + .4, Z - .02), (x + .75, y + .4, Z - .02), (x + .75, y - .4, Z - .02), (x - .75, y - .4, Z - .02)], lamp)
            area((x, y, Z - .05), (0, 0, 0), 1.5, .8, 190 if abs(x) < 6 and abs(y) < 7 else 120, (1, .97, .92))
    top = mat('t2', (.02, .10, .48))
    for x, y in ((-8.4, 0), (8.4, 0), (-8.4, 10), (0, 10.5), (8.4, 10), (-8.4, -9.5), (8.4, -9.5)):
        ttable(pr, x, y, top, white, black)

    def fence(a, b):       # low barriers in 1.4 m boards; the lettering faces the middle table
        A, B = Vector((*a, 0)), Vector((*b, 0)); L = (B - A).length; n = round(L / 1.42); d = (B - A) / n
        inn = Vector((-d.y, d.x, 0)).normalized()
        if inn.dot(-A) < 0: inn = -inn
        for i in range(n):
            p, q = A + d * (i + .02), A + d * (i + .98); o = inn * .018
            for s in (1, -1):
                pr.quad([p + o * s + Vector((0, 0, .03)), q + o * s + Vector((0, 0, .03)), q + o * s + Vector((0, 0, .72)), p + o * s + Vector((0, 0, .72))][::(1 if inn.cross(d).z * s < 0 else -1)], navy)
            pr.quad([p + o + Vector((0, 0, .72)), q + o + Vector((0, 0, .72)), q - o + Vector((0, 0, .72)), p - o + Vector((0, 0, .72))], orange)
            c = (p + q) / 2
            r = d.normalized() if d.cross(inn).z > 0 else -d.normalized()
            put('club', c + inn * .03 + Vector((0, 0, .40)), -r, .30); put('club', c - inn * .03 + Vector((0, 0, .40)), r, .30)
    card('club', 460, 100, '#0b1c4c', [('TIMING T.T. CLUB', 46, '#e8eefc', 230, 50)])
    card('banner', 700, 170, '#123f9e', [('타이밍 탁구클럽', 86, '#ffffff', 390, 70), ('SINCE 2024  TIMING TABLE TENNIS CLUB', 24, '#a9c6ff', 390, 138), ('#f08a24', (70, 70), 0, 36, 46)])
    card('rank', 260, 210, '#f4f1ea', [('이달의 순위', 32, '#0b1c4c', 130, 32)] + [('#c9d2e4', (200, 14), 0, 30, 66 + i * 26) for i in range(5)])
    card('cork', 250, 170, '#b98a55', [('#f3f0e6', (60, 50), 0, 20, 20), ('#ffe08a', (50, 50), 0, 100, 30), ('#cfe6ff', (60, 60), 0, 170, 20), ('#f3f0e6', (80, 50), 0, 30, 95), ('#ffd1d1', (60, 50), 0, 140, 100)])
    card('photo', 250, 170, '#d9dde6', [('#28508f', (100, 65), 0, 12, 12), ('#8f3a28', (100, 65), 0, 132, 12), ('#2f7a55', (100, 65), 0, 12, 92), ('#7a6a2f', (100, 65), 0, 132, 92)])
    card('win', 300, 170, '#bcd9f2', [('#e9f3fb', (300, 60), 0, 0, 0), ('#7f8ea0', (8, 170), 0, 146, 0), ('#7f8ea0', (300, 8), 0, 0, 0), ('#7f8ea0', (300, 8), 0, 0, 162)])
    for x in (-4.1, 4.1): fence((x, -7.6), (x, 7.5))
    fence((-4.1, 7.5), (4.1, 7.5)); fence((-4.1, -7.6), (4.1, -7.6))
    fence((4.4, 5.2), (12.2, 5.2)); fence((-12.2, 5.2), (-4.4, 5.2))
    f = Y - .02
    put('banner', (0, f, 4.3), (1, 0, 0), 1.5); put('rank', (-5.4, f, 3.3), (1, 0, 0), 1.3); put('photo', (4.8, f, 3.1), (1, 0, 0), 1.1); put('cork', (7.4, f, 3.1), (1, 0, 0), 1.1)
    for y in range(-12, 13, 4):
        put('win', (-X + .02, y, 4.1), (0, 1, 0), 1.6); put('win', (X - .02, y, 4.1), (0, -1, 0), 1.6)
    for x in (-6.3, 6.3):
        for y in (-7, 6.6):
            wl.box((x - .25, y - .25, 1.5), (x + .25, y + .25, Z), mat('pillar', (.55, .53, .5)), skip='tb'); wl.box((x - .28, y - .28, 0), (x + .28, y + .28, 1.5), navy, skip='b')
    cols = [(.6, .05, .05), (.65, .45, .05), (.05, .3, .12), (.05, .15, .5), (.6, .6, .6)]
    for k, y in enumerate((8.5, 12.)):
        for i in range(30):
            x = -11.6 + i * .8; z = 5.4 - .5 * math.sin(math.pi * ((i % 10) / 10))
            pr.quad([(x, y + .01, z), (x + .5, y + .01, z), (x + .25, y + .01, z - .45)], mat(f'fl{i % 5}', cols[i % 5])); pr.quad([(x + .5, y, z), (x, y, z), (x + .25, y, z - .45)], mat(f'fl{i % 5}', cols[i % 5]))
    pr.rod((-3.2, 5.8, .55), (-3.2, 5.8, .95), .26, black, 16, .30); pr.rod((-3.2, 5.8, .85), (-3.2, 5.8, .93), .28, white, 16, .0)
    for a in range(4): pr.rod((-3.2 + .2 * math.cos(a * 1.57), 5.8 + .2 * math.sin(a * 1.57), 0), (-3.2 + .2 * math.cos(a * 1.57), 5.8 + .2 * math.sin(a * 1.57), .55), .015, steel, 5)
    pr.box((3.2, .1, 0), (3.6, .5, .74), navy, mat('desk', (.5, .5, .5)))
elif ROOM == 'outdoor':
    X, Y = 4.7, 6.2
    grass = mat('grass', (.10, .26, .035), second=(.055, .17, .02), scale=.9)
    G = 46.
    n = 1
    fl.quad([(-X, -Y, .0), (X, -Y, .0), (X, Y, .0), (-X, Y, .0)], mat('conc', (.55, .53, .47), second=(.47, .45, .39), scale=2.4))
    gr = Build('Stands')
    for a, b, c, d in ((-G, -G, -X, G), (X, -G, G, G), (-X, Y, X, G), (-X, -G, X, -Y)):
        gr.quad([(a, b, -.01), (c, b, -.01), (c, d, -.01), (a, d, -.01)], grass)
    path = mat('path', (.42, .34, .24)); gr.box((-30, 17, -.01), (34, 19, .005), path)
    hedge, hedge2 = mat('hedge', (.035, .13, .025), second=(.06, .20, .035), scale=5.), None
    curb = mat('curb', (.40, .39, .36))
    for (a, b, c, d) in ((-X - .7, -2, -X - .08, Y + .7), (-X - .7, Y + .08, X + .7, Y + .7), (X + .08, 2., X + .7, Y + .7)):
        cx, cy, nx, ny = c - a, d - b, max(3, int((c - a) / .13)), max(3, int((d - b) / .13))

        def leafy(p, n_):          # clipped, but alive: little bumps along the normal, rounded top edge
            q = Vector(p)
            if q.z > .7:
                q.x += (.06 if q.x < a + .01 else -.06 if q.x > c - .01 else 0)
                q.y += (.06 if q.y < b + .01 else -.06 if q.y > d - .01 else 0)
            return q + Vector(n_) * (.10 * noise.noise(q * 5.5) + .05 * noise.noise(q * 13))

        def sheet_(o, u, v, nu, nv, n_):
            g = [[leafy([o[k] + u[k] * i / nu + v[k] * j / nv for k in range(3)], n_) for j in range(nv + 1)] for i in range(nu + 1)]
            for i in range(nu):
                for j in range(nv):
                    gr.quad([g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]], hedge)
        h = .82
        sheet_((a, b, h), (cx, 0, 0), (0, cy, 0), nx, ny, (0, 0, 1))
        sheet_((a, b, 0), (cx, 0, 0), (0, 0, h), nx, 5, (0, -1, 0))
        sheet_((c, d, 0), (-cx, 0, 0), (0, 0, h), nx, 5, (0, 1, 0))
        sheet_((c, b, 0), (0, cy, 0), (0, 0, h), ny, 5, (1, 0, 0))
        sheet_((a, d, 0), (0, -cy, 0), (0, 0, h), ny, 5, (-1, 0, 0))
    for (a, b, c, d) in ((-X - .08, -Y, -X, Y), (X, -Y, X + .08, Y), (-X, Y, X, Y + .08), (-X, -Y - .08, X, -Y)):
        pr.box((a, b, -.01), (c, d, .09), curb, skip='b')
    green = mat('post', (.02, .09, .05))
    for x in (-X - .85, X + .85):
        for i in range(8):
            y = -Y + i * (2 * Y + .85) / 7; pr.rod((x, y, 0), (x, y, 2.5), .03, green, 6)
        for z in (1.25, 2.48): pr.rod((x, -Y, z), (x, Y + .85, z), .02, green, 5)
    for i in range(6): pr.rod((-X - .85 + i * (2 * X + 1.7) / 5, Y + .85, 0), (-X - .85 + i * (2 * X + 1.7) / 5, Y + .85, 2.5), .03, green, 6)
    for z in (1.25, 2.48): pr.rod((-X - .85, Y + .85, z), (X + .85, Y + .85, z), .02, green, 5)
    tr = Build('Shell')
    bark, leaves = mat('bark', (.13, .075, .04)), [mat('lv1', (.05, .20, .03), second=(.09, .30, .045), scale=1.6), mat('lv2', (.065, .23, .04), second=(.03, .14, .025), scale=1.4)]
    spots = [(-9, 9), (-12.5, 13), (-7.2, 14.5), (-2.4, 13.6), (3.8, 14), (8.6, 10.5), (11.5, 14.5), (13.5, 6), (-13, 3), (-10.5, -4), (12.5, -3), (-17, 8), (17, 11), (0, 21.5), (7, 22), (-8, 22), (15, 20), (-16, 19), (10, -11), (-9, -12), (0, -14)]
    for k, (x, y) in enumerate(spots):
        h = rnd.uniform(2.1, 3.0)
        tr.rod((x, y, 0), (x, y, h + .6), .19, bark, 8, .12)
        for q in range(5):
            a = q * 1.256 + k; r = rnd.uniform(1.0, 1.4)
            o = 0 if q == 0 else .95
            tr.blob((x + o * math.cos(a), y + o * math.sin(a), h + 1.1 + (0.75 if q == 0 else rnd.uniform(-.25, .35))), (r, r, r * .82), leaves[k % 2], k * 5 + q, .22, 10, 7)
    roof, rw = mat('roof', (.10, .11, .13)), mat('redwood', (.34, .09, .05))
    px, py = 3.2, 17.0 + 5
    px, py = -4.6, 18.
    pr.box((px - 1.7, py - 1.7, 0), (px + 1.7, py + 1.7, .4), mat('deck', (.45, .28, .14)))
    for sx in (-1, 1):
        for sy in (-1, 1): pr.rod((px + sx * 1.5, py + sy * 1.5, .4), (px + sx * 1.5, py + sy * 1.5, 2.5), .09, rw)
    ap = (px, py, 3.9); e = 2.3; co = [(px - e, py - e, 2.4), (px + e, py - e, 2.4), (px + e, py + e, 2.4), (px - e, py + e, 2.4)]
    for i in range(4): pr.quad([co[i], co[(i + 1) % 4], ap], roof)
    pr.quad(co[::-1], rw)
    ap1, ap2, wn = mat('apt', (.62, .63, .64)), mat('apt2', (.52, .55, .60)), mat('aptw', (.22, .30, .38))
    bd = Build('Mat')
    for i, (x, y, w, h) in enumerate(((-24, 40, 11, 26), (-9, 44, 12, 32), (8, 43, 12, 29), (25, 40, 12, 24), (39, 30, 9, 27), (-38, 28, 9, 22))):
        bd.box((x - w / 2, y, 0), (x + w / 2, y + 5, h), (ap1, ap2)[i % 2], skip='b')
        for fz in range(int(h / 2.4) - 1):
            for fx in range(int(w / 1.9)):
                X0 = x - w / 2 + .5 + fx * 1.9; bd.quad([(X0, y - .03, 1.6 + fz * 2.4), (X0 + 1.2, y - .03, 1.6 + fz * 2.4), (X0 + 1.2, y - .03, 2.9 + fz * 2.4), (X0, y - .03, 2.9 + fz * 2.4)], wn)
    ttable(pr, -10.5, 12 - 4.6, mat('t2', (.03, .33, .17)), white, curb, True)
    pr.box((-13.2, 5.4, -.01), (-7.8, 9.4, .02), mats['conc'])
    for x in (6.6, 9.):
        pr.rod((x, 11.5, 0), (x, 11.5, 3.6), .045, black, 6); pr.box((x - .13, 11.37, 3.5), (x + .13, 11.63, 3.72), white)
    pr.box((6.2, 0, .40), (6.65, 2.2, .46), mat('bench', (.42, .25, .11)))
    for y in (.2, 1.9): pr.box((6.25, y, 0), (6.6, y + .08, .40), black)
    for i in range(40): pr.blob((X + 1.5 + rnd.uniform(0, .5), -3 + i * .22, .16), (.09, .09, .08), mat(f'fw{i % 4}', ((.7, .1, .12), (.75, .6, .1), (.75, .4, .55), (.7, .7, .7))[i % 4]), i, .1, 5, 4)
    card('rules', 330, 200, '#17472f', [('공원 탁구장 이용수칙', 30, '#f1f5ea', 165, 34), ('한 게임씩 돌아가며 쳐요', 24, '#f1f5ea', 165, 92), ('공은 각자 가져와요', 24, '#f1f5ea', 165, 130), ('밤 10시까지', 24, '#f1f5ea', 165, 168)])
    put('rules', (2.7, Y + .80, 1.75), (1, 0, 0), .9)
    sun = (math.radians(42), math.radians(18), math.radians(28), 3.1, (1, .95, .84))
    world = (.52, .68, .92, .75)

# the table's shadow comes from stand-ins that are not exported
gst = Build('Ghost'); gst.box((-.7625, -1.37, .735), (.7625, 1.37, .76), black)
for s in (-1, 1): gst.box((-.6, s * 1.0 - .03, 0), (.6, s * 1.0 + .03, .06), black)

obs = {n: b.done() for n, b in builds.items() if b.f}
gh = obs.pop('Ghost')
for loc, rot, sx, sy, p, col in lights:
    l = bpy.data.lights.new('a', 'AREA'); l.energy, l.shape, l.size, l.size_y, l.color = p, 'RECTANGLE', sx, sy, col
    o = bpy.data.objects.new('a', l); o.location, o.rotation_euler = loc, rot; sc.collection.objects.link(o)
if sun:
    l = bpy.data.lights.new('s', 'SUN'); l.energy, l.color, l.angle = sun[3], sun[4], .02
    o = bpy.data.objects.new('s', l); o.rotation_euler = sun[:3]; sc.collection.objects.link(o)
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
bg = sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (*world[:3], 1); bg.inputs[1].default_value = world[3]
sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.max_bounces = 5; sc.cycles.use_denoising = False
sizes = dict(Floor=1024, Walls=1024, Props=1024, Stands=1024, Shell=1024, Mat=512)
for n, ob in obs.items():
    if n in ('Signs', 'Lamps'):
        continue
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    me = ob.data
    if n == 'Floor':
        for l, u in zip(me.uv_layers[0].data, [(0, 0), (1, 0), (1, 1), (0, 1)]): l.uv = u
    else:
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        if n in ('Shell', 'Stands'):
            bpy.ops.mesh.remove_doubles(threshold=.0005)
        bpy.ops.uv.smart_project(angle_limit=math.radians(50), island_margin=.002, area_weight=0); bpy.ops.object.mode_set(mode='OBJECT')
        if n in ('Shell', 'Stands'):
            me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if ONLY and n not in ONLY:
        continue
    S = sizes[n]; img = bpy.data.images.new(n, S, S, float_buffer=True)
    for m in me.materials:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT', 'COLOR'}, margin=5)
    a = np.empty(S * S * 4, np.float32); img.pixels.foreach_get(a); a = a.reshape(S, S, 4)[..., :3]
    st = np.stack([np.roll(np.roll(a, i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)]); a = np.median(st, 0)
    print(n, 'mean', a.mean((0, 1)).round(3), 'p99', np.percentile(a, 99).round(2), 'tris', sum(len(p.vertices) - 2 for p in me.polygons))
    if ROOM == 'hall' and n == 'Walls':       # a white-balanced camera takes most of the mat's red bounce out
        a = a * [.86, 1.16, 1.20]
        l, warm = a.mean(-1, keepdims=True), np.clip((a[..., :1] - a[..., 1:2]) * 8, 0, 1)
        a = a + (l * [1.05, 1.0, .93] - a) * .75 * warm
    lin = np.clip(a[::-1], 0, 1); srgb = np.where(lin < .0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - .055)
    Image.fromarray(np.clip(srgb * 255 + np.random.default_rng(1).random(srgb.shape) - .5, 0, 255).astype(np.uint8)).save(f'{OUT}/{ROOM}_{n.lower()}.png')
    for m in me.materials:
        for t in [t for t in m.node_tree.nodes if t.type == 'TEX_IMAGE']: m.node_tree.nodes.remove(t)
bpy.data.objects.remove(gh)
sheet.crop((0, 0, SW, SH)).save(f'{OUT}/{ROOM}_signs.png')
for n, ob in obs.items():
    m = bpy.data.materials.new('Baked' + n); ob.data.materials.clear(); ob.data.materials.append(m); ob.data.polygons.foreach_set('material_index', [0] * len(ob.data.polygons))
for o in [o for o in sc.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=f'{OUT}/{ROOM}.glb', export_format='GLB', export_yup=True, export_animations=False)
