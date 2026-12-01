# Trilha de efeitos + torcida do vídeo Tailândia x Indonésia (a narração entra na mixagem final pelo ffmpeg).
# uso: python3 audio_film.py saida.wav
import sys, wave
import numpy as np

SR = 48000; DUR = 53.0; N = int(SR * DUR)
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
keys = [(0, .4), (3.4, .35), (6.3, .5), (9.7, .2), (15.6, .3), (17.9, .4), (20.4, .55), (21.8, .4), (26.5, .5), (28.2, .25), (28.4, .9), (28.7, .4), (32.6, .6),
        (34.7, .7), (36.3, .4), (41.1, .15), (53, .1)]
lvl = np.interp(t, [k[0] for k in keys], [k[1] for k in keys])
out += crowd * lvl * 0.5
# passes do gancho (0.85 s)
for k in range(4): add(k * 0.85 + 0.03, thump(150, 0.08, 0.35), 0.4)
for at in [3.5, 4.6, 6.36, 8.06, 9.76, 12.28, 15.64, 17.88, 21.78, 24.3, 26.54, 32.62, 34.68, 36.32, 37.5, 38.28, 39.72]: add(at - 0.18, whoosh(0.36), 0.35)
for base, n in [(9.8, 12), (12.3, 16)]:
    for k in range(n): add(base + k * 0.16 + rng.random() * 0.05, band(rng.standard_normal(int(0.09 * SR)), 2500, 9000) * np.hanning(int(0.09 * SR)), 0.22)
for k in range(15): add(17.9 + k * 0.17, beep(2400, 0.03), 0.05)
add(20.42, beep(1200, 0.2), 0.25)
add(23.75, thump(150, 0.08, 0.3), 0.45)          # domina a bola
add(25.25, ding() * 0.0, 0)                       # (sem lâmpada)
add(27.3, thump(70, 0.35, 1.0), 1.0); add(27.45, whoosh(0.5, 400, 3000), 0.3); add(28.22, net(), 0.7)
add(28.55, whoosh(0.45, 300, 8000), 0.5); add(28.74, thump(55, 0.4, 0.4), 0.8); add(28.88, thump(80, 0.25, 0.7), 0.55); add(30.56, net(), 0.45)
add(32.62, whistle(0.5), 0.2); add(32.95, whistle(0.5), 0.2); add(33.3, whistle(1.0), 0.2)
add(36.32, beep(900, 0.25), 0.25); add(38.28, beep(900, 0.25), 0.25)
add(41.16, whoosh(0.5, 200, 8000), 0.45); add(41.55, thump(120, 0.2, 0.2), 0.5); add(42.36, pop(), 0.5); add(47.35, pop(), 0.35); add(47.38, chime(), 0.3)

out = out / np.max(np.abs(out)) * 0.9
out = np.tanh(out * 1.3) / np.tanh(1.3)
fade = np.ones(N); fade[-int(0.6 * SR):] = np.linspace(1, 0, int(0.6 * SR)); out *= fade
st = np.stack([out, np.roll(out, 240) * 0.96], 1)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes())
print('ok')
