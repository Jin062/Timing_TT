"""The player's jerseys. The printed ones reuse the web game's own front artwork (src/assets/images/kit_*.jpg); the back
is made from the same cloth with the name and number on it. Colours come from the web game's KITS table."""
import glob, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ART = os.path.join(ROOT, '../src/assets/images')
F = lambda s: ImageFont.truetype(f'{ROOT}/art/fonts/Pretendard-Black.otf', s)
N = 1024
# id, artwork, names, base, trim, ink, shorts, band
KITS = [
    ('red', None, '프로 챔피언', 'Pro Champion', '#d4202c', '#121317', '#ffffff', '#14151b', '#d4202c'),
    ('navy', None, '내셔널 블루', 'National Blue', '#0b2d82', '#e6233b', '#ffffff', '#0b1a3a', '#e6233b'),
    ('glacier', 'glacier', '아틱 프리즘', 'Arctic Prism', '#ebf2f8', '#4da6e0', '#133d73', '#133d73', '#4da6e0'),
    ('venom', 'venom', '볼트 바이퍼', 'Volt Viper', '#141817', '#9ee624', '#e6f7c4', '#121615', '#9ee624'),
    ('storm', 'thunder', '코발트 볼트', 'Cobalt Volt', '#0c1d40', '#68c6ff', '#eaf4ff', '#0a1836', '#68c6ff'),
    ('tiger', 'tiger', '화이트 에이펙스', 'White Apex', '#f3f5f8', '#5ca8e0', '#15171c', '#15171c', '#5ca8e0'),
    ('racing', 'u_racing', '모터스포츠 화이트', 'Motorsport White', '#f3f4f6', '#d41f2b', '#16181c', '#16181c', '#d41f2b'),
    ('kraken', 'kraken', '어비설 틸', 'Abyssal Teal', '#092b36', '#1db2c9', '#e1f5f8', '#07222b', '#1db2c9'),
    ('prism', 'prism', '프리즘 샤드', 'Prism Shard', '#1b174a', '#d6b05c', '#efeaf8', '#17143f', '#d6b05c'),
    ('phoenix', 'phoenix', '크림슨 윙', 'Crimson Wing', '#4e0c16', '#e09a32', '#f9e6c8', '#3a0a11', '#e09a32'),
    ('cyber', 'u_cyber_v2', '사이버 펄스', 'Cyber Pulse', '#0d1524', '#1cc9eb', '#e0f7fc', '#0c1322', '#1cc9eb'),
    ('frost', 'u_frost', '노르딕 미스트', 'Nordic Mist', '#d7e5f2', '#5ca6de', '#183459', '#183459', '#5ca6de'),
    ('valkyrie', 'valkyrie', '로즈 누아르', 'Rose Noir', '#461824', '#d8a49c', '#f6e6e8', '#34121b', '#d8a49c'),
    ('solstice', 'u_solar', '솔스티스 골드', 'Solstice Gold', '#cf9734', '#241a18', '#241a18', '#241a18', '#cf9734'),
    ('magma', 'u_inferno', '마그마 카본', 'Magma Carbon', '#181617', '#e85c1a', '#fbe3cc', '#141213', '#e85c1a'),
    ('cosmic', 'cosmic', '딥 호라이즌', 'Deep Horizon', '#101226', '#7c74b8', '#e4e6f2', '#0e1022', '#7c74b8'),
    ('ronin', 'samurai', '쿠로 슬래시', 'Kuro Slash', '#15161b', '#c82034', '#f0f2f6', '#121318', '#c82034'),
    ('galaxy', 'u_galaxy', '셀레스철', 'Celestial Obsidian', '#0f152e', '#9a8ed4', '#f0f2fa', '#0c1226', '#9a8ed4'),
    ('emperor', 'emperor', '크라운 아이보리', 'Crown Ivory', '#f2efe8', '#c29940', '#1b1d22', '#191b20', '#c29940'),
    ('dragon', 'dragon', '옵시디언 골드', 'Obsidian Gold', '#131417', '#cfa34a', '#f2e4c4', '#111215', '#cfa34a'),
]
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def art(name):
    f = sorted(q for q in glob.glob(f'{ART}/kit_{name}_*.jpg') if q[len(f'{ART}/kit_{name}_'):].split('.')[0].isdigit())[-1]
    im = Image.open(f).convert('RGB')
    if name == 'u_galaxy':         # this one was painted with a pale frame round it
        w, h = im.size
        im = im.crop((int(w * .075), int(h * .075), int(w * .925), int(h * .925)))
    return im.resize((N, N), Image.LANCZOS)


def drawn(k):
    im = Image.new('RGB', (N, N), rgb(k[4]))
    d = ImageDraw.Draw(im)
    if k[0] == 'red':              # black sides, white piping, a halftone fading in from the sides
        for s in (0, 1):
            X = lambda x: x if s == 0 else N - x
            d.polygon([(X(0), 200), (X(120), 330), (X(210), 640), (X(190), N), (X(0), N)], fill=rgb(k[5]))
            d.line([(X(0), 200), (X(120), 330), (X(210), 640), (X(190), N)], fill=(255, 255, 255), width=9, joint='curve')
            for i in range(10):
                for j in range(34):
                    r = 8.5 * (1 - i / 10) * min(1, j / 14)
                    x, y = X(232 + i * 22 + 11 * (j % 2)), 560 + j * 14
                    d.ellipse([x - r / 1.6, y - r / 1.6, x + r / 1.6, y + r / 1.6], fill=(246, 214, 214))
    else:                          # diagonal waves in red, white and sky
        for i, (c, w) in enumerate((('#0a1f54', 150), ('#e6233b', 44), ('#ffffff', 14), ('#5cb8ff', 26), ('#0a1f54', 60))):
            p = [(x, 860 - x * .42 + 60 * np.sin(x / 190.) + i * 62) for x in range(-20, N + 40, 12)]
            d.line(p, fill=rgb(c), width=w, joint='curve')
    return im


def build(k):
    front = art(k[1]) if k[1] else drawn(k)
    ink, trim = rgb(k[6]), rgb(k[5])
    # the back: the front's cloth mirrored and calmed, so the number reads
    back = front.transpose(Image.FLIP_LEFT_RIGHT)
    plain = Image.new('RGB', (N, N), rgb(k[4]))
    m = Image.new('L', (N, N), 0)
    ImageDraw.Draw(m).rounded_rectangle([190, 90, N - 190, 800], 130, fill=235)
    back = Image.composite(plain, back, m.filter(ImageFilter.GaussianBlur(60)))
    d = ImageDraw.Draw(back)
    d.text((N / 2, 236), 'TIMING', font=F(112), fill=ink, anchor='mm')
    d.text((N / 2, 540), '7', font=F(430), fill=ink, anchor='mm', stroke_width=6, stroke_fill=trim)
    d = ImageDraw.Draw(front)
    d.text((668, 300), '7', font=F(92), fill=ink, anchor='mm')
    d.polygon([(330, 276), (386, 276), (366, 330), (310, 330)], fill=ink if k[0] == 'red' else trim)
    im = Image.new('RGB', (N * 2, N))
    im.paste(front, (0, 0))
    im.paste(back, (N, 0))
    im.resize((1024, 512), Image.LANCZOS).save(f'{ROOT}/art/kits/p_{k[0]}.png')


for k in KITS:
    build(k)
json.dump([dict(id=k[0], ko=k[2], en=k[3], trim=k[5], shorts=k[7], band=k[8], ink=k[6]) for k in KITS], open(f'{ROOT}/art/kits/player.json', 'w'), ensure_ascii=False, indent=0)
sheet = Image.new('RGB', (2050, 1030))
for i, k in enumerate(KITS):
    sheet.paste(Image.open(f'{ROOT}/art/kits/p_{k[0]}.png').resize((408, 204)), ((i % 5) * 410, (i // 5) * 256))
sheet.save('/tmp/ath/kits.jpg')
