# MASTER ANIMATION SYSTEM

Entry point for any agent producing a short in the analysed style. Read this file first, then follow `production-system/master-workflow.md`.

**Reference set:** 6 vertical videos + 4 stills from the user's Drive folder "claude-animation" (2026-12-02). v2–v6 are story shorts credited to Rick's Clips; v1 is an Indonesian breakdown of that style. Details: `reference-analysis/reference-overview.md`.
**Originality rule:** reuse the *method*, never the reference's characters, scripts, jokes, set designs or named stories.

## Folder map
| File | Use it for |
|---|---|
| `reference-analysis/reference-overview.md` | What the reference is, measured facts, limitations |
| `reference-analysis/storytelling-analysis.md` | How the stories work + **STORY STRUCTURE BLUEPRINT** |
| `reference-analysis/scene-breakdown.md` | Timestamped breakdown (v2 with all 18 fields; v3–v6 beat tables) |
| `reference-analysis/visual-style-bible.md` | Character construction, environments, palette, captions |
| `reference-analysis/animation-principles.md` | Which animation principles matter and how |
| `reference-analysis/cinematography-guide.md` | Shot, move, angle and rhythm vocabulary |
| `reference-analysis/audio-design-guide.md` | Measurements + **AUDIO DESIGN BLUEPRINT** |
| `reference-analysis/evidence/` | Raw notes per video, transcripts, word timings |
| `production-system/master-workflow.md` | The 17 stages, inputs/outputs/quality bars |
| `production-system/story-development-framework.md` | Topic → paradox → story → script |
| `production-system/scene-planning-framework.md` | Script → scenes → beats → transitions |
| `production-system/image-prompt-framework.md` | Start-frame prompt engine |
| `production-system/video-prompt-framework.md` | Motion prompt engine |
| `production-system/continuity-system.md` | `continuity.json` schema and rules |
| `production-system/quality-control-framework.md` | 100-point scorecard and mandatory flags |
| `templates/*` | Blank forms for each stage |
| `tools/contact_sheet.sh` | Evidence sheets, cut list and loudness for analysis/QC |

---

## FINAL REPORT

### 1. What makes this animation distinctive
A **flat 2D stick-figure cast inside a detailed, lit 3D world** (v1 names this "Stickman 2D, dunia 3D"), driven by a **gapless, deadpan, very fast voiceover** (218–234 wpm) that tells a **paradox-to-payoff mini story** in 55–78 s, with **one- to three-word captions at 70% height** and a **camera that never stops moving**. The flat characters keep the eye on the faces; the rich worlds and lighting make it feel expensive.

### 2. How its storytelling works
A false-sounding true statement → "You see," the world rule → cause-and-effect escalation with *But / So / Yet* (rule of three, with deadpan gags) → an explicit question at 35–70% → one explanation device (analogy, cut-away, a named concept on a sign, or an inside-the-head metaphor) → a payoff that reframes the hook, then a hard stop.

### 3. Exact narrative progression (v2 as the canonical example)
Hook "never draw first" (0–3.2) → "Imagine you're standing in the street" (3.8) → Eddie says "After you" (13.2) → you draw and lose (13.6–19.2) → "How is that possible?" (19.8) → Eddie isn't fast; the beer gag (20.8–24.9) → men from three states all lose the same way (25.5–30.6) → the clue: he stares at your hand (31.0–36.0) → the phone analogy (36.5–44.2) → the decision costs time; the control room (44.6–50.5) → "Eddie never decides anything… lets his body react on its own" (50.9–55.7).

### 4. Visual and animation characteristics
Round off-white heads with thick dark outlines; bean torsos; line limbs; oval eyes that change state on stressed words. Characters take on the scene's light colour and cast a contact shadow. Environments are dense, with readable story signage, depth of field and volumetric light. Animation is **pose-to-pose with fast actions and long eased holds**, with exaggeration reserved for gags and impacts and particles on every hit.

### 5. Camera and editing language
Beats every ≈1.6–2.4 s; a slow push-in by default; tilts and pull-backs to reveal; extreme close-ups on the question beat; POVs and cut-aways for mechanisms. Transitions are mostly camera-driven, match cuts (eye → porthole, photo → memory), foreground wipes, and dissolves with a lighting change for time jumps. Hard cuts are rare (0–2 per video, except v6 with 15).

### 6. Audio design
The voice is wall to wall from frame 1 to the last frame. There is a continuous bed with no true silence (floor ≈ -27 to -32 dB). The mix is compressed (LRA 1.6–2.5 LU, -14 to -20 LUFS). Low-frequency SFX hits line up with the main impacts (largest: palace collapse, v5 46.85 s, +20 dB). Instruments and genre were not identified (no listening possible).

### 7. Scene construction methodology
Scene = one story unit tied to one location and lighting state. Each clause gets a beat: establish (if new) → subject → detail/insert → exit move. Each number goes on an in-world object; each gag gets a literal image; the mechanism gets the longest hold.

### 8. Reusable production blueprint
17 stages in `production-system/master-workflow.md`, with two execution paths: **A** (AI start-frame → image-to-video) and **B** (code: the three.js 3D engine with flat 2D character cards). Both keep the defining split: **2D characters, full 3D environment**.

### 9. AI image and video prompt methodology
Prompts are assembled from **verbatim lock blocks** (style, character, set) plus per-beat variable blocks (lighting state, shot, position/action, expression, props/text, composition safety, continuity note, negative). Video prompts state start state, timed actions and expression switches tied to words, camera move with easing, what must stay still, end state and transition out.

### 10. Quality control standards
A 100-point evidence-based scorecard (story 15, progression 15, consistency 15, animation 15, camera 10, transitions 10, acting 10, audio sync 5, rhythm 5). Twelve mandatory flags each cap the score at 69 until fixed. Every score cites timestamps from a 0.5 s contact sheet.

### Essential vs optional characteristics
| Essential (without these it is not this style) | Optional (varies across the reference) |
|---|---|
| Flat 2D round-head stick characters inside a full 3D environment (real 3D sets, props and camera) | Degree of environment realism (toon v2/v5 → near-photoreal v6) |
| Paradox hook in sentence 1, action in frame 1 | Second-person "you" (only v2) |
| "You see," world rule; But/So/Yet escalation; an explicit question; one explanation device | Comedic vs tragic tone (v4 is a tragedy) |
| Gapless fast deadpan VO, no intro/outro/CTA | Anachronistic analogy gags (v2 phone) |
| 1–3-word captions at ~70% height, word-synced | Number of hard cuts (0–15) |
| Camera never still; beats ≈ 2 s | Cut-away diagram vs metaphor vs named-concept sign |
| Lighting/time-of-day arc marking story phases | Specific palette per story |
| Expression switches on stressed words | Lip-sync on quoted lines |
| Story information shown on diegetic signs and props | Glowing-eye / power-up exaggeration |

### Limitations
- Frames sampled at 0.5 s; beat timings are ±0.25 s.
- Audio characterised by measurement only (no listening): instruments, music genre and SFX identities are not claimed.
- v1's Indonesian narration was read from on-screen text, not transcribed.
- v3 is truncated at 31.95 s; its ending is unknown.
- Production software is unknown and not claimed.
- The scorecard thresholds are a reasoned starting point, not calibrated against audience data.
- The full 18-field breakdown was written for v2. v3–v6 have beat tables plus raw timestamped notes rather than 18 fields per scene.
