#!/usr/bin/env python3
"""Deterministic mixer for a JSON sound design built ONLY from real recordings (the real-sound method):
code trims, fades, levels, pans, EQs, pitches by resampling, glides, shapes gain, loops beds and places sounds
on the picture's cue times. It never generates a sound.

    python tools/realmix.py audio/sounddesign.json  ->  audio/real_mix.wav (+ report json)

Design keys (subset of the real-sound skill's format):
  samples: name -> {file, start, end, mono, eq:{hp,lp,hp_order,lp_order}, pitch, glide:[a,b], env:[[t,dB]..],
                    norm_peak_db, fade_in, fade_out, gain_db}
  place:   [{sample, at, gain_db, pan, align: attack|peak|start|end, bus}]
  ambience:[{file, src_start, src_end, at, until, fade_in, fade_out, gain_db, eq, bus, pitch}]   (looped, 1.5 s xfade)
  music:   {file, gain_db, segments:[{src_from, src_to, at, until?, fade_in, fade_out}]}            (loops src window to `until`)
  buses:   {sfx|amb|music: {gain_db, auto:[[t,dB]..]}}
  voice:   {file, gain_db, duck: {music: dB, sfx: dB, amb: dB}}
"""
import json, os, subprocess, sys
import numpy as np
from scipy import signal

SR = 48000
_cache = {}


def load(path):
    if path not in _cache:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
        _cache[path] = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    return _cache[path]


def eq(x, e):
    if not e: return x
    if e.get('hp'): x = signal.sosfilt(signal.butter(e.get('hp_order', 2), e['hp'], 'high', fs=SR, output='sos'), x, axis=0)
    if e.get('lp'): x = signal.sosfilt(signal.butter(e.get('lp_order', 2), e['lp'], 'low', fs=SR, output='sos'), x, axis=0)
    return x


def varispeed(x, semis_start, semis_end=None):
    """tape-style pitch: read position advances by 2^(semis/12) per output sample (linear interpolation)"""
    if semis_end is None: semis_end = semis_start
    if semis_start == 0 and semis_end == 0: return x
    n_in = len(x); pos = [0.0]; out_len_est = int(n_in / 2 ** (min(semis_start, semis_end) / 12)) + 2
    k = np.linspace(0, 1, out_len_est)
    rate = 2 ** ((semis_start + (semis_end - semis_start) * k) / 12)
    p = np.concatenate([[0], np.cumsum(rate)[:-1]])
    p = p[p < n_in - 1]
    i = p.astype(int); f = (p - i)[:, None]
    return x[i] * (1 - f) + x[i + 1] * f


def fades(x, fi, fo):
    n = len(x)
    a = min(n, int(fi * SR)); b = min(n, int(fo * SR))
    if a > 0: x[:a] *= (0.5 - 0.5 * np.cos(np.linspace(0, np.pi, a)))[:, None]
    if b > 0: x[n - b:] *= (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, b)))[:, None]
    return x


def env_gain(n, pts):
    t = np.arange(n) / SR; tt, db = zip(*pts)
    return (10 ** (np.interp(t, tt, db) / 20))[:, None]


def build_sample(s):
    x = load(s['file']); a = int(s.get('start', 0) * SR); b = int(s['end'] * SR) if 'end' in s else len(x)
    x = x[a:b].copy()
    if s.get('mono'): x[:] = x.mean(1, keepdims=True)
    x = eq(x, s.get('eq'))
    if s.get('glide'): x = varispeed(x, *s['glide'])
    elif s.get('pitch'): x = varispeed(x, s['pitch'])
    if s.get('env'): x = x * env_gain(len(x), s['env'])
    if 'norm_peak_db' in s: x = x / (np.abs(x).max() + 1e-12) * 10 ** (s['norm_peak_db'] / 20)
    x = fades(x, s.get('fade_in', 0.002), s.get('fade_out', 0.012))
    return x * 10 ** (s.get('gain_db', 0) / 20)


def anchor(x, how):
    m = np.abs(x).max(1)
    if how == 'start': return 0
    if how == 'end': return len(x)
    if how == 'peak':
        w = int(0.005 * SR); e = np.convolve(m, np.ones(w) / w, 'same'); return int(e.argmax())
    pk = m.max(); return int(np.argmax(m >= pk * 0.1))       # attack: first sample within 20 dB of the peak


def loop_bed(x, n, xf=1.5):
    """fill n samples from x, looping with an equal-power crossfade"""
    if len(x) >= n: return x[:n].copy()
    f = min(int(xf * SR), len(x) // 3); out = np.zeros((n, 2)); pos = 0; first = True
    up = np.sin(np.linspace(0, np.pi / 2, f))[:, None]; dn = np.cos(np.linspace(0, np.pi / 2, f))[:, None]
    while pos < n:
        seg = x.copy()
        if not first: seg[:f] *= up
        seg[-f:] *= dn
        end = min(n, pos + len(seg)); out[pos:end] += seg[:end - pos]
        pos += len(seg) - f; first = False
    return out


def pan(x, p):
    if not p: return x
    a = (p + 1) * np.pi / 4; return x * np.array([np.cos(a), np.sin(a)]) * np.sqrt(2)


def main(design_path, out='audio/real_mix.wav'):
    D = json.load(open(design_path)); dur = D['duration']; N = int(dur * SR)
    buses = {k: np.zeros((N, 2)) for k in ('sfx', 'amb', 'music')}
    samples = {k: build_sample(v) for k, v in D['samples'].items() if not k.startswith('_')}
    report = {'placements': [], 'files_used': set()}

    def add(bus, x, at):
        i = int(round(at * SR))
        if i < 0: x = x[-i:]; i = 0
        j = min(N, i + len(x));
        if j > i: buses[bus][i:j] += x[:j - i]

    for p in D.get('place', []):
        x = samples[p['sample']] * 10 ** (p.get('gain_db', 0) / 20)
        x = pan(x, p.get('pan', 0)); at = p['at'] - anchor(x, p.get('align', 'attack')) / SR
        add(p.get('bus', 'sfx'), x, at)
        report['placements'].append({'t': p['at'], 'sample': p['sample'], 'gain_db': p.get('gain_db', 0)})
        report['files_used'].add(D['samples'][p['sample']]['file'])
    for a in D.get('ambience', []):
        src = load(a['file']); s0 = int(a.get('src_start', 0) * SR); s1 = int(a['src_end'] * SR) if 'src_end' in a else len(src)
        x = eq(src[s0:s1].copy(), a.get('eq'))
        if a.get('pitch'): x = varispeed(x, a['pitch'])
        n = int((a['until'] - a['at']) * SR); x = loop_bed(x, n)
        x = fades(x, a.get('fade_in', 1.0), a.get('fade_out', 1.0)) * 10 ** (a.get('gain_db', 0) / 20)
        if a.get('auto'): x = x * env_gain(len(x), [(t - a['at'], d) for t, d in a['auto']])
        add(a.get('bus', 'amb'), x, a['at']); report['files_used'].add(a['file'])
    m = D.get('music')
    if m:
        src = load(m['file'])
        for s in m['segments']:
            x = src[int(s['src_from'] * SR):int(s['src_to'] * SR)].copy()
            n = int(((s.get('until') or (s['at'] + len(x) / SR)) - s['at']) * SR)
            x = loop_bed(x, n, xf=0.02)                  # bar-aligned loop: a tiny crossfade at the bar line
            x = fades(x, s.get('fade_in', 0.01), s.get('fade_out', 0.08)) * 10 ** (s.get('gain_db', 0) / 20)
            add('music', x * 10 ** (m.get('gain_db', 0) / 20), s['at'])
        report['files_used'].add(m['file'])
    for k, b in D.get('buses', {}).items():
        if k.startswith('_'): continue
        if b.get('auto'): buses[k] *= env_gain(N, b['auto'])
        buses[k] *= 10 ** (b.get('gain_db', 0) / 20)
    v = D.get('voice')
    mix = buses['sfx'] + buses['amb'] + buses['music']
    if v:
        vo = load(v['file'])[:N]; voice = np.zeros((N, 2)); voice[:len(vo)] = vo
        voice = voice / (np.abs(voice).max() + 1e-9) * 10 ** (v.get('gain_db', -3) / 20)
        w = int(0.06 * SR); c2 = np.concatenate([[0], np.cumsum(voice[:, 0] ** 2)]); i0 = np.clip(np.arange(N) - w // 2, 0, N); i1 = np.clip(np.arange(N) + w // 2, 0, N); r = np.sqrt((c2[i1] - c2[i0]) / np.maximum(1, i1 - i0)); on = np.clip(r / (r.max() * 0.2), 0, 1)
        sm = int(v.get('duck_smooth', 0.12) * SR); cs = np.concatenate([[0], np.cumsum(on)]); lo = np.clip(np.arange(len(on)) - sm // 2, 0, len(on)); hi = np.clip(np.arange(len(on)) + sm // 2, 0, len(on)); on = ((cs[hi] - cs[lo]) / np.maximum(1, hi - lo))[:, None]   # smooth the duck (moving average)
        du = v.get('duck', {})
        mix = sum(buses[k] * 10 ** (du.get(k, 0) * on / 20) for k in buses) + voice
    for k in buses:
        sf_write(f'audio/real_stems_{k}.wav', buses[k])
    sf_write(out, mix)
    report['files_used'] = sorted(report['files_used'])
    report['bus_peak_dbfs'] = {k: round(20 * np.log10(np.abs(b).max() + 1e-12), 1) for k, b in buses.items()}
    json.dump(report, open(os.path.splitext(out)[0] + '_report.json', 'w'), indent=1)
    print('wrote', out, report['bus_peak_dbfs'], len(report['placements']), 'placements')


def sf_write(path, x):
    import soundfile as sf
    sf.write(path, x.astype(np.float32), SR, subtype='FLOAT')


if __name__ == '__main__':
    main(*sys.argv[1:])
