#!/usr/bin/env bash
# Downloads the CC0 Poly Haven HDRIs this backdrop uses into ./assets (not committed).
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)/assets"; mkdir -p "$D/hdri"
python3 - "$D" <<'PY'
import json, os, subprocess, sys
base = sys.argv[1]
def get(url, path):
    if not os.path.exists(path): subprocess.run(['curl', '-s', '-L', '-o', path, url], check=True)
def api(i): return json.loads(subprocess.run(['curl', '-s', f'https://api.polyhaven.com/files/{i}'], capture_output=True, check=True).stdout)
for h in ['small_empty_room_4', 'sunset_jhbcentral', 'wide_street_01', 'comfy_cafe', 'vignaioli_night', 'rooftop_night', 'kiara_1_dawn', 'modern_bathroom', 'meadow']:
    f = api(h); get(f['hdri']['2k']['hdr']['url'], f'{base}/hdri/{h}_2k.hdr'); get(f['tonemapped']['url'], f'{base}/hdri/{h}_tonemapped.jpg')
PY
