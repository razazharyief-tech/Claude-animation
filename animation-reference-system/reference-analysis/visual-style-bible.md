# Visual Style Bible

Core principle (confirmed by v1's own analysis and visible in v2–v6): **"Stickman 2D, dunia 3D"** (a plain 2D character in a detailed 3D world). The flat character keeps the eye on the expression; the rich world makes the video look expensive.

## 0. Hybrid construction: 2D characters, full 3D environment
This is the defining technique. The **world is real 3D** and the **characters are flat 2D drawings** placed inside it.

**Evidence that the environment is full 3D (not painted backdrops):**
- The camera travels *through* the sets with true perspective and parallax: the bullet-cam down the street (v2 0.7–3.0), the orbit/crane around the jar showing all 8 dragons from changing angles (v5 7.5–13.0), the dolly along the coaster rails (v3 10–15), the chase-cam behind the cruiser through town (v6 23–24), the driver POV from inside the car's 3D interior (v6 43.5–58).
- 3D props behave physically: cars crash, crumple and flip on end (v6 3.5, 41.0), the tree falls (v6 32), the palace collapses into rubble (v5 46–48), and the cut-away inside the jar shows a modelled pendulum and rods (v5 48.5–55).
- Lighting is 3D: cast shadows that lengthen at sunset (v2 26–30), volumetric rays (v5 30–31), wet-street reflections (v4 5–6), headlights in fog (v6 45–48), and real depth of field.

**Evidence that the characters are 2D:**
- Flat fills with a constant-thickness dark outline, single-line limbs, and faces drawn as symbols (oval eyes, line mouths) in every shot, including extreme close-ups (v2 20.0, v4 61.0).
- No 3D shading volume on heads or bodies, only a flat tint and a thin rim from the scene light.
- When the camera moves around them, they stay readable from the front or three-quarter view (drawn poses), with no visible 3D turnaround.

**How the two are married (the rules to reproduce):**
1. Characters **receive the scene's light colour** (blue sky tint by day, purple/blue at night, amber indoors, orange at sunset) so they sit in the world.
2. Each character casts **one soft contact shadow** on the 3D ground; there are no detailed self-shadows.
3. 3D foreground objects **occlude** characters (boardwalk posts, a car window frame around the sheriff, portcullis bars in front of the inventor), which sells the depth.
4. Characters obey the **same depth of field** as the world (blurred when out of focus).
5. The outline stays crisp at every scale; the 3D world carries all texture, material and lighting detail.
6. Camera moves stay within angles where a flat character reads well (front, three-quarter, side). Extreme top-down angles are used on objects (the jar interior), not on characters.

## A. Character design

### Construction (measured on full-resolution frames: v2 @9.6, v4 @61.0, v5 @5.6, v3 @5.8)
| Part | Spec |
|---|---|
| Head | A near-perfect circle, **≈ 35–40% of total character height**, off-white (#F4F0E8 to #FFFFFF range), flat fill with a soft environment-coloured gradient (blue sky light on top in day scenes, purple/blue in night scenes). |
| Outline | One thick dark line around head, body and limbs: near-black navy/brown, about **6–9 px at 1080 width** in medium shots. It scales with the shot, so close-ups have thicker lines. |
| Body | A small rounded **bean/capsule torso** (about 30–35% of height) entirely made of clothing; no neck. |
| Limbs | Single **stroke lines** (no volume), dark, with round ends. Arms bend at one elbow; hands are small mitten blobs or simply line ends holding props. Legs are long thin lines; feet are tiny or absent. |
| Eyes | Default: two **solid black vertical ovals**. States: half-lidded lines (bored/smug), big white circles with small pupils (shock), spirals (dizzy), glowing red with light bloom (rage), **symbolic pupils** (arrow-shaped pupils for "target fixation" in v6), tears, a sweat drop near the temple. |
| Brows | Short thick strokes; the main emotion carrier with the eyes (angled down = anger, raised arcs = worry). |
| Mouth | Simple shapes: a line, an open D-shape with a top row of teeth (grin), a small "o", or a wobbly line. Lip-sync is open/close flaps only. |
| Identity accessories | **One strong silhouette item per character**: hat type (wide cream cowboy hat, flat black hat, red cap, sheriff hat with aviators, official cap with ribbons), hairstyle (spiky orange hair), facial hair (moustache, goatee), plus one prop (straw in mouth, frog pin). |
| Clothing | Flat colour with simple drawn details (fringe, stitches, pockets, a badge, an X sash), slightly textured. Saturated primary/secondary colours that contrast with the scene (red shirt on tan street; mustard jacket in a blue night). |
| Rendering | Flat/cel. The character *receives scene lighting* as colour tinting and rim light (v4: purple light on the shopkeeper's head; v2: blue sky tint on the head top), plus a soft contact shadow on the 3D ground. |

### Consistency rules (observed)
- A character never changes outfit, accessory or colour within a video, except a deliberate story state (a bandage after the fall in v2; worse sickness in v4).
- Extras use the same construction with different shirt colours and hats.
- Expression changes land **on the stressed word** (v3: grin → flat face on "everything").

## B. Environment design
| Aspect | Observed spec |
|---|---|
| Construction | Fully 3D sets with real perspective, parallax and depth of field. Stylisation ranges from painted/toon (v2 Western, v5 palace) to near-photoreal (v6 grass, trees, cars). |
| Density | Highly dressed: signage with readable text, props, extras, foliage, weather. Every set has 3+ depth layers (foreground occluder, midground action, background skyline/landscape). |
| Storytelling props | **Diegetic text and numbers carry information**: "GRAND OPENING TOMORROW", "MEMORIES pulled while you wait", "0300 BAHAMAS", the HAPPINESS gauge, "DAYS SINCE LAST CRASH 7", "YOUR SPEED 15", the "TARGET FIXATION" road sign, the ledger of SOLD years. |
| Time of day | Changes within a video to mark story phases: day → night (crisis) → day (reveal) in v3; noon → sunset → interior lamp → night in v2; dark → warm flashback → white-out → split warm/cold in v4. |
| Lighting | Strong key-light direction, volumetric rays, bloom on practicals (lamps, string lights, marquee bulbs), colour-graded mood. Night is saturated blue/indigo, never grey. |
| Atmosphere | Dust puffs, smoke columns, fog, rain reflections, floating particles; used on impacts and in establishing shots. |
| Transformations | Objects reshape to show story changes (the loop squashes into a curve, then stretches tall; a tree becomes a stump; a car before and after repair). |

### Colour palette by mood (observed)
| Mood | Palette | Examples |
|---|---|---|
| Normal day / setup | Saturated sky blue, warm tan/green ground, white clouds | v2 noon, v3 park, v6 road |
| Passage of time | Orange-pink sunset, long purple shadows | v2 riders, v5 dragging the jar |
| Thinking / interior | Amber tungsten, red/teal walls | v2 saloon, control room |
| Crisis / sadness / mystery | Deep blue and indigo night, moonlight, cool rim | v3 sabotage, v4 hospital, v5 alarm, v6 fog |
| Wealth / joy / memory | Golden hour, warm saturated light | v4 lake flashback, pool, cured brother |
| Payoff contrast | Warm and cold in the same frame | v4 last shot |

## C. Captions (part of the visual identity)
- **Position:** centred horizontally; vertical centre at about **70% of frame height** (measured: rows 1323–1376 of 1920 in v2 @9.6 s).
- **Size:** letter height ≈ 53 px at 1080×1920 (≈ 72–80 px font size).
- **Style:** heavy bold sans, white fill, thin dark outline plus a soft drop shadow. Text keeps sentence case and punctuation from the script ("Eddie.", "After you.", "possible?").
- **Rhythm:** one to three words per caption, replaced on every word or short phrase (synced to word timings). No karaoke highlight and no animation beyond a hard swap.
- **Safety:** characters' faces are framed above or beside the caption band; the caption sometimes overlaps bodies and props, but rarely eyes.

## D. Image post-processing
Depth of field on most shots (soft background in close-ups), light bloom, slight vignette, motion blur on fast objects (bullet, whip moves), and saturated colour grading. No visible film grain is claimed.

## E. What makes it look "expensive" (ranked)
1. Lighting changes that carry mood.
2. Dense, readable, story-relevant set dressing.
3. Depth of field plus camera movement creating parallax.
4. Particles on every impact.
5. Contrast between a simple character and a rich world.
