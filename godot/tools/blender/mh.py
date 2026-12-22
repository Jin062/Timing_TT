"""Reads the CC0 MakeHuman base mesh (shipped inside the `anny` Python package, data/mpfb2, CC0 1.0) and shapes a body."""
import gzip, json, os
import numpy as np

ROOT = os.environ.get('MH_DATA', '/tmp/anny/x/anny/data/mpfb2')
BODY_END = 13380            # vertices 0..13379 are the skin, the rest are helper shapes for clothes and joints


def load_obj():
    verts, uvs, faces, fuv, groups, g = [], [], [], [], [], ''
    for line in open(f'{ROOT}/3dobjs/base.obj'):
        p = line.split()
        if not p:
            continue
        if p[0] == 'v':
            verts.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt':
            uvs.append([float(x) for x in p[1:3]])
        elif p[0] == 'g':
            g = p[1]
        elif p[0] == 'f':
            c = [q.split('/') for q in p[1:]]
            faces.append([int(q[0]) - 1 for q in c])
            fuv.append([int(q[1]) - 1 if len(q) > 1 and q[1] else 0 for q in c])
            groups.append(g)
    return np.array(verts), np.array(uvs), faces, fuv, groups


def add_target(v, rel, k):
    if not k:
        return
    path = f'{ROOT}/targets/{rel}.target.gz'
    for line in gzip.open(path, 'rt'):
        p = line.split()
        if len(p) == 4 and p[0] != '#':
            v[int(p[0])] += k * np.array([float(x) for x in p[1:]])


def shape(v, recipe):
    v = v.copy()
    for rel, k in recipe.items():
        add_target(v, rel, k)
    return v


def rig(v):
    """Joint positions of the 53 bone game rig, measured on the shaped body."""
    r = json.load(open(f'{ROOT}/rigs/standard/rig.game_engine.json'))
    groups = json.load(open(f'{ROOT}/mesh_metadata/basemesh_vertex_groups.json'))

    def pos(e):
        if e['strategy'] == 'CUBE':
            idx = [i for a, b in groups[e['cube_name']] for i in range(a, b + 1)]
        elif 'vertex_indices' in e:
            idx = e['vertex_indices']
        else:
            idx = [e['vertex_index']]
        return v[idx].mean(0)
    return {n: dict(head=pos(b['head']), tail=pos(b['tail']), roll=b['roll'], parent=b['parent']) for n, b in r.items()}


def weights(n):
    w = json.load(open(f'{ROOT}/rigs/standard/weights.game_engine.json'))['weights']
    names = list(w)
    m = np.zeros((n, len(names)), np.float32)
    for j, b in enumerate(names):
        for i, k in w[b]:
            m[i, j] = k
    return names, m / np.maximum(m.sum(1, keepdims=True), 1e-6)
