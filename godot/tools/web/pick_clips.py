"""Chooses representative strokes from the recordings of the original web athletes and packs them for the game.
Input: clips_*.json written by record_motion.cjs. Output: art/motion/clips.json (60 frames a second, 55 numbers a frame)."""
import glob, json, os, sys
import numpy as np

src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../art/motion')
os.makedirs(out, exist_ok=True)
T0, T1 = -45, 34
C = []
for f in sorted(glob.glob(f'{src}/clips_*.json')):
    C += json.load(open(f))


def sample(c, a, b):
    t = np.array([x[0] for x in c['f']])
    v = np.array([x[1] for x in c['f']], np.float32)
    return np.stack([np.interp(np.arange(a, b + 1) / 60, t, v[:, i]) for i in range(v.shape[1])], 1)


def group(test, n, a=T0):
    g = [c for c in C if not c.get('lefty') and test(c) and c['f'][0][0] <= a / 60 + .35]
    if not g:
        return []
    S = np.stack([sample(c, a, T1) for c in g])
    # smoothness: throw out takes with a jump between two frames
    jump = np.abs(np.diff(S[:, :, :42], axis=1)).max((1, 2))
    ok = jump <= max(np.median(jump) * 1.3, .12)
    S = S[ok]
    k = -a
    hit = S[:, k, 39:42]
    chosen = []
    D = np.abs(S - np.median(S, 0)).mean((1, 2))
    for _ in range(min(n, len(S))):
        if not chosen:
            i = int(D.argmin())
        else:       # next one: typical, yet with a different contact point
            far = np.min([np.linalg.norm(hit - hit[j], axis=1) for j in chosen], 0)
            sc = np.minimum(far, .35) - D * 2.0
            sc[chosen] = -9
            i = int(sc.argmax())
        chosen.append(i)
    return [S[i] for i in chosen]


rally = lambda k, s: (lambda c: c['kind'] in k and c['stroke'] == s and not c['serve'])
want = {}
for s in ('fh', 'bh'):
    want[s + '_drive'] = (rally(['drive'], s), 5, T0)
    want[s + '_hookin'] = (rally(['hookIn'], s), 2, T0)
    want[s + '_hookout'] = (rally(['hookOut'], s), 2, T0)
    want[s + '_cut'] = (rally(['push', 'cut'], s), 3, T0)
    want[s + '_chop'] = (rally(['chop'], s), 1, T0)
want['fh_smash'] = (rally(['smash'], 'fh'), 2, T0)
want['fh_flick'] = (rally(['flick'], 'fh'), 1, T0)
want['bh_flick'] = (rally(['banana', 'strawberry'], 'bh'), 2, T0)
for m in ('std', 'pend', 'rpend', 'hook', 'tomahawk', 'rtomahawk', 'bhserve', 'chopdown', 'kicker'):
    want['serve_' + m] = ((lambda c, m=m: c['serve'] == m), 1, -58)
clips = {}
for k, (t, n, a) in want.items():
    r = group(t, n, a)
    print(k, len(r), [np.round(x[-a, 39:42] + .165 * x[-a, 42:45], 2).tolist() for x in r])
    for i, x in enumerate(r):
        clips[f'{k}#{i}'] = {'a': a, 'f': np.round(x, 3).ravel().tolist()}
for i, m in enumerate(('fist', 'cho', 'tap', 'point', 'nod')):
    g = [c for c in C if c['kind'] == 'cele' and c['stroke'] == m]
    x = sample(g[0], 0, 95)
    clips[f'cele_{m}#0'] = {'a': 0, 'f': np.round(x, 3).ravel().tolist()}
E = np.stack([sample(c, T1 - 1, T1)[1] for c in C if c['kind'] == 'drive' and not c['serve']])
i = np.abs(E - np.median(E, 0)).mean(1).argmin()
clips['ready#0'] = {'a': 0, 'f': np.round(E[i], 3).tolist()}
json.dump(clips, open(f'{out}/clips.json', 'w'), separators=(',', ':'))
print(len(clips), os.path.getsize(f'{out}/clips.json'))
