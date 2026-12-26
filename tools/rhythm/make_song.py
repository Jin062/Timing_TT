"""Makes the rhythm rally song from its charts, so that the song and the balls are the same thing.

python3 tools/rhythm/make_song.py        (needs numpy, scipy, ffmpeg)

One song, three charts. For each chart two files: `rally-<level>.mp3` is the band, with a kick wherever the coach hits the
ball, and `rally-<level>-lead.mp3` is the snare and the tune, whose accents are the player's notes. The game plays both together and silences the tune after a miss.
The charts are in chart.json, which the game's RHY_LV must match (tests/game/rhythm.test.mjs checks it).
"""
import json, os, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../public/audio')
C = json.load(open(os.path.join(HERE, 'chart.json'))); SR = 48000; B = int(SR * 60 / C['bpm']); N = B * C['beats'] + 3 * SR
rng = np.random.default_rng(5)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
filt = lambda x, kind, f, o=2: sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
CH = [(57, (57, 60, 64)), (53, (57, 60, 65)), (48, (55, 60, 64)), (55, (55, 59, 62))]          # Am F C G, a bar each
bar = lambda beat: CH[int(beat // 4) % 4]


def env(n, a, d, hold=0.0):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-np.maximum(0, t - hold) / d)


def saw(f, n, det=(0,), ph=None):
    t = np.arange(n) / SR; y = np.zeros(n)
    for c in det:
        g = f * 2 ** (c / 1200); y += 2 * ((t * g + rng.random()) % 1) - 1
    return y / len(det)


def put(buf, beat, y, g=1.0, pan=0.0):
    i = int(round(beat * B)); y = y[:max(0, buf.shape[1] - i)]
    if len(y): buf[0, i:i + len(y)] += y * g * min(1, 1 - pan); buf[1, i:i + len(y)] += y * g * min(1, 1 + pan)


def kick(v=1.0):
    n = int(.32 * SR); t = np.arange(n) / SR; f = 47 + 120 * np.exp(-t / .028)
    return v * (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .11) + .25 * filt(rng.standard_normal(n), 'high', 2500) * np.exp(-t / .004))


def hat(d=.03): n = int(.25 * SR); return filt(rng.standard_normal(n), 'high', 7500) * np.exp(-np.arange(n) / SR / d)
def snare(cut):
    n = int(.3 * SR); t = np.arange(n) / SR; f = 185 + 60 * np.exp(-t / .02); y = filt(rng.standard_normal(n), 'band', (1400, 7500)) * np.exp(-t / (.03 if cut else .075))
    return y * (.6 if cut else .9) + (0 if cut else .55) * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .06)


def crash(): n = int(1.8 * SR); return filt(rng.standard_normal(n), 'high', 4500) * np.exp(-np.arange(n) / SR / .5)


def tone(m, beats, bright=2600, d=.22):                                                        # the tune's voice
    n = int(beats * B + .25 * SR); y = .6 * saw(hz(m), n, (-7, 6)) + .4 * np.sign(np.sin(2 * np.pi * hz(m) * np.arange(n) / SR))
    y = filt(y, 'low', bright) + .3 * np.sin(2 * np.pi * hz(m) * np.arange(n) / SR)
    return y * env(n, .003, d, beats * B / SR * .45)


def room(x, sec=1.1, wet=.16):
    n = int(sec * SR); out = x.copy()
    for c in range(2):
        ir = filt(rng.standard_normal(n), 'low', 5000) * np.exp(-np.arange(n) / SR / (sec / 5)); ir /= np.sqrt((ir ** 2).sum())
        out[c] += wet * fftconvolve(x[c], ir)[:x.shape[1]]
    return out


# the tune: one accent for each place in the 16-beat phrase where a chart may have a note, in two answering versions
TUNE = [{0: 81, 3: 76, 4.5: 77, 5: 77, 6: 81, 7: 81, 7.5: 84, 9: 79, 11: 76, 13: 74},
        {0: 81, 3: 79, 4.5: 81, 5: 84, 6: 84, 7: 81, 7.5: 86, 9: 84, 11: 79, 13: 83}]
SCALE = [m for m in range(60, 96) if m % 12 in (0, 2, 4, 7, 9)]


def step(m, k):
    i = int(np.argmin([abs(s - m) for s in SCALE])); return SCALE[max(0, min(len(SCALE) - 1, i + k))]


def make(level, L):
    band, pump_in, lead = np.zeros((2, N)), np.zeros((2, N)), np.zeros((2, N))
    notes, coach, end, start = L['notes'], L['coach'], C['beats'] - 2, C['start']
    phrases = (end - start) // 16
    part = lambda b: -1 if b < start else min(phrases, int((b - start) // 16))
    # drums. The coach's hits are kicks; between them only light time-keeping, so that what is heard is the rally
    for b in np.arange(0, end, .5):
        p, q = part(b), b % 1
        if q: put(band, b, hat(.05), .13, .2)
        elif p != 2: put(band, b, hat(.02), .07, -.2)
        if p >= 3 and p != 5:
            put(band, b + .25, hat(.015), .045, -.35)
    for b in range(0, start, 2): put(band, b, kick(.75))
    for b in range(start - 4, start): put(band, b, hat(.09), .3)
    for b in coach: put(band, b, kick(1.0), .95)
    # bass: roots, pushed by the coach's hits
    for b in np.arange(start, end, .5):
        root = bar(b)[0] - 12 - (12 if bar(b)[0] > 55 else 0); p = part(b)
        if p == 2 and b % 2: continue
        n = int(.5 * B * .92); y = filt(saw(hz(root + (12 if b % 1 and p >= 3 else 0)), n, (0, 4)), 'low', 520 if p < 3 else 800) + .7 * np.sin(2 * np.pi * hz(root) * np.arange(n) / SR)
        put(pump_in, b, y * env(n, .004, .16, .06), .36)
    # chords
    for b in range(0, end, 4):
        n = 4 * B; p = part(b)
        for k, m in enumerate(bar(b)[1]):
            y = filt(saw(hz(m), n, (-11, -4, 5, 12)), 'low', [900, 1100, 1500, 1500, 2100, 2300, 1500, 2600][p + 1 if p < 7 else 7])
            put(pump_in, b, y * env(n, .02, 3, 1.6), .16, (-.5, 0, .5)[k])
    # arpeggio in the fuller parts
    for b in np.arange(start + 48, end, .5):
        if part(b) == 5: continue
        ch = bar(b)[1]; m = ch[int(b * 2) % 3] + 12; n = int(.2 * SR); put(pump_in, b, filt(saw(hz(m), n), 'low', 3200) * env(n, .002, .05), .08, .45 if b % 1 else -.45)
    # the lift into every smash: the high ball hangs over a riser, then everything lands on the stroke
    for s in L['smash']:
        n = 2 * B; t = np.arange(n) / n; put(band, s - 2, filt(rng.standard_normal(n), 'high', 2500) * t ** 2.2, .16)
        for k, off in enumerate((-1.5, -1, -.75, -.5, -.25)): put(band, s + off, hat(.05), .1 + .05 * k)
        put(band, s, crash(), .22); put(band, s, kick(1.0), .8)
    t = (np.arange(N) / B)                                                                      # the band breathes with the kicks
    duck = np.ones(N)
    for b in list(coach) + list(L['smash']):
        i = int(b * B); m = int(.22 * SR); duck[i:i + m] = np.minimum(duck[i:i + m], .42 + .58 * (np.arange(len(duck[i:i + m])) / m) ** .8)
    band = band + room(pump_in * duck)
    # the tune: an accent exactly on each of the player's notes, soft steps after it, silence just before the next one
    for i, b in enumerate(notes):
        pos = (b - start) % 16; m = TUNE[int((b - start) // 16) % 2 if b < end else 0][pos]; gap = (notes[i + 1] - b) if i + 1 < len(notes) else 4
        cut = b in L['cut']; sm = b in L['smash']; put(lead, b, snare(cut), .5)
        if sm:
            for k, mm in enumerate((m, m - 5, m - 12)): put(lead, b, tone(mm, 2.0, 4200, .7), .34, (0, -.3, .3)[k])
        else: put(lead, b, tone(m - (12 if cut else 0), .8, 1700 if cut else 3400, .2), .5)
        after = [(.75, 1), (1, -1)] if gap < 2 else [(.75, 1), (1, -1), (1.5, 1)]
        if b + gap in L['smash']: after = [(.75, 1), (1, 0), (1.5, 1), (2, 2), (2.5, 3)]
        if not sm:
            for o, k in after:
                if o < gap - .3: put(lead, b + o, tone(step(m - (12 if cut else 0), k), .3, 1800, .09), .2, .25 if k > 0 else -.25)
    e = np.zeros_like(lead); d = int(.75 * B); e[0, d:] = lead[1, :-d] * .22; e[1, d:] += lead[0, :-d] * .18                     # a dotted echo
    lead = room(lead + e, .9, .12)
    fade = np.ones(N); i = int((end + 2) * B); fade[i:] = np.linspace(1, 0, N - i) ** 1.5
    band, lead = band * fade, lead * fade
    k = .74 / np.percentile(np.abs(band), 99.9); band = np.tanh(band * k * 1.05) * .9; lead = np.tanh(lead * k) * .95
    for name, x, rate in ((f'rally-{level}', band, '112k'), (f'rally-{level}-lead', lead, '80k')):
        x = np.clip(x, -1, 1).T.astype(np.float32)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-map_metadata', '-1', os.path.join(OUT, name + '.mp3')], input=x.tobytes(), check=True)
    return band, lead


if __name__ == '__main__':
    for lv, L in enumerate(C['levels']):
        b, l = make(lv, L); print(lv, len(L['notes']), 'notes; peak %.2f/%.2f rms %.3f/%.3f' % (np.abs(b).max(), np.abs(l).max(), b.std(), l.std()))
