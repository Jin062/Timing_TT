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

C = {}
C['latch1'] = cue(.55, [(latch, 0, .9, -.35), (band(mclick, 500), .012, .35, -.35), (fade(plate2, .12), .004, .4, -.3), (thud, .004, .35)], .10, BOOTH)
C['latch2'] = cue(.60, [(pitch(latch, -2), 0, .9, .35), (pitch(reload3, -1), .014, .6, .35), (fade(plate, .14), .006, .5, .3), (thud, .006, .5)], .12, BOOTH)
C['open'] = cue(1.9, [(bolt[:int(.4 * SR)], 0, .45), (pitch(unlock, -3), .02, .6), (fade(pitch(plate, -4), .5), .27, .9, -.2), (fade(pitch(metalH, -5), .6), .275, .8, .2), (thud, .27, .7), (deep, .275, .25),
                      (band(whoosh, 250, 5200), .20, .42), (band(slide, 200), .30, .4), (fade(pitch(steel, 3), 1.), .28, .3)], .32, HALL, wetlo=250)
# the reel: a dry, short pawl. Eight takes, so no two neighbours are the same recording
sw = [trim(load(f'ui-audio/switch{k}.mp3')) for k in (28, 8, 26, 9)]; lf = trim(load('interface/click-latch-firm.flac')); rk = trim(load('interface/click-rocker-firm.flac')); stop = trim(load('time/time-stopwatch.flac'))[:int(.03 * SR)]
for k in range(8):
    p = rng.uniform(-.7, .7)
    C[f'tick{k}'] = cue(.13, [(fade(pitch(sw[k % 4], -3 + p), .05), 0, .8), (pitch(lf, -2 - p), 0, .5), (pitch(rk, -1 + p), .001, .75), (fade(pitch(reload3, -4 + p), .03), .001, .22), (fade(pitch(thud, 5 + p), .035), .001, .35)], .10, BOOTH, .8)
C['lock'] = cue(.75, [(trim(load('rpg-audio/doorClose_4.mp3')), 0, .5), (pitch(reload4, -2), .0, .6, .15), (fade(pitch(plate2, -5), .16), .07, .6, -.1), (thud, .07, .5), (pitch(latch, -4), .07, .9), (band(mclick, 700), .075, .4)], .16, BOOTH)
C['heart'] = cue(.75, [(band(deep, None, 160), 0, 1.), (band(deep, None, 130), .24, .7)], 0, peak=.85)
A = 110.
C['common'] = cue(1.2, [(thud, 0, .6), (pitch(latch, -3), 0, .45), (fade(pitch(plate, -2), .25), 0, .5), (band(whoosh, 300, 4500), 0, .22), (trim(load('rpg-audio/bookPlace1.mp3')), .01, .4)] + struck([A * 3], 0, .22, .7), .30, HALL, .62, 220)
C['rare'] = cue(2.0, [(thud, 0, .6), (deep, 0, .3), (fade(pitch(metalM, -4), .4), 0, .5), (fade(pitch(plate, -3), .3), 0, .4), (band(whoosh, 300, 6000), 0, .22)] + struck([A * 2, A * 3], 0, .34, 1.3) + [(shS, .1, .05, .2)], .45, HALL, .74, 200)
C['epic'] = cue(2.8, [(deep, 0, .5), (drum, 0, .2), (band(fade(steel, 1.5), 90), 0, .32), (fade(pitch(metalH, -4), .7), 0, .6), (band(whoosh, 300, 7000), 0, .25)] + struck([A, A * 1.5, A * 2, A * 3], 0, .36, 2., .012) + chord([A * 4, A * 6], .03, .08, .03, 2600) + [(shL, .16, .10, .3), (shS, .25, .06, -.3)], .55, HALL, .84, 170)
C['leg'] = cue(3.8, [(swell([A * 2, A * 3, A * 5.04], .5), 0, .22), (band(rev[-int(.5 * SR):], 200), 0, .25), (sub, .5, .34), (drum, .5, .26), (band(fade(pitch(steel, -2), 2), 90), .5, .3), (fade(pitch(bell, -10), 2.2), .5, .42, -.15), (fade(pitch(bell, -3), 2), .505, .24, .2)]
               + chord([A, A * 2, A * 3, A * 4, A * 5.04, A * 6], .5, .30, .03, 2400) + [(shL, .58, .2, .35), (shS, .72, .09, -.4)], .60, HALL, .92, 160)
C['sec'] = cue(5.4, [(swell([A * 1.5, A * 3, A * 4.5], 1.05), 0, .34), (band(rev[-int(1.05 * SR):], 180), max(0, 1.05 - len(rev) / SR), .4), (sub, 1.05, .42), (drum, 1.05, .34), (band(steel, 90), 1.05, .34), (fade(pitch(bell, -12), 3), 1.05, .5, -.15), (fade(pitch(bell, -5), 3), 1.055, .32, .2)]
               + chord([A * .75, A * 1.5, A * 2.25, A * 3, A * 4.5, A * 6], 1.05, .32, .04, 3000) + chord([A * 6, A * 7.56, A * 9, A * 12], 1.75, .16, .13, 5000) + [(shL, 1.12, .26, .4), (shS, 1.3, .14, -.4), (shL, 2.1, .16, -.3)], .72, HALL, .95, 150)
# a miss is a lid shut in your face and an empty room, no tune
C['miss'] = cue(1.7, [(door, 0, .8), (fade(pitch(metalH, -7), .5), .02, .9, .1), (fade(pitch(plate, -7), .4), .02, .8, -.1), (thud, .02, .7), (deep, .025, .4), (pitch(latch, -5), .17, .35, .2)], .34, HALL, .86, 200)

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
