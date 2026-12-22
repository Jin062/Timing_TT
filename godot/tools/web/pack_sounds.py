"""Brings the sounds rendered by record_sound.cjs to one common level (their balance is kept) and trims the silence."""
import glob, os, sys, wave
import numpy as np
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../art/audio')
for f in sorted(glob.glob(sys.argv[1] + '/*.wav')):
    n = os.path.basename(f)
    if n == 'bounce_f_2.wav':       # one take with a stray click
        continue
    w = wave.open(f); r = w.getframerate()
    a = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    a = a * (1.8 if n.startswith(('clutch', 'whoomp')) else 7.0)
    m = np.abs(a).max()
    if m > .95: a = a * .95 / m
    loud = np.nonzero(np.abs(a) > .0012)[0]
    if len(loud) == 0: print('silent', n); continue
    a = a[max(0, loud[0] - 20):loud[-1] + 200]
    k = min(200, len(a)); a[-k:] *= np.linspace(1, 0, k)
    if n.startswith('ui_'): n = n.replace('.wav', '_0.wav')
    o = wave.open(f'{out}/{n}', 'wb'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(r)
    o.writeframes((a * 32767).astype(np.int16).tobytes()); o.close()
    print(n, round(len(a) / r, 2), round(float(np.abs(a).max()), 2), end=' | ')
