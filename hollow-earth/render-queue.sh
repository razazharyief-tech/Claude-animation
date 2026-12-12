#!/usr/bin/env bash
# Render in C chunks with W parallel workers (balances heavy and light shots), then concat losslessly.
#   bash render-queue.sh out.mp4 [chunks=16] [workers=4]
set -uo pipefail
OUT=${1:-silent.mp4}; C=${2:-16}; WK=${3:-4}
QS="gs=0&msaa=0&scale=0.72&shadow=2048&aniso=1"
DUR=$(grep -oE "DURATION = [0-9.]+" src/captions.js | grep -oE "[0-9.]+")
NF=$(python3 -c "import math;print(math.floor($DUR*30))")
mkdir -p .parts; rm -f render-progress-*.json
seq 0 $((C-1)) | xargs -P $WK -I{} bash -c '
  i={}; a=$(( '$NF' * i / '$C' )); b=$(( '$NF' * (i + 1) / '$C' ))
  F=$(python3 -c "print($a/30)"); T=$(python3 -c "print(($b+0.4)/30)")
  if [ -f .parts/c$i.done ]; then exit 0; fi
  PART=$i QS="'$QS'" node render.mjs video .parts/c$i.mp4 30 $F $T > .parts/c$i.log 2>&1 && touch .parts/c$i.done'
printf "file 'c%d.mp4'\n" $(seq 0 $((C-1))) > .parts/list.txt
ffmpeg -v error -y -f concat -safe 0 -i .parts/list.txt -c copy "$OUT" && echo "wrote $OUT frames=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 $OUT) expected=$NF"
