# HQ demo soundtrack: plucky morning bed + SFX on the action frames, ducked under the voice.
import numpy as np, soundfile as sf
from scipy import signal
SR = 44100
vo, vsr = sf.read('audio/vo.wav')
if vo.ndim > 1: vo = vo.mean(1)
if vsr != SR: vo = signal.resample_poly(vo, SR, vsr)
N = int(10.0 * SR); rng = np.random.default_rng(3); T = lambda n: np.arange(n) / SR
def place(b, x, at, g=1.0):
    i = int(at * SR); j = min(len(b), i + len(x))
    if 0 <= i < len(b): b[i:j] += x[:j - i] * g
def bp(x, lo, hi): b, a = signal.butter(2, [lo / (SR / 2), min(hi / (SR / 2), .99)], 'band'); return signal.lfilter(b, a, x)
def lp(x, f): b, a = signal.butter(2, f / (SR / 2), 'low'); return signal.lfilter(b, a, x)
noise = lambda n: rng.standard_normal(n)
def env(n, a, d, c=5): t = T(n); return np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) * c / d)
def step(g=.35): k = int(.1 * SR); return lp(noise(k), 800) * env(k, .002, .05) * g
def chirp():
    k = int(.11 * SR); t = T(k); f = 3400 + rng.random() * 1400 + 1300 * np.sin(2 * np.pi * (15 + rng.random() * 8) * t)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .11) * .22
def moo(d=1.0):
    n = int(d * SR); t = T(n); f = 105 * (1 + .25 * np.sin(np.pi * t / d)) ; saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return (bp(saw, 200, 900) + .6 * bp(saw, 900, 1600)) * np.sin(np.pi * t / d) ** .6 * 1.4
def caw(d=.35):
    n = int(d * SR); t = T(n); f = 520 * (1 - .3 * t / d); saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return np.tanh(bp(saw + .4 * noise(n), 700, 2600) * 3) * np.sin(np.pi * t / d) * .5
def whistle_tune(at, buf):
    for i, (m, d) in enumerate([(79, .18), (83, .18), (86, .3), (84, .16), (81, .4)]):
        f = 440 * 2 ** ((m - 69) / 12); n = int(d * SR); t = T(n)
        place(buf, np.sin(2 * np.pi * f * t * (1 + .006 * np.sin(2 * np.pi * 6 * t))) * np.sin(np.pi * t / d) ** .5 * .3, at + sum(x[1] for x in [(79, .18), (83, .18), (86, .3), (84, .16), (81, .4)][:i]))
def whoosh(d=.6):
    n = int(d * SR); k = np.linspace(0, 1, n); return (bp(noise(n), 250, 1200) * (1 - k) + bp(noise(n), 1200, 5000) * k) * np.sin(np.pi * k) ** 1.5 * 1.2
def boom_hint(d=1.6):
    n = int(d * SR); t = T(n); return (np.sin(2 * np.pi * 48 * t) * .8 + lp(noise(n), 120) * .6) * np.minimum(1, t / .05) * np.exp(-t * 1.6)
def tick(): k = int(.03 * SR); return bp(noise(k), 2000, 7000) * env(k, .001, .01) * .4
sfx = np.zeros(N)
for i in range(16): place(sfx, chirp(), rng.random() * 6.5, 1)
for i in range(12): place(sfx, step(), 0.15 + i * 0.53)
place(sfx, moo(), 4.45, .55)
whistle_tune(5.6, sfx)
place(sfx, caw(), 6.3, .7)
place(sfx, whoosh(.7), 6.75, .55)
place(sfx, tick(), 7.62, 1); place(sfx, step(.5), 7.66)
place(sfx, boom_hint(), 8.62, 1.0)                     # low pulse with the red glow on "mine."
# music: plucky morning bed in G, stops dead on "mine." then a low drone
def pluck(f, d=.5, g=1.0): n = int(d * SR); t = T(n); return (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) + .1 * np.sin(6 * np.pi * f * t)) * np.exp(-t * 7) * g
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
mus = np.zeros(N); beat = 60 / 108
prog = [[43, 47, 50], [40, 43, 47], [36, 40, 43], [38, 42, 45]]
t, i = 0.0, 0
while t < 8.55:
    ch = prog[(i // 8) % 4]
    if i % 2 == 0: place(mus, pluck(NOTE(ch[0] - 12), .6, .9), t)
    place(mus, pluck(NOTE(ch[(i * 2) % 3] + 12), .35, .45), t + (beat / 2 if i % 2 else 0) * 0)
    t += beat / 2; i += 1
n = int(1.4 * SR); tt = T(n); place(mus, sum(np.sin(2 * np.pi * NOTE(m) * tt) for m in (38, 39)) * np.minimum(1, tt / .2) * np.minimum(1, (1.4 - tt) / .3) * .5, 8.6)
voice = np.zeros(N); voice[:min(N, len(vo))] = vo[:N]; voice /= np.abs(voice).max() + 1e-9
fr = int(.05 * SR); rms = np.sqrt(np.convolve(voice ** 2, np.ones(fr) / fr, 'same')); duck = 1 - .55 * np.clip(rms / (rms.max() * .25), 0, 1)
mus /= np.abs(mus).max() + 1e-9; sfx /= np.abs(sfx).max() + 1e-9
mix = np.tanh((voice + mus * duck * .17 + sfx * .4) * 1.1) * .9
fade = np.ones(N); fade[-int(.25 * SR):] = np.linspace(1, 0, int(.25 * SR)); mix *= fade
sf.write('audio/mix.wav', np.stack([mix, mix], 1), SR); print('ok')
