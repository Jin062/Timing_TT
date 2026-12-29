#!/usr/bin/env python3
"""Fill the holes in the game's Korean fonts.

The font files in public/fonts hold only some Korean letters. A letter that is missing is drawn in another font, in the middle of a word.
This adds, for each weight of Noto Sans KR and for the heading font (MapleTT), a small file with every letter the game uses now and a second
file with the other common letters (KS X 1001), which a browser fetches only when a new word needs it.

  pip install fonttools brotli
  python3 tools/fonts.py NOTO_DIR MAPLE_BOLD.woff2
      NOTO_DIR          "files" folder of the npm package @fontsource/noto-sans-kr
      MAPLE_BOLD.woff2  from the npm package @kfonts/nexon-maplestory
  python3 tools/fonts.py --check      say which letters the game uses that no file holds
"""
import base64, io, re, sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

PUB = Path(__file__).resolve().parent.parent / 'public'
FONTS, CSS, PAGE = PUB / 'fonts', PUB / 'fonts/fonts.css', PUB / 'index.html'
WEIGHTS = (400, 500, 600, 700, 900)
MARK = '/* letters the older files lack: tools/fonts.py */'
INLINE = re.compile(r"(@font-face\{font-family:'MapleTT';src:url\(data:font/woff2;base64,)([A-Za-z0-9+/=]+)")


def hangul(chars): return {ord(c) for c in chars if '가' <= c <= '힣'}
def used(): return hangul(PAGE.read_text('utf8') + (PUB / 'bs_game.js').read_text('utf8'))
def common(): return hangul(bytes([a, b]).decode('euc-kr') for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF))


def cut(src, chars):
    opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']
    font = subset.load_font(str(src), opt)
    s = subset.Subsetter(opt); s.populate(unicodes=chars); s.subset(font)
    out = io.BytesIO(); subset.save_font(font, out, opt); return out.getvalue()


def ranges(chars): return ','.join(f'U+{c:x}' for c in sorted(chars))


def faces(css, family, weight):
    for m in re.finditer(r'@font-face\s*\{([^}]*)\}', css):
        d = m.group(1)
        if family in d and re.search(rf'font-weight:\s*{weight}\b', d):
            yield FONTS / re.search(r'url\(([^)?]+)', d).group(1)


def held(css, weight):
    s = set()
    for f in faces(css, 'Noto Sans KR', weight): s |= set(TTFont(f).getBestCmap())
    return s


def main():
    page, css = PAGE.read_text('utf8'), CSS.read_text('utf8')
    now = used()
    maple = set(TTFont(io.BytesIO(base64.b64decode(INLINE.search(page).group(2)))).getBestCmap())
    if sys.argv[1:] == ['--check']:
        bad = 0
        for name, have in [(f'Noto {w}', held(css, w)) for w in WEIGHTS] + [('MapleTT', maple)]:
            miss = ''.join(map(chr, sorted(now - have))); bad += len(miss); print(name, 'missing:', miss or 'none')
        sys.exit(1 if bad else 0)
    noto, bold = Path(sys.argv[1]), Path(sys.argv[2])
    css = css.split(MARK)[0].rstrip() + '\n\n' + MARK + '\n'
    face = lambda fam, w, f, c: (f"@font-face {{\n  font-family: '{fam}';\n  font-style: normal;\n  font-display: swap;\n  font-weight: {w};\n"
                                 f"  src: url({f}) format('woff2');\n  unicode-range: {ranges(c)};\n}}\n")
    old = css
    for w in WEIGHTS:
        have, src = held(old, w), noto / f'noto-sans-kr-korean-{w}-normal.woff2'
        for part, chars in (('used', now - have), ('rest', common() - now - have)):
            f = f'noto-sans-kr-{part}-{w}-normal.woff2'
            data = cut(src, chars); (FONTS / f).write_bytes(data); css += face('Noto Sans KR', w, f, chars); print(f, len(chars), len(data))
    data = cut(bold, maple | now); (FONTS / 'Maplestory_Bold.woff2').write_bytes(data)
    page = INLINE.sub(lambda m: m.group(1) + base64.b64encode(data).decode(), page, count=1); print('MapleTT', len(maple | now), len(data))
    rest = common() - now - maple; data = cut(bold, rest); (FONTS / 'Maplestory_Bold-rest.woff2').write_bytes(data)
    css += face('MapleTT', '100 900', 'Maplestory_Bold-rest.woff2', rest); print('MapleTT rest', len(rest), len(data))
    CSS.write_text(css, 'utf8'); PAGE.write_text(page, 'utf8')


main()
