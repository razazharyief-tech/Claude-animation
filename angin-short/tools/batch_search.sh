#!/usr/bin/env bash
# run many Openverse queries (throttled) -> audio/real/candidates.jsonl
out=audio/real/candidates.jsonl; : > $out
while IFS='|' read -r q mx n; do
  python3 tools/openverse_search.py "$q" "$mx" "$n" >> $out 2>/dev/null; sleep 4
done <<'Q'
strong wind|40|6
wind gust|30|6
gentle breeze|60|5
leaves rustle wind|30|5
electric fan|40|6
fan motor|40|5
hammering|20|6
hammer wood|15|5
metal clank|8|6
metal drop|8|5
heavy thud|5|5
generator engine|40|5
machine rattle|30|5
balloon inflate|15|5
balloon deflate|15|6
balloon release|10|5
air hiss|10|5
cash register|6|6
coins|6|5
ding|4|6
bell ding|5|5
body fall|5|5
cartoon fall|5|5
birds garden|60|5
backyard ambience|90|5
party horn|5|5
cheer|10|5
sad trombone|8|5
footsteps grass|20|5
running footsteps|15|5
ukulele|120|8
comedy music|180|8
quirky music|180|8
cartoon boing|3|5
pop|2|5
Q
wc -l $out
