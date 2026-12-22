"""Draws the jerseys. Left half of each picture is the front, right half the back."""
import math, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
FONT = lambda s: ImageFont.truetype(f'{ROOT}/art/fonts/Pretendard-Black.otf', s)
W, H = 2048, 1024


def kit(path, base, dark, hot, light, name, num):
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    u = (X % (W // 2)) / (W // 2) - .5
    v = Y / H
    base, dark, hot, light = [np.array(c, np.float32) for c in (base, dark, hot, light)]
    img = base + (dark - base) * np.clip((v - .15) * 1.1, 0, 1)[..., None]
    # shards rising from the hem, denser towards the bottom
    rng = np.random.default_rng(4)
    for i in range(26):
        x0, w, h0, s = rng.uniform(-.6, .6), rng.uniform(.012, .06), rng.uniform(.25, .85), rng.uniform(.35, .6)
        d = u - x0 - (1 - v) * s * .55
        m = (np.abs(d) < w * np.clip((v - (1 - h0)) / h0, 0, 1)).astype(np.float32)
        c = hot if i % 3 == 0 else light * .25 + base * .75 if i % 3 == 1 else dark
        img += (c - img) * (m * rng.uniform(.35, .95))[..., None]
    side = np.clip((np.abs(u) - .33) / .004, 0, 1) * (v > .30)
    img += (dark * .7 - img) * (side * .85)[..., None]
    pipe = (np.abs(np.abs(u) - .33) < .004) * (v > .30)
    img += (hot - img) * pipe[..., None]
    im = Image.fromarray(np.clip(img * 255, 0, 255).astype(np.uint8)).resize((W, H))
    d = ImageDraw.Draw(im)
    L = tuple(int(c * 255) for c in light)
    d.text((W * .25, H * .40), 'TIMING', font=FONT(58), fill=L, anchor='mm')
    d.text((W * .335, H * .27), num, font=FONT(64), fill=L, anchor='mm')
    d.polygon([(W * .163, H * .245), (W * .188, H * .245), (W * .178, H * .29), (W * .153, H * .29)], fill=tuple(int(c * 255) for c in hot))
    # number panel, as worn at tournaments
    d.text((W * .75, H * .235), name, font=FONT(66), fill=L, anchor='mm')
    d.text((W * .75, H * .47), num, font=FONT(270), fill=L, anchor='mm')
    im.resize((1024, 512), Image.LANCZOS).save(path)


kit(f'{ROOT}/art/kits/blue.png', (.03, .20, .62), (.01, .05, .22), (.05, .78, .95), (.96, .98, 1), 'JUN', '7')
kit(f'{ROOT}/art/kits/coral.png', (.86, .10, .12), (.36, .02, .07), (1., .62, .18), (1, .98, .95), 'KAI', '11')
