#!/usr/bin/env python3
"""Pack the spectators (godot/art/gear/fans.glb: sitting, arms up, clapping, each with a light version) into public/models/fans.bin.

  magic 'TTF1', u32 header length, JSON header, then int16 arrays (offsets in the header)
  per vertex: position / 2.2, normal, and where the spot is on the upright body (sideways, height, depth) / 2.2
usage: python3 tools/fans.py
"""
import json, struct
import numpy as np
from glb import ROOT, load

j, _, acc = load(ROOT / 'godot/art/gear/fans.glb')
head, blob = {'scale': 2.2, 'parts': {}}, b''


def put(a, t='<i2'):
    global blob
    blob += b'\0' * (-len(blob) % 4)
    o = len(blob)
    blob += np.asarray(a).astype(t).tobytes()
    return o


for x in j['nodes']:
    if not x.get('name', '').startswith('Fan') or 'mesh' not in x:
        continue
    p = j['meshes'][x['mesh']]['primitives'][0]
    a = {k: acc(i) for k, i in p['attributes'].items()}
    body = np.c_[a['TEXCOORD_0'][:, 0], 1 - a['TEXCOORD_0'][:, 1], 1 - a['TEXCOORD_1'][:, 1]]
    t = acc(p['indices']).ravel()
    head['parts'][x['name']] = dict(n=len(body), i=len(t), p=put(np.round(a['POSITION'] / 2.2 * 32767)),
                                    nm=put(np.round(a['NORMAL'] * 32767)), b=put(np.round(body / 2.2 * 32767)), x=put(t, '<u2'))
h = json.dumps(head, separators=(',', ':')).encode()
h += b' ' * (-len(h) % 4)
out = ROOT / 'public/models/fans.bin'
out.write_bytes(b'TTF1' + struct.pack('<I', len(h)) + h + blob)
print(out.stat().st_size // 1024, 'KB', list(head['parts']))
