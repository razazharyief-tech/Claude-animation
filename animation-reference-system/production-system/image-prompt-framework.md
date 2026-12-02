# Image Prompt Framework — start frames

Each beat gets one start-frame image. A prompt is assembled from **fixed blocks** (copied verbatim from `continuity.json` every time) plus **variable blocks** (written per beat). Fixed blocks are what keep characters and sets identical across 30+ images.

## Assembly order
```
[1 STYLE LOCK]  [2 CHARACTER LOCK(s)]  [3 SET LOCK]  [4 LIGHTING STATE]
[5 SHOT & CAMERA]  [6 POSITION & ACTION]  [7 EXPRESSION]  [8 PROPS & TEXT]
[9 COMPOSITION SAFETY]  [10 CONTINUITY NOTE]  [11 NEGATIVE]
```

### 1. STYLE LOCK (identical in every prompt)
> Vertical 9:16 frame, 1080x1920. Hybrid style: hand-drawn FLAT 2D cartoon stick-figure characters placed inside a FULL 3D environment (real 3D geometry, true perspective, 3D-modelled props and buildings, physically based lighting and shadows). The characters are 2D drawings, not 3D models; the world is 3D, not a painted backdrop. Characters: large perfectly round off-white head, thick dark navy-black outline, small rounded bean-shaped clothed torso, arms and legs as single thick dark lines with round ends, tiny mitten hands, simple black oval eyes, short thick eyebrow strokes, simple line mouth. Characters are flat-shaded with soft environment-coloured tint and a thin rim light, and cast one soft contact shadow. Environment: richly detailed stylised 3D set, physically based materials, volumetric light, depth of field, gentle bloom on light sources, saturated cinematic colour grade. No text except the specified signage.

### 2. CHARACTER LOCK (one per visible character, from continuity.json)
> <NAME>: <hat/hair>, <face extras (moustache, glasses)>, <torso clothing with colours and details>, <signature prop>, <height relative to others>.

Example (original character, not from the reference):
> MAYA: short black bob haircut with a yellow hair clip, round glasses, mint-green lab coat over an orange T-shirt, holds a clipboard, same height as other adults.

### 3. SET LOCK
> <SET NAME>: <layout in 1 sentence>, <3 landmarks with positions (left/right/background)>, <materials>, <signage with exact text>.

### 4. LIGHTING STATE (choose one from the palette arc)
`DAY-SATURATED` · `SUNSET-GOLDEN` · `INTERIOR-AMBER` · `NIGHT-BLUE` · `DAWN-SOFT` · `SPLIT-WARM-COLD`
> e.g. NIGHT-BLUE: deep indigo night, moonlight key from upper right, cool rim light on characters, warm practical lamps glowing, faint fog.

### 5. SHOT & CAMERA
> <shot type> (extreme wide / wide / medium full-body / medium close-up / close-up / extreme close-up / insert / POV), <angle> (low / eye-level / high / ground-level / top-down), <lens feel> (wide-angle 24mm / normal 35mm / long 85mm), depth of field <shallow / moderate / deep>.

### 6. POSITION & ACTION
> <character> at <left third / centre / right third>, <foreground / midground / background>, facing <direction>, frozen at the START of <action> (e.g., "arm raised holding a sledgehammer at the top of the swing").

### 7. EXPRESSION
> eyes: <state>, brows: <angle>, mouth: <shape>, extras: <sweat drop / tears / glow>.

### 8. PROPS & TEXT
> <prop list with positions>; signage reading exactly "<TEXT>" in <style>, readable.

### 9. COMPOSITION SAFETY
> Keep the band between 62% and 78% of the frame height free of faces and key text (caption area). Main subject in the upper two thirds. 3 depth layers: <foreground element>, <midground subject>, <background>.

### 10. CONTINUITY NOTE
> Same character design, colours and proportions as previous frames; scene follows <previous beat>; <what changed: bandage on head / time is now sunset>.

### 11. NEGATIVE
> No realistic humans, no 3D-modelled or shaded-volume characters, no flat painted 2D background, no clay/plastic toy look on characters, no extra fingers, no text other than specified, no watermark, no logo, no captions, no extra characters, no change to outfit colours.

## Quality checks before generating video from a frame
- Head stays a circle, outline thickness matches the previous frames, colours match the hex values in continuity.json.
- The caption band is clear of faces.
- Signage text is spelled exactly right (regenerate if not).
- The lighting state matches the scene plan.
