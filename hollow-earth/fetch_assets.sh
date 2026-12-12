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
for h in ['klippad_sunrise_1', 'drachenfels_cellar', 'blue_grotto', 'neurathen_rock_castle', 'mossy_forest', 'bellapais_abbey_ruins', 'castle_zavelstein_cellar', 'quarry_cloudy', 'kiara_1_dawn']:
    f = api(h); get(f['hdri']['2k']['hdr']['url'], f'{base}/hdri/{h}_2k.hdr'); get(f['tonemapped']['url'], f'{base}/hdri/{h}_tonemapped.jpg')
for m in ['wooden_bookshelf_worn', 'book_encyclopedia_set_01', 'treasure_chest', 'Lantern_01', 'ship_pinnace', 'boulder_01',
          'rock_moss_set_01', 'namaqualand_boulder_02', 'fern_02', 'WoodenTable_03']:
    a = api(m)
    if 'gltf' not in a: print('no gltf for', m, list(a)); continue
    g = a['gltf']['1k']['gltf']; get(g['url'], f'{base}/models/{m}/{m}.gltf')
    for rel, inc in g['include'].items(): get(inc['url'], f'{base}/models/{m}/{rel}')
for t, maps in [('rock_wall_08', ['Diffuse', 'nor_gl']), ('large_sandstone_blocks', ['Diffuse', 'nor_gl']), ('rusty_metal_02', ['Diffuse', 'nor_gl']), ('worn_planks', ['Diffuse', 'nor_gl']), ('rock_face_03', ['Diffuse', 'nor_gl'])]:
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
