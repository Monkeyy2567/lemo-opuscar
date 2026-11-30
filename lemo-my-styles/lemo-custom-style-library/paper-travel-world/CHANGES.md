# Paper Travel World — proposed decisions (not approved)

| Section | Technique base | Proposed change | Why |
|---|---|---|---|
| Essence | folded paper hinges and supported tabs | Paper hinges lift stylized landmark silhouettes with sketched detail; no invented geography | Distinct hybrid identity while retaining one medium |
| Materials | WebGL or projected rigid paper planes with hinge constraints | Separate optional borrowed accent | Avoid incompatible engine stacking |
| Colour | Base value logic | Example: #F1E3CF, #7EA3A2, #D68E7A, #43596B | Mobile-readable hierarchy |
| Type | Base typography | Thai-capable fonts and safe areas | Bilingual vertical layout |
| Native move | a paper fold rises from its crease and casts a contact shadow | A supported fold raises a landmark while its label stays fixed | Demonstrate distinct behavior |
| Engine | Upstream demo | New code to implement and verify | Not validated yet |

## Approved 2026-11-25 (style frame + 21 s demo)

- Engine: `engine/paper-travel-world_demo_916.html` (Canvas2D pseudo-3D, deterministic `render(t)`, Export MP4 via WebCodecs; render on the owner's GPU, never in the cloud).
- Demo: `test.mp4` (1080x1920, 24 fps, 21.0 s, about -15.4 LUFS); frames `styleframe.jpg`, `test.jpg`.
- Implemented decisions: paper-popup base with urban-sketch hatching as an accent that fades in at 9.2 s; native move = a supported fold raises a landmark while its label stays fixed; no invented geography (labels read "ภาพสมมติ ไม่ระบุสถานที่").
- Palette used: #F1E3CF, #7EA3A2, #D68E7A, #43596B.
- Fixes during review: spire clear of the title in shot 2; pavilion no longer blocks the tower in shot 3; tower and brace hidden until their fold starts (9.4 s); audio gain raised to about -15 LUFS.
