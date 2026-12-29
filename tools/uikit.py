#!/usr/bin/env python3
"""Puts src/ui/kit.css into public/index.html as <style id="uiKit">.

The older style blocks in index.html fight each other with several ids and !important. The kit has to win over all of
them, so every selector gets a prefix that no older rule can beat, and every declaration gets !important. Edit
src/ui/kit.css, never the block in index.html, then run:  python3 tools/uikit.py   (--check: only compare)
"""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, PAGE = ROOT / 'src/ui/kit.css', ROOT / 'public/index.html'
PRE = ':is(#_#_#_#_#_#_#_#_#_,html)'


def split(s, sep):
    """Splits at sep, but not inside brackets or quotes."""
    out, cur, depth, q = [], '', 0, ''
    for c in s:
        if q:
            q = '' if c == q else q
        elif c in '"\'':
            q = c
        elif c in '([':
            depth += 1
        elif c in ')]':
            depth -= 1
        elif c == sep and not depth:
            out.append(cur)
            cur = ''
            continue
        cur += c
    out.append(cur)
    return [x.strip() for x in out if x.strip()]


def blocks(css):
    """Yields (head, body) for each top-level rule."""
    i = 0
    while True:
        j = css.find('{', i)
        if j < 0:
            return
        depth, k = 1, j + 1
        while depth:
            depth += {'{': 1, '}': -1}.get(css[k], 0)
            k += 1
        yield css[i:j].strip(), css[j + 1:k - 1].strip()
        i = k


def selector(s):
    return PRE + s[5:] if s.startswith(':root') else PRE + ' ' + s


def build(css):
    out = []
    for head, body in blocks(css):
        if head.startswith('@keyframes'):
            out.append(f'{head}{{{re.sub(chr(10) + " *", "", body)}}}')
        elif head.startswith('@'):
            out.append(f'{head}{{\n{build(body)}\n}}')
        else:
            decl = ';'.join(d if '!important' in d else d + '!important' for d in split(body, ';'))
            out.append(f'{",".join(selector(s) for s in split(head, ","))}{{{decl}}}')
    return '\n'.join(out)


def main():
    css = re.sub(r'/\*.*?\*/', '', SRC.read_text(encoding='utf8'), flags=re.S)
    block = '<style id="uiKit">/* built from src/ui/kit.css by tools/uikit.py */\n' + build(css) + '\n</style>'
    page = PAGE.read_text(encoding='utf8')
    if 'id="uiKit"' in page:
        new = re.sub(r'<style id="uiKit">.*?</style>', lambda m: block, page, count=1, flags=re.S)
    else:
        at = page.rindex('</body>')
        new = page[:at] + block + '\n' + page[at:]
    if '--check' in sys.argv:
        sys.exit(0 if new == page else 'index.html does not match src/ui/kit.css: run python3 tools/uikit.py')
    PAGE.write_text(new, encoding='utf8')
    print('uiKit', len(block), 'characters')


if __name__ == '__main__':
    main()
