# Soundtrack for "Redline on day one": engine synthesised from an RPM curve, SFX + music bed in numpy, mixed under audio/vo.wav.
#   kit/.venv/bin/python audio.py   ->  audio/mix.wav
import numpy as np, soundfile as sf
from scipy import signal

SR = 44100
vo, vsr = sf.read('audio/vo.wav')
if vo.ndim > 1: vo = vo.mean(1)
if vsr != SR: vo = signal.resample_poly(vo, SR, vsr)
DUR = 55.7
N = int(DUR * SR)
rng = np.random.default_rng(3)
T = lambda n: np.arange(n) / SR
def env(n, a=.005, d=.2, curve=4):
    t = T(n); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * curve / max(d, 1e-4))
def place(buf, x, at, g=1.0):
    i = int(at * SR); j = min(len(buf), i + len(x))
    if 0 <= i < len(buf): buf[i:j] += x[:j - i] * g
def bp(x, lo, hi): b, a = signal.butter(2, [lo / (SR / 2), min(hi / (SR / 2), .99)], 'band'); return signal.lfilter(b, a, x)
def lp(x, f): b, a = signal.butter(2, f / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, f): b, a = signal.butter(2, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)
noise = lambda n: rng.standard_normal(n)
def fade(x, a=.05, b=.1):
    n = len(x); t = T(n); return x * np.minimum(1, t / a) * np.minimum(1, (n / SR - t) / b)

# ---------------- engine from an RPM curve (single cylinder four-stroke: one bang every 2 revs) ----------------
def engine(keys, d, chop=None, rough=0.0, g=1.0):
    n = int(d * SR); t = T(n)
    kt, kv = zip(*keys); rpm = np.interp(t, kt, kv)
    f = rpm / 120.0                                         # firing frequency
    ph = np.cumsum(f) / SR
    if rough: ph += rough * np.cumsum(noise(n)) / SR * 3
    fr = ph % 1.0
    bang = np.exp(-fr * (6 + rpm / 900)) * (1 + rough * (rng.random(n) - .5))
    body = sum(np.sin(2 * np.pi * ph * k) / k ** 0.9 for k in range(1, 9))
    x = lp(bang * (0.6 + 0.4 * noise(n)), 1800) * 1.4 + body * 0.25 * bang + hp(noise(n) * bang, 2500) * 0.08 * (rpm / 10000)
    x += np.sin(2 * np.pi * ph * 2) * 0.15                  # exhaust note
    if chop is not None: x *= chop(t)
    return fade(np.tanh(x * 1.2) * g)
limiter = lambda t: 0.25 + 0.75 * (np.sin(2 * np.pi * 9 * t) > -0.2)

# ---------------- SFX ----------------
def whoosh(d=.4):
    n = int(d * SR); k = np.linspace(0, 1, n); e = np.sin(np.pi * k) ** 1.5
    return (bp(noise(n), 300, 1500) * (1 - k) + bp(noise(n), 1500, 6000) * k) * e * 1.4
def thud(f0=60, d=.5, g=1):
    n = int(d * SR); t = T(n); f = f0 * (1 + 1.5 * np.exp(-t * 25))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) + lp(noise(n), 700) * np.exp(-t * 30) * .5) * g
def tink(f=2200, d=.25):
    n = int(d * SR); t = T(n); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 18) * .6
def sparkle(d=.8, n_=8, f0=2600):
    x = np.zeros(int(d * SR))
    for i in range(n_): place(x, tink(f0 + i * 220 + rng.random() * 300, .3) * .5, i * d / n_)
    return x
def click(d=.08):
    n = int(d * SR); t = T(n); return (bp(noise(n), 1500, 6000) * np.exp(-t * 120) + np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 90)) * 1.2
def jingle(d=.5):
    x = np.zeros(int(d * SR))
    for i in range(6): place(x, tink(3200 + rng.random() * 1800, .2) * .6, rng.random() * (d - .2))
    return x
def ding(f=2400, d=.6):
    n = int(d * SR); t = T(n); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.4 * t)) * np.exp(-t * 6) * .7
def pop(d=.18):
    n = int(d * SR); t = T(n); return np.sin(2 * np.pi * np.cumsum(300 + 900 * np.exp(-t * 40)) / SR) * np.exp(-t * 25) * .8
def scrape(d, rate=1.0, bright=1.0):
    n = int(d * SR); t = T(n); m = 0.5 + 0.5 * np.abs(np.sin(np.pi * rate * t))
    return bp(noise(n), 900 * bright, 5000 * bright) * m * .6
def sizzle(d):
    n = int(d * SR); return bp(noise(n), 3000, 9000) * (0.4 + .6 * np.abs(np.sin(np.arange(n) / SR * 23))) * .25
def crunch(d=.9):
    n = int(d * SR); x = np.zeros(n)
    for _ in range(70):
        i = int(rng.random() * (d - .05) * SR); k = int(.025 * SR); x[i:i + k] += bp(noise(k), 1200, 8000) * env(k, .001, .012, 5) * rng.random()
    return x + thud(80, d, .5)[:n]
def screech(d=1.2, f0=2100):
    n = int(d * SR); t = T(n); f = f0 * (1 + .05 * np.sin(2 * np.pi * 31 * t)) * (1 - .25 * t / d)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + .5 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR)
    return fade(x * 0.35 + bp(noise(n), 1500, 5000) * 0.6, .02, .2)
def clank(d=1.0):
    n = int(d * SR); t = T(n); fs = [210, 377, 611, 990]
    return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (4 + i * 2)) / (i + 1) for i, f in enumerate(fs)) + thud(55, d, 1.0)[:n]
def cough(d=.35):
    n = int(d * SR); t = T(n); return bp(noise(n), 250, 2500) * np.exp(-t * 9) * np.minimum(1, t / .01) * 1.4
def hiss(d):
    n = int(d * SR); return fade(bp(noise(n), 2500, 9000) * .35, .15, .2)
def glug(d):
    x = np.zeros(int(d * SR))
    for i in range(int(d * 5)):
        k = int(.12 * SR); t = T(k); place(x, np.sin(2 * np.pi * np.cumsum(140 + 260 * t / .12) / SR) * np.exp(-t * 25) * .5, i / 5 + rng.random() * .05)
    return x + lp(noise(len(x)), 500) * .15
def birds(d):
    x = np.zeros(int(d * SR))
    for _ in range(int(d * 2)):
        k = int(.12 * SR); t = T(k); f = 3200 + rng.random() * 1500 + 1200 * np.sin(2 * np.pi * (14 + rng.random() * 8) * t)
        place(x, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .12) * .25, rng.random() * (d - .2))
    return x
def bell():
    x = np.zeros(int(.8 * SR)); place(x, ding(3100, .5), 0); place(x, ding(3100, .5), .18); return x

sfx = np.zeros(N); eng = np.zeros(N)
# 1-2 hook: idle, rev, needle to the red, limiter
place(eng, engine([(0, 1400), (0.8, 1500), (1.0, 5500), (1.3, 3000), (1.7, 2200), (1.95, 2500), (2.72, 11400), (3.8, 11600)], 3.85, chop=lambda t: np.where(t > 2.75, limiter(t), 1)), 0, 1)
place(sfx, birds(10), 0, .5)
place(sfx, whoosh(.35), 1.75, .5)
# 3-4 dealer
place(eng, engine([(0, 1300), (6, 1300)], 6.3, g=.35), 3.76, 1)
place(sfx, jingle(), 4.9, .8); place(sfx, pop(), 7.76, .9); place(sfx, pop(), 8.72, .9); place(sfx, ding(1800, .5), 8.72, .5)
# 5 visor snap
place(sfx, click(), 10.98, 1.3)
# 6-7 launch + slam
place(eng, engine([(0, 1500), (0.15, 6000), (0.7, 7800), (1.0, 6500), (1.4, 9500), (2.0, 10500), (2.45, 7000), (2.62, 12200), (3.7, 11800)], 3.7, chop=lambda t: np.where(t > 2.7, limiter(t), 1)), 11.5, 1)
place(sfx, screech(.35, 2600), 11.55, .5); place(sfx, whoosh(.6), 11.6, .5); place(sfx, thud(70, .5, 1), 14.16, 1)
# 8 engine reveal: slow mechanical chug
place(sfx, whoosh(.5), 15.05, .6)
place(eng, engine([(0, 900), (3.1, 900)], 3.1, g=.5), 15.2, 1)
place(sfx, sparkle(.6), 17.4, .5)
# 9-11 macro
place(sfx, whoosh(.8), 18.25, .6); place(sfx, sparkle(.9, 10, 3000), 20.1, .45)
for i in range(3): place(sfx, scrape(1.0, 1.0), 21.3 + i * 1.2, .7)
place(sfx, thud(110, .3, .5), 23.6, 1); place(sfx, ding(1500, .8), 24.0, .4)
place(eng, engine([(0, 3000), (.8, 3200)], .85, g=.6), 24.6, 1)
place(sfx, hiss(1.6) * .6, 25.45, .6); place(sfx, sparkle(1.0, 6, 3400), 26.0, .4)
# 12-13 the limit: screaming engine, fast scraping, heat, tearing
place(eng, engine([(0, 11500), (1.0, 11700)], 1.0), 27.12, 1)
place(sfx, scrape(2.96, 13.4, 1.3), 28.08, .9); place(eng, engine([(0, 11500), (6.3, 11600)], 6.3, g=.4), 28.08, 1)
place(sfx, scrape(3.4, 13.4, 1.3), 31.04, .9); place(sfx, sizzle(3.4), 31.04, .9)
place(sfx, crunch(.9), 33.65, 1.2); place(sfx, sparkle(.7, 10, 2000), 33.7, .6)
# 14-15 limiter, cruising, thumbs up
place(eng, engine([(0, 11500), (1.6, 11600)], 1.6, chop=limiter), 34.4, 1)
place(eng, engine([(0, 8000), (1.7, 8200)], 1.7, g=.8), 36.0, 1); place(sfx, whoosh(.5), 36.0, .4); place(sfx, ding(2600, .4), 36.6, .35)
# 16 question
place(sfx, pop(), 37.9, .9)
# 17-20 rough engine, leak hiss, burning, cough, kid's bell
place(eng, engine([(0, 1600), (3.4, 1600)], 3.45, rough=.8, g=.5), 39.12, 1)
place(sfx, hiss(1.5), 41.12, .9); place(sfx, sizzle(.9), 42.64, .9)
place(eng, engine([(0, 2600), (3.04, 2500)], 3.04, rough=1.0, g=.7), 43.52, 1)
place(sfx, cough(), 43.75, 1); place(sfx, cough(.3), 44.08, .8)
place(sfx, bell(), 45.4, .9)
# 21 seize
place(eng, engine([(0, 5000), (1.5, 7500), (2.16, 8000)], 2.16, rough=.3, g=.8), 46.56, 1)
place(sfx, sizzle(2.0), 46.7, .7); place(sfx, lp(noise(int(.5 * SR)), 300) * env(int(.5 * SR), .05, .3, 3) * .8, 48.05, 1)
place(sfx, screech(.45, 1200), 48.7, .8); place(sfx, clank(1.1), 48.72, 1.1); place(sfx, sparkle(.5, 8, 1800), 48.75, .5)
# 22 skid
place(sfx, screech(1.25, 1900), 49.92, 1.0)
# 23-24 oil change and glitter
place(sfx, glug(2.3), 51.3, .8)
place(sfx, sparkle(2.0, 18, 3000), 53.6, .55)

# ---------------- music bed ----------------
def pluck(f, d=.5, g=1.0):
    n = int(d * SR); t = T(n)
    return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * 2 * f * t) + .12 * np.sin(2 * np.pi * 3 * f * t)) * np.exp(-t * 7) * g
def pad(f, d, g=1.0):
    n = int(d * SR); t = T(n); saw = sum(np.sin(2 * np.pi * f * k * t * (1 + .002 * j)) / k for k in (1, 2, 3, 4) for j in (-1, 1))
    return lp(saw, 1200) * np.minimum(1, np.minimum(t, d - t) / .4) * g * .25
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
music = np.zeros(N)
BPM = 112; beat = 60 / BPM
MAJ = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]
MIN = [[45, 48, 52], [41, 45, 48], [43, 47, 50], [40, 44, 47]]
def groove(t0, t1, prog, g=1.0, oct_=12):
    t = t0; i = 0
    while t < t1 - .05:
        ch = prog[(i // 8) % len(prog)]
        if i % 2 == 0: place(music, pluck(NOTE(ch[0] - 12), .6, .9 * g), t)
        place(music, pluck(NOTE(ch[(i * 2) % 3] + oct_), .35, .45 * g), t + (beat / 2 if i % 2 else 0))
        t += beat / 2; i += 1
groove(0.0, 15.1, MAJ, .9)
place(music, pad(NOTE(57), 6.0, .8) + pad(NOTE(64), 6.0, .6), 15.2)          # inside the engine: wonder pad
groove(18.3, 27.0, MAJ[1:] + MAJ[:1], .6, 24)
place(music, pad(NOTE(50), 7.2, 1.0) + pad(NOTE(51), 7.2, .8), 27.12)        # the limit: tense cluster
groove(36.0, 37.6, MAJ, .8)
place(music, pad(NOTE(50), 1.5, 1.0) + pad(NOTE(53), 1.5, .8), 37.68)         # question
groove(39.12, 46.5, MIN, .7)
place(music, pad(NOTE(45), 3.3, 1.2) + pad(NOTE(46), 3.3, .9), 46.56)         # seize: dissonance
place(music, pluck(NOTE(67), .5, 1), 51.2); place(music, pluck(NOTE(72), .6, .8), 51.2)
groove(51.3, 55.2, MAJ, .7)
for i, m in enumerate([72, 76, 79, 84]): place(music, pluck(NOTE(m), .9, .8), 54.75 + i * .12)

# ---------------- mix ----------------
voice = np.zeros(N); voice[:len(vo)] = vo[:N]
voice /= np.max(np.abs(voice)) + 1e-9
frame = int(.05 * SR); rms = np.sqrt(np.convolve(voice ** 2, np.ones(frame) / frame, 'same'))
duck = 1 - 0.55 * np.clip(rms / (rms.max() * .25), 0, 1)
norm = lambda x: x / (np.max(np.abs(x)) + 1e-9)
mix = voice * 1.0 + norm(music) * duck * 0.15 + norm(sfx) * 0.4 + norm(eng) * (0.45 - 0.2 * (1 - duck)) * 0.75
mix[-int(.08 * SR):] *= np.linspace(1, 0, int(.08 * SR))
mix = np.tanh(mix * 1.1) * 0.9
sf.write('audio/mix.wav', np.stack([mix, mix], 1), SR)
print('wrote audio/mix.wav', DUR, 's')
