#!/usr/bin/env bash
# Evidence for analysis/QC: 0.5 s timestamped contact sheets (10x6 = 30 s per sheet), hard-cut list and loudness.
#   bash tools/contact_sheet.sh <video.mp4> <outdir>
set -euo pipefail
V="$1"; O="$2"; mkdir -p "$O"
FONT=$(fc-match -f '%{file}' 'DejaVu Sans:bold')
ffmpeg -v error -y -i "$V" -vf "fps=2,scale=216:384,drawtext=fontfile=$FONT:text='%{pts\:hms}':x=4:y=4:fontsize=18:fontcolor=yellow:box=1:boxcolor=black@0.7,tile=10x6" -start_number 1 "$O/sheet%02d.jpg"
ffmpeg -v info -i "$V" -vf "scale=270:480,select='gt(scene,0.18)',showinfo" -an -f null - 2>&1 | grep -o "pts_time:[0-9.]*" | cut -d: -f2 > "$O/cuts.txt" || true
ffmpeg -nostats -i "$V" -af ebur128 -f null - 2>&1 | tail -12 > "$O/loudness.txt"
echo "sheets: $(ls "$O"/sheet*.jpg | wc -l) · hard cuts: $(wc -l < "$O/cuts.txt") · loudness in $O/loudness.txt"
