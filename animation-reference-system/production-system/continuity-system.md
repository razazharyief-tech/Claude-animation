# Continuity System

All visual identity lives in one file per project: `continuity.json`. Every image prompt, video prompt and shot function reads from it. Nothing about a character or set is described from memory.

## Schema
```json
{
  "project": "string",
  "style_lock": "verbatim STYLE LOCK paragraph (image-prompt-framework.md section 1)",
  "hybrid_lock": "characters: flat 2D drawings, constant outline, scene-light tint, one contact shadow; environment: full 3D geometry, perspective, parallax, PBR light",
  "characters": {
    "MAYA": {
      "role": "protagonist",
      "lock": "verbatim character lock sentence used in every prompt",
      "colors": {"top": "#3FBF9F", "accent": "#F28C28", "hair": "#1B1B1F"},
      "silhouette_item": "yellow hair clip + round glasses",
      "prop": "clipboard",
      "height_rel": 1.0,
      "default_expression": "neutral oval eyes, flat brows",
      "states": [{"from_scene": 6, "change": "ink stain on coat"}]
    }
  },
  "sets": {
    "LAB": {
      "lock": "verbatim set lock sentence",
      "landmarks": {"left": "chalkboard", "right": "window with city", "back": "shelves of jars"},
      "signage": ["LAB 3"],
      "lighting_states_allowed": ["DAY-SATURATED", "NIGHT-BLUE"]
    }
  },
  "props": {"clipboard": "brown board, white paper, black clip"},
  "palette_arc": ["DAY-SATURATED", "SUNSET-GOLDEN", "NIGHT-BLUE", "DAWN-SOFT"],
  "camera_language": {"default_move": "slow push-in", "max_hard_cuts": 3, "beat_len_s": [1.6, 2.4]},
  "scene_states": [
    {"scene": 1, "set": "LAB", "light": "DAY-SATURATED", "positions": {"MAYA": "centre-left mid"}, "time": "morning"}
  ]
}
```

## Rules
1. **Copy, don't paraphrase.** Character and set locks are pasted verbatim into prompts. Paraphrasing causes drift.
2. **State changes are explicit.** Injuries, dirt, time of day and broken props are recorded in `states` / `scene_states` with the scene they start from, and stay until removed.
3. **Screen direction:** keep the protagonist and foil on consistent sides in two-shots (record it in `positions`); swap only on purpose (the reference reverses sides at the payoff).
4. **Palette:** each character's main colour must contrast with every set it appears in (red on tan, mustard on blue).
5. **Props persist:** a prop introduced in an insert must look identical in later wides (the memory cartridge, the jar, the sign).
6. **Reference frames:** after the first approved frame of each character and set, save it to `refs/` and feed it as an image reference to every later generation (where the model supports it).
7. **Continuity check per beat:** compare against the previous beat's last frame for outfit, colours, head shape, outline, set landmarks, lighting state and prop positions.
