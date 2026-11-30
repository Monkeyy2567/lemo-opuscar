# Lemo Custom Style Library — 51 draft styles

30 curated + 21 seeded experimental mixes. All 51 are design specifications, not approved installed styles or rendered demos. **ข้อยกเว้น (ผ่านแล้ว ใช้งานได้):** A07 `jianghu-ink-action` (validated 2026-11-25), A22 `paper-travel-world`, B10 `lab-whiteboard-dark-documentary` (approved 2026-11-25), C01 `temple-mural-revival`, C02 `ukiyoe-manga` (approved 2026-11-28) — ดูตาราง Validated styles ใน `../README.md`. The existing library is not modified.

## วิธีใช้งาน

1. แตก ZIP ไปยังโฟลเดอร์โปรเจกต์ เช่น `lemo-custom-style-library` (ยังไม่ใช่ `~/lemo-my-styles/`).
2. เปิด `CATALOG.html` ในเบราว์เซอร์ หรือดูตารางด้านล่าง แล้วเลือกชื่อ/slug ที่ต้องการ.
3. เปิด Claude Code ในโปรเจกต์ที่ติดตั้ง Lemo Opuscar แล้วสั่ง (แก้ slug และหัวข้อได้):

```text
Use Lemo-Opuscar MY-STYLES.md. Read ./lemo-custom-style-library/thai-mythic-mural/STYLE.md, CHANGES.md, style.json and DEMO.md as draft design specifications. Read the actual upstream base and borrow styles and their relevant demo code. Implement the new style in a project-local folder; do not modify the upstream library. Validate a real 1080x1920 style frame, then render an original 15–30 second demo after I approve the frame. Record actual dependencies and library version, and register it in ~/lemo-my-styles/ only after I approve the demo. My film topic is: a guardian watching a lotus open.
```

4. หากเลือกหลายแบบ ให้ทดสอบแยกทีละแบบก่อนลงทะเบียน. ห้ามถือว่า draft มี engine พร้อมแล้ว. `style.json` ใช้ schema ของ custom styles เป็นแนวทางพร้อม metadata draft; ให้ agent อัปเดต library_version และตรวจ schema จริงก่อนลงทะเบียน.

ค่าเริ่มต้น 1080×1920, 24 fps (ปรับตาม base ได้), EN style specifications + Thai catalog, Thai-capable typography. Random pairing uses Python Random(20261125) on a 30-base candidate pool; pairs are unique even ignoring direction, with curated forward pairings excluded. Borrowed techniques are visual motifs, not an automatic engine merge. Some base implementation details are proposed and require upstream inspection. No images, films, code engines or approvals are claimed.

Sources: [MY-STYLES.md](https://github.com/lemomo-ai/lemo-opuscar/blob/main/MY-STYLES.md), [template](https://github.com/lemomo-ai/lemo-opuscar/tree/main/styles/_template), [style index](https://github.com/lemomo-ai/lemo-opuscar/tree/main/styles).

## Curated — 30

| ID | Style | Base + Borrow | แนวทาง |
|---|---|---|---|
| A01 | [Thai Mythic Mural](thai-mythic-mural/STYLE.md) | gilded-illumination + ukiyoe, paper-lantern | ตำนานไทย พญานาค และวรรณคดี ภาพจิตรกรรมทองแบบมีมิติ |
| A02 | [Sacred Lotus Light](sacred-lotus-light/STYLE.md) | paper-lantern + gilded-illumination, firefly-pointillism | พุทธประวัติ เรื่องเล่าธรรมะ และความสงบ |
| A03 | [Zen Negative Space](zen-negative-space/STYLE.md) | ink-wash + firefly-pointillism | ปรัชญาเซ็น การปล่อยวาง และสมาธิ |
| A04 | [Moonlit Naga Cel](moonlit-naga-cel/STYLE.md) | cel-anime-80s + gilded-illumination, flow-field | ตำนานพญานาคโทนแสงจันทร์ อนิเมะวาดด้วยโค้ด |
| A05 | [Thai Shadow Chronicle](thai-shadow-chronicle/STYLE.md) | shadow-puppet + gilded-illumination | นิทานพื้นบ้านไทย การแสดงหนังเงา และประวัติศาสตร์ |
| A06 | [Yokai Night Prints](japanese-yokai-night/STYLE.md) | ukiyoe + paper-lantern, shadow-puppet | ภูตผีญี่ปุ่น เรื่องลึกลับ และตำนานโยไค |
| A07 | [Jianghu Ink Action](jianghu-ink-action/STYLE.md) | ink-wash + cel-anime-80s | จอมยุทธ์จีน เรื่องผจญภัยและศิลปะการต่อสู้ · ✅ **validated 2026-11-25** (มี demo + test.mp4) |
| A08 | [Cozy Miniature Tales](cozy-miniature-tales/STYLE.md) | isometric-picture-book + tilt-shift, watercolor | ชีวิตประจำวัน ร้านกาแฟ และนิทานอบอุ่น |
| A09 | [Soft Wax Chibi](soft-wax-chibi/STYLE.md) | crayon-world + rubber-hose | ตัวละคร SD คลิปตลกและนิทานสำหรับครอบครัว แบบ 3D stylized |
| A10 | [Cel Comedy Express](cel-comedy-express/STYLE.md) | cel-anime-80s + rubber-hose, swiss-motion | การ์ตูนตลกและคลิปสั้นมุกเร็ว |
| A11 | [Luxury Amber Glass](luxury-amber-glass/STYLE.md) | glass-product + art-deco | โฆษณาสกินแคร์ น้ำหอม และสินค้าพรีเมียม |
| A12 | [Boutique Hotel Postcard](boutique-hotel-postcard/STYLE.md) | urban-sketch + art-deco, watercolor | โรงแรม รีสอร์ต และท่องเที่ยวแบบพรีเมียม |
| A13 | [Botanical Skincare Lab](botanical-skincare-lab/STYLE.md) | glass-product + watercolor, blueprint | สกินแคร์และการอธิบายส่วนผสมโดยไม่กล่าวอ้างเกินจริง |
| A14 | [Editorial Product Grid](editorial-product-grid/STYLE.md) | swiss-motion + glass-product | โฆษณาสินค้าและเปิดตัวแบรนด์ |
| A15 | [Soft Data Studio](soft-data-studio/STYLE.md) | swiss-motion + iso-infographic | ธุรกิจ การตลาด และรายงานตัวเลข |
| A16 | [Mechanical Exploded Story](mechanical-exploded-story/STYLE.md) | blueprint + glass-product, iso-infographic | วิศวกรรม อุปกรณ์ และการอธิบายกลไก |
| A17 | [Cyber Blueprint Grid](cyber-blueprint-grid/STYLE.md) | blueprint + neon-tubes, swiss-motion | ระบบ IT เครือข่าย ซอฟต์แวร์ และความปลอดภัย |
| A18 | [Micro to Macro Flow](micro-to-macro-flow/STYLE.md) | flow-field + blueprint | วิทยาศาสตร์และการอธิบายกระบวนการ |
| A19 | [Historical Print Atlas](historical-print-atlas/STYLE.md) | woodcut + archive-lighttable, ukiyoe | ประวัติศาสตร์ โบราณสถาน และสารคดี |
| A20 | [Evidence Room Noir](evidence-room-noir/STYLE.md) | dark-documentary + archive-lighttable | สารคดีสืบค้น ตรวจสอบข้อมูล และเรื่องลึกลับ |
| A21 | [Retro Travel Cel](retro-travel-cel/STYLE.md) | cel-anime-80s + urban-sketch | ท่องเที่ยวญี่ปุ่น เมือง และเรื่องเล่าการเดินทาง |
| A22 | [Paper Travel World](paper-travel-world/STYLE.md) | paper-popup + urban-sketch | ท่องเที่ยว แผนการเดินทาง และสถานที่สำคัญ · ✅ **approved 2026-11-25** (engine + test.mp4) |
| A23 | [Neon City Chronicle](neon-city-chronicle/STYLE.md) | neon-tubes + cel-anime-80s, flow-field | เมืองกลางคืน เทคโนโลยี และดนตรีอิเล็กทรอนิกส์ |
| A24 | [Pixel Life Journal](pixel-life-journal/STYLE.md) | pixel-rpg + isometric-picture-book | ชีวิตประจำวัน เกมและเรื่องสั้นเชิงปรัชญา |
| A25 | [Stained Glass Fables](stained-glass-fables/STYLE.md) | stained-glass + shadow-puppet | นิทาน寓言 ตำนาน และเรื่องเปรียบเปรย |
| A26 | [Living Watercolor Poetry](living-watercolor-poetry/STYLE.md) | watercolor + firefly-pointillism | บทกวี เพลงช้า และเรื่องเล่าอารมณ์ละเอียดอ่อน |
| A27 | [Miniature Process Factory](miniature-process-factory/STYLE.md) | iso-infographic + tilt-shift, isometric-picture-book | ขั้นตอนผลิตสินค้า SOP และอธิบายบริการ |
| A28 | [Quick Hook Explainer](quick-hook-explainer/STYLE.md) | swiss-motion + whiteboard, blueprint | YouTube Shorts สาระความรู้ที่ต้องจับความสนใจเร็ว |
| A29 | [Calm Learning Board](calm-learning-board/STYLE.md) | whiteboard + watercolor | สอนผู้ใหญ่ ผู้สูงอายุ และความรู้ทั่วไป |
| A30 | [Memphis Social Comedy](memphis-social-comedy/STYLE.md) | memphis-diorama + rubber-hose, swiss-motion | คลิปโซเชียล กฎชุมชน และงานตลกสั้น |

## Random experimental — 21

| ID | Style | Base + Borrow | แนวทาง |
|---|---|---|---|
| B01 | [Neon Tubes × Facet](lab-neon-tubes-lowpoly-island/STYLE.md) | neon-tubes + lowpoly-island | ทดลองผสม Neon Tubes กับ ลายเหลี่ยมโลว์โพลี โดยคงวัสดุและระบบภาพหลักของ Neon Tubes |
| B02 | [Retro Cel × Archive](lab-cel-anime-80s-archive-lighttable/STYLE.md) | cel-anime-80s + archive-lighttable | ทดลองผสม Retro Cel กับ แผ่นเอกสารประกอบ โดยคงวัสดุและระบบภาพหลักของ Retro Cel |
| B03 | [Memphis Diorama × Pixel](lab-memphis-diorama-pixel-rpg/STYLE.md) | memphis-diorama + pixel-rpg | ทดลองผสม Memphis Diorama กับ ทรานซิชันพิกเซล โดยคงวัสดุและระบบภาพหลักของ Memphis Diorama |
| B05 | [Blueprint × Deco](lab-blueprint-art-deco/STYLE.md) | blueprint + art-deco | ทดลองผสม Blueprint กับ กรอบเรขาคณิตอาร์ตเดโค โดยคงวัสดุและระบบภาพหลักของ Blueprint |
| B06 | [Watercolor × Ink](lab-watercolor-ink-wash/STYLE.md) | watercolor + ink-wash | ทดลองผสม Watercolor กับ ขอบหมึกแห้ง โดยคงวัสดุและระบบภาพหลักของ Watercolor |
| B09 | [Ink Wash × Note](lab-ink-wash-whiteboard/STYLE.md) | ink-wash + whiteboard | ทดลองผสม Ink Wash กับ โน้ตอธิบาย โดยคงวัสดุและระบบภาพหลักของ Ink Wash |
| B10 | [Whiteboard × Scan](lab-whiteboard-dark-documentary/STYLE.md) | whiteboard + dark-documentary | ทดลองผสม Whiteboard กับ เอฟเฟกต์สแกน โดยคงวัสดุและระบบภาพหลักของ Whiteboard · ✅ **approved 2026-11-25** (engine + test.mp4) |
| B11 | [Memphis Diorama × Draft](lab-memphis-diorama-blueprint/STYLE.md) | memphis-diorama + blueprint | ทดลองผสม Memphis Diorama กับ เส้นร่างเทคนิค โดยคงวัสดุและระบบภาพหลักของ Memphis Diorama |
| B12 | [Watercolor × Cel](lab-watercolor-cel-anime-80s/STYLE.md) | watercolor + cel-anime-80s | ทดลองผสม Watercolor กับ จังหวะแอนิเมชันแบบเซล โดยคงวัสดุและระบบภาพหลักของ Watercolor |
| B13 | [Ink Wash × Carve](lab-ink-wash-woodcut/STYLE.md) | ink-wash + woodcut | ทดลองผสม Ink Wash กับ ลายแกะไม้ โดยคงวัสดุและระบบภาพหลักของ Ink Wash |
| B14 | [Firefly Field × Draft](lab-firefly-pointillism-blueprint/STYLE.md) | firefly-pointillism + blueprint | ทดลองผสม Firefly Field กับ เส้นร่างเทคนิค โดยคงวัสดุและระบบภาพหลักของ Firefly Field |
| B15 | [Riso Print × Scan](lab-risograph-dark-documentary/STYLE.md) | risograph + dark-documentary | ทดลองผสม Riso Print กับ เอฟเฟกต์สแกน โดยคงวัสดุและระบบภาพหลักของ Riso Print |
| B16 | [Isometric Diagram × Shadow](lab-iso-infographic-shadow-puppet/STYLE.md) | iso-infographic + shadow-puppet | ทดลองผสม Isometric Diagram กับ ชั้นเงาหุ่น โดยคงวัสดุและระบบภาพหลักของ Isometric Diagram |
| B17 | [Whiteboard × Block](lab-whiteboard-ukiyoe/STYLE.md) | whiteboard + ukiyoe | ทดลองผสม Whiteboard กับ แถบสีแบบภาพพิมพ์ โดยคงวัสดุและระบบภาพหลักของ Whiteboard |
| B19 | [Memphis Diorama × Neon](lab-memphis-diorama-neon-tubes/STYLE.md) | memphis-diorama + neon-tubes | ทดลองผสม Memphis Diorama กับ เส้นแสงนีออน โดยคงวัสดุและระบบภาพหลักของ Memphis Diorama |
| B24 | [Isometric Story × Mosaic](lab-isometric-picture-book-stained-glass/STYLE.md) | isometric-picture-book + stained-glass | ทดลองผสม Isometric Story กับ ลายกระจกสี โดยคงวัสดุและระบบภาพหลักของ Isometric Story |
| B25 | [Neon Tubes × Archive](lab-neon-tubes-archive-lighttable/STYLE.md) | neon-tubes + archive-lighttable | ทดลองผสม Neon Tubes กับ แผ่นเอกสารประกอบ โดยคงวัสดุและระบบภาพหลักของ Neon Tubes |
| B26 | [Watercolor × Draft](lab-watercolor-blueprint/STYLE.md) | watercolor + blueprint | ทดลองผสม Watercolor กับ เส้นร่างเทคนิค โดยคงวัสดุและระบบภาพหลักของ Watercolor |
| B27 | [Whiteboard × Stream](lab-whiteboard-flow-field/STYLE.md) | whiteboard + flow-field | ทดลองผสม Whiteboard กับ เส้นการไหล โดยคงวัสดุและระบบภาพหลักของ Whiteboard |
| B29 | [Isometric Diagram × Riso](lab-iso-infographic-risograph/STYLE.md) | iso-infographic + risograph | ทดลองผสม Isometric Diagram กับ ลายพิมพ์ริโซกราฟ โดยคงวัสดุและระบบภาพหลักของ Isometric Diagram |
| B30 | [Dark Survey × Lantern](lab-dark-documentary-paper-lantern/STYLE.md) | dark-documentary + paper-lantern | ทดลองผสม Dark Survey กับ แสงโคมจากด้านหลัง โดยคงวัสดุและระบบภาพหลักของ Dark Survey |

## Collection C (mixes of 3+ library styles)

| # | Style | Base + borrows | ใช้กับ |
|---|---|---|---|
| C01 | [Temple Mural Revival / จิตรกรรมฝาผนัง แสงคืนชีวิต](temple-mural-revival/STYLE.md) | gilded-illumination + printed-long-take, archive-lighttable | พุทธประวัติ ชาดก เรื่องเล่าบนผนังวัด (โหมดสัญลักษณ์/ภาพพระ) · ✅ **approved 2026-11-28** (engine + test.mp4) |
| C02 | [Ukiyo-e Manga Panels / อุกิโยเอะ ช่องมังงะ](ukiyoe-manga/STYLE.md) | ukiyoe + manga-panels | ตำนาน/เรื่องผีญี่ปุ่นเล่าเป็นหน้ามังงะแนวตั้ง · ✅ **approved 2026-11-28** (engine + test.mp4) |
