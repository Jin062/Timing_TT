#!/usr/bin/env python3
"""A copy of the site in a dozen files, for trying a version before it goes live (a private claude.ai page takes few files).

The small pictures go into one pack.bin; a short script in the page hands them out under their usual addresses.
The fonts are inlined into their stylesheet. Signing in and online play need the real site.
usage: python3 tools/preview.py <out folder>
"""
import base64, json, pathlib, re, shutil, struct, subprocess, sys
ROOT, out = pathlib.Path(__file__).resolve().parent.parent, pathlib.Path(sys.argv[1])
assert not out.exists(), f'{out} is there already'
subprocess.run([sys.executable, str(ROOT / 'tools/split.py'), str(ROOT / 'public'), str(out)], check=True)
PACKED = ('icons', 'kits', 'story', 'venue')
head, blob = {}, b''
for d in (d for d in PACKED if (out / d).is_dir()):
    for p in sorted((out / d).rglob('*')):
        if p.is_file():
            b = p.read_bytes()
            head[p.relative_to(out).as_posix()] = [len(blob), len(b)]
            blob += b
    shutil.rmtree(out / d)
h = json.dumps(head, separators=(',', ':')).encode()
(out / 'pack.bin').write_bytes(struct.pack('<I', len(h)) + h + blob)
css = out / 'fonts/fonts.css'
css.write_text(re.sub(r"url\(['\"]?([^)'\"]+\.woff2)['\"]?\)", lambda m: 'url(data:font/woff2;base64,' + base64.b64encode((out / 'fonts' / m[1].split('/')[-1]).read_bytes()).decode() + ')', css.read_text()))
for p in (out / 'fonts').glob('*.woff2'):
    p.unlink()
for n in ('sw.js', 'manifest.webmanifest', '_headers', 'robots.txt', 'sitemap.xml', 'privacy.html', 'og.jpg', 'pwa', 'licenses'):
    p = out / n
    shutil.rmtree(p) if p.is_dir() else p.unlink(missing_ok=True)
SHIM = r"""<meta name="claude:search" content="A 3D table tennis game to play in the browser: story mode, streak tower, practice and matches against the computer, with keyboard or touch controls. A preview copy; signing in and online play are not available here."><script>(()=>{ const MIME={webp:'image/webp',svg:'image/svg+xml',jpg:'image/jpeg',png:'image/png'}, re=/^(?:\.?\/)?((?:icons|kits|story|venue)\/[^?#]+)/, urls={};
const pack=fetch('pack.bin').then(r=>r.arrayBuffer()).then(b=>{ const n=new DataView(b).getUint32(0,true); return {b,o:4+n,h:JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)))}; });
const part=(P,k)=>{ const e=P.h[k]; return e&&P.b.slice(P.o+e[0],P.o+e[0]+e[1]); };
const url=k=>pack.then(P=>{ if(!urls[k]){ const d=part(P,k); if(!d) return ''; urls[k]=URL.createObjectURL(new Blob([d],{type:MIME[k.split('.').pop()]})); } return urls[k]; });
const f0=window.fetch; window.fetch=function(u,...x){ const m=typeof u==='string'&&re.exec(u); return m?pack.then(P=>{ const d=part(P,m[1]); return new Response(d||null,{status:d?200:404}); }):f0.call(this,u,...x); };
const D=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
Object.defineProperty(HTMLImageElement.prototype,'src',{...D,set(v){ const m=re.exec(v); if(!m){ D.set.call(this,v); return; } url(m[1]).then(u=>D.set.call(this,u||'data:,')); }});
const fix=e=>{ const v=e.getAttribute('src'); if(v&&re.test(v)) e.src=v; };
new MutationObserver(L=>{ for(const m of L) for(const n of m.addedNodes) if(n.nodeType===1){ if(n.tagName==='IMG') fix(n); n.querySelectorAll('img').forEach(fix); } }).observe(document,{childList:true,subtree:true}); })();</script>"""
page = out / 'index.html'
html = page.read_text('utf-8')
html = re.sub(r'<link rel="(?:manifest|canonical)"[^>]*>|<script type="application/ld\+json">.*?</script>', '', html)
i = html.index('<meta charset')
j = html.index('>', i) + 1
page.write_text(html[:j] + SHIM + html[j:], 'utf-8')
files = [p for p in sorted(out.rglob('*')) if p.is_file()]
for p in files:
    print(p.relative_to(out), p.stat().st_size // 1024, 'KB')
