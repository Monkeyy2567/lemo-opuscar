# Temple Mural Revival · จิตรกรรมฝาผนัง "แสงคืนชีวิต" — Style Prompt

> An old Thai temple wall in a dark hall: faded tempera on lime plaster, flaking patches, water stains and salt bloom. A hand-held lamp moves along the wall, and wherever its light passes the painting comes back to life in the order a mural painter works: red-chalk underdrawing, flat earth pigments region by region, gold leaf laid in squares, then the final crisp outline (ตัดเส้น). The camera rises along the wall in one continuous move.
> Made from a blank page. Technique base: `gilded-illumination` (flat pigment, rim shade, ink outline, white-lead dots, gold leaf in squares that only shines under a light inside the picture). Borrowed: `printed-long-take` (one unbroken camera move along the wall), `archive-lighttable` (the source card). Default size 1080×1920. DRAFT: style frame made, not approved.

## 1. Essence, and what it is not

- **The wall is the world.** Everything is painted on one plastered wall in the Thai mural convention: flat colour, no Western perspective, scenes separated by zigzag rock bands (สินเทา) and border bands, a top register of kneeling devas (เทพชุมนุม), everyday life (ภาพกาก) in the lower register, a dado of tall triangles (กรวยเชิง).
- **Revival follows the craft.** Where the lamp reaches, the painting is redone in craft order: sketch → pigment → gold → ตัดเส้น. The ตัดเส้น moment, when every figure sharpens at once, is the signature. Nothing fades in as a whole.
- **Age is in the material.** The un-revived wall is the same painting aged: desaturated, dusty, gold gone brown, plaster lost in patches, stains and salt. Never a sepia filter over a fresh picture.
- **The Buddha, two modes per clip.** *Symbol mode*: empty seat, Bodhi tree, chatra, a gold Bodhi-leaf emblem. *Figure mode*: the Buddha in the mural convention (flat gold, red robe band, flame halo), always central or highest in the frame, never cropped, never under text, never in comic motion, never broken or melted by a transition.
- **Original compositions only.** No scene, figure or layout is copied from a real temple, and no film claims to show a real wall. The film says "จิตรกรรมจำลอง".

Not `gilded-illumination` itself (no ultramarine night, no Gothic spires or scalloped clouds), not `stained-glass`, not `shadow-puppet`, not a sepia or "old photo" grade, not a vector illustration with flat yellow standing in for gold.

## 2. Materials & rendering

- **Painting as shapes**: every element is a path with `fill`, an inner `rimShade` (same path stroked inside its clip, darker), optional white-lead triad dots, a white-lead highlight on the upper-left edges, and an ink outline. Built once into four layers: FILL, GOLD, LINE (ตัดเส้น), SKETCH (red chalk, slightly offset).
- **Gold leaf**: tileable squares (20 px) with tone variation, dark seams, bright overlap ridges, specks of red bole; filled through a pattern, with a darker rim. Under gold there is a yellow-ochre bole in FILL. Light acts on gold only: squares flash unevenly near the lamp (screen blend through a gold mask).
- **Plaster**: a world-space texture multiplied over everything (fibres, grain).
- **Aged wall**: computed from the finished painting: 55 % desaturation, dust film, vertical water stains, tide line in the lower third, plaster loss where low-frequency noise crosses a threshold (bare plaster with a darker rim), sparse salt bloom.
- **Revival field**: a per-pixel time `T_rev(x,y)` = first time the lamp pool covered the point, plus a noise term so the front is ragged like a brush. Each stage is a mask `smooth((t − offset − T_rev)/soft)`: sketch 0 s, pigment 0.45 s, gold 1.25 s, ตัดเส้น 1.7 s.
- **The dark hall**: a dark overlay (≈ 0.74) cut away by the lamp pool and, more softly, by the already revived areas; a warm soft-light glow around the lamp with a small flicker.

## 3. Colour logic

- Ayutthaya earth palette: red ochre `#9B3A25` (dark `#76291A`), yellow ochre `#C4933F`, cream ground `#E7D8B8`, ink `#211A15`, white lead `#F2EAD8`, a muted green `#5D6A45` (trees, robes), water `#7D8A78`, gold leaf (texture, mid `#C99A3E`). Skin is pale cream `#ECDCB8`.
- Each pigment has body, darker rim and white-lead highlight only.
- Gold is the brightest thing in a revived area; the lamp never lifts the whole frame.
- Screen plates: `rgba(20,12,8,0.8–0.86)`, cream type, muted labels `#C9B48E`, one vermilion edge `#B4412C` on the source card.

## 4. Type & subtitles

- Sarabun (OFL, embedded) for subtitles and the card, IBM Plex Mono for identifiers. Subtitles 44 px, one line, low (plate top ≈ 1500), written on left to right at 1x; label "ถอดความ" or "ยกจากฉบับ…" on every subtitle.
- Source card above the subtitles (≈ y 1316), wiped open: label, reading, volume and paragraph with the edition, an English identifier line.
- A small tag at the top: "จิตรกรรมจำลอง · ไม่ใช่ภาพจากวัดจริง".
- No first-person narrator pronouns.

## 5. Motion quality

- Everything is a function of t, seeded. The wall never moves; only the lamp, the revival front and the camera move.
- Lamp moves on smooth keys (ease in/out), the pool grows and shrinks a little; revival front speed is set by the lamp path.
- Hold the hero (throne, the Buddha, the tree) fully revived for at least 2 s before the card.

## 6. Camera grammar

| Move | Expresses | Can serve |
|---|---|---|
| Continuous rise along the wall (one take) | walking up to the main scene | opening; the story's setting below, the event above |
| Lateral pan along a register | reading scenes in order | a Jataka told in episodes |
| Slow push on a revived figure | attention | the teaching moment |
| Hold while the lamp passes | the work of revival | ตัดเส้น moment |

No cuts inside a scene. A new scene is another part of the same wall, reached by the camera.

## 7. Sound palette

Room tone of a hall, a lamp flame, soft brush and chalk sounds for each stage, a short chime when gold catches the light, a low drone. Calm narrator, music under voice, −14 LUFS with voice.

## 8. Native moves

- **Light brings it back** (signature): the lamp passes and the wall is redone in craft order.
- **ตัดเส้น**: all outlines of a figure are cut in one beat; use it on the key line of the narration.
- **Gold catches the lamp**: leaf squares flash one by one as the light crosses them.
- **Two registers**: everyday life below, the sacred scene above; the camera rises from one to the other.

## 9. Pitfalls of the medium

- A sepia filter instead of real ageing; ageing must come from the painting itself.
- Flat yellow for gold; gold is always the leaf texture.
- Disrespectful handling of the Buddha figure (cropping, text over it, comic easing, distortion in transitions). In doubt, use symbol mode.
- Copying a real temple's composition, or naming a temple.
- Too dark: the hero must be fully lit and revived by the time the card appears.

## 10. Engine

`engine/temple-mural-revival_styleframe_916.html` (demo: `engine/temple-mural-revival_demo_916.html`) (single file, Canvas 2D, `render(t)`, timeline slider, symbol/figure mode buttons, A/B for the aged wall, text toggle, JPG save; fonts embedded). Painting, layers, ageing, revival field, lamp and camera are new code.

## 11. Variation space

Scenes: Jataka episodes along a register, the life of the Buddha, cosmology bands, everyday life as context. Openings: the lamp lit in the dark; the camera already at the top band. Endings: the whole wall revived; the lamp put down and the light fading, leaving the revived scene.
