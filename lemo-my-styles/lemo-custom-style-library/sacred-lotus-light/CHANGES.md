# Sacred Lotus Light — proposed decisions (not approved)

| Section | Technique base | Proposed change | Why |
|---|---|---|---|
| Essence | parallel cut-paper layers lit from behind | Deep layered paper silhouettes with warm amber transmission and sparse halo points, no deity likeness required | Distinct hybrid identity while retaining one medium |
| Materials | WebGL layered planes, transmission and bounded bloom; consult demo/src/paper.js and stage.js | Separate optional borrowed accent | Avoid incompatible engine stacking |
| Colour | Base value logic | Example: #17243B, #4B6782, #F0C988, #EFE5CD | Mobile-readable hierarchy |
| Type | Base typography | Thai-capable fonts and safe areas | Bilingual vertical layout |
| Native move | a light reveals one previously dark paper layer | A backlight travels through concentric lotus-shaped paper layers | Demonstrate distinct behavior |
| Engine | Upstream demo | New code to implement and verify | Not validated yet |

## Approved 2026-11-25 (style frame + 21 s demo)

- Engine: `engine/` (WebGL2, no external libraries; deterministic `render(t)`; Export MP4 via WebCodecs; render on the owner's GPU, never in the cloud). Built demo: `engine/sacred-lotus-light_demo_916.html`; scene/palette showcase: `engine/sacred-lotus-light_showcase_916.html`; usage in `engine/README.md`.
- Demo: `test.mp4` (1080x1920, 30 fps, 21.0 s, 630 frames, H.264 + AAC, -20.0 LUFS: score only, no voice), frames `styleframe.jpg` (4.2 s) and `test.jpg` (12.8 s). Re-exported on the owner's GPU from engine v0.2 on 2026-11-25 (frame check 630/630, black frames 0, on-page QA passed); it replaces the first v0.1 export, which the owner had approved ("ผ่าน สวย").
- Implemented decisions: paper-lantern base (layered cut paper, backlight transmission, cast shadows, bounded bloom) with firefly-pointillism halo points as a removable accent; native move = a backlight travels through concentric lotus-shaped petal rings (`accent` + `wave`, A/B switch in the page); no deity or person likeness; subtitles and the source card are drawn by code in screen space, low in the frame.
- Palette used: #17243B, #4B6782, #F0C988, #EFE5CD (`amber-night`).
- Engine v0.2 additions (verified on the owner's GPU by the re-export above, except the voice path, which was only tested with a synthetic voice): scenes `chediDawn` and `riverLamps`; palettes `dawn-gold` and `jade-moon`; per-shot `seed`; mandala outer rings brightened; source card (`film.source`, required by the channel rules); SRT import and `dur:'auto'` from the voice length; loudness target -14 LUFS with voice (-20 without) checked independently with ffmpeg (-14.0 LUFS, peak -1.2 dBFS on a test voice); soft limiter; ducking; "save style frame" button; black-frame check during export; disk-space warning in `build.py`.
- QA fix: the on-page QA now forces subtitles and the accent on (like Export), then restores the toggles; before, it followed the page's check-mode switch.
- Open: real ElevenLabs voice not yet tried; the demo text, subtitles and source card are test text, not citations.
