#!/usr/bin/env bash
out=audio/real/candidates.jsonl; : > $out
while IFS='|' read -r q mx n; do python3 tools/openverse_search.py "$q" "$mx" "$n" >> $out 2>/dev/null; sleep 4; done <<'Q'
phone alarm|15|5
phone vibrate|8|5
notification ding|3|6
button click|2|5
city traffic ambience|90|5
car horn|4|5
car pass by|6|5
door knock|4|5
door slam|4|6
heavy rain|90|5
thunder|15|6
cafe ambience|90|5
clock ticking|20|5
drinking water gulp|5|5
night city ambience|90|5
crickets night|60|5
counting money|10|5
record scratch|4|6
cinematic boom|8|6
whoosh transition|3|6
magic chime|6|6
success chime|4|5
tire skid|6|5
Q
wc -l $out
