#!/usr/bin/env python3
"""Deploy-time step: copy public/ to dist/ and move the big inline game script out of index.html into
js/app.<hash>.js (served immutable). public/index.html stays the single full file that patches are written against.

Why: a 3.2 MB inline script is re-parsed and re-compiled on the main thread on every visit. As an external file the
browser compiles it while it downloads (script streaming), caches the compiled code (V8 code cache) and, with a
hashed name, never downloads it again until it changes.
usage: python3 tools/split.py public dist
"""
import hashlib, os, re, shutil, sys
src, dst = sys.argv[1], sys.argv[2]
if os.path.exists(dst): shutil.rmtree(dst)
def _ignore(dirpath, names):
    rel = os.path.relpath(dirpath, src).replace('\\', '/')
    if rel == 'assets' and 'aistudio' in names:
        return ['aistudio']
    return []
shutil.copytree(src, dst, ignore=_ignore)
_ad = os.path.join(dst, 'assets')
if os.path.isdir(_ad) and not os.listdir(_ad):
    os.rmdir(_ad)
p = os.path.join(dst, 'index.html')
html = open(p, encoding='utf-8').read()
best = None
for m in re.finditer(r'<script>(.*?)</script>', html, re.S):
    if best is None or len(m.group(1)) > len(best.group(1)): best = m
assert best and len(best.group(1)) > 500_000, 'no big inline script found'
code = best.group(1)
h = hashlib.sha256(code.encode('utf-8')).hexdigest()[:12]
os.makedirs(os.path.join(dst, 'js'), exist_ok=True)
name = f'js/app.{h}.js'
open(os.path.join(dst, name), 'w', encoding='utf-8', newline='').write(code)
html = html[:best.start()] + f'<script src="{name}" charset="utf-8"></script>' + html[best.end():]
open(p, 'w', encoding='utf-8', newline='').write(html)
hp = os.path.join(dst, '_headers')
hd = open(hp, encoding='utf-8').read() if os.path.exists(hp) else ''
if '/js/*' not in hd:
    hd = hd.rstrip('\n') + '\n/js/*\n  Cache-Control: public, max-age=31536000, immutable\n'
    open(hp, 'w', encoding='utf-8').write(hd)
print(f'split: {name} {len(code.encode())//1024} KB, index.html now {len(html.encode())//1024} KB')
