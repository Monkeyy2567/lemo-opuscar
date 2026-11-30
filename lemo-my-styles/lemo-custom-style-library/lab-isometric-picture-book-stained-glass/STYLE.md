# Isometric Story × Mosaic — Style Prompt

Made from a blank page; proposed techniques from Isometric Story (isometric-picture-book) in Lemo-Opuscar. Borrowed vocabulary: stained-glass. Default size: 1080×1920; landscape is allowed by re-layout. DRAFT: not a validated engine or an approved saved style.

> Keep continuous isometric environment with small articulated figures; add one lead-like segmented color motif inside an existing bounded shape. The borrowed layer must be removable without breaking the base composition..

## 1. Essence, and what it is not

- The primary medium is continuous isometric environment with small articulated figures. It must remain legible in a still frame before motion or ornament appears.
- Signature distinction: Keep continuous isometric environment with small articulated figures; add one lead-like segmented color motif inside an existing bounded shape. The borrowed layer must be removable without breaking the base composition..
- One dominant visual subject at a time; subordinate accents serve it. The visual hierarchy is not a collage of two competing looks.
- Not a photoreal video generator; do not substitute unrelated generated footage or promise a character likeness. The core technique retains this guardrail: no perspective warp or unexplained scale change.

## 2. Materials & rendering

Implement the base first: reuse engine.js and kit.js after review; fixed orthographic projection and sorted occlusion. Read the upstream base STYLE.md and DEMO.md, then inspect the actual demo code before copying any function. Do not assume that a named module or API exists in a different version.

Separate the rendering into background, main subject, borrowed accent, and screen-space information. The background and world texture are seeded once per scene and attached to local coordinates; camera motion must not cause texture swimming. Keep the subject and accent in the same perspective and scale conventions unless the accent is explicitly a screen-space annotation. The accent should occupy no more than about one quarter of the frame unless it is the subject of the explanation; it must have a switch for A/B review. Preserve depth ordering and clip accents at physical edges. Use premultiplied alpha or a consistent alpha convention; composite at the target output size. Sample any stochastic effects with a fixed seed and time function, not Math.random per frame. Keep a clean non-glow and non-text render for debugging.

## 3. Colour logic

One neutral ground, one dominant subject hue, one support hue and at most one high-salience accent. Preserve the base material's light/value logic rather than recoloring all layers indiscriminately. Reserve the accent for the meaningful reveal, relevant relationship, or contrast in the subject; do not repeat it on every prop. Example palette (not mandatory): #E9E4D8, #457B75, #CF8B66, #263746. Check grayscale separation and text contrast at mobile size. For informative graphics, hue is redundant with position, shape or label; never imply factual values through decorative color.

## 4. Type & subtitles

Use license-compatible Noto Sans Thai or Noto Sans Thai Looped for Thai, Noto Sans for Latin and Noto Sans SC when Chinese is required. Confirm font files and Thai shaping in the actual browser; do not split Thai grapheme clusters. At 1080 px width, use roughly 52–76 px for titles, 42–56 px for subtitles and 32–40 px for secondary labels; adjust for real content and line length. Keep captions in screen space, generally two lines or fewer. Hold ≥ max(1.8 s, speech + 0.6 s); use longer holds if reading speed demands it. Use a solid or sufficiently opaque backing where the world is busy. Maintain at least 4.5:1 contrast for ordinary informational text. No decorative pseudo-script or fake historical quotations.

## 5. Motion quality

Use the base cadence rather than forcing all elements to move smoothly. Default output 24 fps; evaluate stepped character or print changes on twos where appropriate and interpolate camera only if compatible with the base. Use time-based sampling with explicit easing: ease in/out for mass, linear for a scan or data-linked movement, hold for interpretation. Native base action: a small figure carries an object through a continuous world. New accent action: First establish the base form; reveal one lead-like segmented color motif inside an existing bounded shape only after the main form is readable. Keep text and static material coordinates stable. Do not animate every layer simultaneously. In a moving shot, pause the borrowed accent if it competes with a major silhouette change. No rapid full-screen flashes, random flicker or jittered reading text.

## 6. Camera grammar

The base vocabulary is orthographic tracking; fixed-scale pan; detail crop. Use an appropriate subset for each film, not a predetermined sequence.

| Move | What it expresses | Can serve |
|---|---|---|
| Base-compatible overview | spatial or conceptual context | orientation; comparison; establishing relationships |
| Controlled detail crop | material or factual specificity | an object feature; a clue; a meaningful gesture |
| Held composition | time to interpret | a decision; a conclusion; a label |
| Base-compatible lateral move | continuity without changing projection | a journey; a process; an ordered set |

Keep principal subject readable at phone size; where a shot has a single hero it should usually occupy at least one third of the usable width. Reserve around 8% side padding, 10% top, and 20% bottom for vertical social UI; check the actual platform overlay. Do not crop explanatory labels or material-defining edges. Transitions: hard cuts, motivated mask reveals or base-compatible physical transitions; avoid unmotivated spins and blanket glow. Recompose for landscape rather than scaling the vertical design.

## 7. Sound palette

Suggested timbres: soft wood percussion, footfalls and ambience. Use original or appropriately licensed audio only. Foley should correspond to actual material contacts; separate ambience, voice, music and effects stems. Preserve silence where interpretation matters. If a voice is present, duck the score rather than clipping the voice. Target around −14 LUFS integrated for typical web delivery if appropriate. No fixed BPM, key or score arc belongs to the style itself.

## 8. Native moves

- **Material-first reveal.** A small figure carries an object through a continuous world. Establish the unmodified material first, then change one parameter in its own coordinate system. *Fits content like:* an unfamiliar artifact; a landscape detail; a process stage.
- **Signature hybrid accent.** First establish the base form; reveal one lead-like segmented color motif inside an existing bounded shape only after the main form is readable. Build this as a separately controllable layer or animation track, test with and without it. *Fits content like:* a meaningful discovery; a transition in a character's situation; a comparison of two states.
- **Meaningful detail hold.** Crop to a readable physical or informational feature and stop competing animation. Preserve the medium's edge texture and typography. *Fits content like:* a place name; an object's distinguishing feature; a causal relationship.
- **Material continuity cut.** Carry a shared shape, direction or value boundary across a cut. *Fits content like:* a change in scale; an analogy; a new stage in a journey.

## 9. Pitfalls of the medium

- The borrowed motif overpowers the base. Disable it, establish a recognizable base frame, then restore only the accent that helps the scene.
- Base material violation: no perspective warp or unexplained scale change. Fix the actual layers or rig, not a post-processing filter.
- Texture moves relative to the object: use seeded local-coordinate masks and compare consecutive frames.
- Text is obscured by glow, texture or a moving subject: use an independent opaque screen-space label and verify a phone-size export.
- An accent implies a real data value, archival record or physical simulation that was never supplied: label as illustrative or remove it; real information needs verified inputs.
- A borrowed engine conflicts with the base: implement a simplified motif in the primary medium, or omit it and record the limitation.

## 10. Engine

Proposed technique reference: `$LIB/styles/isometric-picture-book/STYLE.md`, `$LIB/styles/isometric-picture-book/DEMO.md` and the associated demo source. reuse engine.js and kit.js after review; fixed orthographic projection and sorted occlusion. For secondary techniques consult $LIB/styles/stained-glass/STYLE.md. These are references, not copied code or guaranteed callable interfaces.

Proposed implementation contract (not existing APIs): `drawBase(ctx, scene, t)`, `drawAccent(ctx, scene, t, amount)`, `drawLabels(ctx, layout, t)`, `renderFrame(t)`. Keep base and accents independently testable. A new example: render an unfamiliar object with the base material, reveal a single accent via `amount` from 0 to 1, hold the result, and compare the still to the base-only render. For WebGL adapt the context to the real scene and compositor. Inspect licenses and dependencies, build a deterministic frame renderer and run frame, timing, layout, audio and mux checks. Do not call these draft interfaces as if implemented. DEMO.md is a test plan, not a record of an existing film.

## 11. Variation space

The agent chooses subject, story, structure, cast, opening, ending, pacing, camera path and palette within these rules. Thai/English/Chinese text, aspect ratio and soundtrack are per-film choices. Reuse the medium, never a demo plot.

- **Structures:** a single object followed through changing conditions; a contrast of two states; a spatial journey with discoveries.
- **Openings:** a material macro that gradually gains context; a readable unusual silhouette; a question expressed through one visible relationship.
- **Endings:** a resolved material image; a quiet held detail; a visual echo with one changed feature.

---
Proposed test, not a completed render: [DEMO.md](DEMO.md). Decisions to review: [CHANGES.md](CHANGES.md).
