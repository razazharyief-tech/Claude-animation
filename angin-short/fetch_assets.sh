#!/usr/bin/env bash
# Downloads the CC0 Poly Haven assets this short uses into ./assets (not committed).
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)/assets"; mkdir -p "$D"
python3 - "$D" <<'PY'
import json, os, subprocess, sys
base = sys.argv[1]
def get(url, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if not os.path.exists(path): subprocess.run(['curl', '-s', '-L', '-o', path, url], check=True)
def api(i): return json.loads(subprocess.run(['curl', '-s', f'https://api.polyhaven.com/files/{i}'], capture_output=True, check=True).stdout)
for h in ['courtyard', 'suburban_garden']:
    f = api(h); get(f['hdri']['2k']['hdr']['url'], f'{base}/hdri/{h}_2k.hdr'); get(f['tonemapped']['url'], f'{base}/hdri/{h}_tonemapped.jpg')
for m in ['plastic_monobloc_chair_01', 'portable_generator', 'old_military_compressor', 'Barrel_01', 'metal_toolbox', 'wooden_hammer_01',
          'wooden_crate_01', 'tire_pump', 'plunger', 'watering_can_metal_01', 'WoodenTable_01', 'potted_plant_01', 'shrub_02', 'grass_medium_01']:
    g = api(m)['gltf']['1k']['gltf']; get(g['url'], f'{base}/models/{m}/{m}.gltf')
    for rel, inc in g['include'].items(): get(inc['url'], f'{base}/models/{m}/{rel}')
print('assets ready in', base)
PY
