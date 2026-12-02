# Audio Design Guide

**Method & limits:** I could not listen to the audio. Findings come from measurement: EBU R128 loudness, 50 ms frame levels, spectrograms, a low-pass (<120 Hz) transient detector, silence detection, and speech-to-text word timings. Instruments, music genre and specific SFX identities are **not** claimed.

## Measurements
| Video | Integrated loudness | Loudness range (LRA) | Silences < -45 dB for > 0.3 s | Quietest 1 s window | Speech rate |
|---|---|---|---|---|---|
| v2 | -17.1 LUFS | 1.7 LU | 0 | -32.2 dB | 234 wpm |
| v3 | -20.1 LUFS | 1.6 LU | 0 | -31.3 dB | 225 wpm |
| v4 | -17.1 LUFS | 1.9 LU | 0 | -30.9 dB | 228 wpm |
| v5 | -14.1 LUFS | 2.1 LU | 0 | -26.6 dB | 218 wpm |
| v6 | -17.1 LUFS | 2.5 LU | 0 | -28.8 dB | 219 wpm |
| v1 (different production) | -19.2 LUFS | 4.5 LU | 17 | -57.7 dB | n/a (Indonesian) |

## What the measurements show
1. **The voice is wall to wall.** The first word lands at 0.00–0.16 s and the last word ends at the end of the file (v2 last word 55.68 s, file 56.08 s). There is no intro, outro or musical tail.
2. **The narration is fast:** 218–234 words per minute (≈3.6–3.9 words/s), much faster than typical narration (~150 wpm). Sentences follow each other with almost no pause.
3. **There is a continuous bed under the voice.** The audio never falls below about -31 dB, even between sentences, and the spectrograms show sustained horizontal tonal lines in the upper-mid band throughout. That is consistent with a music bed or ambience running the whole video (identity not claimed).
4. **The mix is heavily compressed:** a loudness range of only 1.6–2.5 LU means near-constant loudness, made for phone speakers and scrolling.
5. **SFX are synced to visual impacts but sit under the voice.** The largest low-frequency transients coincide with on-screen impacts: v5 46.85 s (+20 dB, the palace collapse, the largest in the set), v5 53.10 s (pendulum strike), v5 62.30 s (earthquake cross-section), v2 0.70 s (gunshot), v2 26–30 s (a run of hits as riders fall), v6 32.45 s (tree falls), v6 40.95 s (stump crash). Some impacts (v6 3.0 s crash) have no strong low-frequency peak, so SFX are present but mixed modestly.
6. **Silence is not used** as a device in the story videos. Emotional weight (v4 ending) is carried by picture and lighting, not by dropping the audio.

## Voice-over character (from transcripts and delivery speed)
- One narrator voice for everything, including the characters' quoted lines.
- Deadpan, matter-of-fact delivery of absurd facts; humour comes from understatement.
- Sentence-final words are often punchlines ("…two beers.", "…without leaving his couch.", "…the stump.").

---

# AUDIO DESIGN BLUEPRINT (reusable)

| Layer | Spec | Level target |
|---|---|---|
| **Voice-over** | One narrator, close-mic'd, dry, deadpan, 210–235 wpm, near-gapless (≤0.15 s between sentences). Must be intelligible on a phone speaker. | Peaks around -3 dBFS before mastering; master to **-14 to -17 LUFS integrated** |
| **Music bed** | One continuous track under the whole video, ducked under speech; changes only at major story turns (e.g., the night/crisis section or the reveal). No loud intro sting. | ~15–20 dB below the voice |
| **SFX — impacts** | Low-frequency thump plus transient on every on-screen impact (gun, fall, crash, collapse), placed to the exact frame of contact. | Up to ~8 dB below the voice at peaks; never masking words |
| **SFX — gags** | Short comedic accents (swish, pop, ding) on gag reveals and sign flips. | Under the voice |
| **Ambience** | Optional light bed per location (wind, crowd, rain) to glue scene changes. | Very low |
| **Mastering** | Heavy compression/limiting so the loudness range ≤ 3 LU; true peak ≤ -1 dBTP. | — |

**Sync rules:**
1. Put SFX at the frame of visual contact, not at the word that mentions it (they are usually within 0.2 s of each other).
2. Every scene change gets either a bed change or an SFX transition element, never a dead gap.
3. The last line must end within 0.5 s of the video's end.
