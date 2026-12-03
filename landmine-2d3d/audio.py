# Soundtrack for "Otto's field": music bed + SFX synthesised in code, placed in voiceover seconds, mixed under audio/vo.wav.
#   kit/.venv/bin/python audio.py   ->  audio/mix.wav
import numpy as np, soundfile as sf
from scipy import signal

SR = 44100
vo, vsr = sf.read('audio/vo.wav')
if vo.ndim > 1: vo = vo.mean(1)
if vsr != SR: vo = signal.resample_poly(vo, SR, vsr)
DUR = len(vo) / SR + 0.6
N = int(DUR * SR)
rng = np.random.default_rng(7)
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

# ---------------- SFX ----------------
def whoosh(d=.4):
    n = int(d * SR); k = np.linspace(0, 1, n); e = np.sin(np.pi * k) ** 1.5
    return (bp(noise(n), 300, 1500) * (1 - k) + bp(noise(n), 1500, 6000) * k) * e * 1.4
def thud(f0=60, d=.5, g=1):
    n = int(d * SR); t = T(n); f = f0 * (1 + 1.5 * np.exp(-t * 25))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7) + lp(noise(n), 700) * np.exp(-t * 30) * .5) * g
def explosion(d=2.6):
    n = int(d * SR); t = T(n)
    body = lp(noise(n), 400) * np.exp(-t * 2.2) * 2.2 + lp(noise(n), 2500) * np.exp(-t * 6) * 0.9
    sub = np.sin(2 * np.pi * np.cumsum(45 * (1 + 2 * np.exp(-t * 8))) / SR) * np.exp(-t * 2.5) * 1.4
    rattle = np.zeros(n)
    for _ in range(40):                                              # debris pattering down
        i = int((0.4 + rng.random() * 1.8) * SR); k = int(.03 * SR)
        if i + k < n: rattle[i:i + k] += bp(noise(k), 800, 4000) * env(k, .001, .02, 6) * (0.2 + rng.random() * .3)
    return np.tanh((body + sub + rattle) * 1.3)
def tink(f=2200, d=.25):
    n = int(d * SR); t = T(n); return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 18) * .6
def clang(d=1.2):
    n = int(d * SR); t = T(n); fs = [310, 487, 811, 1270, 1730]
    return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (3 + i * 1.5)) / (i + 1) for i, f in enumerate(fs)) * .9 + thud(90, d, .6)[:n]
def crumble(d=1.2):
    n = int(d * SR); x = np.zeros(n)
    for _ in range(60):
        i = int(rng.random() * (d - .05) * SR); k = int(.02 * SR); x[i:i + k] += bp(noise(k), 1500, 7000) * env(k, .001, .01, 5) * rng.random()
    return x * .8
def boing(f=180, d=.45):
    n = int(d * SR); t = T(n); fr = f * (1 + .6 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 6)) * (1 + t * 1.5)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 6) * .7
def pop(d=.18):
    n = int(d * SR); t = T(n); return np.sin(2 * np.pi * np.cumsum(300 + 900 * np.exp(-t * 40)) / SR) * np.exp(-t * 25) * .8
def bleat(d=.7):
    n = int(d * SR); t = T(n); f = 330 * (1 + .04 * np.sin(2 * np.pi * 13 * t)) * (1 - .15 * t)
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return (bp(saw, 600, 1300) + .5 * bp(saw, 2200, 3200)) * np.minimum(1, t / .05) * np.exp(-t * 2.5) * 1.6
def engine(d, f0=38):
    n = int(d * SR); t = T(n)
    pulses = (np.sin(2 * np.pi * f0 / 3 * t) > .6).astype(float)
    x = lp(noise(n) * (0.3 + pulses), 300) * 1.2 + np.sin(2 * np.pi * f0 * t) * .3
    e = np.minimum(1, t / .3) * np.minimum(1, (d - t) / .2)
    return x * e
def projector(d):
    n = int(d * SR); t = T(n); clack = (np.sin(2 * np.pi * 24 * t) > .9).astype(float)
    return (hp(noise(n), 2000) * .12 + bp(noise(n) * clack, 1000, 5000) * .5) * np.minimum(1, t / .2) * np.minimum(1, (d - t) / .2)
def whistle(d, f1=1400, f2=700):
    n = int(d * SR); t = T(n); f = np.linspace(f1, f2, n) * (1 + .02 * np.sin(2 * np.pi * 7 * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) * .35
def chirp_birds(d):
    x = np.zeros(int(d * SR))
    for _ in range(int(d * 2.2)):
        k = int(.12 * SR); t = T(k); f = 3200 + rng.random() * 1500 + 1200 * np.sin(2 * np.pi * (14 + rng.random() * 8) * t)
        place(x, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / .12) * .25, rng.random() * (d - .2))
    return x
def crickets(d):
    n = int(d * SR); t = T(n); g = (np.sin(2 * np.pi * 30 * t) > 0) * (np.sin(2 * np.pi * 1.1 * t) > -.2)
    return np.sin(2 * np.pi * 4300 * t) * g * .09
def beep(f=1250, d=.09):
    n = int(d * SR); t = T(n); return np.sin(2 * np.pi * f * t) * np.minimum(1, np.minimum(t, d - t) / .005) * .35
def sizzle(d):
    n = int(d * SR); return bp(noise(n), 3000, 9000) * (0.4 + .6 * np.abs(np.sin(np.arange(n) / SR * 23))) * .18
def click(d=.08):
    n = int(d * SR); t = T(n); return (bp(noise(n), 1500, 6000) * np.exp(-t * 120) + np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 90)) * 1.2
def sparkle(d=.8):
    x = np.zeros(int(d * SR))
    for i in range(8): place(x, tink(2600 + i * 220, .3) * .5, i * .07)
    return x
def step(g=.35):
    k = int(.09 * SR); return lp(noise(k), 900) * env(k, .002, .04, 5) * g

sfx = np.zeros(N)
# 1. dawn walk
place(sfx, chirp_birds(6.0), 0.0, .8)
for i in range(9): place(sfx, step(), 0.25 + i * 0.61)
place(sfx, whoosh(.5), 3.7, .35)                                 # camera sinks
# 2. flashback
place(sfx, whoosh(.5), 5.85, .5); place(sfx, projector(5.9), 6.08, 1)
for i in range(7): place(sfx, thud(110, .25, .35), 6.3 + i * 0.35)        # mines set down
for i in range(10): place(sfx, bp(noise(int(.15 * SR)), 300, 2500) * env(int(.15 * SR), .005, .08, 4) * .4, 6.2 + i * 0.32)  # shovels
place(sfx, whistle(1.8, 600, 1500) * .5, 10.2, 1)                # time-lapse shimmer
# 3. helmet taps + crumble
for tt in (13.6, 14.3, 15.5): place(sfx, tink(1700), tt, 1)
place(sfx, crumble(1.3), 15.7, 1)
# 4. goat
place(sfx, bleat(), 17.6, .8); place(sfx, boing(240), 18.88, .8); place(sfx, bleat(.5), 19.9, .6)
# 5-6. tractor + blast + wheel on roof
place(sfx, sparkle(), 21.4, .7); place(sfx, engine(1.6), 22.75, .8)
place(sfx, explosion(), 24.3, 1.25); place(sfx, whistle(1.9, 1500, 600), 24.45, .8); place(sfx, clang(), 26.32, 1)
# 7. eyebrows
place(sfx, sizzle(2.0), 26.8, 1); place(sfx, pop(.12), 27.7, .4)
# 8. question
place(sfx, whoosh(.6), 28.6, .45)
# 9. mechanism
place(sfx, whoosh(.45), 32.15, .4)
for tt in (34.98, 35.58): place(sfx, boing(200), tt, .7)
place(sfx, pop(), 36.24, .9); place(sfx, thud(50, .6, .9), 36.3, 1); place(sfx, pop(), 37.68, .9); place(sfx, thud(70, .4, .6), 37.75, 1)
place(sfx, lp(noise(int(.5 * SR)), 300) * env(int(.5 * SR), .05, .3, 3) * .4, 38.4, 1)   # creak/press
# 10. glow hum
n = int(2.7 * SR); t = T(n); place(sfx, np.sin(2 * np.pi * 70 * t) * (0.5 + .5 * np.sin(2 * np.pi * .9 * t)) * np.minimum(1, t / .4) * .25, 39.04)
# 11. the movie version
place(sfx, projector(2.96), 41.76, 1); place(sfx, click(), 43.36, 1.2)
# 12. reality
place(sfx, engine(1.0, 34), 44.72, .6); place(sfx, thud(80, .3, .7), 45.68, 1); place(sfx, explosion(), 46.32, 1.25)
# 13. deminers' detector
for i in range(14): place(sfx, beep(), 47.2 + i * 0.36, .55)
for i in range(10): place(sfx, beep(1500, .06), 51.84 + i * 0.13, .6)
# 14. sunset
place(sfx, crickets(5.4), 53.2, .8)
for i in range(3): place(sfx, step(), 53.4 + i * 0.6)
place(sfx, step(.45), 57.15)

# ---------------- music bed ----------------
def pluck(f, d=.5, g=1.0):
    n = int(d * SR); t = T(n)
    return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * 2 * f * t) + .12 * np.sin(2 * np.pi * 3 * f * t)) * np.exp(-t * 7) * g
def pad(f, d, g=1.0):
    n = int(d * SR); t = T(n); saw = sum(np.sin(2 * np.pi * f * k * t * (1 + .002 * j)) / k for k in (1, 2, 3, 4) for j in (-1, 1))
    return lp(saw, 1200) * np.minimum(1, np.minimum(t, d - t) / .4) * g * .25
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
music = np.zeros(N)
BPM = 104; beat = 60 / BPM
MAJ = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]     # C Am F G
MIN = [[45, 48, 52], [41, 45, 48], [43, 47, 50], [40, 44, 47]]     # Am F G E
def groove(t0, t1, prog, g=1.0, oct_=12):
    t = t0; i = 0
    while t < t1 - .05:
        ch = prog[(i // 8) % len(prog)]
        if i % 2 == 0: place(music, pluck(NOTE(ch[0] - 12), .6, .9 * g), t)              # bass on beats
        place(music, pluck(NOTE(ch[(i * 2) % 3] + oct_), .35, .45 * g), t + (beat / 2 if i % 2 else 0))
        t += beat / 2; i += 1
groove(0.0, 6.0, MAJ, .8)
place(music, pad(NOTE(57), 6.0, .9) + pad(NOTE(60), 6.0, .7), 6.08)          # flashback: slow minor pad
groove(6.08, 12.0, MIN, .45, 0)
groove(12.0, 24.2, MAJ, 1.0)
# blast: music drops out 24.3 -> 26.8, back with a comic sting
place(music, pluck(NOTE(67), .5, 1), 26.75); place(music, pluck(NOTE(72), .6, .8), 26.75)
groove(27.2, 28.7, MAJ, .6)
place(music, pad(NOTE(50), 3.5, 1.1) + pad(NOTE(53), 3.5, .8), 28.8)           # question: tense drone
groove(32.3, 41.6, MAJ[1:] + MAJ[:1], .8)
place(music, pad(NOTE(45), 3.0, 1.2) + pad(NOTE(46), 3.0, .9), 41.76)          # movie: dissonant tremolo
groove(44.72, 46.25, MIN, .6)
groove(47.0, 53.1, MAJ, .85)
place(music, pad(NOTE(48), 5.0, .9) + pad(NOTE(52), 5.0, .7) + pad(NOTE(55), 5.0, .6), 53.2)  # sunset
for i, m in enumerate([67, 64, 60]): place(music, pluck(NOTE(m), 1.2, .8), 56.9 + i * .25)

# ---------------- mix ----------------
voice = np.zeros(N); voice[:len(vo)] = vo
voice /= np.max(np.abs(voice)) + 1e-9
frame = int(.05 * SR); rms = np.sqrt(np.convolve(voice ** 2, np.ones(frame) / frame, 'same'))
duck = 1 - 0.55 * np.clip(rms / (rms.max() * .25), 0, 1)                   # music ducks under speech
music = music / (np.max(np.abs(music)) + 1e-9)
sfx = sfx / (np.max(np.abs(sfx)) + 1e-9)
mix = voice * 1.0 + music * duck * 0.16 + sfx * 0.42
mix = np.tanh(mix * 1.1) * 0.9
sf.write('audio/mix.wav', np.stack([mix, mix], 1), SR)
print('wrote audio/mix.wav', round(DUR, 2), 's')
