# Search Openverse for real recordings (CC0 / CC BY only), print candidates as JSON lines.
#   python3 tools/openverse_search.py "<query>" [max_seconds] [n]
import json, sys, urllib.parse, urllib.request, urllib.error
q = sys.argv[1]; maxs = float(sys.argv[2]) if len(sys.argv) > 2 else 60; n = int(sys.argv[3]) if len(sys.argv) > 3 else 8
url = 'https://api.openverse.org/v1/audio/?' + urllib.parse.urlencode({'q': q, 'license': 'cc0,by', 'page_size': 20, 'source': 'freesound'})
import time
for attempt in range(6):
    try: d = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'curl/8.5.0'}), timeout=30)); break
    except urllib.error.HTTPError as e:
        if e.code != 429: raise
        time.sleep(15 * (attempt + 1))
k = 0
for r in d['results']:
    dur = (r.get('duration') or 0) / 1000
    if dur == 0 or dur > maxs: continue
    print(json.dumps({'q': q, 'id': r['id'], 'title': r['title'], 'dur': round(dur, 2), 'lic': r['license'], 'ver': r.get('license_version'), 'by': r['creator'], 'page': r['foreign_landing_url'], 'url': r['url'], 'tags': [t['name'] for t in r.get('tags', [])][:8]}))
    k += 1
    if k >= n: break
