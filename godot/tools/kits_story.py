"""The story opponents' shirts, with the colours and patterns of the web game's KITS table. Left half front, right half back."""
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
W, H = 1024, 1024            # one side, drawn large and scaled down
F = lambda s: ImageFont.truetype(f'{ROOT}/art/fonts/Pretendard-Black.otf', s)
KITS = {
    'c-tee-gray': dict(k='tee', base='#8d939c', trim='#7a808a'),
    'c-floral': dict(k='floral', base='#c9b6e4', trim='#b29ad6', pc=['#f28fb0', '#ffffff', '#f7c35c']),
    'c-shirt': dict(k='shirt', base='#f6f8fb', trim='#e9edf3', tie='#1d3466'),
    'c-tee-black': dict(k='tee', base='#1c1d22', trim='#2a2b31', txt='SPIN', tc='#f2c94c'),
    'c-polo-teal': dict(k='polo', base='#1d8f8a', trim='#ffffff', logo='TTC'),
    'c-polo-wine': dict(k='polo', base='#7a1f33', trim='#e8d9b0', logo='♦'),
    'c-polo-green': dict(k='polo', base='#2f5d3a', trim='#f1f1ea'),
    'c-track-old': dict(k='track', base='#efe9da', trim='#7b4a2a', num='#7b4a2a'),
    'club-orange': dict(k='sides', base='#f2b705', trim='#1d2a44', pc='#1d2a44', num='#1d2a44', back='CLUB'),
    'club-purple': dict(k='lines', base='#7b47c9', trim='#f2d14c', pc='#6c3cb8', num='#ffffff', back='SPIN CLUB'),
    'c-track-coach': dict(k='track', base='#1b2a4e', trim='#ffffff', logo='COACH', back='COACH'),
    'school-red': dict(k='yoke', base='#16a37a', trim='#ffffff', pc='#ffffff', num='#ffffff', back='SCHOOL'),
    'pattern-bg': dict(k='mono', base='#1f63c6', trim='#17a35a', pc='#2f78dd', num='#ffffff'),
    'cobalt': dict(k='sides', base='#2f7fe0', trim='#14234d', pc='#14234d', num='#ffffff'),
    'corp-navy': dict(k='sash', base='#13305e', trim='#3fc1ff', pc='#1d4a8c', num='#ffffff', back='WORKS'),
    'univ-crimson': dict(k='yoke', base='#0f5f4a', trim='#e8c35a', pc='#e8c35a', num='#e8c35a', back='UNIV'),
    'river': dict(k='river', base='#6d4bc4', trim='#2a1b5c', pc='#8f73e0', num='#ffffff', back='LEAGUE'),
    'navy-lines': dict(k='lines', base='#16224a', trim='#e23a33', pc='#2c3d78', num='#ffffff', back='LEAGUE'),
}


def side(q, back, no):
    import math, random
    im = Image.new('RGB', (W, H), q['base']); d = ImageDraw.Draw(im); k = q['k']; pc = q.get('pc', q['trim']); rnd = random.Random(3)
    if k == 'floral':
        for _ in range(130):
            x, y, r = rnd.randrange(W), rnd.randrange(H), rnd.randrange(14, 26); c = rnd.choice(pc)
            for a in range(5):
                u, v = x + r * math.cos(a * 1.257), y + r * math.sin(a * 1.257); d.ellipse([u - r * .7, v - r * .7, u + r * .7, v + r * .7], fill=c)
            d.ellipse([x - r * .4, y - r * .4, x + r * .4, y + r * .4], fill='#8a5fb0')
    if k == 'lines':
        for i in range(-W, W * 2, 44): d.line([(i, 0), (i + 360, H)], fill=pc, width=9)
    if k == 'mono':
        for y in range(0, H, 72):
            for x in range(-36 * ((y // 72) % 2), W, 72): d.polygon([(x + 36, y + 8), (x + 62, y + 36), (x + 36, y + 64), (x + 10, y + 36)], outline=pc, width=8)
    if k == 'river':
        for j in range(9):
            p = [(x, 200 + j * 90 + 46 * math.sin(x / 120 + j * .7)) for x in range(-10, W + 20, 12)]; d.line(p, fill=pc, width=26 - 2 * j, joint='curve')
    if k == 'sash': d.polygon([(0, 330), (0, 560), (W, 900), (W, 670)], fill=pc); d.line([(0, 330), (W, 670)], fill=q['trim'], width=10)
    if k == 'yoke': d.polygon([(0, 0), (W, 0), (W, 300), (W / 2, 390), (0, 300)], fill=pc)
    if k in ('sides', 'track'):
        c = pc if k == 'sides' else q['trim']
        for x in (0, W): d.polygon([(x, 260), (x + (190 if x == 0 else -190), 420), (x + (170 if x == 0 else -170), H), (x, H)], fill=c)
    if not back and k in ('polo', 'shirt', 'track'):
        d.rectangle([W / 2 - 26, 0, W / 2 + 26, H if k != 'polo' else 380], fill=q['trim'])
        for y in range(190, 380 if k == 'polo' else H, 90): d.ellipse([W / 2 - 8, y - 8, W / 2 + 8, y + 8], fill='#c9ced8' if k != 'track' else q['base'])
        if q.get('tie'): d.polygon([(W / 2 - 24, 130), (W / 2 + 24, 130), (W / 2 + 46, 700), (W / 2, 760), (W / 2 - 46, 700)], fill=q['tie'])
    ink = q.get('num', '#ffffff' if sum(bytes.fromhex(q['base'][1:])) < 420 else '#333333')
    if k in ('sides', 'lines', 'mono', 'river', 'sash', 'yoke'):
        under = q['base'] if k == 'yoke' and pc.lower() == ink.lower() else None
        if back:
            d.text((W / 2, 250), q.get('back', 'TIMING'), font=F(100), fill=under or ink, anchor='mm'); d.text((W / 2, 570), str(no), font=F(380), fill=ink, anchor='mm')
        else:
            d.text((W * .68, 300), str(no), font=F(120), fill=under or ink, anchor='mm'); d.text((W / 2, 520), 'TIMING', font=F(96), fill=ink, anchor='mm')
    elif back and q.get('back'): d.text((W / 2, 300), q['back'], font=F(150), fill=q['trim'], anchor='mm')
    if not back:
        if q.get('txt'): d.text((W / 2, 470), q['txt'], font=F(210), fill=q['tc'], anchor='mm')
        if q.get('logo') == '♦': d.polygon([(W * .69, 270), (W * .72, 320), (W * .69, 370), (W * .66, 320)], fill=q['trim'])
        elif q.get('logo'): d.text((W * .69, 330), q['logo'], font=F(74), fill=q['trim'], anchor='mm')
    return im


for i, (n, q) in enumerate(KITS.items()):
    im = Image.new('RGB', (W * 2, H)); im.paste(side(q, False, i + 3), (0, 0)); im.paste(side(q, True, i + 3), (W, 0))
    im.resize((1024, 512), Image.LANCZOS).save(f'{ROOT}/art/kits/{n}.png')
