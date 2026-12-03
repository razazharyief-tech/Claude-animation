# Redline on day one (55.7 s, 9:16)

What if you ride a brand-new bike to the redline before the 1,000 km break-in is done?
Style: 2D ink characters (canvas cards) in real 3D sets: Poly Haven road (crosswalk HDRI, clean_asphalt, grass), garage (ground-projected HDRI),
a cutaway single-cylinder engine and a macro of the honed cylinder wall. Depth of field on every shot.

Structure (reference blueprint): paradox hook → setup (dealer: "go easy for 1,000 km") → "But" → "So" → "You see," mechanism
(crosshatch peaks, rings seat) → gentle vs limit → "Yet" (limiter, feels fine) → question → consequences (no seal, blow-by, oil burning,
power loss, seizure locks the rear wheel) → payoff (glitter in the first oil change), hard stop.

Facts kept honest: a rev limiter prevents instant damage; break-in harm is wear and poor ring seating, not an explosion; seizure is the rare worst case;
metal particles in the first oil change are normal, which is why it comes early.

Build: `bash fetch_assets.sh`, TTS `tts_kokoro.py am_michael 1.3`, `kit/words.py audio/vo.wav script.json`, `python audio.py`, master to -14 LUFS,
`bash render-fast.sh silent.mp4 4 BALANCED`, then mux with audio.m4a.
