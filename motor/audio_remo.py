# Trilha de efeitos + torcida do vídeo Barbados x Granada (a narração entra na mixagem final pelo ffmpeg).
# uso: python3 audio_film.py saida.wav
import sys, wave
import numpy as np

SR = 48000; DUR = 41.5; N = int(SR * DUR)
rng = np.random.default_rng(5)
t = np.arange(N) / SR

def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))

out = np.zeros(N)
def add(at, sig, gain=1.0):
    i = int(at * SR); n = min(len(sig), N - i)
    if n > 0 and i >= 0: out[i:i + n] += sig[:n] * gain
def tt(d): return np.arange(int(d * SR)) / SR
def thump(freq=90, dur=0.15, click=0.6):
    x = tt(dur); return np.sin(2 * np.pi * freq * x * (1 - x * 2)) * np.exp(-x * 35) + band(rng.standard_normal(len(x)), 800, 6000) * np.exp(-x * 110) * click
def whoosh(d=0.4, lo=300, hi=6000):
    x = tt(d); return band(rng.standard_normal(len(x)), lo, hi) * np.sin(np.pi * x / d) ** 2
def net():
    x = tt(0.55); return band(rng.standard_normal(len(x)), 1500, 9000) * np.exp(-x * 9) + np.sin(2 * np.pi * 60 * x) * np.exp(-x * 18) * 0.6
def ding():
    x = tt(1.0); return (np.sin(2 * np.pi * 1320 * x) + 0.6 * np.sin(2 * np.pi * 1980 * x) + 0.3 * np.sin(2 * np.pi * 2640 * x)) * np.exp(-x * 4)
def beep(f=1000, d=0.12):
    x = tt(d); return np.sign(np.sin(2 * np.pi * f * x)) * 0.5 * np.exp(-x * 8)
def whistle(d=0.6):
    x = tt(d); env = np.minimum(1, x * 40) * np.minimum(1, (d - x) * 20)
    return np.sin(2 * np.pi * (3100 + 120 * np.sin(2 * np.pi * 38 * x)) * x) * env * (0.8 + 0.2 * np.sin(2 * np.pi * 38 * x))
def pop():
    x = tt(0.12); return np.sin(2 * np.pi * (900 - 4000 * x) * x) * np.exp(-x * 40)
def chime():
    x = tt(0.7); return sum(np.sin(2 * np.pi * f * x) * np.exp(-x * 5) * (x > d) for f, d in [(880, 0), (1108, 0.08), (1318, 0.16)])

# ---- torcida
crowd = band(rng.standard_normal(N), 250, 2600) * 0.5 + band(rng.standard_normal(N), 80, 400) * 0.6
crowd += band(rng.standard_normal(N), 300, 1200) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.9 * t)) * 0.35
keys = [(0, .85), (2.5, .8), (2.6, .3), (5.0, .5), (7.9, .7), (9.8, .2), (15.2, .35), (16.3, .15), (19.0, .3), (20.9, .25), (24.2, .25), (26.0, .45), (28.1, 1.0), (28.9, .6), (29.0, .1), (41.5, .1)]
lvl = np.interp(t, [k[0] for k in keys], [k[1] for k in keys])
out += crowd * lvl * 0.5
for at in [2.56, 3.6, 5.04, 7.9, 9.84, 15.22, 16.3, 18.98, 20.88, 24.2, 26.02]: add(at - 0.18, whoosh(0.36), 0.35)
add(2.95, beep(700, 0.3), 0.3); add(6.9, beep(1200, 0.2), 0.25); add(19.98, beep(600, 0.4), 0.3)
for at in [14.3, 14.75]: add(at - 0.1, whoosh(0.25, 800, 8000), 0.45); add(at, pop(), 0.4)
for k in range(14): add(10.0 + k * 0.22 + rng.random() * 0.05, band(rng.standard_normal(int(0.09 * SR)), 2500, 9000) * np.hanning(int(0.09 * SR)), 0.22)
for k in range(40): add(16.35 + k * 0.065, beep(1800 + (k % 5) * 120, 0.03), 0.06)
for k in range(3):
    x = tt(2.6); add(21.0 + k * 0.2, band(rng.standard_normal(len(x)), 120, 900) * np.sin(np.pi * x / 2.6) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 14 * x))), 0.14)
add(27.2, thump(80, 0.2, 0.6), 0.6); add(27.25, whoosh(0.35, 400, 3000), 0.25); add(28.1, net(), 0.75)
add(28.96, whoosh(0.5, 200, 8000), 0.45); add(29.35, thump(120, 0.2, 0.2), 0.5); add(29.96, pop(), 0.5); add(35.26, pop(), 0.35); add(35.29, chime(), 0.3)

out = out / np.max(np.abs(out)) * 0.9
out = np.tanh(out * 1.3) / np.tanh(1.3)
fade = np.ones(N); fade[-int(0.6 * SR):] = np.linspace(1, 0, int(0.6 * SR)); out *= fade
st = np.stack([out, np.roll(out, 240) * 0.96], 1)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print('ok')
