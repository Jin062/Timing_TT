#!/usr/bin/env python3
"""Builds the one-piece player body in Blender and packs it for the game (public/models/player-m.bin).

Each part (arm with hand, leg, head, hair, shirt, shorts ...) is described as a smooth solid, meshed, reduced in Blender
to a small number of triangles, and given its shading normals from the original solid, so a light mesh still looks smooth.
Sizes and joint places are the game's own (class Athlete in public/index.html): the game's motion drives this body as it is.
Model space: y up, the player faces +z, his right side is -x, metres, arms held 40 degrees out from the body.

usage: pip install bpy numpy scipy scikit-image && python3 tools/character/build.py [folder for player.blend]
"""
import json, math, multiprocessing, pathlib, struct, sys
import bpy
import numpy as np
from skimage.measure import marching_cubes
from scipy.spatial import cKDTree

ROOT = pathlib.Path(__file__).resolve().parents[2]
V = lambda *a: np.array(a, float)
unit = lambda v: v / np.linalg.norm(v)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
bump = lambda x, c, w: np.exp(-((x - c) / w) ** 2)

# ---- joints (the game's lengths: upper arm .29, forearm .28, thigh and shin .43)
SH, HIP = V(.188, 1.392, 0), V(.12, .9277, 0)
AD = V(math.sin(math.radians(40)), -math.cos(math.radians(40)), 0)      # the arm's direction
EL, WR = SH + AD * .29, SH + AD * .57
KN, AN = V(.113, .4988, .024), V(.106, .0694, -.0)
HA, HB, HC = V(0, 0, 1), AD, V(math.cos(math.radians(40)), math.sin(math.radians(40)), 0)   # hand: towards the forefinger, along the fingers, back of the hand
HEAD, HK = V(0, 1.6177, .025), 1.08
hand = lambda a, b, c: WR + HA * a + HB * b + HC * c

# name: knuckle (a, b, c), splay, curl of the three joints, lengths, radii
FING = {
    'ix': ((.0290, .100, .002), .10, (.16, .34, .24), (.0326, .0279, .0225), (.0098, .0090, .0080)),
    'md': ((.0095, .104, .003), .02, (.18, .36, .26), (.0375, .0301, .0265), (.0101, .0093, .0082)),
    'rg': ((-.0098, .100, .002), -.07, (.20, .38, .28), (.0360, .0283, .0255), (.0097, .0090, .0079)),
    'pk': ((-.0282, .091, .000), -.17, (.22, .40, .30), (.0316, .0245, .0205), (.0088, .0080, .0071))}
def finger_pts(n):
    k, sp, cu, L, r = FING[n]
    P, a = [hand(*k)], 0
    for i in range(3):
        a += cu[i]
        P.append(P[-1] + L[i] * (HB * math.cos(a) * math.cos(sp) + HA * math.sin(sp) - HC * math.sin(a)))
    return P, r
TH_D = [unit(HB * .74 + HA * .58 - HC * .34), unit(HB * .86 + HA * .42 - HC * .28), unit(HB * .93 + HA * .26 - HC * .26)]
TH_P = [hand(.020, .020, -.008)]
for d_, l_ in zip(TH_D, (.0395, .0355, .0290)): TH_P.append(TH_P[-1] + d_ * l_)
TH_R = (.0135, .0112, .0092)

# ---- bones: name, parent, place. The left (+x) side is modelled; the right side is its mirror image
BONES = [('pelvis', None, V(0, .9277, 0)), ('waist', 'pelvis', V(0, 1.06, 0)), ('chest', 'waist', V(0, 1.2227, 0)), ('neck', 'chest', V(0, 1.47, -.004)), ('head', 'neck', HEAD)]
for s, k in (('L', 1), ('R', -1)):
    m = lambda p, k=k: p * V(k, 1, 1)
    BONES += [('clav' + s, 'chest', m(SH)), ('uarm' + s, 'clav' + s, m(SH)), ('elb' + s, 'uarm' + s, m(EL)), ('farm' + s, 'elb' + s, m(EL)), ('wrist' + s, 'farm' + s, m(WR)), ('hand' + s, 'wrist' + s, m(WR))]
    for n in ('ix', 'md', 'rg', 'pk'):
        P = finger_pts(n)[0]
        for i in range(3): BONES.append((f'{n}{i}{s}', f'{n}{i-1}{s}' if i else 'hand' + s, m(P[i])))
    for i in range(3): BONES.append((f'th{i}{s}', f'th{i-1}{s}' if i else 'hand' + s, m(TH_P[i])))
    BONES += [('groin' + s, 'pelvis', m(HIP)), ('thigh' + s, 'groin' + s, m(HIP)), ('knee' + s, 'thigh' + s, m(KN)), ('shin' + s, 'knee' + s, m(KN)), ('foot' + s, 'shin' + s, m(AN))]
BI = {b[0]: i for i, b in enumerate(BONES)}

# ---- solids: distance-like fields, negative inside
def smin(a, b, k):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)
smax = lambda a, b, k: -smin(-a, -b, k)
def along(P, a, b):
    d = b - a
    return ((P - a) @ d) / (d @ d)
def cone(P, a, b, ra, rb):
    t = np.clip(along(P, a, b), 0, 1)
    return np.linalg.norm(P - a - t[:, None] * (b - a), axis=1) - (ra + (rb - ra) * t)
def ell(P, c, r, R=None):
    q = P - c
    if R is not None: q = q @ R.T
    q = q / r
    n = np.linalg.norm(q, axis=1)
    return (n - 1) * min(r) * .5 + (n - 1) * n / np.maximum(np.linalg.norm(q / r, axis=1), 1e-6) * .5
def prof(t, tab):                                                    # smooth curve through (t, value) pairs
    from scipy.interpolate import PchipInterpolator
    x, y = zip(*tab)
    return PchipInterpolator(x, y)(np.clip(t, x[0], x[-1]))
def tube(P, a, b, X, Z, rx, rz, cx=None, cz=None):                   # a limb: its own width and depth along the way
    d = b - a; L = np.linalg.norm(d); y = d / L
    q = P - a; t = q @ y / L
    u, w = q @ X, q @ Z
    if cx: u = u - prof(t, cx)
    if cz: w = w - prof(t, cz)
    RX, RZ = prof(t, rx), prof(t, rz)
    n = np.sqrt((u / RX) ** 2 + (w / RZ) ** 2)
    side = (n - 1) * np.minimum(RX, RZ)
    cap = np.maximum(-t, t - 1) * L
    return np.where(cap > 0, np.maximum(side, cap), side)

def f_arm(P):
    up = tube(P, SH, EL, HC, HA, [(0, .047), (.35, .047), (.6, .0435), (.85, .038), (1, .0365)], [(0, .050), (.35, .0505), (.6, .046), (.85, .0385), (1, .0375)],
              cz=[(0, 0), (.45, .004), (1, 0)])
    fo = tube(P, EL, WR, HC, HA, [(0, .0365), (.25, .0385), (.55, .0315), (.85, .0215), (1, .0195)], [(0, .0385), (.22, .0430), (.55, .0350), (.85, .0272), (1, .0262)],
              cz=[(0, 0), (.25, .003), (1, 0)])
    d = smin(up, fo, .012)
    d = smin(d, ell(P, EL, (.0365, .0365, .0375)), .012)
    a, b, c = (P - WR) @ HA, (P - WR) @ HB, (P - WR) @ HC
    near = b > -.05
    if near.any():
        Q = P[near]
        h = cone(Q, hand(0, -.012, 0), hand(0, .02, 0), .0215, .0195)
        for n in FING:
            k = FING[n][0]
            h = smin(h, cone(Q, hand(k[0] * .55, .018, -.001), hand(*k), .0150, FING[n][4][0] * 1.10), .012)
        h = smin(h, cone(Q, hand(.012, .022, -.007), TH_P[1], .0165, .0135), .014)
        h = smin(h, ell((Q - WR) @ np.stack([HA, HB, HC]).T, V(-.021, .046, -.006), (.011, .030, .0115)), .012)
        fs = []
        for n in FING:
            p, r = finger_pts(n)
            g = cone(Q, p[0], p[1], r[0] * 1.03, r[1] * 1.03)
            g = smin(g, cone(Q, p[1], p[2], r[1] * 1.03, r[2] * 1.02), .003)
            fs.append(smin(g, cone(Q, p[2], p[3] - unit(p[3] - p[2]) * r[2] * .7, r[2] * 1.02, r[2] * .84), .003))
        g = smin(cone(Q, TH_P[0], TH_P[1], TH_R[0], TH_R[1]), cone(Q, TH_P[1], TH_P[2], TH_R[1], TH_R[2] * 1.05), .004)
        th = smin(g, cone(Q, TH_P[2], TH_P[3] - TH_D[2] * .008, TH_R[2] * 1.08, TH_R[2] * .86), .004)
        fi = np.minimum.reduce(fs)                                    # fingers do not melt into each other, only into the palm
        h = smin(smin(h, fi, .007), th, .008)
        d[near] = smin(d[near], h, .012)
    return d

def f_leg(P):
    X, Z = V(1, 0, 0), V(0, 0, 1)
    th = tube(P, HIP, KN, X, Z, [(0, .080), (.4, .074), (.75, .059), (.93, .0515), (1, .0505)], [(0, .086), (.4, .080), (.75, .062), (.93, .0540), (1, .0525)], cz=[(0, 0), (.5, .006), (1, .001)])
    sh = tube(P, KN, AN, X, Z, [(0, .0500), (.10, .0505), (.28, .0555), (.5, .0480), (.78, .0345), (1, .0330)], [(0, .0520), (.10, .0530), (.28, .0580), (.5, .0500), (.78, .0385), (1, .0370)],
              cx=[(0, 0), (.28, .003), (1, 0)], cz=[(0, 0), (.12, -.004), (.30, -.013), (.55, -.008), (1, 0)])
    d = smin(th, sh, .016)
    return smin(d, ell(P, KN + V(0, .004, .030), (.029, .036, .025)), .028)      # kneecap

def f_sock(P): return smax(f_leg(P) - .0042, P[:, 1] - .319, .003)

# the head: the game's own skull (skullPt), so its hair, caps and glasses fit
def _skull():
    n = 240; th, ph = np.meshgrid(np.linspace(0, math.pi, n), np.linspace(0, 2 * math.pi, 2 * n, endpoint=False), indexing='ij')
    x, y, z = (np.sin(th) * np.sin(ph)).ravel(), np.cos(th).ravel(), (np.sin(th) * np.cos(ph)).ravel()
    g = lambda v, c, w: np.exp(-((v - c) / w) ** 2)
    lo, fr = sm(.08, .85, -y), sm(-.3, .7, z)
    X = x * .0978 * (1 - lo * (.13 + .1 * fr) + .05 * g(y, -.12, .2) * sm(.1, .7, z))
    Zb = z * .104 * (1 - .26 * lo * sm(0, .8, -z))
    Zf = z * .104 * (1 - .07 * sm(.25, .95, -y) * (1 - g(y, -.86, .12))) + .009 * g(y, -.84, .13) * sm(.55, .95, z) * g(x, 0, .35)
    Y = y * .1144 * (1 - .07 * lo * fr)
    p = np.stack([X, Y, np.where(z < 0, Zb, Zf)], 1); r = np.linalg.norm(p, axis=1)
    return cKDTree(p / r[:, None]), r
SKT, SKR = _skull()
def skull_r(U):
    d, i = SKT.query(U, k=6); w = 1 / (d + 1e-3) ** 2
    return (SKR[i] * w).sum(1) / w.sum(1)
def head_local(P):
    q = (P - HEAD) / HK; r = np.maximum(np.linalg.norm(q, axis=1), 1e-6)
    return q, r, q / r[:, None]
def f_head(P):
    q, r, U = head_local(P); x, y, z = q.T
    R = skull_r(U)
    # a plain face with only a small nose for the light: no eyes and no mouth (성진's choice)
    d = (r - R)
    nose = np.minimum(cone(q, V(0, -.002, .0955), V(0, -.034, .1055), .0050, .0085), ell(q, V(0, -.036, .102), (.0120, .0075, .0105)))
    d = smin(d, nose, .013)
    for s in (1, -1):
        c, sn = math.cos(s * .34), math.sin(s * .34); M = np.array([[c, 0, -sn], [0, 1, 0], [sn, 0, c]])       # ears, turned out a little
        e = ell(q, V(s * .0950, -.014, -.008), (.0095, .0290, .0185), M)
        e = smax(e, -ell(q, V(s * .1045, -.011, -.003), (.0080, .0185, .0105), M), .004)
        d = smin(d, e, .006)
    d = d * HK
    return smin(d, cone(P, V(0, 1.38, -.016), V(0, 1.545, .002), .058, .0515), .022)

BAND_A = -.12
def band_h(q):                                                       # height above the headband's middle line
    c, s = math.cos(BAND_A), math.sin(BAND_A); y, z = q[:, 1] - .05, q[:, 2]
    return y * c + z * s
LINE = [(0, .46), (.55, .40), (.95, .24), (1.25, .02), (1.42, -.14), (1.56, -.02), (1.72, .10), (1.95, -.14), (2.4, -.46), (3.15, -.54)]
LINE_B = [(0, .57), (.55, .52), (.90, .36)] + LINE[3:]                    # hairline hidden under the headband
CROWN = unit(V(.16, .93, -.36)); C1 = unit(np.cross(V(0, 0, 1), CROWN)); C2 = np.cross(CROWN, C1)
def f_hair(P, band=True):
    """a short sports cut carved like a figure's: broad locks turn out of the crown, each one overlapping the next, with pointed ends"""
    q, r, U = head_local(P); x, y, z = U.T
    az = np.abs(np.arctan2(x, z)); R = skull_r(U)
    far = np.arccos(np.clip(U @ CROWN, -1, 1)); ph = np.arctan2(U @ C2, U @ C1) + .55 * far + .10 * np.sin(5 * far)       # locks curve as they leave the crown
    f = (ph / (2 * math.pi) * 15) % 1; lock = np.where(f < .86, f / .86, (1 - f) / .14); lock = lock * lock * (3 - 2 * lock) * .5 + lock * .5
    out = sm(.12, .55, far)
    edge = y - prof(az, LINE_B if band else LINE) + (.13 * (lock - .55) - .02) * sm(.9, 1.3, az)
    cover = sm(-.035, .035, edge)
    top = sm(.42, .92, y); quiff = bump(az, .15, .75) * bump(y, .74, .20)
    t = -.009 + cover * (.0145 + .0110 * top + .0130 * quiff + out * (lock - .5) * (.0085 + .0045 * top))
    d = (r - R - t) * .8
    if band:
        h = band_h(q); d = smax(d, -h - .010 - .25 * sm(.98, 1.18, az), .003)       # nothing hangs over the forehead
        lim = .0065 + .05 * sm(.0135, .046, np.abs(h)) + np.maximum(0, np.abs(h) - .03)
        d = smax(d, r - R - lim, .003)
    return d * HK
def f_band(P):
    q, r, U = head_local(P); h = band_h(q); R = skull_r(U)
    return (smax(np.abs(h) - .0165, np.abs(r - R - .0085) - .0036, .003)) * HK

# ---- clothes
SEW = .148                                                            # sleeve length down the arm
RZ_ = [(.915, .133), (.96, .1230), (1.06, .1080), (1.16, .1120), (1.27, .1210), (1.35, .1080), (1.41, .083), (1.455, .069), (1.50, .061), (1.54, .058)]
CZ_ = [(.915, .002), (1.06, .003), (1.24, .006), (1.36, -.004), (1.46, -.010), (1.54, -.006)]
def shirt_core(P, o=0.):
    x, y, z = P.T
    rx = prof(y, [(.915, .189), (.96, .1770), (1.06, .1610), (1.16, .1680), (1.27, .1840), (1.35, .1780), (1.41, .125), (1.455, .078), (1.50, .062), (1.54, .058)]) + o
    rz = prof(y, RZ_) + o
    cz = prof(y, CZ_)
    e = 2.35                                                          # a little squarer than an ellipse
    n = (np.abs(x / rx) ** e + np.abs((z - cz) / rz) ** e) ** (1 / e)
    d = (n - 1) * np.minimum(rx, rz) * .92
    ax = np.stack([np.abs(x), y, z], 1)
    S = SH + V(-.004, -.002, 0)
    trap = cone(ax, V(.035, 1.440, -.014), S + V(-.012, .008, -.002), .046 + o, .053 + o)       # neck to shoulder
    d = smin(d, trap, .035)
    s = (ax - S) @ AD
    sl = smax(cone(ax, S + V(-.03, 0, 0), S + AD * .20, .0585 + o, .0665 + o), s - SEW, .004)
    return smin(d, sl, .042), s
def sleeve_in(P):
    ax = np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1); S = SH + V(-.004, -.002, 0); return cone(ax, S + V(-.03, 0, 0), S + AD * .20, .0520, .0600)
def f_shirt(P):
    d, s = shirt_core(P); x, y, z = P.T
    d = smax(d, .931 - y, .005)
    inn = shirt_core(P, -.0065)[0]                                    # hollow at the hem, the sleeves and the neck
    d = np.where((s > SEW - .035) & (np.abs(x) > .20) & (y > 1.15), smax(d, -smax(sleeve_in(P), SEW - .030 - s, .004), .003), d)
    d = np.where(y < .97, smax(d, -smax(inn, y - .960, .004), .003), d)
    return smax(d, -np.maximum(neck_r(P) - .0665, neckline(P) - .004 - y), .005)
def neckline(P): return 1.466 - .022 * sm(-.02, .06, P[:, 2]) + .010 * sm(0, .05, -P[:, 2]) + .020 * np.minimum(1, (P[:, 0] / .069) ** 2)
def neck_r(P): z = P[:, 2] + .008; return np.sqrt((P[:, 0] / 1.04) ** 2 + (z) ** 2)
def f_collar(P):                                                      # a ribbed band round the neck opening
    h = P[:, 1] - neckline(P); return np.sqrt(((neck_r(P) - .0675 + .10 * h) / .0062) ** 2 + (h / .0100) ** 2 + 1e-9) * .0062 - .0062
def shorts_core(P, o=0.):
    ax = np.stack([np.abs(P[:, 0]), P[:, 1], P[:, 2]], 1); x, y, z = P.T
    rx = prof(y, [(.80, .190), (.88, .1860), (.94, .1590), (1.0, .1480)]) + o; rz = prof(y, [(.80, .128), (.88, .1270), (.94, .1060), (1.0, .0960)]) + o
    seat = smax((np.sqrt((x / rx) ** 2 + ((z + .004) / rz) ** 2) - 1) * np.minimum(rx, rz), .845 - y, .03)
    T = lambda t: HIP + (KN - HIP) * t
    leg = tube(ax, T(-.05), T(.95), V(1, 0, 0), V(0, 0, 1), [(0, .088 + o), (.35, .094 + o), (.66, .099 + o), (1, .102 + o)], [(0, .112 + o), (.35, .110 + o), (.66, .108 + o), (1, .110 + o)], cx=[(0, -.022), (.3, -.003), (.7, .002), (1, .002)], cz=[(0, -.002), (.6, .003), (1, .003)])
    return smin(seat, smax(leg, .008 - ax[:, 0], .004), .022)
HEM = .662
def f_shorts(P):
    d = shorts_core(P); y = P[:, 1]
    d = smax(smax(d, HEM - y, .004), y - .985, .004)
    d = smax(d, shirt_core(P, -.012)[0] - 1.2 * np.maximum(0, .935 - y), .006)      # what is under the shirt stays under it
    return np.where(y < HEM + .045, smax(d, -smax(shorts_core(P, -.006), y - HEM - .035, .004), .003), d)

# ---- weights: how much each vertex follows which bone (left side; the right side swaps names)
def mix(n, *terms):
    W = np.zeros((n, len(BONES)))
    for b, w in terms: W[:, BI[b]] += w
    return W
def bend(t, a, h, b, w):                                              # across a joint at t = 0: bone a, half-way bone h, bone b
    ka, kb = 1 - sm(-w, 0, t), sm(0, w, t)
    return [(a, ka), (h, 1 - ka - kb), (b, kb)]
def w_arm(P):
    s = (P - SH) @ AD; n = len(P)
    W = np.zeros((n, len(BONES)))
    for b, w in bend(s - .29, 'uarmL', 'elbL', 'farmL', .072): W[:, BI[b]] += w
    b_ = (P - WR) @ HB
    k = sm(-.20, -.045, b_); k2 = sm(-.030, .024, b_)
    for src in ('uarmL', 'elbL', 'farmL'): W[:, BI[src]] *= 1 - k
    W[:, BI['wristL']] += k * (1 - k2); W[:, BI['handL']] += k * k2
    # fingers: by nearest chain, each joint blended over a few millimetres
    D = []; names = list(FING) + ['th']
    for f in names:
        p, r = finger_pts(f) if f != 'th' else (TH_P, TH_R)
        D.append(np.min([cone(P, p[i], p[i + 1], r[i], r[min(i + 1, 2)]) for i in range(3)], 0))
    D = np.array(D); near = D.argmin(0)
    for i, f in enumerate(names):
        p, r = finger_pts(f) if f != 'th' else (TH_P, TH_R)
        m = near == i; Q = P[m]
        if not len(Q): continue
        L = [np.linalg.norm(p[j + 1] - p[j]) for j in range(3)]
        t0 = along(Q, p[0], p[1]) * L[0]; t1 = along(Q, p[1], p[2]) * L[1]; t2 = along(Q, p[2], p[3]) * L[2]
        k0 = sm(-.010, .010, t0) if f != 'th' else sm(-.004, .026, t0) * sm(.006, -.006, D[i][m])
        k0 = k0 * sm(.012, .004, D[i][m])
        k1, k2_ = sm(-.0055, .0055, t1), sm(-.005, .005, t2)
        w = [(1 - k0), k0 * (1 - k1), k0 * k1 * (1 - k2_), k0 * k1 * k2_]
        Wm = W[m] * w[0][:, None]
        for j in range(3): Wm[:, BI[f'{f}{j}L']] += w[j + 1]
        W[m] = Wm
    return W
def w_leg(P):
    t = .4988 - P[:, 1]; W = mix(len(P), *bend(t, 'thighL', 'kneeL', 'shinL', .065))
    k = sm(.11, .062, P[:, 1]); W *= (1 - k)[:, None]; W[:, BI['footL']] += k
    return W
def w_head(P):
    k = sm(1.485, 1.535, P[:, 1] + .25 * (P[:, 2] - .02)); c = sm(1.475, 1.43, P[:, 1])
    return mix(len(P), ('head', k), ('neck', (1 - k) * (1 - c)), ('chest', (1 - k) * c))
rigid = lambda b: (lambda P: mix(len(P), (b, np.ones(len(P)))))
def w_shirt(P):
    x, y, z = P.T; W = np.zeros((len(P), len(BONES)))
    lo, hi = 1 - sm(.95, 1.07, y), sm(1.05, 1.18, y)
    for s, k in (('L', 1), ('R', -1)):
        q = P * V(k, 1, 1); t = (q - SH) @ AD
        side = sm(.085, .175, q[:, 0]) * sm(1.20, 1.31, y + 2.2 * np.maximum(0, q[:, 0] - .195))
        a = side * sm(-.075, .055, t)
        b = np.minimum(sm(.0, .5, a), 1) * (1 - sm(.35, 1., a))
        W[:, BI['uarm' + s]] += a * (1 - b * .9); W[:, BI['clav' + s]] += a * b * .9
    r = 1 - W.sum(1)
    W[:, BI['pelvis']] += r * lo; W[:, BI['chest']] += r * hi; W[:, BI['waist']] += r * (1 - lo - hi)
    k = sm(.965, 1.03, y)[:, None]; return W * k + w_shorts(P) * (1 - k)      # the hem moves with the shorts below it
def w_shorts(P):
    x, y, z = P.T; W = np.zeros((len(P), len(BONES)))
    leg = sm(.945, .770, y + .045 * sm(0, .10, z))      # in front the cloth folds lower, or a deep crouch pushes it through the shirt
    for s, k in (('L', 1), ('R', -1)):
        side = sm(-.018, .018, x * k); a = leg * side
        b = 1 - sm(.35, 1, a)
        W[:, BI['thigh' + s]] += a * (1 - b * .8); W[:, BI['groin' + s]] += a * b * .8
    top = sm(.955, .985, y); W *= (1 - top)[:, None]; W[:, BI['waist']] += top * .5
    W[:, BI['pelvis']] += 1 - W.sum(1)
    return W

# ---- where the game's kit pictures go: the same angle and height as on its old parts, whose v runs by ring, not by height
def ringv(profile):                                                   # height -> v of a lathe() with 4 steps per span and, unless open, two caps
    ts = [p for p in profile]; T = []
    for i in range(len(ts) - 1): T += [ts[i] + (ts[i + 1] - ts[i]) * k / 4 for k in range(4)]
    T.append(ts[-1]); n = len(T) + 1
    return lambda t: np.interp(t, T, [(i + 1) / n for i in range(len(T))])
V_TORSO = ringv([0, .06, .14, .3, .52, .7, .8, .86, .9, .935, .962, .984, 1])
V_SLEEVE = ringv([0, .06, .14, .24, .5, .8, 1])
ang = lambda x, z: (np.arctan2(x, z) / (2 * math.pi)) % 1
def uv_torso(P): return np.stack([ang(P[:, 0] / 1.12, (P[:, 2] + .002) / .7), V_TORSO(np.clip((P[:, 1] - .933) / (1.4877 - .933), 0, 1))], 1)
def uv_sleeve(k):
    def f(P):
        q = P - SH * V(k, 1, 1); y = AD * V(k, 1, 1); s = q @ y
        # the picture's middle seam (the dark wedge) lies along the outside of the arm
        out = HC * V(k, 1, 1); return np.stack([(.5 + np.arctan2(q @ HA * -k, q @ out) / (2 * math.pi)) % 1, V_SLEEVE(np.clip((s + .050) / (SEW + .050), 0, 1))], 1)
    return f
def uv_shorts(P):
    k = np.where(P[:, 0] >= 0, 1, -1); t = np.clip((.965 - P[:, 1]) / (.965 - HEM), 0, 1)
    cx = .063 * sm(.98, .80, P[:, 1]) + .07
    return np.stack([ang(P[:, 0] - k * cx, P[:, 2]), t], 1)
def uv_sock(P): return np.stack([ang(P[:, 0] - .107, P[:, 2]), np.clip((.319 - P[:, 1]) / (.319 - .06), 0, 1)], 1)
def uv_band(P):
    q = (P - HEAD) / HK; return np.stack([ang(q[:, 0], q[:, 2]), np.clip(band_h(q) / .034 + .5, 0, 1)], 1)

# ---- Blender: mesh the solid, reduce it, read it back
def grad(f, P, e=6e-4):
    G = np.stack([f(P + d) - f(P - d) for d in np.eye(3) * e], 1); return G / np.maximum(np.linalg.norm(G, axis=1), 1e-9)[:, None], np.linalg.norm(G, axis=1) / (2 * e)
def field_mesh(f, lo, hi, h):
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1
    # a coarse pass first: only blocks near the surface are worked out finely
    A = [lo[i] + np.arange(n[i]) * h for i in range(3)]; B = 8
    F = np.full(n, 1., np.float32); ci = [np.arange(0, n[i], B) for i in range(3)]
    G = np.stack(np.meshgrid(*[A[i][np.minimum(ci[i] + B // 2, n[i] - 1)] for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
    fc = f(G).reshape([len(c) for c in ci]); lim = h * B * 1.6
    for ix, a in enumerate(ci[0]):
        js = np.argwhere(np.abs(fc[ix]) < lim); F[a:a + B] = np.repeat(np.repeat(np.sign(fc[ix]), B, 0), B, 1)[:n[1], :n[2]]
        if not len(js): continue
        idx = [(np.arange(a, min(a + B, n[0])), np.arange(ci[1][j], min(ci[1][j] + B, n[1])), np.arange(ci[2][k], min(ci[2][k] + B, n[2]))) for j, k in js]
        pts = np.concatenate([np.stack(np.meshgrid(A[0][i], A[1][j], A[2][k], indexing='ij'), -1).reshape(-1, 3) for i, j, k in idx]); val = f(pts); o = 0
        for i, j, k in idx:
            m = len(i) * len(j) * len(k); F[np.ix_(i, j, k)] = val[o:o + m].reshape(len(i), len(j), len(k)); o += m
    v, t, _, _ = marching_cubes(F, 0, spacing=(h, h, h)); return v + lo, t[:, ::-1]
def to_blender(name, v, t):
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], t.tolist()); me.validate(); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); return ob
def reduce(name, v, t, tris):
    ob = to_blender(name, v, t); m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(t)); m.use_collapse_triangulate = True
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles()
    V_ = np.array([x.co[:] for x in me.vertices]); T_ = np.array([x.vertices[:] for x in me.loop_triangles]); bpy.data.objects.remove(ob); return V_, T_
CACHE, EVEN = {}, {'hair': 2, 'hairB': 2, 'collar': 3, 'band': 3}
inside = lambda v: f_head(v) < -.006
SOLIDS = {                                                            # solid, its box, step, and what nobody can see
    'arm': (f_arm, (.22, .72, -.09), (.75, 1.40, .10), .0016, lambda v: ((v - SH) @ AD) < SEW - .045),
    'head': (f_head, (-.14, 1.40, -.14), (.14, 1.78, .18), .0022, lambda v: v[:, 1] < 1.425),
    'collar': (f_collar, (-.09, 1.42, -.10), (.09, 1.50, .08), .0016, None),
    'hairB': (f_hair, (-.17, 1.45, -.17), (.17, 1.80, .21), .0020, inside),
    'hair': (lambda P: f_hair(P, False), (-.17, 1.45, -.17), (.17, 1.80, .21), .0020, inside),
    'band': (f_band, (-.15, 1.58, -.13), (.15, 1.75, .17), .0016, lambda v: (lambda q, r, U: r - skull_r(U) < .0062)(*head_local(v))),
    'shirt': (f_shirt, (-.36, .91, -.16), (.36, 1.52, .17), .0032, None),
    'shorts': (f_shorts, (-.25, .64, -.16), (.25, 1.0, .16), .0032, None)}
def solid(name):
    f, lo, hi, h, clip = SOLIDS[name]; v, t = field_mesh(f, lo, hi, h)
    if clip: t = t[~clip(v)[t].all(1)]
    used, t = np.unique(t, return_inverse=True); return name, v[used], t.reshape(-1, 3)
def part(name, tris, W, uv=None):
    """-> dict(p, n, w, uv, t)"""
    f = SOLIDS[name][0]; v, t = reduce(name, *CACHE[name], tris)
    N, g = grad(f, v)
    E = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0, return_counts=True); rim = np.zeros(len(v), bool); rim[E[0][E[1] == 1]] = True; E = E[0]
    deg = np.maximum(np.bincount(E.ravel(), minlength=len(v)), 1)[:, None]
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1), 1e-12)[:, None]
    for c in range(3): rim[t[np.abs((fn * N[t[:, c]]).sum(1)) < .80, c]] = True       # hems and creases stay where they are
    for i in range(EVEN.get(name, 7)):                                # even the triangles out along the surface, then back onto the solid
        M = np.zeros_like(v); np.add.at(M, E[:, 0], v[E[:, 1]]); np.add.at(M, E[:, 1], v[E[:, 0]]); D = M / deg - v
        v = v + .45 * (D - N * (D * N).sum(1)[:, None]) * ~rim[:, None]; N, g = grad(f, v)
        v = v - N * np.clip(f(v) / np.maximum(g, .3), -.003, .003)[:, None] * ~rim[:, None]; N, g = grad(f, v)
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); ok = np.linalg.norm(fn, axis=1) > 1e-12; t, fn = t[ok], fn[ok]
    if ((fn * N[t].mean(1)).sum(1) > 0).mean() < .5: t = t[:, ::-1]
    w = W(v); u = uv(v) if uv is not None else np.zeros((len(v), 2)); return dict(p=v, n=N, w=w, uv=u, t=t)
def rings(f, cs, n, W, uv=None):                                      # a plain limb: even rings along its axis, points found from outside in
    a = np.arange(n) / n * 2 * math.pi; D = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); S = np.linspace(.13, .004, 64); P = []
    for c in cs:
        Q = c + D[:, None] * S[None, :, None]; F = f(Q.reshape(-1, 3)).reshape(n, -1); k = (F < 0).argmax(1); k = np.maximum(k, 1); i = np.arange(n)
        x, y = F[i, k - 1], F[i, k]; P.append(c + D * (S[k - 1] + (S[k] - S[k - 1]) * x / (x - y))[:, None])
    v = np.concatenate(P); m = len(cs); T = []
    for j in range(m - 1):
        for i in range(n):
            A, B, C, E = j * n + i, j * n + (i + 1) % n, (j + 1) * n + i, (j + 1) * n + (i + 1) % n; T += [(A, C, B), (B, C, E)] if (i + j) % 2 else [(A, C, E), (A, E, B)]
    return dict(p=v, n=grad(f, v)[0], w=W(v), uv=uv(v) if uv else np.zeros((len(v), 2)), t=np.array(T))
def leg_axis(y): t = lambda a, b: (y - a[1]) / (b[1] - a[1]); return (HIP + (KN - HIP) * t(HIP, KN) if y > KN[1] else KN + (AN - KN) * t(KN, AN)) + V(0, 0, -.004)
def mirror(q, uv=None):
    r = dict(q); r['p'] = q['p'] * V(-1, 1, 1); r['n'] = q['n'] * V(-1, 1, 1); r['t'] = q['t'][:, ::-1]; w = np.zeros_like(q['w'])
    for b, i in BI.items():
        j = BI[b[:-1] + 'R'] if b.endswith('L') else i; w[:, j] += q['w'][:, i]
    r['w'] = w; r['uv'] = uv(r['p']) if uv else q['uv']; return r
def seam(q):                                                          # a triangle that crosses u = 0 gets its own points at u + 1
    p, n, w, uv, t = q['p'], q['n'], q['w'], q['uv'], q['t'].copy(); extra = {}
    for a, tri in enumerate(t):
        U = uv[tri, 0]
        if U.max() - U.min() > .5:
            for c in range(3):
                if U[c] < .5: t[a, c] = extra.setdefault(int(tri[c]), len(p) + len(extra))
    if extra:
        i = np.array(list(extra)); uv = np.concatenate([uv, uv[i] + V(1, 0)]); p, n, w = (np.concatenate([x, x[i]]) for x in (p, n, w))
    return dict(p=p, n=n, w=w, uv=uv, t=t)
def split(q, side):                                                   # triangles of one piece of cloth -> several pieces that share their outline
    out = []
    for s in np.unique(side):
        u, t = np.unique(q['t'][side == s], return_inverse=True); out.append((s, {**{k: q[k][u] for k in 'pnw'}, 'uv': q['uv'][u], 't': t.reshape(-1, 3)}))
    return dict(out)
def cut(q, g):                                                        # new points where g = 0 crosses an edge, so a seam is a clean line
    s = g(q['p']); s = np.where(np.abs(s) < 1e-6, 1e-6, s); keys = 'pnw'; add = {k: [] for k in keys}; mid = {}; T = []; n0 = len(s)
    def m(a, b):
        k = (min(a, b), max(a, b))
        if k not in mid:
            t = s[a] / (s[a] - s[b]); mid[k] = n0 + len(mid)
            for c in keys: add[c].append(q[c][a] * (1 - t) + q[c][b] * t)
        return mid[k]
    for a, b, c in q['t']:
        S = [s[a] > 0, s[b] > 0, s[c] > 0]
        if all(S) or not any(S): T.append((a, b, c)); continue
        while S.count(S[0]) != 1: a, b, c = b, c, a; S = S[1:] + S[:1]       # a stands alone on its side
        d, e = m(a, b), m(a, c); T += [(a, d, e), (d, b, c), (d, c, e)]
    r = {k: np.concatenate([q[k], np.array(add[k])]) for k in keys}; r['n'] /= np.linalg.norm(r['n'], axis=1)[:, None]
    return dict(r, uv=np.zeros((len(r['p']), 2)), t=np.array(T))
def tone(q, k): q = dict(q); q['tone'] = np.full(len(q['p']), k); return q

LEG_Y = [.735, .69, .64, .60, .57, .545, .522, .50, .478, .455, .43, .40, .365, .33, .285, .24, .19, .15, .11, .085, .06]
SOCK_Y = [.3188, .3165, .305, .28, .245, .21, .175, .14, .11, .08, .055]
def body(L):
    """L: triangles for each part"""
    o = {}; plain = []                                                # plain: one-colour pieces in one draw. tone 0 skin, 1 legs, 2 hair, 3 trim
    arm = part('arm', L['arm'], w_arm)
    plain += [tone(arm, 0), tone(mirror(arm), 0)]
    leg = rings(f_leg, [leg_axis(y) for y in LEG_Y[::L['ring']]], L['leg'], w_leg)
    plain += [tone(leg, 1), tone(mirror(leg), 1)]
    head = part('head', L['head'], w_head)
    plain.append(tone(head, 0))
    plain.append(tone(part('collar', L['collar'], rigid('chest')), 3))
    o['plain'] = plain
    o['hairB'] = [tone(part('hairB', L['hair'], rigid('head')), 2)]
    o['hair'] = [tone(part('hair', L['hair'], rigid('head')), 2)]
    o['band'] = [seam(part('band', L['band'], rigid('head'), uv_band))]
    sh = part('shirt', L['shirt'], w_shirt)
    armhole = lambda P: smin(np.abs(P[:, 0]) + .207 * (P[:, 1] - 1.285) - .172, (P[:, 1] - 1.255) * .8 + 3 * np.maximum(0, np.abs(P[:, 0]) - .200), .02)
    sh = cut(sh, armhole); c = sh['p'][sh['t']].mean(1); sd = np.where(armhole(c) > 0, np.sign(c[:, 0]), 0).astype(int)
    P3 = split(sh, sd)
    for k, name, uv in ((0, 'shirt', uv_torso), (1, 'sleeveL', uv_sleeve(1)), (-1, 'sleeveR', uv_sleeve(-1))): P3[k]['uv'] = uv(P3[k]['p']); o[name] = [seam(P3[k])]
    st = cut(part('shorts', L['shorts'], w_shorts), lambda P: P[:, 0])
    c = st['p'][st['t']].mean(1)[:, 0]; H = split(st, np.where(c >= 0, 1, -1))
    for h in H.values(): h['uv'] = uv_shorts(h['p'] + 1e-9)
    o['shorts'] = [seam(h) for h in H.values()]
    so = rings(f_sock, [leg_axis(y) for y in SOCK_Y[::L['ring']]], L['leg'], w_leg, uv_sock)
    o['socks'] = [seam(so), seam(mirror(so))]
    return o
HIGH = dict(arm=2800, leg=24, ring=1, head=2000, collar=300, hair=3000, band=420, shirt=2300, shorts=1200)
LOW = dict(arm=800, leg=12, ring=2, head=600, collar=96, hair=800, band=150, shirt=760, shorts=400)

def line_width(P):                                                    # the outline thins out where skin folds (elbow, neck), or bits of it would show in the crease
    q = P * V(1, 1, 1); q[:, 0] = np.abs(q[:, 0]); s = (q - SH) @ AD; off = np.linalg.norm(q - SH - s[:, None] * AD, axis=1)
    elbow = np.where(off < .08, sm(.03, .065, np.abs(s - .29)), 1); r = np.hypot(P[:, 0], P[:, 2])
    neck = np.where((P[:, 1] > 1.43) & (P[:, 1] < 1.62) & (r < .075), sm(.045, .075, np.abs(P[:, 1] - 1.50)), 1); return np.minimum(elbow, neck)

def pack(levels, path):
    """8-byte head ('TTP1', length), json, then arrays: position u16x3+pad, normal i8x4, bone u8x4, weight u8x4, uv i16x2, tone u8x4 (colour, outline width), index u16"""
    blob = bytearray(); info = dict(bones=[b[0] for b in BONES], parent=[BI[b[1]] if b[1] else -1 for b in BONES], rest=[[round(float(x), 5) for x in b[2]] for b in BONES], headK=HK, range=[-1., 2.], lod=[])
    dirs = {}                                                         # bind directions of the bones that are aimed
    for s, k in (('L', 1), ('R', -1)):
        m = V(k, 1, 1)
        dirs.update({'uarm' + s: AD * m, 'farm' + s: AD * m, 'thigh' + s: unit(KN - HIP) * m, 'shin' + s: unit(AN - KN) * m, 'neck': unit(HEAD - V(0, 1.47, -.004))})
        for n in FING:
            p = finger_pts(n)[0]
            for i in range(3): dirs[f'{n}{i}{s}'] = unit(p[i + 1] - p[i]) * m
        for i in range(3): dirs[f'th{i}{s}'] = TH_D[i] * m
    info['dir'] = {k: [round(float(x), 5) for x in v] for k, v in dirs.items()}
    def put(a):
        while len(blob) % 4: blob.append(0)
        o = len(blob); blob.extend(a.tobytes()); return o
    for o in levels:
        P, N, J, Wt, U, To, parts, base = [], [], [], [], [], [], {}, 0
        for name, qs in o.items():
            I = []
            for q in qs:
                w = q['w'] / q['w'].sum(1, keepdims=True); j = np.argsort(-w, 1)[:, :4]; w = np.take_along_axis(w, j, 1); w /= w.sum(1, keepdims=True)
                wi = np.floor(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1)
                P.append(q['p']); N.append(q['n']); J.append(j); Wt.append(wi); U.append(q['uv']); To.append(q.get('tone', np.zeros(len(q['p'])))); I.append(q['t'] + base); base += len(q['p'])
            parts[name] = [0, 0, np.concatenate(I).astype(np.uint16).ravel()]
        assert base < 65536; P, N, J, Wt, U, To = map(np.concatenate, (P, N, J, Wt, U, To)); z = np.zeros((base, 1))
        L = dict(n=base, p=put(np.concatenate([np.round((P + 1) / 3 * 65535), z], 1).astype(np.uint16)), nm=put(np.concatenate([np.round(N * 127), z], 1).astype(np.int8)), j=put(J.astype(np.uint8)), w=put(Wt.astype(np.uint8)),
                 uv=put(np.round(U * 16384).clip(-32767, 32767).astype(np.int16)), tone=put(np.concatenate([To[:, None], np.round(255 * np.where(To[:, None] == 0, line_width(P)[:, None], 1)), z, z], 1).astype(np.uint8)), parts={k: [put(v[2]), len(v[2])] for k, v in parts.items()})
        info['lod'].append(L); print({k: v[1] // 3 for k, v in L['parts'].items()}, 'triangles', sum(v[1] // 3 for k, v in L['parts'].items() if k != 'hair'), 'points', base)
    h = json.dumps(info, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    path.parent.mkdir(exist_ok=True); path.write_bytes(b'TTP1' + struct.pack('<I', len(h)) + h + bytes(blob)); print(path, path.stat().st_size // 1024, 'KB')

def blend(o, out):
    """the same body as a rigged Blender file"""
    ar = bpy.data.armatures.new('rig'); ro = bpy.data.objects.new('rig', ar); col = bpy.context.scene.collection.objects; col.link(ro); bpy.context.view_layer.objects.active = ro; bpy.ops.object.mode_set(mode='EDIT')
    z = lambda p: (p[0], -p[2], p[1])
    for n, par, p in BONES:
        b = ar.edit_bones.new(n); kid = next((q for m, pp, q in BONES if pp == n and np.linalg.norm(q - p) > .004), p + V(0, .02, 0)); b.head, b.tail = z(p), z(kid)
        if par: b.parent = ar.edit_bones[par]
    bpy.ops.object.mode_set(mode='OBJECT'); col_ = dict(plain=(.68, .40, .24, 1), hairB=(.03, .02, .015, 1), band=(.75, .02, .02, 1), shorts=(.02, .02, .02, 1), socks=(.9, .9, .9, 1))
    for name, qs in o.items():
        if name == 'hair': continue
        for i, q in enumerate(qs):
            me = bpy.data.meshes.new(name); me.from_pydata([z(p) for p in q['p']], [], q['t'].tolist()); me.shade_smooth(); ob = bpy.data.objects.new(f'{name}.{i}', me); col.link(ob); ob.parent = ro
            u = me.uv_layers.new(); u.data.foreach_set('uv', q['uv'][q['t'].ravel()].ravel())
            c = (.75, .02, .02, 1) if q.get('tone', [0])[0] == 3 else col_.get(name, (.75, .02, .02, 1)); mt = bpy.data.materials.new(name); mt.diffuse_color = c; me.materials.append(mt)
            for b, j in BI.items():
                k = np.nonzero(q['w'][:, j] > .003)[0]
                if len(k):
                    g = ob.vertex_groups.new(name=b)
                    for v in k: g.add([int(v)], float(q['w'][v, j]), 'REPLACE')
            ob.modifiers.new('rig', 'ARMATURE').object = ro
    bpy.ops.wm.save_as_mainfile(filepath=str(pathlib.Path(out).resolve() / 'player.blend'))

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with multiprocessing.get_context('fork').Pool(4) as pool: CACHE.update((n, (v, t)) for n, v, t in pool.imap_unordered(solid, sorted(SOLIDS, key=lambda n: n not in ('arm', 'hair', 'hairB', 'head')), 1))
    hi = body(HIGH); lo = body(LOW)
    pack([hi, lo], ROOT / 'public/models/player-m.bin')
    if len(sys.argv) > 1: blend(hi, sys.argv[1])
