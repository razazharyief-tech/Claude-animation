# Reference Overview

Source: Google Drive folder "claude-animation" (6 videos + 4 stills), downloaded and inspected 2026-12-02.
All five story videos (v2–v6) share one production style, the one credited as **Rick's Clips** in v1. v1 is a third-party Indonesian breakdown *of* that style.

## The reference set

| ID | File | Duration | What it is | Hard cuts detected* |
|---|---|---|---|---|
| v1 | tikwm_7706953674278358279 | 44.27 s | Indonesian explainer cards analysing the style ("Rick's Clips kok enak?") | 0 |
| v2 | tikwm_7703401562130877716 | 56.08 s | Wild West: "The fastest gun in the West had one rule: never draw first." | 2 |
| v3 | tikwm_7705048068382592269 | 31.95 s | **Truncated** (ends mid-sentence). Roller-coaster loop rivalry | 1 |
| v4 | tikwm_7704523283370216725 | 77.81 s | Memory shop: "He sold his happiest memory to a stranger behind a counter." | 0 |
| v5 | tikwm_7703833213096987924 | 64.93 s | Dragon jar / earthquake detector at an emperor's court | 1 |
| v6 | tikwm_7708817393790864661 | 59.44 s | "If you plant a tree beside an empty road, cars will steer right into it." | 15 |
| img1–4 | IMG_20261203_*.jpg | stills | Frames from v2 (fastest / at his gun / He just stares / because) | — |

\*ffmpeg scene score > 0.18. All files: 1080×1920, 30 fps, AAC 44.1 kHz.

## One-paragraph definition of the style
A **55–80 s vertical narrative short** that tells a self-contained story (fable, odd historical device or human-behaviour quirk), with **flat 2D stick-figure characters** (big off-white circle heads, thick dark outlines, single-line limbs) acting inside **full 3D environments** (real 3D sets, props, lighting and a moving 3D camera). A **fast, deadpan, continuous voiceover** (≈218–234 wpm) drives everything. **Big one- to three-word captions** sit at about 70% of the frame height, and the **camera is almost never still**. The story opens mid-action with a paradoxical claim, escalates with "But / So / Yet" beats, poses an explicit mystery, explains it with a concrete analogy or a cut-away mechanism, and ends on a twist or payoff line. There is no call to action.

## Answers to the 17 inspection points (summary; details in the linked files)

1. **Concept:** a story-driven explainer. Each video answers "how can this odd thing be true?" through a mini-narrative.
2. **Genre / approach:** comedic fable, historical curiosity or dark fable (v4). Second person ("you") in v2, third person elsewhere.
3. **Audience / emotion:** short-form scrollers. The intended responses are curiosity ("wait, how?"), amusement from deadpan gags, and then a satisfying "aha" (v2, v5, v6) or a gut-punch (v4).
4. **Duration:** 56–78 s for complete stories (v3 is truncated).
5. **Scenes / shots:** 12 story scenes in v2 (see scene-breakdown.md), containing ~30 distinct camera setups ("beats").
6. **Average beat:** ≈1.6–2.4 s per framing, counted manually. Story scenes last 3–7 s. Automated scene detection badly undercounts because most changes are camera moves, not cuts.
7. **Progression:** paradox hook → world rule ("You see,") → escalation ×2–3 → explicit question → explanation or analogy → payoff/twist.
8. **Visual storytelling:** every noun in the VO gets a literal picture, timed to the word (a man carrying two beers, a "0300 BAHAMAS" counter, a "DAYS SINCE LAST CRASH 7→0" sign).
9. **Characters:** introduced by a single visual trait plus one action (straw in mouth and bored lids = Eddie). Development happens through expression changes, not through dialogue.
10. **Environment:** rich 3D sets (Western street, palace, carnival, rainy city, highway) with depth of field, volumetric light and a time-of-day arc.
11. **Animation complexity:** characters are low-complexity (pose-to-pose, eye/mouth swaps, squash on impacts). Environments and camera are high-complexity.
12. **Camera:** constant push-in or drift, tilts that reveal, chase-cams, POV shots, extreme close-ups into eyes, high-angle scale shots.
13. **Transitions:** camera-driven moves, foreground wipes, dissolves for time jumps, match cuts (eye→porthole, photo→flashback), white-outs and lighting shifts. True hard cuts are rare.
14. **Sound:** a continuous music bed under the voice (the audio never drops below about -31 dB), with low-frequency SFX hits on the main impacts. Measured details are in audio-design-guide.md.
15. **Voiceover:** one male narrator, dry and deadpan, very fast, compressed and close-mic'd. Character lines are read by the same narrator inside the narration ("and says, after you").
16. **Editing rhythm:** the picture changes on clause boundaries, roughly every 1.5–2.5 s. The biggest change lands on the question line and on the reveal.
17. **Consistency:** each character keeps one outfit and one silhouette accessory throughout a video, so they stay recognisable at thumbnail size and in silhouette.

## Limitations of this analysis
- Frames were sampled every 0.5 s, with extra stills where needed. Motion between samples is inferred from adjacent frames, so beat boundaries are accurate to about ±0.25 s.
- I cannot listen to the audio. Music, SFX and voice were characterised by measurement only (loudness, spectrum, low-frequency transients), so instruments, genre and specific SFX identities are **not** claimed.
- v1's Indonesian narration could not be transcribed by the English speech model; its content was taken from on-screen text.
- v3 is truncated at 31.95 s, so its ending is unknown.
- The production software is not identifiable from the video and is not claimed. The 3D environments *look* like game-engine renders (v6 especially), but that is an observation, not a fact.
