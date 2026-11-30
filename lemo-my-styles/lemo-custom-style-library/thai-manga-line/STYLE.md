# Thai Manga Line / ลายเส้นมังงะไทย — Style Prompt (DRAFT · owner picked B, v2 crisp line)

> A manga page drawn in chalk and gold on a black samut-thai (สมุดไทยดำ) folding book: panels are separated by สินเทา zigzag gutters, greys are chalk screentone dots, and the figures are drawn on screen either as one unbroken chalk line that crosses the gutters (A) or as a tablet pencil sketch with offset colour blocks inside each panel (B).
> References (grammar only): Thai manuscript drawing on black khoi paper (chalk line, fold creases, gold), Thai temple mural scene-dividers (สินเทา), Thai ornament families (กนก, ก้านขด, ลายเมฆ, ประจำยาม); Japanese manga page grammar; continuous-line drawing; tablet draw-along sketching. Never copy a specific manuscript page, mural, artist's drawing or pattern sheet: every ornament is generated in code from the family's rules.

Base: `manga-panels` · Borrows: `one-line` (variant A) or `ipad-sketch` (variant B) · Frame 1080×1920 · 100% Canvas 2D, no image generation.

## 1. Essence, and what it is not

- **A black samut-thai page.** Warm black lacquered khoi paper with fibres, chalk-dust ghosts and one horizontal fold crease. Never pure #000, never white paper.
- **The panel is the cut, the gutter is a สินเทา.** Horizontal gutters carry stepped zigzag teeth in gold / vermilion / chalk; panels ink in in Thai reading order (left → right, top → bottom).
- **Ground tone is ดอกดวง, not dots.** Shadow and light on the panel ground are sprinkled small four-petal flowers (chalk and gold, a vermilion or gold centre) and tiny three-dot clusters, denser where the manga page would put darker screentone; water gets thin parallel chalk lines. No smooth grey. (Manga 45° dot screen kept only as an optional mode.)
- **Thai ornament is the vocabulary**: clouds are ลายเมฆ, tails / wings / ear-flaps are กนก flames, curls are ก้านขด spirals, the bottom strip is a ประจำยาม chain.
- **A** (one-line): one continuous chalk line draws everything and may cross gutters and borders. **B** (ipad-sketch): construction pencil → chalk pencil → colour block shifted down-right under the line, kept inside the panel; a stylus is visible.

Not a temple mural reproduction (no full painted scenes, no copied compositions), not `temple-mural-revival` (that is gilded light on a mural), not `ukiyoe-manga` (Edo print colour blocks).

## 2. Materials & rendering

- Paper `#15120F`, panel ground slightly lifted (rgba(30,25,20,.55)). Page buffer at 1.5× for push-ins; all texture anchored to the page.
- Chalk line: pattern-filled stroke (chalk colour with knocked-out speckles), soft 12 % bleed halo, pooling dots where the line is slow. A: width from speed `4.6 × (0.66 + 0.8·e^(−v/300))`.
- Line (B, v3 brush): a filled brush polygon, thin–thick–thin: long tapers at both ends (contour up to 70 px, detail 22 px) times a calligraphic nib at −45° (thick on down-strokes, thin across), smoothed; max width contour 4.6 px, detail 2.1 px; near-solid chalk fill; each line sits on a 55 % dark under-stroke so it stays sharp over colour. Over skin, facial features are dark sepia `#2B1D15` and lips vermilion (mural practice). Construction lines 1.2 px at ~22 %.
- Ornament density (B, v2): every กนก gets an inner contour, a vein and side curls; crowns get rows of lotus petals; bird bodies get ลายเกล็ด fish-scales with inner curls; jewellery, leaf veins and ลายน้ำ water curls are drawn as detail groups.
- Colour blocks (B): outline offset +6,+6, slight ragged edge (±1.6), gold blocks rimmed in a vermilion hairline, chalky knock-out grain, revealed along a 35° boustrophedon; at least one block left unfinished.
- Panel border: 5.5 px chalk line, inner gold hairline, กนก corner ornaments; horizontal gutters get the สินเทา triple zigzag.

- **ดอกดวง ground (default):** a 30 px staggered grid with ±6 px jitter; each cell draws a flower with probability ≈ 3.4 × coverage, size 3–10 px from coverage; ~35 % gold, the rest chalk at ~60 %. Coverage maps are authored per panel (glow around a moon or a sacred object, a darker floor, a halo around the subject). Keep the subject's silhouette clear: flowers are the ground, never on top of a figure.

## 3. Colour logic

| Name | Value | Use |
|---|---|---|
| GROUND | `#15120F` | page |
| CHALK | `#ECE4D2` | every line, dot, subtitle text |
| GOLD | `#D9AA4C` / `#F2D184` | the one accent: crown / regalia of the hero (A uses it on one stretch only), gutter trim, ornaments |
| VERMILION | `#B4432C` | gutter trim, ornament petals; in B a minor block |

B adds 4–6 chalky subject hues (example: skin `#E9D2B0`, jade `#5C8F7B`, rust `#A4502F`, ochre `#C59342`, lotus `#D98F8A`, indigo `#33476F`). A stays chalk + one gold stretch.

## 4. Type & subtitles

- Font NST (embedded). Narration box: dark box, 4 px gold rim + inner hairline, offset shadow, text types on letter by letter.
- Sound effects: Thai words split by grapheme cluster (never split a tone mark from its consonant), slam 1.8 → 1 with stagger, 3 layers (ground stroke ×0.34, chalk stroke ×0.2, gold fill), boil at 10 fps.
- Subtitle: one line, low (centre y ≈ 1808, below all panels), chalk text on a dark chip with a gold underline wiping in. Hold ≥ max(1.8 s, speech + 0.6 s). 1× speed only.

## 5. Motion quality

- 30 fps on ones. Panels ink in 0.22 s each, staggered 0.2 s. Lettering boils; finished lines never boil.
- A: the nib never lifts; time per point weighted by curvature; ends in a chalk blot. B: marks are sequential, stylus lifts between them; construction → line → colour.
- No still image longer than 2.5 s: something is always being drawn, inked or boiling.

## 6. Camera grammar

| Move | Expresses | Serves |
|---|---|---|
| Follow the nib across a gutter (A) | one thread through many moments | cause → effect; a journey; a gaze reaching an object |
| Two-finger push into one panel (B) | the next idea on the page | a step; a character introduction |
| Pull back to the whole page | it was one story | an ending; a summary |
| Static page while panels ink in | the grid is the event | an opening; a list |

Text and subtitles live in screen space. No page-turn or fade transitions.

## 7. Sound palette

Chalk/pencil on khoi paper driven by the drawing; ฉิ่ง (small cymbals) on panel ink-ins and section hits; sparse plucked pentatonic notes (จะเข้-like); soft water / bell foley. Silence before a reveal. Mix −14 LUFS; voice per project voice-lock.

## 8. Native moves

- **The line crosses the gutter (A)** — a gaze, a reach or a path leaves one panel and becomes the next panel's subject. *Fits:* a hand reaching for a lotus; a monk's alms path from village to forest; a naga's body passing through three panels.
- **Sinthao split** — a new zigzag gutter cuts a panel in two (heaven / earth, before / after). *Fits:* devas above, humans below; past life / present life.
- **Kanok bloom** — a กนก flame grows out of a line into tail, wing, flame or wave. *Fits:* a Himmapan creature's tail; fire; a wave.
- **Re-colour a block (B)** — line stays, colour changes. *Fits:* a lotus opening; ripening; day to night.
- **Fold crease reveal** — the camera rides along the samut-thai fold as a page break. *Fits:* a chapter change.

## 9. Pitfalls

- Connectors in A that slice through a face or crown: route them around the figure (use waypoint strokes).
- Kanok drawn as fat leaves with a ball tip: keep them slender with a hooked tip.
- Grey creeping in: only dots, lines, or B's colour blocks.
- Splitting Thai tone marks in sound effects.
- Copying a real pattern sheet or manuscript page instead of generating ornament.

## 10. Engine

`engine/film.js` (strokes, kanok / cloud / spiral generators, สินเทา, layers, cameras A & B, audio), `engine/build.py` (assembles the single-file HTML with NST font and mp4-muxer).

## 11. Variation space

Openings: a single สินเทา gutter inking across an empty black page; the line already running at speed. Endings: pull back to the whole page; the line runs out at a lotus; the last panel left with dashed border.

## 12. Reverence rules (Buddha images and monks)

- Buddha images and monks may be drawn.
- **No line ever passes through or over a Buddha image** — not the head, not the neck, not the body. In A the line goes **around** the figure; connectors are routed outside its silhouette with a margin.
- **No gutter, panel border or frame edge cuts a Buddha image**; the figure is always whole inside its panel.
- A Buddha image stands in a **top panel**, or in the **upper part of a lower panel** where the story needs it; top-left, top-centre or top-right are all allowed. Nothing is placed above it within its panel.
- No sound effects, comedy, speed lines or impact frames on or near a Buddha image or a monk in a devotional moment.
- Never caricature monks; no feet pointing at a Buddha image.
- Construction lines, rain, wind, speed lines and the drawing stylus never cross the figure either: they are clipped to a keep-out zone 14 px outside its silhouette, and the stylus is hidden while the Buddha image itself is being drawn.
- Canonical shelter above the head is allowed and is not "something placed above": a naga hood (นาคปรก), the Bodhi tree, a parasol. Their lines are routed outside the keep-out zone.
- Demo: `engine/thai-manga-line_demo_mucalinda_916.html` — มุจจลินทสูตร (ขุททกนิกาย อุทาน, Ud 2.1).
