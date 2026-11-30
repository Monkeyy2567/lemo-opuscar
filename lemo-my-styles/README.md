# Lemo My Styles — 51 custom style drafts

ชุดสไตล์เพิ่มเติม 51 แบบสำหรับ [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar)
(30 curated + 21 experimental mixes · ลบลูกผสมที่ซ้ำกับต้นฉบับ 9 แบบออกเมื่อ 2026-11-29) อยู่ในโฟลเดอร์นี้โดย **ไม่แก้ไข** `styles/` ของต้นฉบับ 99 สไตล์

> สถานะ: เป็น **draft เอกสารออกแบบ** ยังไม่มี engine และยังไม่เคย render
> ต้องสร้าง style frame และ demo ทีละสไตล์ก่อนถือว่าใช้งานได้

## โครงสร้าง

| โฟลเดอร์ | เนื้อหา |
|---|---|
| `lemo-custom-style-library/` | 51 สไตล์ (`STYLE.md`, `CHANGES.md`, `DEMO.md`, `style.json`) + `catalog.json` + `CATALOG.html` |
| `previews/` | ภาพตัวอย่าง 51 ภาพ 720×1280 (`index.html`, `catalog.html` เปิดดูในเบราว์เซอร์) |

## วิธีใช้กับ Claude Code

1. ติดตั้ง Lemo-Opuscar ตามหัวข้อ Install ใน `README.md` หลักของ repo
2. เปิด Claude Code ในโฟลเดอร์ `lemo-opuscar` (รากของ repo นี้)
3. เลือก **ทีละหนึ่งสไตล์** แล้วสั่ง (เปลี่ยน slug และหัวข้อหนังได้):

```text
Use Lemo-Opuscar MY-STYLES.md. Read ./lemo-my-styles/lemo-custom-style-library/thai-mythic-mural/STYLE.md, CHANGES.md, style.json and DEMO.md as draft design specifications. Read the actual upstream base and borrow styles and their relevant demo code. Implement the new style in a project-local folder; do not modify the upstream library. Make a real 1080x1920 style frame first, and render a 15-30 second demo only after I approve the frame. Register it in ~/lemo-my-styles/ only after I approve the demo. No watermarks. My film topic is: a guardian watching a lotus open.
```

## Validated styles (ผ่าน style frame + demo + เจ้าของอนุมัติแล้ว)

| slug | ชื่อ | base | ที่อยู่ | หมายเหตุ |
|---|---|---|---|---|
| `jianghu-ink-action` | Jianghu Ink Action / 江湖水墨动作 | ink-wash (ยืม cel-anime-80s) | `lemo-custom-style-library/jianghu-ink-action/` | validated 2026-11-25 · demo: โอฆตรณสูตร v2 (59.9 วิ, 1080×1920) · มี `demo/` + `build.sh` |
| `paper-travel-world` | Paper Travel World / 纸艺旅行世界 | paper-popup (ยืม urban-sketch) | `lemo-custom-style-library/paper-travel-world/` | approved 2026-11-25 · demo V3 (test.mp4, 1080×1920) |
| `lab-whiteboard-dark-documentary` | Whiteboard × Scan / 白板讲解·扫描 | whiteboard (ยืม dark-documentary) | `lemo-custom-style-library/lab-whiteboard-dark-documentary/` | approved 2026-11-25 · demo (test.mp4, 1080×1920) |
| `temple-mural-revival` | Temple Mural Revival / จิตรกรรมฝาผนัง แสงคืนชีวิต / 寺院壁画复光 | gilded-illumination (ยืม printed-long-take, archive-lighttable) | `lemo-custom-style-library/temple-mural-revival/` | approved 2026-11-28 · demo: เมื่อแรกตรัสรู้ (24 วิ, 1080×1920, test.mp4) · 2 โหมด สัญลักษณ์/ภาพพระ |
| `ukiyoe-manga` | Ukiyo-e Manga Panels / อุกิโยเอะ ช่องมังงะ / 浮世绘漫画格 | ukiyoe (ยืม manga-panels) | `lemo-custom-style-library/ukiyoe-manga/` | approved 2026-11-28 · demo: กระดิ่งลมศาลเจ้าคืนพายุ (24 วิ, 1080×1920, test.mp4) · วาดโค้ด 100% |
| `thai-manga-line` | Thai Manga Line / ลายเส้นมังงะไทย / 泰式漫画线描 | manga-panels (ยืม ipad-sketch, one-line) | `lemo-custom-style-library/thai-manga-line/` | approved 2026-11-29 · demo: มุจจลินทสูตร (34 วิ, 1080×1920, `engine/thai-manga-line_demo_mucalinda_916.html` — Export test.mp4 บน GPU เอง) · วาดโค้ด 100% · เส้นพู่กัน + ดอกดวง · มีกฎความเคารพองค์พระ (STYLE.md §12) |

## เครดิตและไลเซนส์

สไตล์เหล่านี้ดัดแปลงแนวคิดจาก **Lemo-Opuscar by Lemomo (LemoLab)**
<https://github.com/lemomo-ai/lemo-opuscar> เอกสารของต้นฉบับใช้ไลเซนส์
[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) ใช้ได้เฉพาะไม่แสวงกำไร
ต้องให้เครดิตและบอกว่ามีการดัดแปลง ดูรายละเอียดใน `LICENSE` ของ repo
