# Quality Control Framework

Evaluate every render against the observable characteristics of the reference. **Score from evidence:** a 0.5 s contact sheet (`tools/contact_sheet.sh`), the word-timing file and loudness measurements. A pretty frame earns no points by itself.

## How to collect evidence
```bash
bash tools/contact_sheet.sh <video.mp4> <outdir>       # 0.5 s sheets with timestamps
ffmpeg -nostats -i <video.mp4> -af ebur128 -f null - 2>&1 | tail -12   # loudness + LRA
kit/.venv/bin/python kit/words.py <audio.wav> script.json              # word timings for sync checks
```

## Scorecard (100 points)
| Category | Weight | Excellent (full marks) looks like | Evidence |
|---|---|---|---|
| Storytelling structure | 15 | All 7 blueprint beats; hook in sentence 1; "You see," by 8 s; the question at 35–70%; the payoff reframes the hook | Script and timings |
| Scene progression | 15 | Each scene is a cause or consequence of the last; 2–3 escalations; no scene removable without loss | Scene list |
| Visual consistency | 15 | Zero design drift across the sheet (head shape, outline, colours, accessories, set landmarks); characters stay flat 2D and the world stays full 3D in every beat | Contact sheet |
| Animation quality | 15 | Fast actions with eased holds; expression switches on stressed words; secondary motion on every impact; no warping limbs | Clips at 1× and 0.25× |
| Camera & composition | 10 | Never still for > 2 s; varied shot sizes; caption band clear of faces; 3 depth layers | Contact sheet |
| Scene transitions | 10 | Transitions motivated (camera move, match, wipe, dissolve + light); ≤ 3 unmotivated hard cuts | Sheet + edit |
| Character acting | 10 | Expressions readable at thumbnail size; one clear emotion per beat; reactions on gags | Close-up frames |
| Audio synchronisation | 5 | SFX within 2 frames of contact; captions within 0.1 s of words; VO gapless; −14 to −17 LUFS, LRA ≤ 3 | Loudness + timing |
| Editing rhythm | 5 | Beats 1.6–2.4 s on average; longest hold on the mechanism; ends ≤ 0.5 s after the last word | Shot list vs timings |

**Thresholds:** ≥ 85 publish · 70–84 fix the flagged items · < 70 rework the story or shots.

## Mandatory flags (each one caps the total at 69 until fixed)
- Hybrid broken: a character rendered with 3D volume/shading, or the environment flattening into a painted 2D backdrop (no parallax/perspective when the camera moves)
- Character design changes between beats (inconsistent characters)
- Limbs gaining volume, extra joints, warping hands (unnatural movement)
- A face or key sign under the caption band
- An unmotivated jump: location or time change without a transition device (poor scene transitions)
- The question beat or the mechanism beat is missing (weak storytelling build-up)
- A scene that could be deleted with no loss (unnecessary scenes)
- Lighting state inconsistent within a scene without a story reason (inconsistent lighting)
- A prop or character in the wrong position relative to the previous beat (incorrect object positioning)
- A camera move that hides the subject of the line being spoken (poor camera choices)
- A sudden change in animation style or frame rate between clips (abrupt animation changes)
- SFX or captions more than 0.2 s off their event or word (audio–visual mismatch)

## QC report format
```
| Category | Score | Evidence (timestamps) | Fix |
```
Always cite timestamps. A category without evidence scores 0.
