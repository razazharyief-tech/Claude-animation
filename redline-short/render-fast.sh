#!/usr/bin/env bash
# Fast render: N parallel chunks with the BALANCED quality preset, then a lossless concat.
#   bash render-fast.sh out.mp4 [parts=4] [quality=BALANCED|FULL|DRAFT]
set -euo pipefail
OUT=${1:-silent.mp4}; N=${2:-4}; Q=${3:-BALANCED}
case $Q in
  FULL) QS="" ;;
  BALANCED) QS="gs=0&msaa=0&grass=0.8&scale=0.85&shadow=2048" ;;
  DRAFT) QS="gs=0&msaa=0&grass=0.4&scale=0.5&dof=0" ;;
esac
DUR=$(grep -oE "DURATION = [0-9.]+" src/shots.js | head -1 | grep -oE "[0-9.]+" || true)
DUR=${DUR:-$(grep -oE "DURATION = [0-9.]+" src/captions.js | head -1 | grep -oE "[0-9.]+")}
rm -f render-progress-*.json; mkdir -p .parts
for i in $(seq 0 $((N-1))); do
  A=$(python3 -c "print(round($DUR*$i/$N*30)/30)"); B=$(python3 -c "print(round($DUR*($i+1)/$N*30)/30)")
  PART=$i QS="$QS" node render.mjs video .parts/p$i.mp4 30 $A $B > .parts/p$i.log 2>&1 &
done
# combined progress bar until all parts finish
while pgrep -f "render.mjs video .parts/" >/dev/null; do
  python3 - <<'PY'
import json, glob
d = t = 0; eta = 0
for f in glob.glob('render-progress-*.json'):
    try: j = json.load(open(f)); d += j['done']; t += j['total']; eta = max(eta, j['etaSec'])
    except Exception: pass
if t:
    p = d / t; print(f"\r[{'█' * round(p * 30):░<30}] {p * 100:3.0f}%  {d}/{t} frames  ETA {eta // 60}m{eta % 60:02d}s", end='', flush=True)
PY
  sleep 5
done; echo
printf "file 'p%d.mp4'\n" $(seq 0 $((N-1))) > .parts/list.txt
ffmpeg -v error -y -f concat -safe 0 -i .parts/list.txt -c copy "$OUT" && echo "wrote $OUT ($Q, $N parts)"
