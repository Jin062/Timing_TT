#!/usr/bin/env python3
"""Put the readable feature modules in src/mods/ into the single full file public/index.html.

public/index.html stays the file that ships and that older patches are written against, but everything added from
1.5.0 on lives in small source files instead of one-off patches:
  src/mods/*.js   -> inside the game's own closure (they can use G, SET, REC, startGame, ...), in file-name order
                     (0*.js, the texts, go in early: before the translator is built)
  src/mods/*.css  -> one <style id="modsCss"> at the end of <head>'s styles
Each block sits between markers and is replaced as a whole, so running this twice changes nothing.
usage: python3 tools/mods.py            write the modules into public/index.html
       python3 tools/mods.py --check    exit 1 if public/index.html is out of date (the deploy workflow stops then)
"""
import pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = ROOT / 'public' / 'index.html'
MODS = ROOT / 'src' / 'mods'
JS_A, JS_B = '/*MODS-BEGIN (tools/mods.py)*/', '/*MODS-END*/'
CSS_A, CSS_B = '<style id="modsCss">', '</style><!--modsCss-->'
ANCHOR = '\npreviewUnlockAll();\nrequestAnimationFrame(frame);\nboot();'


EARLY_A, EARLY_B = '/*MODS-TEXT-BEGIN (tools/mods.py)*/', '/*MODS-TEXT-END*/'
EARLY_ANCHOR = '\nconst trS=(()=>{'


def block(pattern):
    return '\n'.join(f'/* ---- src/mods/{p.name} ---- */\n{p.read_text("utf-8").strip()}' for p in sorted(MODS.glob(pattern)))


def put(html, a, b, body, before):
    new = a + '\n' + body + '\n' + b
    if a in html:
        i = html.index(a)
        return html[:i] + new + html[html.index(b, i) + len(b):]
    assert html.count(before) == 1, f'anchor not found once: {before!r}'
    return html.replace(before, '\n' + new + before, 1)


html = PAGE.read_bytes().decode('utf-8')
early, js, css = block('0*.js'), block('[1-9]*.js'), block('*.css')
assert '</script' not in (early + js).lower() and '</style' not in css.lower(), 'a module must not close its own tag'
out = put(html, EARLY_A, EARLY_B, early, EARLY_ANCHOR)
out = put(out, JS_A, JS_B, js, ANCHOR)
last = '\n</body>' if out.count('\n</body>') == 1 else '</body>'
out = put(out, CSS_A, CSS_B, css, last)
if '--check' in sys.argv:
    if out != html:
        sys.exit('public/index.html is out of date: run python3 tools/mods.py')
    print('mods: up to date')
else:
    PAGE.write_bytes(out.encode('utf-8'))
    print(f'mods: {(len(early) + len(js)) // 1024} KB js, {len(css) // 1024} KB css written')
