# Demo film - Jianghu Ink Action

One example among many. Don't reuse its story, arc, shots, props or timings.

**Film:** Oghataranasutta v2 (Thai dhamma explainer), 59.9 s, 1080x1920, 60 fps, narrated (ElevenLabs Dream / eleven_v4) with a synthesised score. Rendered on the owner's GPU from `demo/film.js` (WebCodecs H.264 + AAC) -> `test.mp4`; poster `test.jpg`.

**Story:** a deity asks how the great flood is crossed; the answer "not stopping, not striving" is shown as a traveller leaping a stream between two banks; ink metaphors (a drop that sinks, a small ink boat that floats and is swept) carry "stopping sinks, striving floats"; four dry-brush currents name the four floods; a dark ink blot with struggling strokes stands for the anger example; ends on the held landscape with the source line.

**Shots (seconds):** 0-5.5 macro on the stream, pull back to the landscape / 5.7-12 title and the deity's ring / 12-19 traveller pose A, dry-brush arc, pose B lands / 19.9-38.9 detail on the water: sink, float, four currents, sink, float / 39-46 pull back, anger blot and struggle strokes / 46-59.9 held landscape, push-in, source lines.

**Palette:** ground #E9DFC8, ink #252E32, support #536A72, accent #B58C48 (one ochre wash under the main arc).

**Score:** D pentatonic, soft sine plucks on story beats (title, landing, sink, float, the four floods), a quiet flute, brush-rasp noise under the arc, low drone and room air, well under the voice.

**Build:** `demo/build.sh` (needs the `@Sawasdee Record` tools folder for `build.py`, mp4-muxer and the Prompt font). Brush engine: `film.js` (adapted from ink-wash `ink.js`/`comp.js`). Style frame page: `demo/styleframe_916.html`.

**Notes found while making it:** dry-brush strokes need no more than ~54 px width and dryness 0.74 to read as flying-white without looking like a blob; keep the ochre wash narrow and light; a long detail shot (19 s) stays alive with a slow push, a sway, drifting mist and ripples (a still never lasts over 2.5 s).
