# Trilha de efeitos + torcida do vídeo Barbados x Granada (a narração entra na mixagem final pelo ffmpeg).
# uso: python3 audio_film.py saida.wav
import sys, wave
import numpy as np

SR = 48000; DUR = 38.5; N = int(SR * DUR)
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
keys = [(0, .5), (0.75, .5), (0.85, 1.0), (1.4, .7), (2.1, .45), (4.78, .9), (6.18, .08), (8.6, .4), (16.14, .3), (18.1, .4), (21.5, .5), (25.2, .5), (26.3, .9), (28.42, .2), (28.6, .1), (38.5, .1)]
lvl = np.interp(t, [k[0] for k in keys], [k[1] for k in keys])
out += crowd * lvl * 0.5
add(0.42, thump(70, 0.3, 1.0), 0.9); add(0.82, net(), 0.75)
for at in [1.0, 2.1, 4.78, 6.18, 8.6, 11.8, 12.9, 13.58, 16.14, 18.1, 21.52, 25.24, 26.3, 27.4]: add(at - 0.18, whoosh(0.32), 0.38)
add(1.62, ding(), 0.3)
for k in range(5): add(2.1 + k * 0.55, thump(150, 0.08, 0.35), 0.35)
for k in range(4): add(8.6 + k * 0.8, thump(150, 0.08, 0.35), 0.4)
add(12.1, thump(140, 0.08, 0.4), 0.45); add(13.2, thump(140, 0.08, 0.4), 0.45)
for k in range(60): add(18.14 + k * 0.031, beep(2200, 0.02), 0.05)
add(20.0, beep(1000, 0.3), 0.3)
# "olé!" da torcida a cada passe do bobinho
for k in range(6):
    at = 21.52 + k * 0.6 + 0.2; x = tt(0.5); env = np.sin(np.pi * x / 0.5) ** 1.5
    add(at, (band(rng.standard_normal(len(x)), 300, 1400) * 0.8 + np.sin(2 * np.pi * (420 - 120 * x) * x) * 0.25) * env, 0.6)
add(25.5, whistle(0.25), 0.22); add(25.8, whistle(0.25), 0.22); add(26.0, whistle(0.6), 0.22)
add(28.42, whoosh(0.5, 200, 8000), 0.45); add(28.81, thump(120, 0.2, 0.2), 0.5); add(29.42, pop(), 0.5); add(34.62, pop(), 0.35); add(34.65, chime(), 0.3)

out = out / np.max(np.abs(out)) * 0.9
out = np.tanh(out * 1.3) / np.tanh(1.3)
fade = np.ones(N); fade[-int(0.6 * SR):] = np.linspace(1, 0, int(0.6 * SR)); out *= fade
st = np.stack([out, np.roll(out, 240) * 0.96], 1)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print('ok')
