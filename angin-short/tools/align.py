#!/usr/bin/env python3
"""Align script words to ASR char timings (ASR is English Parakeet; Malay is spelled phonetically so a char-level
diff against its output gives usable word starts). Writes audio/vo.words.json [{w,s,e}]."""
import json, re, difflib
raw = json.load(open('audio/asr_raw.json')); toks, ts = raw['tokens'], raw['ts']
rc, rt = [], []
for i, (tk, t) in enumerate(zip(toks, ts)):
    t1 = ts[i + 1] if i + 1 < len(ts) else t + 0.15
    letters = [c for c in tk.lower() if c.isalpha()]
    for k, c in enumerate(letters):
        rc.append(c); rt.append(t + (t1 - t) * k / max(1, len(letters)))
script = open('script.txt').read()
words = re.findall(r"[\w'-]+[!?.,:]?", script)
sc, owner = [], []
for wi, w in enumerate(words):
    for c in w.lower():
        if c.isalpha(): sc.append(c); owner.append(wi)
sm = difflib.SequenceMatcher(None, ''.join(sc), ''.join(rc), autojunk=False)
ct = [None] * len(sc)
for a, b, n in sm.get_matching_blocks():
    for k in range(n): ct[a + k] = rt[b + k]
# interpolate missing char times
known = [i for i, t in enumerate(ct) if t is not None]
import numpy as np
ct = list(np.interp(range(len(sc)), known, [ct[i] for i in known]))
starts = {}
for i, wi in enumerate(owner):
    starts.setdefault(wi, ct[i])
out = []
for wi, w in enumerate(words):
    s = starts[wi]; e = starts.get(wi + 1, s + 0.5)
    out.append({'w': w, 's': round(s, 3), 'e': round(min(e, s + 0.9), 3)})
# monotonic fix
for i in range(1, len(out)):
    if out[i]['s'] < out[i - 1]['s']: out[i]['s'] = out[i - 1]['s'] + 0.05
json.dump(out, open('audio/vo.words.json', 'w'), indent=0, ensure_ascii=False)
print(' '.join(f"{o['w']}@{o['s']:.2f}" for o in out))
