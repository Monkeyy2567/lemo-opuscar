# Whiteboard × Scan — proposed decisions (not approved)

| Section | Technique base | Proposed change | Why |
|---|---|---|---|
| Essence | legible hand-drawn diagrams on clean board | Keep legible hand-drawn diagrams on clean board; add a restrained scan reveal that exposes existing marks, not fabricated evidence. The borrowed layer must be removable without breaking the base composition. | Distinct hybrid identity while retaining one medium |
| Materials | Canvas stroke reveal, text layout and diagram anchors | Separate optional borrowed accent | Avoid incompatible engine stacking |
| Colour | Base value logic | Example: #F5F3E9, #26343B, #378B8B, #C65B45 | Mobile-readable hierarchy |
| Type | Base typography | Thai-capable fonts and safe areas | Bilingual vertical layout |
| Native move | a hand-drawn connection completes a causal diagram | First establish the base form; reveal a restrained scan reveal that exposes existing marks, not fabricated evidence only after the main form is readable | Demonstrate distinct behavior |
| Engine | Upstream demo | New code to implement and verify | Not validated yet |

## Approved 2026-11-25 (style frame + 21 s demo)

- Engine: `engine/lab-whiteboard-dark-documentary_demo_916.html` (Canvas2D, deterministic `render(t)`, 2D board camera, Export MP4 via WebCodecs; render on the owner's GPU, never in the cloud). Style frame source: `engine/lab-whiteboard-dark-documentary_styleframe_916.html`.
- Demo: `test.mp4` (1080x1920, 24 fps, 21.0 s, about -15 LUFS); stills `styleframe.jpg` (scan on), `styleframe_base.jpg` (scan off), `test.jpg`.
- Base: marker strokes drawn in a slow-fast-slow hand curve with wobble, overshoot, pooled start and a dry-marker speckle locked to the board; floating marker with cast shadow, no hand; window sheen drifting at ~0.35x the camera.
- Borrowed accent: a small dark scan window (~10% of frame) whose sweep reveals ghost marks that already exist on the board, plus a readout written by a scan bar. Switchable (A/B); the base frame stays complete without it.
- Palette used: #F5F3E9, #26343B, #378B8B, #C65B45.
- Fonts (OFL, embedded): Sriracha (board hand), Mali (captions), Noto Sans Thai, JetBrains Mono.
- Known limitation: no free Thai single-line font exists, so Thai lettering is revealed with a left-to-right wipe; lines, boxes and arrows are drawn stroke by stroke.
- Demo topic: อริยสัจ ๔ (paraphrase of มหาสติปัฏฐานสูตร ข้อ ๒๙๔–๒๙๙). Verified 2026-11-25 against the owner's local PDF: พระไตรปิฎกฉบับหลวง เล่ม ๑๐ (พระสุตตันตปิฎก เล่ม ๒ ทีฆนิกาย มหาวรรค) หน้า ๒๒๗–๒๓๐; [๒๙๖] defines ทุกขสมุทัยอริยสัจ as ตัณหา (กามตัณหา ภวตัณหา วิภวตัณหา), [๒๙๙] defines ทุกขนิโรธคามินีปฏิปทาอริยสัจ as มรรคมีองค์ ๘.
