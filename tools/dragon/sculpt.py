#!/usr/bin/env python3
"""Sculpts the black dragon's head, jaw and paw as solids and writes them as triangles for render.mjs.
   pip install numpy scikit-image;  python3 tools/dragon/sculpt.py <out folder>      x forward, y up, z to its side; the head is about 2 long"""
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
