# 5 s realistic demo: VO (first sentence) + birdsong ambience, footsteps on dirt, soft plucked bed.
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100; N = int(5.0 * SR); rng = np.random.default_rng(11); T = lambda n: np.arange(n) / SR
vo, vsr = sf.read('../demo-hq/audio/vo.wav')
if vo.ndim > 1: vo = vo.mean(1)
if vsr != SR: vo = signal.resample_poly(vo, SR, vsr)
vo = vo[:int(4.22 * SR)]; vo[-int(.04 * SR):] *= np.linspace(1, 0, int(.04 * SR))
def place(b, x, at, g=1.0):
    i = int(at * SR); j = min(len(b), i + len(x))
    if 0 <= i < len(b): b[i:j] += x[:j - i] * g
def bp(x, lo, hi): b, a = signal.butter(2, [lo / (SR / 2), min(hi / (SR / 2), .99)], 'band'); return signal.lfilter(b, a, x)
def lp(x, f): b, a = signal.butter(2, f / (SR / 2), 'low'); return signal.lfilter(b, a, x)
noise = lambda n: rng.standard_normal(n)
def bird():
    out = np.zeros(int(.6 * SR)); t0 = 0
    for k in range(rng.integers(2, 5)):
        d = .05 + rng.random() * .08; n = int(d * SR); t = T(n); f0 = 2600 + rng.random() * 2200
        f = f0 * (1 + .25 * np.sin(2 * np.pi * (10 + rng.random() * 20) * t)) * (1 + (rng.random() - .5) * .6 * t / d)
        place(out, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 1.2 * .3, t0); t0 += d + rng.random() * .06
    return out
def step(g):
    n = int(.12 * SR); t = T(n); return (bp(noise(n), 300, 3000) * np.exp(-t * 45) + lp(noise(n), 250) * np.exp(-t * 30) * .8) * g
amb = np.zeros(N)
for _ in range(14): place(amb, bird(), rng.random() * 4.6, .5 + rng.random() * .5)
amb += bp(noise(N), 200, 1200) * .015                      # light wind bed
sfx = np.zeros(N)
for i in range(9): place(sfx, step(.45 if i % 2 else .38), 0.18 + i * 0.527)
def pluck(f, d=.6, g=1.0): n = int(d * SR); t = T(n); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 5) * g
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
mus = np.zeros(N); beat = 60 / 96
for i, ch in enumerate([[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57]] * 2):
    tt = i * beat * 1.0
    if tt > 4.7: break
    place(mus, pluck(NOTE(ch[0] - 12), .9, .8), tt)
    for j, m in enumerate(ch): place(mus, pluck(NOTE(m + 12), .5, .35), tt + j * beat / 3)
voice = np.zeros(N); voice[:len(vo)] = vo; voice /= np.abs(voice).max() + 1e-9
fr = int(.05 * SR); rms = np.sqrt(np.convolve(voice ** 2, np.ones(fr) / fr, 'same')); duck = 1 - .5 * np.clip(rms / (rms.max() * .25), 0, 1)
norm = lambda x: x / (np.abs(x).max() + 1e-9)
mix = np.tanh((voice + norm(mus) * duck * .15 + norm(amb) * .22 + norm(sfx) * .3) * 1.1) * .9
mix[-int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR))
sf.write('audio/mix.wav', np.stack([mix, mix], 1), SR); print('ok')
