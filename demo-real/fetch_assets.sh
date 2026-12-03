#!/usr/bin/env bash
# Downloads the CC0 Poly Haven assets this demo uses into ./assets (not committed: ~180 MB).
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)/assets"; mkdir -p "$D"
python3 - "$D" <<'PY'
import json, os, subprocess, sys
base = sys.argv[1]
def get(url, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if not os.path.exists(path): subprocess.run(['curl', '-s', '-L', '-o', path, url], check=True)
def api(i): return json.loads(subprocess.run(['curl', '-s', f'https://api.polyhaven.com/files/{i}'], capture_output=True, check=True).stdout)
f = api('belfast_farmhouse'); get(f['hdri']['2k']['hdr']['url'], f'{base}/hdri/belfast_farmhouse_2k.hdr'); get(f['tonemapped']['url'], f'{base}/hdri/belfast_farmhouse_tonemapped.jpg')
for m in ['grass_medium_01', 'grass_medium_02', 'shrub_01', 'dandelion_01', 'fern_02']:
    g = api(m)['gltf']['1k']['gltf']; get(g['url'], f'{base}/models/{m}/{m}.gltf')
    for rel, inc in g['include'].items(): get(inc['url'], f'{base}/models/{m}/{rel}')
for t, maps in [('brown_mud_dry', ['Diffuse', 'nor_gl', 'Rough']), ('aerial_grass_rock', ['Diffuse', 'nor_gl'])]:
    j = api(t)
    for mp in maps: get(j[mp]['2k']['jpg']['url'], f'{base}/textures/{t}_{mp}.jpg')
print('assets ready in', base)
PY
