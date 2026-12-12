#!/usr/bin/env bash
out=audio/real/candidates.jsonl; : > $out
while IFS='|' read -r q mx n; do python3 tools/openverse_search.py "$q" "$mx" "$n" >> $out 2>/dev/null; sleep 4; done <<'Q'
mountain wind|60|5
footsteps gravel|20|5
metal hatch creak|10|5
rusty door creak|10|5
footsteps stone stairs|20|5
rock collapse|10|6
rubble falling|10|5
falling wind whoosh|8|5
big splash water|6|6
underwater bubbles|10|5
swimming water|15|5
waterfall|60|5
jungle ambience|90|5
magic shimmer|8|5
chime discovery|6|5
stone door grinding|10|6
chest open creak|6|5
paper unfold|6|6
map rustle|8|5
library ambience|90|5
water lapping|60|5
rowing oar|20|5
monster roar|8|6
walrus roar|8|5
large wave|10|5
heartbeat|20|5
dark drone|90|5
cave drip|60|5
running footsteps dirt|10|5
mysterious music|240|8
adventure music|240|8
cinematic ambient music|240|6
tension music|180|6
Q
wc -l $out
