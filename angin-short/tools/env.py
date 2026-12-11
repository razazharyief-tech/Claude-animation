# compact loudness envelope: python tools/env.py win_s file...
import sys, subprocess, numpy as np
win = float(sys.argv[1])
for f in sys.argv[2:]:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32); w = int(win * 16000); n = len(x) // w
    r = [20 * np.log10(np.sqrt(np.mean(x[i*w:(i+1)*w] ** 2)) + 1e-9) for i in range(n)]
    print(f'== {f.split("/")[-1]} {len(x)/16000:.1f}s :', ' '.join(f'{v:.0f}' for v in r))
