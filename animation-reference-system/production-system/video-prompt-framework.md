# Video Prompt Framework — animating one beat from its start frame

One prompt per beat (usually 2–5 s clips; generate a little longer than needed and trim). The prompt must say **what moves, how, how fast, and what must not move**.

## Template
```
START STATE: <one sentence matching the start-frame image exactly>
DURATION: <seconds> (beat is <x> s; VO words: "<words>")
CHARACTER ACTION: <who> <does what>, <start pose> -> <end pose>; timing: <hold 0.0-0.6 s, fast action 0.6-0.8 s, settle and hold to end>
BODY: <only these parts move: arm / legs walk cycle / torso lean>. Limbs stay single thick lines; no new joints.
FACE: <expression A> until <t>, snaps to <expression B> on the word "<word>" at <t> s; blink once at <t>; mouth flaps open/close only while quoting "<line>".
OBJECTS: <prop> moves <path> with <ease>; <prop> stays fixed.
ENVIRONMENT: <secondary motion: dust puff on impact at t, leaves sway gently, smoke rises slowly>; buildings, ground and signage are static.
CAMERA: <move> (slow push-in 5% / pull-back reveal / tilt up / lateral track left-to-right at walking pace / orbit 30 degrees / ride-along), eased in and out, <shake on impact at t s, 0.3 s decay>.
MOTION INTENSITY: <low / medium / high>; exaggeration only on <the gag or impact>.
END STATE: <exact final frame, to cut or transition from>
TRANSITION OUT: <continuous move into next beat / push into <object> / foreground wipe by <object> / hold for dissolve / hard cut>
MUST STAY STILL: <list>. MUST NOT CHANGE: character design, colours, outline thickness, head shape, set layout.
HYBRID LOCK: characters stay flat 2D drawings (constant outline, no 3D volume, no turnaround to back views); the environment stays full 3D with correct perspective and parallax during the camera move; characters take the scene light tint and keep one contact shadow.
```

## Motion vocabulary mapped to the reference
| Want | Write | Reference |
|---|---|---|
| Attention on a still character | "camera slow push-in 5–8% over the clip, character idles with one blink" | v2 Eddie 9.5–13 |
| Expression gag | "holds smile, on the word X snaps instantly to half-lidded flat eyes and straight mouth" | v3 5.0–6.5 |
| Impact | "falls forward face-first, body squashes on contact, dust puff bursts outward, camera shakes 0.3 s" | v2 17–18 |
| Power-up exaggeration | "eyes glow bright yellow, golden energy streaks swirl upward, small pebbles lift off the ground" | v2 14–16 |
| Reveal | "camera pulls back and rises, revealing <thing> behind" | v2 45.5 |
| Into a metaphor | "camera pushes straight into the pupil until it fills the frame" | v2 43.5 |
| Mechanism | "slow orbit around <device>; <part A> swings and strikes <part B> at t=2.0 s; <part C> drops" | v5 48–58 |
| Time passing | "light shifts from midday to orange sunset over the clip, shadows lengthen" | v2 25–26 |

## Rules
1. **One main action per clip.** If the VO line has two actions, split it into two beats.
2. Always state an **ease** and **holds**. The reference look comes from fast action between long holds.
3. Specify the **word and time** for each expression switch.
4. Always include the HYBRID LOCK line: video models tend to either inflate 2D characters into 3D or flatten the world when the camera moves.
5. Always list what stays still; video models drift backgrounds and redesign characters if this isn't stated.
6. Keep clips that need to match-cut 0.3 s longer at both ends for editing handles.
7. For Path B (code), the same fields map onto `shots.js`: START/END STATE = keyframes, FACE = expression switch times, CAMERA = `place(cam, kf(...))`.
