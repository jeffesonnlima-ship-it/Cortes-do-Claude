# Trilha de efeitos + torcida do vídeo Barbados x Granada (a narração entra na mixagem final pelo ffmpeg).
# uso: python3 audio_film.py saida.wav
import sys, wave
import numpy as np

SR = 48000; DUR = 35.5; N = int(SR * DUR)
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
keys = [(0, .6), (2.1, .4), (5.2, .45), (6.9, .5), (7.0, 1.0), (7.5, .7), (8.1, 1.0), (8.6, .4), (10.5, .2), (12.6, .45), (13.5, .5), (13.6, .95), (14.4, .6), (16.3, .75), (17.9, .6), (20.7, .5), (21.9, 1.0), (25.5, .9), (25.6, .08), (35.5, .08)]
lvl = np.interp(t, [k[0] for k in keys], [k[1] for k in keys])
out += crowd * lvl * 0.5
for at in [2.12, 5.2, 7.3, 8.4, 10.5, 12.6, 14.5, 16.26, 17.9, 20.72, 21.88, 23.2, 25.52, 27.8]: add(at - 0.18, whoosh(0.32), 0.38)
for k in range(5): add(2.3 + k * 0.6, thump(300, 0.05, 0.1), 0.12)   # rodinhas da mala
add(6.45, thump(70, 0.3, 1.0), 0.9); add(6.95, net(), 0.75)
add(7.6, thump(65, 0.35, 1.0), 0.9); add(8.15, net(), 0.75)
add(11.4, ding(), 0.2)
add(13.0, thump(70, 0.3, 1.0), 0.9); add(13.55, net(), 0.75)
add(14.95, whistle(0.7), 0.22)
for k in range(10): add(16.3 + k * 0.16, beep(2300, 0.03), 0.05)
for k in range(10): add(17.95 + k * 0.28, thump(60, 0.18, 0.05), 0.55)   # batida do coração
add(20.95, whistle(0.25), 0.22); add(21.25, whistle(0.25), 0.22); add(21.5, whistle(0.7), 0.22)
add(21.88, beep(1200, 0.25), 0.25); add(23.3, chime(), 0.25)
add(30.5, whoosh(0.5, 200, 8000), 0.45); add(30.9, thump(120, 0.2, 0.2), 0.5); add(31.2, pop(), 0.5); add(31.8, pop(), 0.35); add(31.83, chime(), 0.3)

out = out / np.max(np.abs(out)) * 0.9
out = np.tanh(out * 1.3) / np.tanh(1.3)
fade = np.ones(N); fade[-int(0.6 * SR):] = np.linspace(1, 0, int(0.6 * SR)); out *= fade
st = np.stack([out, np.roll(out, 240) * 0.96], 1)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print('ok')
