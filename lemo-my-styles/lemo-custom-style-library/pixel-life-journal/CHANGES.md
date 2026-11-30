# Pixel Life Journal — proposed decisions (not approved)

| Section | Technique base | Proposed change | Why |
|---|---|---|---|
| Essence | integer-scale pixel sprites, tile maps and stepped motion | Integer-scale pixel rooms and quiet everyday actions, no game HUD unless necessary | Distinct hybrid identity while retaining one medium |
| Materials | Canvas low-resolution buffer, integer upscale, nearest-neighbor sampling | Separate optional borrowed accent | Avoid incompatible engine stacking |
| Colour | Base value logic | Example: #20243B, #627CA7, #8DBA77, #F4C779 | Mobile-readable hierarchy |
| Type | Base typography | Thai-capable fonts and safe areas | Bilingual vertical layout |
| Native move | a sprite crosses a tile boundary and changes state | A sprite changes a room tile from inactive to lived-in | Demonstrate distinct behavior |
| Engine | Upstream demo | New code to implement and verify | Not validated yet |
