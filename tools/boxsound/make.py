"""Builds public/audio/box.mp3, the sounds of opening a box, from CC0 recordings.

  npm pack game-sound-effects@0.2.6   (Kenney, OpenGameArt, Freesound; CC0)   -> <src>/gse
  npm pack @fastmotion/sfx@0.7.0      (SFX Kit by Wyzowl; CC0)                -> <src>/fm
  python3 tools/boxsound/make.py <src> public/audio/box.mp3

Every cue sits at a fixed place after a marker click; the game finds the marker after decoding, so the
padding an mp3 decoder adds cannot shift the ticks. Prints the table that goes into BXS.at in index.html.
"""
import subprocess, sys, json
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100
SRC, OUT = sys.argv[1], sys.argv[2]
rng = np.random.default_rng(7)

def load(p):
    base = SRC + '/gse/public/sounds/' if p.endswith('.mp3') else SRC + '/fm/sounds/'
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', base + p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(r, np.float32).astype(float)
    return x / np.abs(x).max()
def trim(x, pre=.002):                      # start at the first real sound
    i = np.argmax(np.abs(x) > .06); return x[max(0, i - int(pre * SR)):]
def pitch(x, semi):
    r = 2 ** (semi / 12); n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x)
def band(x, lo=None, hi=None):
    if lo: x = sosfilt(butter(2, lo, 'high', fs=SR, output='sos'), x)
    if hi: x = sosfilt(butter(2, hi, 'low', fs=SR, output='sos'), x)
    return x
def fade(x, sec):                           # exponential shortening
    return x * np.exp(-np.arange(len(x)) / SR * 6.9 / sec)
def room(sec, lo, hi, pre=.012):
    n = int(sec * SR); t = np.arange(n) / SR
    ir = np.stack([band(rng.standard_normal(n), lo, hi) * np.exp(-6.9 * t / sec) for _ in range(2)])
    for k in range(9):                      # a few hard early reflections: walls of a big metal room
        d = int((pre + .009 * k + rng.random() * .006) * SR); ir[k % 2, d] += 9 * .8 ** k
    ir = np.concatenate([np.zeros((2, int(pre * SR))), ir], 1); return ir / np.sqrt((ir ** 2).sum(1, keepdims=True))
HALL, BOOTH = room(2.4, 180, 6500), room(.32, 300, 7000, .004)

def cue(length, parts, wet=0., ir=HALL, peak=.9, wetlo=None):
    n = int(length * SR); dry = np.zeros((2, n)); send = np.zeros(n)
    for x, at, gain, *pan in parts:
        p = pan[0] if pan else 0; i = int(at * SR); y = x[:max(0, n - i)] * gain
        dry[0, i:i + len(y)] += y * np.sqrt((1 - p) / 2) * 1.414; dry[1, i:i + len(y)] += y * np.sqrt((1 + p) / 2) * 1.414; send[i:i + len(y)] += y
    if wet:
        s = band(send, wetlo) if wetlo else send
        dry += wet * np.stack([fftconvolve(s, ir[c])[:n] for c in range(2)])
    dry = np.tanh(dry * 1.15); dry[:, -int(.06 * SR):] *= np.linspace(1, 0, int(.06 * SR)); return dry / np.abs(dry).max() * peak

latch, mclick = trim(load('rpg-audio/metalLatch.mp3')), trim(load('rpg-audio/metalClick.mp3'))
bolt, slide = trim(load('mechanical/mechanical-lock-heavy.flac')), load('mechanical/mechanical-slider-heavy.flac')
unlock, reload3, reload4 = trim(load('opengameart/unlock-2.mp3')), trim(load('opengameart/reload-3.mp3')), trim(load('opengameart/reload-4.mp3'))
plate, plate2 = load('impact-sounds/impactPlate_heavy_000.mp3'), load('impact-sounds/impactPlate_medium_002.mp3')
metalH, metalM = load('impact-sounds/impactMetal_heavy_002.mp3'), load('impact-sounds/impactMetal_medium_001.mp3')
latchH, thud, deep = trim(load('mechanical/mechanical-latch-heavy.flac')), load('impacts/impact-heavy-firm.flac'), load('impacts/impact-deep-firm.flac')
door, whoosh = trim(load('rpg-audio/doorClose_2.mp3')), load('whooshes/whoosh-medium-medium.flac')
bell, steel, drum = load('impact-sounds/impactBell_heavy_000.mp3'), load('cinematic-hits/cinematic-metal-big.flac'), load('cinematic-hits/cinematic-drum-massive.flac')
rev, sub = load('reverse-whooshes/reverse-whoosh-medium-strong.flac'), load('booms-and-bass/boom-hit-strong.flac')
shL, shM, shS = load('shimmers/shimmer-long-bright.flac'), load('shimmers/shimmer-medium-soft.flac'), load('shimmers/shimmer-long-sparkle.flac')
ding = load('tones/tone-ding-low.flac')
f0 = np.fft.rfftfreq(1 << 17, 1 / SR)[np.argmax(np.abs(np.fft.rfft(ding[:1 << 16], 1 << 17)))]
def note(hz, dur=1.6, soft=1500):           # the recorded chime as one voice of a chord, struck softly
    x = pitch(ding, 12 * np.log2(hz / f0)); return fade(band(x, None, soft), dur)
def chord(hz, at, gain, step=.0, soft=1500): return [(note(h, 1.9, soft), at + i * step, gain * (.92 ** i), (-.5, .5, -.25, .25, 0, 0)[i % 6]) for i, h in enumerate(hz)]
bellHz = np.fft.rfftfreq(1 << 17, 1 / SR)[np.argmax(np.abs(np.fft.rfft(bell[:1 << 16], 1 << 17)))]
def struck(hz, at, gain, dur=1.6, step=.0, soft=3200): return [(fade(band(pitch(bell, 12 * np.log2(h / bellHz)), 70, soft), dur), at + i * step, gain * .9 ** i, (-.4, .4, 0, 0)[i % 4]) for i, h in enumerate(hz)]   # struck steel, not a chime
def swell(hz, sec, soft=1100):              # chord run backwards into the hit
    n = int(sec * SR); y = np.zeros(n)
    for h in hz: x = note(h, 1.6, soft)[:n]; y[:len(x)] += x
    return fftconvolve(y, HALL[0])[:n][::-1] * np.linspace(0, 1, n) ** 1.5

def tone5(x, want):                         # shift the balance of five broad bands (dB of the whole) towards `want`
    edges = (30, 150, 600, 2500, 8000, 18000); f = np.fft.rfftfreq(x.shape[1], 1 / SR); X = np.fft.rfft(x, axis=1); P = (np.abs(X) ** 2).sum(0); g = np.zeros(5)
    for k in range(5): m = (f >= edges[k]) & (f < edges[k + 1]); g[k] = np.clip(want[k] - 10 * np.log10(P[m].sum() / P.sum() + 1e-12), -24, 18)
    mid = np.log([67, 300, 1225, 4470, 12000]); X *= 10 ** (np.interp(np.log(np.maximum(f, 1)), mid, g) / 20); y = np.fft.irfft(X, x.shape[1], axis=1)
    n = int(.004 * SR); y[:, :n] *= np.linspace(0, 1, n); return y
def level(x, peak): x = np.tanh(x / np.abs(x).max() * 1.6); return x / np.abs(x).max() * peak
def hold(x, sec, shape):                    # give a rumble its own outline: [(time, level), ...]
    x = np.resize(x, int(sec * SR)); t, v = zip(*shape); return x / np.sqrt((x ** 2).mean()) * .3 * np.interp(np.arange(len(x)) / SR, t, v)
wood, wood2, soft = load('impact-sounds/impactWood_heavy_001.mp3'), load('impact-sounds/impactWood_heavy_003.mp3'), load('impact-sounds/impactSoft_heavy_002.mp3')
rumble, storm, air = load('booms-and-bass/bass-rumble-medium.flac'), load('opengameart/thunder-1.mp3'), load('whooshes/whoosh-slow-hard.flac')
chain, creak, small = trim(load('opengameart/chain-2.mp3')), trim(load('rpg-audio/creak2.mp3')), trim(load('opengameart/typewriter-3.mp3'))

C = {}
# the case drops in, knocks twice and settles
C['drop'] = level(tone5(cue(1.7, [(thud, 0, .8), (wood, 0, .6), (fade(chain, .5), .0, .3, .2), (deep, .40, 1.3), (fade(pitch(plate, -5), .35), .40, 1.1, -.2), (wood2, .405, 1.1), (fade(pitch(metalH, -6), .5), .41, .7, .2), (soft, .85, .8), (pitch(wood, -3), .85, .5), (fade(chain, .3), .86, .16, -.2), (hold(storm, 1.5, [(0, .6), (.45, 1), (.9, .5), (1.5, 0)]), .02, .8)], .30, HALL), (-1.5, -11, -11, -12, -20)), .85)
# a key going in and turning: low friction with small dry clicks on top
C['key'] = level(tone5(cue(.95, [(hold(rumble, .8, [(0, 0), (.25, 1), (.5, .7), (.8, 0)]), 0, 1.), (small[:int(.2 * SR)], .06, .5), (pitch(latch, 3), .30, .6, .2), (fade(reload3, .05), .52, .8, .2), (pitch(mclick, 2), .56, .5, .2)], .10, BOOTH), (-3, -14, -12, -8, -14)), .42)
C['latch1'] = level(tone5(cue(.6, [(thud, .004, .9), (latch, 0, .9, -.3), (fade(plate2, .12), .004, .5, -.3), (wood2, .01, .5)], .14, BOOTH), (-3.5, -8, -10, -7.5, -13)), .62)
C['latch2'] = level(tone5(cue(.6, [(thud, .004, 1.), (pitch(latch, -2), 0, .9, .3), (pitch(reload3, -1), .014, .5, .3), (fade(plate, .14), .006, .6, .3), (wood, .01, .5)], .14, BOOTH), (-3.5, -8, -10, -7.5, -13)), .70)
C['open'] = level(tone5(cue(1.3, [(thud, 0, .8), (pitch(latch, -3), 0, .7), (fade(pitch(creak, 2), .3), .02, .25), (deep, .15, 1.), (wood, .15, .8), (fade(pitch(plate, -6), .3), .155, .6), (band(whoosh, 200, 4000), .02, .35)], .26, HALL), (-3, -10, -11, -9, -17)), .80)
# the reel: thin and bright, almost nothing low. One pawl is a small rattle of its own: a tap, the snap, a short ring, two soft answers
sw = [trim(load(f'ui-audio/switch{k}.mp3')) for k in (28, 8, 26, 9)]
def ring(hz, sec, g): t = np.arange(int(.12 * SR)) / SR; return g * np.sin(2 * np.pi * hz * t) * np.exp(-6.9 * t / sec) * np.minimum(1, t / .004)
for k in range(8):
    p = rng.uniform(-.35, .35); v = 2 ** (p / 12); s1, s2 = sw[k % 4], sw[(k + 1) % 4]
    x = cue(.36, [(fade(pitch(latch, 2 + p), .02), 0, .28), (pitch(s1, 1 + p), .028, .9), (fade(pitch(latch, p), .04), .029, .6), (ring(4320 * v, .075, .16), .040, 1.), (ring(2710 * v, .03, .12), .030, 1.),
                  (fade(pitch(s2, p), .03), .075, .95, .2), (fade(pitch(s2, -5 + p), .03), .165, .75, -.2), (fade(pitch(s1, -6 + p), .03), .255, .55, .1)], .07, BOOTH)
    C[f'tick{k}'] = level(tone5(x, (-46, -34, -9, -1.5, -8)), .55)
# the reveal: a soft heavy hit that stays up for a second like a gust, then a faint hum. No tune.
def reveal(sec, up, parts, want, peak, pad, pg, wet=.22, lead=0.):
    gust = hold(band(storm, 120), up + .5, [(0, .25), (.06, 1), (up * .6, .85), (up, .6), (up + .5, 0)]); low = hold(rumble, up + .5, [(0, .3), (.08, 1), (up, .7), (up + .5, 0)]); wind = hold(band(air, 300, 9000), up + .2, [(0, .2), (.05, 1), (up * .7, .45), (up + .2, 0)])
    x = level(tone5(cue(sec, [(deep, lead + .05, .8), (thud, lead + .05, .7), (soft, lead + .05, .6), (latch, lead + .02, 1.1), (fade(plate2, .2), lead + .03, .9, .2), (door, lead + .03, .9), (fade(reload3, .1), lead + .16, .6, -.2), (gust, lead + .03, .6), (low, lead + .03, .6), (wind, lead + .03, .3)] + parts, wet, HALL, wetlo=120), want), peak)
    n = x.shape[1]; h = np.zeros(n); t = np.arange(n) / SR - lead
    for hz in pad: q = fftconvolve(note(hz, 1.7, 1800), HALL[0])[:n]; i = int((lead + .1) * SR); q = (q / np.abs(q).max())[:n - i]; h[i:i + len(q)] += q
    h *= np.clip(t / (up * .8), 0, 1) * np.clip((n / SR - lead - t) / .8, 0, 1); return np.clip(x + pg * h / np.abs(h).max(), -.98, .98)
W = (-2.5, -7, -11, -14, -24)
C['common'] = reveal(2.2, .55, [], W, .62, [546, 698], .012)
C['rare'] = reveal(2.9, .95, [], W, .74, [546, 698], .03)
C['epic'] = reveal(3.5, 1.15, [(drum, .05, .3), (fade(pitch(metalH, -7), .8), .05, .35)], (-3, -6, -10, -13, -22), .84, [364, 546, 698], .06)
C['leg'] = reveal(4.5, 1.5, [(drum, .55, .6), (band(steel, 60), .55, .5), (fade(pitch(bell, -10), 2.4), .555, .4, -.15), (band(rev[-int(.55 * SR):], 150), 0, .5)], (-3, -5.5, -9, -12, -20), .92, [273, 364, 546, 698, 819], .19, .5, .5)
C['sec'] = reveal(6., 2., [(drum, 1.1, .8), (sub, 1.1, .6), (steel, 1.1, .6), (fade(pitch(bell, -12), 3), 1.105, .45, -.15), (fade(pitch(bell, -5), 3), 1.11, .28, .2), (band(rev[-int(1.1 * SR):], 150), max(0, 1.1 - len(rev) / SR), .7), (swell([273, 364, 546], 1.05), .02, .5)], (-3.2, -5, -8.5, -11, -18), .96, [182, 273, 364, 546, 698, 1092], .28, .6, 1.05)
# a miss: the lid falls shut and the room goes quiet
C['miss'] = level(tone5(cue(1.6, [(door, 0, .6), (deep, .02, .9), (wood, .02, .8), (fade(pitch(metalH, -7), .4), .02, .7, .1), (fade(pitch(plate, -7), .35), .02, .7, -.1), (soft, .24, .6), (pitch(latch, -5), .25, .4, .2)], .26, HALL), (-2, -8, -11, -13, -21)), .82)

gap, at, t = .12, {}, .5
mark = np.zeros((2, int(.5 * SR))); mark[:, int(.2 * SR):int(.2 * SR) + 40] = .95
buf = [mark]
for k, x in C.items():
    at[k] = [round(t - .2, 4), round(x.shape[1] / SR, 3)]; buf += [x, np.zeros((2, int(gap * SR)))]; t += (x.shape[1] + int(gap * SR)) / SR
y = np.concatenate(buf, 1)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-b:a', '128k', OUT], input=y.T.astype(np.float32).tobytes(), check=True)
print(json.dumps(at).replace('"', '').replace(' ', ''))
if len(sys.argv) > 3:
    import wave
    for k, x in C.items():
        with wave.open(f'{sys.argv[3]}/{k}.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x.T * 32000).astype(np.int16).tobytes())
