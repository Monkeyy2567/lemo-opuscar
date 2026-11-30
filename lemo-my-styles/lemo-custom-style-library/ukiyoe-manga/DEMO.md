# Ukiyo-e Manga Panels — Demo Film

One example among many. Don't reuse its story, arc, shots, props or timings.

Demo: *กระดิ่งลมศาลเจ้าคืนพายุ (Shrine Wind-Bell on a Stormy Night)* (`24.0 s`) · `1080×1920` · `ukiyoe-manga_demo_916.html` (`wrap_html_gpu.py` WebCodecs GPU player).

## Story & Structure
A midnight wind at an old coastal shrine stirs a brass wind-bell without any breeze, frightening a lantern-bearing traveller until the sacred rope snaps and a storm crest bursts straight out across the manga panel borders — followed by a sudden silent dawn quiet panel (*Ma*) and a full-page pull-back colophon.

- **0.0–4.5 s (Panel 1 — Block-by-block printing):** Wide establishment over Prussian `bokashi` sky, mist bands, pine pads, red torii, swaying brass bell, and vertical Edo view cartouche + red seal.
- **4.5–9.0 s (Panel 2 — Guided RTL gutter travel):** 45° halftone dot screentone tightens around the turning traveller with trembling ochre lantern + `"กริ๊ง...!"` SFX.
- **9.0–15.86 s (Panel 3 — Speed line-tone & escalation push):** Slanted `-4°` gutter opens with 45° speed streaks, flapping *shide* streamers, omen speech balloon, and push into tension.
- **15.86–15.95 s (Impact Frame):** Two-frame inverted `#231f1c` / `#eee2c6` radial shock cut + `"เปรี้ยง!"`.
- **15.95–19.20 s (Panel 4 — Break the Frame `白フチ`):** Banded woodblock wave crest bursts UP across Panel 4's top border with `24 px` warm washi halo + sumi rim, crimson eye glint, damped camera shake, and `"ครืนนน!!"` Thai brush SFX.
- **19.20–20.80 s (Quiet Panel `間 / Ma`):** Absolute silence (`1.6 s`) with alternate cool dawn impression, calm water, and still wind-bell.
- **20.80–24.0 s (Pull-back Page Spread & Colophon):** Full 4-panel sheet reveal + stamped `"จบ"` red seal card.

## Palette & Build Notes
- Canvas 2D procedural engine (`film_demo.js`) exposing `window.FILM = { DUR, init, frame, scheduleAudio }`, pre-baking static woodblock textures and panels (`BK.*`) during `init()` for smooth 30 fps GPU WebCodecs export.
- Procedural Web Audio score & foley (`hyōshigi` clappers, `shamisen` in *miyako-bushi* mode, `shakuhachi`, `taiko`, brush swipes, brass wind-bell chimes, strict gain mute during `19.20–20.80 s` *Ma*).
- Packaged into standalone [ukiyoe-manga_demo_916.html](ukiyoe-manga_demo_916.html) via `wrap_html_gpu.py` (embedded `NST` SIL OFL font + `Mp4Muxer`, zero external files required).
