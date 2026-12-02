# Master Workflow — topic to finished short

Target output: a 1080×1920, 30 fps, 50–75 s narrative short in the style analysed in `../reference-analysis/`. The stories, characters, dialogue and assets must be **original**: reuse the methodology, never Rick's Clips' characters, scripts or designs.

Two execution paths share stages 1–10 and 14–17:
The format is always **2D characters in a full 3D environment** (see "Hybrid construction" in `../reference-analysis/visual-style-bible.md`). Both paths must keep that split: the world is real 3D geometry with a moving 3D camera; the characters stay flat 2D drawings.

- **Path A — AI generation:** a start-frame image per beat (image model) → image-to-video per beat (video model) → edit. The prompts must ask for a 3D-rendered environment *and* flat 2D-drawn characters; the video prompt must forbid the character turning into a 3D model.
- **Path B — code animation (3D engine):** the three.js engine from `/zach-d-films` builds and lights the 3D set and moves the camera. Each character is a **flat 2D card**: a plane with a hand-drawn/canvas-drawn character texture with outline, swapped per pose and expression, kept turned to face the camera, tinted by the scene light, with a soft contact-shadow decal on the ground. Best for exact word sync and repeatability. (The `/stick-figure` engine is **not** suitable here: its environments are 2D.)

| # | Stage | Purpose | Inputs | Outputs | Quality requirement |
|---|---|---|---|---|---|
| 1 | **Topic analysis** | Find the paradox inside the topic | A topic, question or fact | 1-line paradox, 1-line mechanism, 3 verified facts with sources | The paradox must sound wrong but be true; the mechanism must be explainable visually in ≤10 s |
| 2 | **Story concept** | Wrap the fact in a story with characters | Stage 1 | Logline, protagonist + foil, setting, era, the "rule of three" escalation idea | One protagonist with a want; the foil embodies the misconception |
| 3 | **Narrative structure** | Map onto the 7-beat blueprint | Stage 2 | Beat sheet with target seconds | All 7 beats present; question at 35–70% of runtime |
| 4 | **Story build-up** | Design escalations and gags | Beat sheet | 2–3 escalations, 2 gag lines, 1 analogy or cut-away | Each escalation is worse or stranger; every gag has a literal visual |
| 5 | **Scriptwriting** | Write the VO | Stages 3–4 | `script.json` (one sentence per entry), 180–260 words | 210–235 wpm at read time; "You see," within 3–8 s; but/so/yet connectors; hard last line |
| 6 | **Scene planning** | Group the script into scenes | Script | 9–13 scenes with location, time of day and lighting | Each location change or lighting change marks a story phase |
| 7 | **Shot planning** | Turn scenes into camera beats | Scenes + word timings | Shot list: ~1 beat per 1.6–2.4 s, with shot type, move and transition | Never-still camera; one extreme close-up for the question beat; ≤3 hard cuts total |
| 8 | **Character design** | Lock the cast | Story | A character sheet per character (see continuity-system.md) | One silhouette accessory each; readable at thumbnail size |
| 9 | **Environment design** | Lock the sets | Scenes | Set sheets: layout, landmarks, signage text, lighting states | 3 depth layers per set; every sign carries story information |
| 10 | **Visual continuity** | Prevent drift | Stages 8–9 | `continuity.json` (characters, sets, props, palette, positions per scene) | Every prompt and shot references it |
| 11 | **Image prompt creation** | Start frames (Path A) | Shot list + continuity | One start-frame prompt per beat (image-prompt-framework.md) | Every prompt contains the full character and set lock blocks |
| 12 | **Animation prompt creation** | Motion (Path A) / shot code (Path B) | Start frames + shot list | One video prompt per beat (video-prompt-framework.md) or `shots.js` | States what moves, how, how fast, and what stays still |
| 13 | **Camera direction** | Specify camera per beat | Shot list | Camera line in each prompt or shot | Matches cinematography-guide.md vocabulary |
| 14 | **Audio direction** | VO, bed, SFX | Script + shot list | `vo.wav`, word timings, SFX cue sheet | Audio blueprint levels; SFX on the contact frame |
| 15 | **Transitions** | Join the beats | Shot list | A transition per boundary | Camera-driven, wipes, match cuts or dissolves; time jumps use dissolve plus a lighting change |
| 16 | **Editing & assembly** | Build the timeline | Clips + VO + captions | Master edit, captions burned in at 70% height | Picture changes on clause boundaries; video ends ≤0.5 s after the last word |
| 17 | **Quality assurance** | Score and fix | Render + contact sheet | QC score sheet (quality-control-framework.md) | ≥80/100 to publish; no critical flags |

## Standard file layout per project
```
<project>/
  brief.md                 # stages 1-2 (templates/new-project-template.md)
  story.md                 # stages 3-4 (templates/story-template.md)
  script.json              # stage 5
  continuity.json          # stage 10
  scenes/NN-scene.md       # stages 6-7 (templates/scene-template.md)
  prompts/NN-image.md      # stage 11 (templates/image-prompt-template.md)
  prompts/NN-video.md      # stage 12 (templates/video-prompt-template.md)
  audio/vo.wav, audio/vo.words.json, audio/sfx-cues.md
  renders/ clips/ stills/
  qc.md                    # stage 17
```

## Tooling available in this workspace
- Voice + word timing: `kit/.venv` (Kokoro TTS, Parakeet word timings) from the installed animation-skills repo.
- Word-synced code animation: the `/zach-d-films` engine (three.js 3D sets, camera, lighting, depth of field, bloom, word-timed captions), extended with 2D character cards. The `/stick-figure` engine's 2D rig, faces and SFX code can be borrowed for drawing the character textures, but not for environments.
- Evidence and contact sheets for QC: `tools/contact_sheet.sh` in this folder.
- AI image/video generation: any image-to-video model; the prompt frameworks are model-agnostic.
