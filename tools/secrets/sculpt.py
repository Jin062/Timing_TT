#!/usr/bin/env python3
"""Sculpts the black dragon's head, jaw and paw as solids and writes them as triangles for render.mjs.
   pip install numpy scikit-image;  python3 tools/secrets/sculpt.py <out folder>      x forward, y up, z to its side; the head is about 2 long"""
import sys, numpy as np
from skimage.measure import marching_cubes
out = sys.argv[1]; V = lambda *a: np.array(a, np.float32)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def cone(P, a, b, ra, rb, sq=(1, 1, 1)):
    q = [(P[i] - a[i]) * sq[i] for i in range(3)]; d = [(b[i] - a[i]) * sq[i] for i in range(3)]; L = sum(x * x for x in d); t = np.clip(sum(q[i] * d[i] for i in range(3)) / L, 0, 1)
    return np.sqrt(sum((q[i] - t * d[i]) ** 2 for i in range(3))) - (ra + (rb - ra) * t)
def ell(P, c, r): q = [(P[i] - c[i]) / r[i] for i in range(3)]; k = np.sqrt(sum(x * x for x in q)); k2 = np.sqrt(sum((q[i] / r[i]) ** 2 for i in range(3))) + 1e-6; return k * (k - 1) / k2
def chain(P, pts, rs, k=.03, sq=(1, 1, 1)):
    d = None
    for i in range(len(pts) - 1): e = cone(P, pts[i], pts[i + 1], rs[i], rs[i + 1], sq); d = e if d is None else np.minimum(d, e)
    return d
def grid(lo, hi, h):
    ax = [np.arange(lo[i], hi[i], h, np.float32) for i in range(3)]; return np.meshgrid(*ax, indexing='ij', sparse=True)
def save(name, F, lo, h):
    v, f, n, _ = marching_cubes(F, 0, spacing=(h, h, h), gradient_direction='ascent'); v += np.array(lo, np.float32)
    np.concatenate([[len(v), len(f)]]).astype(np.uint32).tofile(f'{out}/{name}.hdr'); v.astype(np.float32).tofile(f'{out}/{name}.pos'); n.astype(np.float32).tofile(f'{out}/{name}.nrm'); f[:, ::-1].astype(np.uint32).tofile(f'{out}/{name}.idx'); print(name, len(v), len(f))

h = .0125; lo = (-1.35, -.95, -.75); X, Y, Z = grid(lo, (1.75, .95, .76), h); P = (X, Y, np.abs(Z))
d = ell(P, (-.18, .12, 0), (.52, .36, .38))
d = smin(d, cone(P, (.10, .06, 0), (1.12, .03, 0), .33, .185, (1, 1.12, .98)), .16)
d = smin(d, ell(P, (1.24, .09, 0), (.21, .165, .215)), .10)                                         # nose
d = smin(d, chain(P, [(.42, .335, 0), (.80, .27, 0), (1.14, .245, 0)], [.045, .06, .05]), .08)     # bridge
d = smin(d, ell(P, (1.30, .165, .135), (.13, .095, .085)), .05)                                    # nostril wings
d = smax(d, -ell(P, (1.42, .155, .165), (.075, .042, .055)), .03)
d = smin(d, chain(P, [(.68, .10, .235), (.42, .33, .295), (.12, .43, .315), (-.25, .60, .40), (-.50, .82, .50)], [.045, .105, .115, .075, .018]), .06)   # brow, swept back to a point
d = smin(d, ell(P, (.02, -.10, .31), (.30, .20, .13)), .10)                                        # cheek
d = smin(d, chain(P, [(-.15, -.05, .37), (-.45, -.02, .52), (-.72, .10, .62)], [.10, .065, .012]), .06)   # cheek spine
d = smin(d, chain(P, [(-.10, -.24, .33), (-.36, -.30, .46), (-.60, -.28, .54)], [.085, .05, .010]), .06)
d = smax(d, -ell(P, (.40, .165, .355), (.155, .088, .105)), .035)                                  # eye socket
d = smin(d, chain(P, [(.55, .045, .285), (.35, .035, .345), (.16, .09, .345)], [.022, .035, .022]), .035)  # lower lid
w = np.exp(-((X - .86) / .24) ** 2) * np.clip((Y + .02) / .1, 0, 1); d = d - .014 * np.sin((X * 1. + P[2] * .75) * 44) * w   # snarl folds
d = smax(d, -cone(P, (.02, -.36, 0), (1.34, -.255, 0), .185, .155, (1, 1.0, .72)), .05)            # roof of the mouth
d = smin(d, chain(P, [(.10, -.15, .335), (.45, -.135, .285), (.80, -.10, .225), (1.08, -.135, .20), (1.30, -.075, .145), (1.40, -.03, .03)], [.05, .052, .050, .055, .052, .045]), .045)   # lip
d = smin(d, cone(P, (-.30, .02, 0), (-1.5, -.10, 0), .33, .40), .12)                                # neck
save('head', d, lo, h)
# lower jaw, hinge at the origin of its own space; render.mjs opens it
lo = (-.35, -.42, -.5); X, Y, Z = grid(lo, (1.5, .3, .51), h); P = (X, Y, np.abs(Z))
j = chain(P, [(-.10, .02, .27), (.25, -.06, .245), (.70, -.085, .175), (1.02, -.05, .11), (1.13, -.02, 0)], [.12, .095, .07, .062, .07])
j = smin(j, ell(P, (.50, -.13, 0), (.60, .055, .20)), .06); j = smin(j, ell(P, (1.02, -.10, 0), (.16, .075, .11)), .06)
for i, x in enumerate((.02, .30, .55)): j = smin(j, chain(P, [(x, -.10, .24 - .05 * i), (x - .22, -.20, .30 - .05 * i), (x - .40, -.23, .33 - .05 * i)], [.06, .035, .008]), .04)   # spines under the jaw
save('jaw', j, lo, h)
lo = (-.75, -.75, -.6); X, Y, Z = grid(lo, (1.2, .95, .61), .0125); P = (X, Y, Z)                    # a fore leg with four toes; it grows from (0,.7,0)
g = chain(P, [(-.05, .75, 0), (-.34, .22, .05), (.10, -.22, .02), (.30, -.34, 0)], [.25, .165, .115, .125])
g = smin(g, ell(P, (-.36, .20, .05), (.16, .15, .13)), .08); g = smin(g, chain(P, [(-.40, .22, .05), (-.62, .34, .06)], [.07, .01]), .05)
for a, b, c in (((.36, -.32, -.10), (.62, -.24, -.24), (.80, -.40, -.30)), ((.40, -.32, 0), (.72, -.21, -.04), (.94, -.38, -.05)), ((.36, -.33, .10), (.64, -.25, .19), (.84, -.42, .24)), ((.22, -.38, -.04), (.04, -.52, -.12), (.02, -.68, -.16))):
    g = smin(g, chain(P, [a, b, c], [.085, .072, .055]), .045); g = smin(g, ell(P, b, (.075, .07, .07)), .03)
save('paw', g, lo, .0125)
# ---- the thunder wolf, whole, in full leap to the right; its own scale, body about 4 long
h = .02; lo = (-2.9, -2.1, -.9); X, Y, Z = grid(lo, (3.3, 2.0, .92), h); A = np.abs(Z); S = (X, Y, A); P = (X, Y, Z)
w = ell(P, (.55, .12, 0), (.95, .62, .50)); w = smin(w, ell(P, (-.75, .10, 0), (.85, .44, .38)), .22); w = smin(w, ell(S, (-1.30, .10, .18), (.48, .46, .26)), .14)   # chest, belly, haunch
w = smin(w, ell(S, (.95, -.02, .28), (.42, .52, .22)), .12)                                        # shoulder
w = smin(w, chain(P, [(1.0, .35, 0), (1.55, .75, 0), (1.95, .92, 0)], [.50, .38, .30]), .16)         # neck
w = smin(w, ell(P, (2.05, .98, 0), (.36, .30, .29)), .08)                                          # skull
w = smin(w, chain(P, [(2.25, .95, 0), (2.62, .84, 0), (2.90, .80, 0)], [.185, .135, .105]), .09)     # muzzle
w = smin(w, ell(P, (2.98, .855, 0), (.075, .06, .075)), .02)                                       # nose
w = smin(w, chain(S, [(2.42, 1.02, .10), (2.18, 1.15, .17), (1.95, 1.20, .24)], [.035, .055, .03]), .04)   # brow
w = smax(w, -ell(S, (2.28, 1.02, .215), (.095, .045, .07)), .02)                                   # eye socket
w = smin(w, ell(S, (2.0, .82, .22), (.22, .17, .10)), .07)                                         # cheek
for s, q in ((1, 0), (-1, .10)):                                                                    # ears, laid back
    w = smin(w, chain(P, [(1.92, 1.16, .17 * s), (1.72, 1.42, .22 * s), (1.50, 1.62, .24 * s)], [.13, .085, .008], sq=(1, 1, 1.6)), .04)
w = smax(w, -cone(P, (2.30, .70, 0), (3.0, .66, 0), .085, .075, (1, 1.1, .75)), .03)                 # mouth, open
w = smin(w, chain(S, [(2.02, .72, .13), (2.36, .52, .09), (2.70, .47, .03)], [.10, .062, .050]), .05)     # lower jaw
def leg(a, r, toe):
    global w
    w = smin(w, chain(P, a, r, sq=(1, 1, 1)), .09); e = a[-1]
    for k in (-.10, -.033, .033, .10): w = smin(w, chain(P, [e, (e[0] + toe[0], e[1] + toe[1] + .02, e[2] + k), (e[0] + toe[0] * 1.7, e[1] + toe[1] * 1.7 - .03, e[2] + k * 1.25)], [.085, .068, .048]), .03)
leg([(1.05, -.15, .30), (1.35, -.62, .32), (1.98, -.62, .30), (2.28, -.78, .30)], [.27, .155, .095, .09], (.13, -.05))
leg([(.95, -.15, -.30), (1.02, -.75, -.32), (1.55, -1.02, -.30), (1.82, -1.25, -.30)], [.25, .15, .09, .085], (.12, -.07))
leg([(-1.35, 0, .26), (-1.25, -.62, .30), (-1.95, -.88, .28), (-2.30, -1.30, .27)], [.34, .18, .10, .085], (-.02, -.13))
leg([(-1.30, 0, -.26), (-1.60, -.55, -.30), (-2.25, -.62, -.28), (-2.62, -.98, -.27)], [.32, .17, .095, .08], (-.03, -.12))
save('wolf', w, lo, h)
# ---- the phoenix: body with neck and head, wings and feathers are added in the scene; flies to the right
h = .015; lo = (-1.5, -.85, -.6); X, Y, Z = grid(lo, (2.75, 1.9, .61), h); S = (X, Y, np.abs(Z)); P = (X, Y, Z)
b = ell(P, (0, 0, 0), (.95, .46, .42)); b = smin(b, ell(P, (.45, .02, 0), (.55, .48, .43)), .15); b = smin(b, cone(P, (-.6, -.02, 0), (-1.35, -.16, 0), .30, .10), .16)
b = smin(b, chain(P, [(.62, .16, 0), (1.10, .52, 0), (1.30, .98, 0), (1.62, 1.28, 0)], [.36, .22, .165, .16]), .12)
b = smin(b, ell(P, (1.76, 1.34, 0), (.27, .215, .19)), .06)
b = smin(b, chain(P, [(1.93, 1.36, 0), (2.18, 1.31, 0), (2.36, 1.17, 0), (2.38, 1.06, 0)], [.115, .080, .042, .006]), .035)      # hooked beak
b = smin(b, chain(P, [(1.90, 1.24, 0), (2.10, 1.16, 0), (2.20, 1.10, 0)], [.062, .040, .008]), .02)
b = smax(b, -chain(P, [(1.98, 1.245, 0), (2.24, 1.185, 0), (2.36, 1.08, 0)], [.012, .016, .02], sq=(1, 1, .3)), .008)
b = smin(b, chain(S, [(2.02, 1.42, .09), (1.82, 1.46, .16), (1.60, 1.44, .19)], [.02, .035, .012]), .03)
b = smax(b, -ell(S, (1.86, 1.375, .185), (.062, .042, .05)), .012)
save('bird', b, lo, h)
# ---- the broken helmet: a smooth visor mask, looks to the right
h = .0125; lo = (-1.25, -1.45, -1.0); X, Y, Z = grid(lo, (1.35, 1.35, 1.01), h); S = (X, Y, np.abs(Z)); P = (X, Y, Z)
m = ell(P, (0, .15, 0), (1.0, 1.02, .80)); m = smin(m, ell(P, (.30, -.55, 0), (.62, .55, .56)), .20)
m = smin(m, chain(P, [(.72, -.62, 0), (.88, -.92, 0)], [.24, .12]), .12); m = smax(m, Y * -1 - 1.12 + .25 * X, .05)       # chin
m = smin(m, cone(S, (.05, .02, .74), (.05, .02, .90), .27, .22), .03); m = smax(m, -cone(S, (.05, .02, .93), (.05, .02, 1.1), .14, .14), .02)      # ear discs
m = smin(m, chain(S, [(-.05, .30, .80), (-.55, .85, .86), (-1.05, 1.22, .84)], [.085, .06, .006]), .04)                    # swept fins
m = smin(m, chain(P, [(1.0, .42, 0), (.72, .95, 0), (.05, 1.24, 0), (-.72, 1.05, 0), (-1.02, .55, 0)], [.03, .055, .06, .05, .02]), .04)    # crest
v = smax(np.abs(Y - .13 + .30 * (S[2] - .2)) - (.135 - .10 * S[2]), .16 - X, .03); m = smax(m, -smax(v, -ell(P, (0, .15, 0), (.90, .92, .70)), .02), .018)     # the slit of the visor
for y in (-.60, -.72, -.84): m = smax(m, -cone(S, (.80 + y * .05, y, .16), (.55, y + .06, .52), .020, .020), .01)          # breathing slots
m = smax(m, -(np.abs(cone(S, (.62, -.30, .62), (-.10, -.60, .72), .001, .001)) - .014), .01)                               # panel line
save('helm', m, lo, h)
