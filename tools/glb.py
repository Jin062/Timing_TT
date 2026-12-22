"""Read the arrays of a .glb file (shared by athletes.py and fans.py)."""
import json, pathlib, struct
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent.parent
KIND = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def load(path):
    b = path.read_bytes()
    n = struct.unpack('<I', b[12:16])[0]
    j, blob = json.loads(b[20:20 + n]), b[28 + n:]

    def view(i):
        v = j['bufferViews'][i]
        return blob[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]

    def acc(i):
        a = j['accessors'][i]
        w, t = WIDE[a['type']], KIND[a['componentType']]
        d = np.frombuffer(view(a['bufferView'])[a.get('byteOffset', 0):], t, a['count'] * w).reshape(-1, w)
        return d / np.iinfo(t).max if a.get('normalized') else d
    return j, view, acc
