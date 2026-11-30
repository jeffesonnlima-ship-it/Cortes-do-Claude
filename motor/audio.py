# Gera o áudio de estádio do lance (sem música): torcida, toques na bola, chute, rede, explosão do gol, "whoosh" do replay.
# uso: python3 audio.py saida.wav
import sys, wave
import numpy as np

SR = 48000; DUR = 10.0; N = int(SR * DUR)
rng = np.random.default_rng(3)
t = np.arange(N) / SR

def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc; y[i] = acc
    return y

def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))

def env_at(times, vals):
    return np.interp(t, times, vals)

# mapa tempo do vídeo -> tempo da história (igual ao lance.js)
def tau_main(v):
    if v < 3.35: return v
    if v < 4.15: return 3.35 + (v - 3.35) * 0.35
    if v < 4.5: x = v - 4.15; return 3.63 + 0.35 * x + (0.65 / 0.35) * x * x / 2
    return 3.63 + 0.35 * 0.35 + 0.65 * 0.35 / 2 + (v - 4.5)

# ---- torcida: ruído filtrado em camadas + "ondas" de canto
crowd = band(rng.standard_normal(N), 250, 2600) * 0.5 + band(rng.standard_normal(N), 80, 400) * 0.6
chant = band(rng.standard_normal(N), 300, 1200) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.9 * t)) * 0.35
crowd = crowd + chant
# intensidade: normal -> tensão no chute (abafa na câmera lenta) -> EXPLODE no gol -> replay mais baixo -> comemoração alta
lvl = env_at([0, 3.0, 3.4, 4.0, 4.6, 4.95, 5.1, 6.0, 6.05, 7.6, 8.0, 10],
             [0.35, 0.45, 0.25, 0.18, 0.4, 0.5, 1.0, 0.9, 0.35, 0.4, 0.95, 0.85])
crowd *= lvl
# na câmera lenta o som fica "abafado"
slow = env_at([0, 3.35, 3.5, 4.1, 4.5, 10], [0, 0, 1, 1, 0, 0])
crowd = crowd * (1 - slow) + lowpass(crowd, 500) * slow * 1.6

out = crowd * 0.5

def add(at, sig, gain=1.0):
    i = int(at * SR); n = min(len(sig), N - i)
    if n > 0: out[i:i + n] += sig[:n] * gain

def thump(freq=90, dur=0.12, click=0.6):
    tt = np.arange(int(dur * SR)) / SR
    body = np.sin(2 * np.pi * freq * tt * (1 - tt * 2)) * np.exp(-tt * 40)
    noise = band(rng.standard_normal(len(tt)), 800, 6000) * np.exp(-tt * 120) * click
    return body + noise

# toques de condução (a cada 0.72s da história, no tempo real até 3.35)
for k in range(1, 5):
    v = k * 0.72
    if v < 3.2: add(v, thump(140, 0.08, 0.3), 0.35)
# chute (contato em tau 3.6 -> v ~4.064 na câmera lenta: som grave e "estendido")
add(4.064, thump(70, 0.35, 1.0), 1.1)
# "whoosh" da bola saindo
tt = np.arange(int(0.6 * SR)) / SR
wh = band(rng.standard_normal(len(tt)), 400, 3000) * np.sin(np.pi * tt / 0.6) ** 2
add(4.2, wh, 0.35)
# rede (bola cruza a linha em tau 4.35 -> v ~ 4.98)
tt = np.arange(int(0.5 * SR)) / SR
netsnd = band(rng.standard_normal(len(tt)), 1500, 9000) * np.exp(-tt * 9) + np.sin(2 * np.pi * 60 * tt) * np.exp(-tt * 18) * 0.6
add(5.0, netsnd, 0.7)
# transição do replay: whoosh + "tum"
tt = np.arange(int(0.45 * SR)) / SR
sw = band(rng.standard_normal(len(tt)), 300, 8000) * (tt / 0.45) ** 2
add(5.6, sw, 0.6); add(6.0, thump(55, 0.4, 0.4), 0.9)
# replay: chute e rede de novo (tau 3.6 -> v=6.27; tau 4.35 -> v=7.64)
add(6.27, thump(80, 0.25, 0.7), 0.7); add(7.66, netsnd, 0.45)
# corte para a comemoração
add(8.0, thump(60, 0.3, 0.3), 0.6)

# master: normaliza e limita
out = out / np.max(np.abs(out)) * 0.9
out = np.tanh(out * 1.4) / np.tanh(1.4)
fade = np.ones(N); fade[:int(0.15 * SR)] = np.linspace(0, 1, int(0.15 * SR)); fade[-int(0.3 * SR):] = np.linspace(1, 0, int(0.3 * SR))
out *= fade
st = np.stack([out, np.roll(out, 240) * 0.96], 1)
pcm = (st * 32767).astype(np.int16)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('ok', sys.argv[1])
