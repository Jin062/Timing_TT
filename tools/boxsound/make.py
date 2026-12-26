"""Builds public/audio/box.mp3, the sounds of opening a box. The reel ticks are mixed from CC0 recordings; the lid and
the reveals are cut from gemini-case.m4a, which Gemini Omni 1.2 Flash made around those ticks.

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
# the reel: thin and bright, almost nothing low. One pawl is a small rattle of its own: a tap, the snap, a short ring, two soft answers
sw = [trim(load(f'ui-audio/switch{k}.mp3')) for k in (28, 8, 26, 9)]
def ring(hz, sec, g): t = np.arange(int(.12 * SR)) / SR; return g * np.sin(2 * np.pi * hz * t) * np.exp(-6.9 * t / sec) * np.minimum(1, t / .004)
for k in range(8):
    p = rng.uniform(-.35, .35); v = 2 ** (p / 12); s1, s2 = sw[k % 4], sw[(k + 1) % 4]
    x = cue(.36, [(fade(pitch(latch, 2 + p), .02), 0, .28), (pitch(s1, 1 + p), .028, .9), (fade(pitch(latch, p), .04), .029, .6), (ring(4320 * v, .075, .16), .040, 1.), (ring(2710 * v, .03, .12), .030, 1.),
                  (fade(pitch(s2, p), .03), .075, .95, .2), (fade(pitch(s2, -5 + p), .03), .165, .75, -.2), (fade(pitch(s1, -6 + p), .03), .255, .55, .1)], .07, BOOTH)
    C[f'tick{k}'] = level(tone5(x, (-46, -34, -9, -1.5, -8)), .55)
# the lid and the reveals, at the level they had against the ticks in Gemini's mix
import os
G = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'gemini-case.m4a'), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).T.astype(float) * .875
def clip(a, b, semi=0, short=None, gain=1.):  # one piece: shifted, shortened, with soft ends
    x = np.stack([pitch(c[int(a * SR):int(b * SR)], semi) for c in G]) * gain; n = x.shape[1]
    if short: x = x * np.exp(-6.9 * np.maximum(0, np.arange(n) / SR - .15) / short); x = x[:, :min(n, int((short + .15) * SR))]
    e = min(int(.12 * SR), x.shape[1] // 4); x[:, :88] *= np.linspace(0, 1, 88); x[:, -e:] *= np.linspace(1, 0, e); return x
def stack(*xs):
    y = np.zeros((2, max(x.shape[1] for x in xs)))
    for x in xs: y[:, :x.shape[1]] += x
    return y
def cap(x, peak=.97): m = np.abs(x).max(); return x if m <= peak else np.tanh(x / peak) / np.tanh(m / peak) * peak
C['open'] = clip(2.02, 3.0); C['lid'] = clip(2.44, 3.0)
def loud(x, peak, mid=.5):                  # nearly all of it is under 150 Hz: drive it, and add its overtones so small speakers play it too
    x = x / np.abs(x).max(); body = np.tanh(2.6 * x) / np.tanh(2.6); d = 5 * x + .6 * np.abs(x)
    over = np.stack([band(np.tanh(c) - np.tanh(.35 * c), 220, 2600) for c in d]); over *= mid / np.abs(over).max()
    y = body + over; e = min(int(.1 * SR), y.shape[1] // 4); y[:, :88] *= np.linspace(0, 1, 88); y[:, -e:] *= np.linspace(1, 0, e); return y / np.abs(y).max() * peak
C['common'] = loud(clip(8.22, 10, 3, .9), .62); C['rare'] = loud(clip(8.22, 10, 1.5, 1.5), .74); C['epic'] = loud(clip(8.22, 10, 0, 2.4), .85)
C['leg'] = loud(clip(8.22, 10), .95, .6)
C['sec'] = loud(stack(clip(8.22, 10), clip(8.22, 10, -5, None, .8)), .98, .75)
C['miss'] = loud(stack(clip(2.44, 3.0, -4, None, 4.), clip(8.22, 10, -3, .45, .55)), .7, .3)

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
