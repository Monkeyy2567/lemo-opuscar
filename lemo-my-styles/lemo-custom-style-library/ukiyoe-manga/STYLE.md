# Ukiyo-e Manga Panels (อุกิโยเอะ ช่องมังงะ · 浮世绘漫画格) — Style Prompt

Based on Ukiyo-e (`ukiyoe`) from Lemo-Opuscar; borrows from Manga Panels (`manga-panels`).
Default size: `1080×1920` (9:16 vertical · 100% Canvas 2D + Web Audio single-file HTML GPU export).

> Edo woodblock prints re-timed as a moving Japanese manga page: carved sumi key lines, slightly misregistered colour blocks, woodgrain, baren rubs, and bokashi skies housed inside slanted manga panels, 45° halftone screentones, frame-breaking focal subjects with paper rims, and Thai brush SFX slamming in on the beat.
> References (grammar only): Hokusai & Hiroshige Edo woodblock craft (layered flatness, suyari-gasumi mist, banded water, bokashi, cartouches, seals) fused with shōnen/seinen manga page architecture (right-to-left reading order, angled gutters, screentone dots, speed lines, break-the-frame `白フチ` halos, impact frames). Borrow only medium grammar — never reproduce specific famous prints, characters, or copyrighted manga layouts.

## 1. Essence, and what it is not

Every frame reads as **an inked woodblock-printed manga page** lying on warm washi paper (`#eee2c6`). Instead of a single unbroken print sheet scrolling gently across time, the story unfolds through **discrete printed panels in reading order (right → left, top → bottom)** separated by crisp paper gutters:

- **Printed, not vector-flat:** Every colour block is offscreen-cached and textured with **woodgrain**, **baren rubbing streaks**, **goma-zuri specks**, and **1.5–2.5 px registration offset** against carved sumi key lines.
- **Tactile halftone tension:** Shadows, mist depth, and emotional swells add **45° AM dot screentones** and **parallel line-tones** in sumi ink (`#231f1c`) — never smooth digital airbrush or grey gradients (except per-pixel hand-wiped `bokashi` skies/water).
- **The panel is the cut:** Time advances as new panels ink in (`0.12 s` wipe + directional slam) and monsters, waves, props, or heroes **break the frame (`白フチ`)** across slanted gutters.
- **Thai-first narrative energy:** Dramatic sound effects, narration boxes, and Shorts-safe subtitle cartouches use bold Thai typography (`NST`, SIL OFL) styled like woodblock stamps and inked manga lettering.

Not modern monochrome B&W comic (keeps Edo pigment blocks and woodgrain), not smooth AI anime illustration (100% procedural Canvas 2D + crisp print registration), not soft translucent airbrushed gradients (light is unpainted washi `#eee2c6`; grey tone comes strictly from dots, line hatching, or woodblock grain).

## 2. Materials & rendering

- **Master canvas:** `1080×1920` warm washi base `#eee2c6` (`±3%` FBM mottling, light `#fbf6e9` and tan `#c7b893` paper fibres, soft aged edge vignette).
- **Panels & gutters:** `6–7 px` solid sumi (`#231f1c`) panel borders with slightly irregular carved edge thickness, `18–34 px` clean washi gutters, `1–6°` slanted dividing borders on kinetic scenes. Unused/anticipation panels show dashed `4 px` borders until filled.
- **Woodblock colour blocks:** Each panel (or cached layer group: `g0` sumi key lines, `g1` blues/skies/water, `g2` greens/ochre/architecture, `g3` beni red/figures/seals) is rendered offscreen, textured with `woodgrain` (`source-atop`), `baren` (`destination-out`), and `goma-zuri` specks (`destination-out`), and composited with fixed sub-pixel/1.5–2.5 px registration offsets.
- **Per-pixel bokashi:** Sky and water gradations use per-column low-frequency wavy edges (`±16–24 px`), never `fillRect` bands.
- **45° Screentone (`dotTone` / `lineTone`):** Cached patterns at 45° angle (`cell = 6–8 px` for hero panels, `cell = 5 px` coarse pattern for distant panels; max coverage capped around `62%`, above `84%` turns solid `#231f1c`). Line-tones scale stroke thickness across `u, v` for speed streaks and dramatic shadows.
- **Break the frame (`白フチ`):** When a hero wave, yōkai hand, lantern, or blade crosses a panel border, paint a **`12 px` warm washi (`#eee2c6`) halo** followed by a **`3.5 px` carved sumi rim** around the protruding silhouette so it pops cleanly above neighbouring panel borders.
- **100% procedural Canvas 2D:** Every character, pine pad, mountain, wave claw, lantern, and focus-line ring is drawn deterministically from seed + `t` in JS (compatible with `wrap_html_gpu.py` WebCodecs MP4 export, zero external image assets required).

## 3. Colour logic

Edo mineral & vegetable pigments anchored on warm washi paper and dark sumi ink:

| Token | Hex | Role |
|---|---|---|
| `PAPER` | `#eee2c6` | Washi base, gutters, wave foam/snow/light, `白フチ` breakout rims |
| `CARTOUCHE` | `#f3e7c6` | Narration boxes, title slips, subtitle cartouches |
| `SUMI` | `#231f1c` | Carved key lines (`2.4–3.2 px`), panel borders (`6–7 px`), screentone dots/lines, main text |
| `PRUS` / `SKY` | `#1d3a66` / `#4d6f98` / `#8db0c6` | Dominant blue family for skies, sea, distant ridges, night atmosphere |
| `DEEP` | `#0f2344` | Deep sea troughs, night sky zenith, dramatic shadows |
| `BENI` | `#b8412f` (pale `#e3a08a`) | Rare high-attention accent: red seals, supernatural eyes/flames, danger SFX highlight |
| `OCHRE` | `#cf9f4a` (straw `#c9a45c`) | Lantern light, straw hats, parchment accents, gold leaf details |
| `GREEN` | `#50703c` / `#8aa152` | Pines, moss, riverbanks, clothing layers |

- **Light is subtracted, not painted white:** Highlights, sea spray, mist (`suyari-gasumi`), and rim glints leave the underlying `#eee2c6` paper exposed.
- **Impact frames:** On climactic clashes or sudden reveals, invert `PAPER` (`#231f1c`) and `SUMI` (`#eee2c6` + `#b8412f` accent) with boiling focus rays for exactly `2 frames` (~`0.067 s` at `30 fps`).

## 4. Type & subtitles

All on-screen Thai text uses embedded **`NST` (Noto Sans Thai, SIL OFL)** — zero system fallback dependencies:

- **Thai SFX (`คำเสียง`):** Bold `NST` (weight `700`, `68–130 px`), rotated `±6–12°`, per-glyph stagger (`0.03–0.07 s`), `1.7× → 1×` overshoot slam, 3-layer render (**sumi outer stroke** → **washi paper rim stroke** → **sumi or beni-red fill**), boiling `±1.5 px` at `10–12 fps`.
- **Narration boxes (`กล่องบรรยาย`):** Sharp-cornered `#f3e7c6` rectangle inside or straddling panel edge, `4.5 px` `#231f1c` border + `5 px` solid offset sumi shadow, crisp dark sumi text (`28–32 px`).
- **View cartouche & seal (`ป้ายชื่อ & ตราประทับ`):** Vertical `#f3e7c6` Edo slip with top `#b8412f` header tab + vertical/stacked chapter label + chipped red vermilion seal stamp (`source-over`, never `multiply` over dark tones).
- **Shorts-safe subtitle cartouche:** Horizontal cream slip (`rgba(243,231,198,0.95)`) with thick+thin sumi border and miniature red seal badge at left, positioned above `y = 1790` (`height ~ 105 px`) so TikTok/YouTube Shorts right & bottom overlays never cover words.

## 5. Motion quality

- **Panel ink-in (`~0.12–0.18 s`):** Border inks smoothly in reading order while interior woodblock layers slam `35–80 px` from the reading direction and settle with `easeOutCubic`.
- **Stepped print life vs smooth camera:** Figures, flapping cloth, swaying pines, waves, and boiling focus/speed lines step at **`8–12 fps`**, while camera pan/push/pull moves smoothly at native **`30 fps`** (`fps` of WebCodecs exporter).
- **Decay shake:** Impacts trigger exponential damped `(dx, dy)` camera shake (`tau ≈ 0.08 s`, amplitude `8–28 px`).
- **Held beats:** Any dramatic breakout or silent panel holds at least `1.0 s` cleanly so the audience reads the visual punch before moving on.

## 6. Camera grammar

| Move | Expressive Role | Typical Use |
|---|---|---|
| Guided gutter travel (right → left, top → bottom) | Sequenced storytelling across panels on one sheet | Establishing setting → suspect action → sudden omen |
| Locked page with progressive panel ink-ins | Rhythmic escalation / montage | Counting curses, gathering storm, step-by-step transformation |
| Slow push into a key panel before impact cut | Rising suspense / narrowing focus | An eye widening, a door sliding ajar, a stone cracking |
| Breakout zoom (`白フチ` spill) + slight roll (`±1.5°`) | Overwhelming supernatural force escaping containment | Giant wave crest, dragon/spirit emergence, climax hit |
| Pull-back to full page spread | Whole chapter seen as one woodblock print sheet | Resolution, legend moral, end card reveal |

Allowed transitions: panel ink-in cuts, scroll slides between pages, baren printing reveals, 2-frame impact cuts, and wash-to-paper mist wipes. Forbidden: 3D page curls, modern blurred cross-dissolves.

## 7. Sound palette

- **Traditional instruments pushed with manga drive:** Taiko + shime-daiko, shamisen (sharp *sawari* plucks / fast ostinato), bamboo flute / shakuhachi (breathy tension notes and *meri* drops), and hyōshigi wooden clappers marking panel openings.
- **Procedural Web Audio Foley:** Crisp baren/ink-brush swoosh synced `0.06 s` ahead of panel ink-ins, dry woodblock knock on border lock, low thump + paper crispness on seal stamps, wave surf / wind beds.
- **Silent Quiet Panel (`Ma / 間`):** Cut music and reverb tail completely (`0.8–1.5 s`) during one stark quiet panel right after a climax or before the final twist, matching `folklore-clip` *ma* rules.

## 8. Native moves

- **Printing block-by-block inside Panel 1:** Key line → Prussian sky → green/ochre → red stamp drop into registration.
- **Panel Split = Escalation:** One horizon panel fractures along slanted sumi gutters (`1 → 2 → 3`) as danger closes in.
- **Break the Frame (`出格 / 白フチ`):** Hero monster, wave claw, or cursed object crosses panel border over neighbouring gutters with paper halo.
- **Same Framing, Block Shift (`Alternate Impressions`):** Adjacent panels reuse a shrine/house key block with shifted pigment blocks (warm straw day → Prussian storm night → crimson omen).
- **Quiet Panel (`間`):** Single wide minimal panel, zero SFX, held in complete silence before the final narration card.

## 9. Pitfalls of the medium

- Smooth alpha fades over halftone screentones turn dots into muddy digital grey → reveal screentones via crisp wipes or step pattern density, keeping dots sharp `#231f1c`.
- Too many active dynamic woodgrain/bokashi calculations per frame kill export FPS → pre-bake static woodblock panel textures (`g0–g3`) in `init()` and composite/pan cached canvases during `frame(t)`.
- Break-the-frame (`白フチ`) sprites clipped by their own panel `ctx.clip()` → draw panel interiors inside `ctx.save()/clip()`, `ctx.restore()`, then draw the haloed breakout hero + floating SFX on top of the page layer.
- Thai SFX overlapping bottom Shorts subtitle zone (`y > 1650`) → keep SFX inside panels above `y = 1600`.
- Chipped red seals drawn with `multiply` vanish on dark `#0f2344` indigo troughs → draw red seals and beni accents with `source-over` on dark areas.

## 10. Engine

In `engine/` (`ukiyoe-manga_demo_916.html`, `film_demo.js`, `styleframe.js`, `build_styleframe.py`):
- `ukiyoe-manga_styleframe_916.html` — standalone `1080×1920` procedural Canvas 2D style-frame proof (supports `?mode=manga` default view & `?mode=vs` side-by-side comparison against base `ukiyoe`) using embedded `NST` font (SIL OFL).
- Reusable print + manga helpers: `buildTextures()` (washi paper, fibres, woodgrain, baren, goma-zuri), `dotTone()` / `lineTone()`, `bokashi()` (per-pixel column-jittered gradient), `panel()` (slanted inked frame + reading-direction clip), `breakoutHalo()` (`12 px` washi + `3.5 px` sumi silhouette), `thaiSFX()` (3-layer stroked brush slam), `cartouche()`, and `seal()`.
- Compatible with `window.FILM = { DUR, init, frame, scheduleAudio }` for single-file GPU WebCodecs export via `wrap_html_gpu.py`.
