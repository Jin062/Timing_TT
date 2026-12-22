#!/usr/bin/env python3
"""Season pass uniforms: colourways of the game's own printed kits (public/kits), made by turning the hue.
usage: python3 tools/season_kits.py     (needs Pillow; the result is committed, so this only runs for a new season)
"""
import pathlib
from PIL import Image
K = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'kits'
# new id: (source kit, hue turn in degrees, saturation factor). Keep in step with SS_THEMES in src/mods/20-season.js
KITS = {'ss1a': ('valkyrie', 210, 1.15), 'ss1b': ('phoenix', 205, 1.0),
        'ss2a': ('ember', 300, .85), 'ss2b': ('u-cyber', 150, .95),
        'ss3a': ('dragon', 135, 1.2), 'ss3b': ('solar', 150, 1.1),
        'ss4a': ('aurora', 235, .95), 'ss4b': ('u-inferno', 325, 1.05)}
for new, (src, deg, sat) in KITS.items():
    for part in ('front', 'back', 'shorts'):
        im = Image.open(K / f'{src}_{part}.webp')
        alpha = im.getchannel('A') if im.mode == 'RGBA' else None
        h, s, v = im.convert('RGB').convert('HSV').split()
        h = h.point(lambda x: (x + round(deg * 256 / 360)) % 256)
        s = s.point(lambda x: min(255, round(x * sat)))
        out = Image.merge('HSV', (h, s, v)).convert('RGB')
        if alpha: out.putalpha(alpha)
        out.save(K / f'{new}_{part}.webp', quality=84, method=6)
