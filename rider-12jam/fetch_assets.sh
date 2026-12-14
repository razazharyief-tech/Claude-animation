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
for h in ['small_empty_room_4', 'sunset_jhbcentral', 'wide_street_01', 'comfy_cafe', 'old_apartments_walkway', 'urban_street_03', 'piazza_martin_lutero', 'vignaioli_night', 'rooftop_night']:
    f = api(h); get(f['hdri']['2k']['hdr']['url'], f'{base}/hdri/{h}_2k.hdr'); get(f['tonemapped']['url'], f'{base}/hdri/{h}_tonemapped.jpg')
for m in []:
    a = api(m)
    if 'gltf' not in a: print('no gltf for', m, list(a)); continue
    g = a['gltf']['1k']['gltf']; get(g['url'], f'{base}/models/{m}/{m}.gltf')
    for rel, inc in g['include'].items(): get(inc['url'], f'{base}/models/{m}/{rel}')
for t, maps in [('clean_asphalt', ['Diffuse', 'nor_gl', 'Rough'])]:
    j = api(t)
    for mp in maps: get(j[mp]['2k']['jpg']['url'], f'{base}/textures/{t}_{mp}.jpg')
print('assets ready in', base)
PY
python3 - "$D" <<'PY'
from PIL import Image; import glob, sys
Image.MAX_IMAGE_PIXELS = None
for f in glob.glob(sys.argv[1] + '/hdri/*_tonemapped.jpg'):
    im = Image.open(f)
    if im.size[0] > 8192 or __import__('os').path.getsize(f) > 14e6: im.convert('RGB').resize((8192, 4096), Image.LANCZOS).save(f, quality=88)
PY
