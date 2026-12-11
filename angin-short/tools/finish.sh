#!/usr/bin/env bash
# When parts 0,1,3 are done, stop the slow part 2, split its remaining frames over 4 helpers, then concat everything.
set -u
cd "$(dirname "$0")/.."
pkill -f "render-fast.sh silent.mp4" || true
while pgrep -f "render.mjs video .parts/p[013].mp4" >/dev/null; do sleep 5; done
echo "p0 p1 p3 done $(date +%T)"
pkill -TERM -f "render.mjs video .parts/p2.mp4" || true
while pgrep -f "ffmpeg.*\.parts/p2.mp4" >/dev/null || pgrep -f "render.mjs video .parts/p2.mp4" >/dev/null; do sleep 1; done
N=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 .parts/p2.mp4)
S=$((1148 + N)); E=1721
echo "p2 has $N frames; resuming $S..$E"
rm -f render-progress-*.json
for i in 0 1 2 3; do
  a=$(( S + (E - S) * i / 4 )); b=$(( S + (E - S) * (i + 1) / 4 ))
  F=$(python3 -c "print($a/30)"); T=$(python3 -c "print(($b+0.4)/30)")
  PART=q$i QS="gs=0&msaa=0&scale=0.75&shadow=2048&aniso=1" node render.mjs video .parts/q$i.mp4 30 $F $T > .parts/q$i.log 2>&1 &
done
wait
printf "file '%s'\n" p0.mp4 p1.mp4 p2.mp4 q0.mp4 q1.mp4 q2.mp4 q3.mp4 p3.mp4 > .parts/list.txt
ffmpeg -v error -y -f concat -safe 0 -i .parts/list.txt -c copy silent.mp4
echo "frames: $(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 silent.mp4) $(date +%T)"
