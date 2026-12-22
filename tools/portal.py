#!/usr/bin/env python3
"""Make the zip that game portals (CrazyGames, Poki) take: the split build without the files only our own site needs.
The game finds out by itself which portal it runs on and loads that portal's SDK.
usage: python3 tools/portal.py [out.zip]
"""
import pathlib, re, subprocess, sys, tempfile, zipfile
ROOT = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'timing-tabletennis-portal.zip')
SITE_ONLY = {'sw.js', 'manifest.webmanifest', '_headers', 'robots.txt', 'sitemap.xml', 'privacy.html', 'og.jpg'}
with tempfile.TemporaryDirectory() as tmp:
    dist = pathlib.Path(tmp) / 'dist'
    subprocess.run([sys.executable, str(ROOT / 'tools' / 'split.py'), str(ROOT / 'public'), str(dist)], check=True)
    page = dist / 'index.html'
    html = page.read_bytes().decode('utf-8')
    html = re.sub(r'<link rel="(?:manifest|canonical)"[^>]*>|<script type="application/ld\+json">.*?</script>', '', html)
    page.write_bytes(html.encode('utf-8'))
    files = [p for p in sorted(dist.rglob('*')) if p.is_file() and str(p.relative_to(dist)) not in SITE_ONLY and p.relative_to(dist).parts[0] != 'pwa']
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in files: z.write(p, p.relative_to(dist))
    size = sum(p.stat().st_size for p in files)
assert len(files) <= 1500 and size <= 50e6, 'over the CrazyGames limits (1,500 files, 50 MB)'
print(f'{out}: {len(files)} files, {size / 1e6:.1f} MB unpacked, {out.stat().st_size / 1e6:.1f} MB zipped')
