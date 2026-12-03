# Measure recordings without listening: per 0.25 s window -> loudness (dBFS RMS) and spectral centroid (Hz).
#   python tools/analyze_real.py file [file...]
import sys, subprocess, numpy as np
def load(f, sr=48000):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32), sr
for f in sys.argv[1:]:
    x, sr = load(f); w = int(0.25 * sr); n = len(x) // w
    rows = []
    for i in range(n):
        s = x[i * w:(i + 1) * w]; rms = 20 * np.log10(np.sqrt(np.mean(s ** 2)) + 1e-9)
        sp = np.abs(np.fft.rfft(s * np.hanning(len(s)))); fr = np.fft.rfftfreq(len(s), 1 / sr)
        cen = (sp * fr).sum() / (sp.sum() + 1e-9)
        rows.append((rms, cen))
    print(f'== {f.split("/")[-1]}  {len(x)/sr:.2f}s  peak {20*np.log10(np.abs(x).max()+1e-9):.1f} dBFS')
    print('   ' + ' '.join(f'{r:4.0f}' for r, _ in rows))
    print('   ' + ' '.join(f'{c/1000:4.1f}' for _, c in rows))
