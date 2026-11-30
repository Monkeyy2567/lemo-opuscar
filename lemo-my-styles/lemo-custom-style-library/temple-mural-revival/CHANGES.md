# Temple Mural Revival — proposed decisions (not approved)

From a blank page, decided with the owner on 2026-11-28. Technique base: `gilded-illumination`. Borrowed: `printed-long-take`, `archive-lighttable`.

| Section | Base (gilded-illumination) | Now | Why |
|---|---|---|---|
| Essence | a gilded Gothic miniature | an aged Thai temple wall revived by a lamp in mural-craft order (direction ค., chosen by the owner) | a craft process as the motion; mood of a dark hall plus a reveal |
| Pictorial logic | stepped spires, scalloped clouds, ultramarine night | Thai mural convention: สินเทา, เทพชุมนุม, ภาพกาก, กรวยเชิง, flower sprays on the ground | Thai dhamma clips |
| Colour | ultramarine, vermilion, verdigris | Ayutthaya earth palette (owner's choice): red ochre, yellow ochre, cream, ink, white, muted green, gold | restrained, sacred |
| Materials | fill + rim shade + ink + white lead + gold squares | kept; plus a computed aged layer and plaster texture | same recipe, new world |
| Light | light inside the picture acts on gold only | kept: a hand-held lamp; plus a dark-hall overlay | the reveal |
| Camera | camera over a painted world | one continuous rise along the wall (from printed-long-take) | lower register to the sacred scene |
| Type | scrolls and plaques | Sarabun subtitles low on a plate; source card (from archive-lighttable) | channel rules |
| The Buddha | — | two modes per clip (owner's choice): symbol / figure, with respect rules | flexibility per content |

Style frame: 8 s, scene "ตรัสรู้ใต้ต้นโพธิ์" (owner's choice). Card: พระวินัยปิฎก มหาวรรค โพธิกถา, พระไตรปิฎก เล่ม ๔ ข้อ ๑ (ฉบับมหาจุฬาฯ), checked on a copy of the MCU text; subtitle 1 is a paraphrase, subtitle 2 quotes "เมื่อแรกตรัสรู้".

Revision 2 (2026-11-28, owner asked to adjust): figure mode redrawn in mural proportions (broad shoulders, narrow waist, wide crossed legs, long ear lobes, hair and ushnisha, earth-touching hand, red robe band); shapes in front now hide the gold, lines and sketch behind them; symbol mode shows a larger gold Bodhi leaf with midrib and veins on the empty seat; dark hall lighter (0.74 → 0.6) and the revived area wider.

Revision 3: lotus petal row fitted to the top of the base (8 petals, was 9 and overhanging), after the owner's markup.

## Style frame approved 2026-11-28

- Owner: "ใช้ได้แล้ว". Saved as `styleframe.jpg` (symbol mode, t = 7.2 s) and `styleframe_figure.jpg` (figure mode).
- Demo built: `engine/temple-mural-revival_demo_916.html` (24 s, 1080x1920, 30 fps, Canvas2D `render(t)`; synthesised audio, no voice, about -20 LUFS; Export MP4 via WebCodecs H.264 + AAC with Opus fallback; export uses the mode selected in the page; render on the owner's GPU). Not yet exported or approved.
- Demo story (one continuous rise): lamp lit among the everyday scenes, along the river, to the throne (ตัดเส้น on the seat), up the Bodhi tree to the deva band, back down to the throne; card; the scene settles.
- Demo text: subtitles paraphrase the Bodhikatha (Uruvela, bank of the Neranjara, seated cross-legged at the foot of the Bodhi tree for seven days, enjoying the bliss of release); "เมื่อแรกตรัสรู้" is quoted from the Mahachula edition, vol. 4 [1]. The exact Thai wording of the rest should be checked against the owner's PDF before a real clip.

## Approved and registered 2026-11-28 (C02)

- Owner exported the demo on his GPU (symbol mode) and approved it ("ผ่านครับ").
- `test.mp4`: 1080x1920, 30 fps, 24.0 s, H.264 + AAC, −20.0 LUFS integrated, no black frames (ffmpeg blackdetect); `test.jpg` = frame at 20 s.
- Still to check before a real clip: the Thai wording of the paraphrased subtitles against the owner's local Tipitaka PDF (vol. 4, item 1).
