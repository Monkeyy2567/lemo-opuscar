"""Build standalone ukiyoe-manga_styleframe_916.html with embedded NST font (SIL OFL)."""
import os
import re

FONT_REF = r"H:\Noobking7th\Project Youtube Tiktok\!ClipsLemo\@WeirdFunnyHorror\By Antigravity\2026-11-27_feather-robe-stone-mountain_Done\render\feather-robe-stone-mountain.html"
DIR = os.path.dirname(os.path.abspath(__file__))
JS_PATH = os.path.join(DIR, "styleframe.js")
OUT_HTML = os.path.join(DIR, "ukiyoe-manga_styleframe_916.html")

with open(FONT_REF, "r", encoding="utf-8") as f:
    font_css = re.search(r"<style>(@font-face\{font-family:NST.*?)</style>", f.read(), re.S).group(1)
    # Keep only the @font-face declarations
    font_css = "\n".join(re.findall(r"@font-face\{font-family:NST[^}]+\}", font_css))

with open(JS_PATH, "r", encoding="utf-8") as f:
    sf_js = f.read()

html = f"""<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<title>Ukiyo-e Manga Panels (อุกิโยเอะ ช่องมังงะ) — Style Frame (Draft)</title>
<style>
{font_css}
*{{box-sizing:border-box}}
body{{margin:0;background:#161a22;color:#eee2c6;font-family:NST,sans-serif;display:flex;flex-direction:column;align-items:center;gap:12px;padding:14px}}
.bar{{display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center}}
button{{font:inherit;padding:8px 16px;border:0;border-radius:6px;background:#b8412f;color:#eee2c6;font-weight:700;cursor:pointer}}
button.sec{{background:#4d6f98}}
canvas{{max-height:84vh;width:auto;max-width:96vw;box-shadow:0 0 36px rgba(0,0,0,0.75);background:#eee2c6}}
#status{{font-size:14px;color:#e2c27e}}
</style>
</head>
<body>
<div class="bar">
  <button id="btnManga">Style Frame (1080×1920)</button>
  <button id="btnVs" class="sec">เทียบซ้าย-ขวา (ukiyoe เดิม vs ukiyoe-manga)</button>
  <span id="status">กำลังโหลดฟอนต์...</span>
</div>
<canvas id="cv" width="1080" height="1920"></canvas>
<script>{sf_js}</script>
<script>
(async function(){{
  const cv = document.getElementById('cv');
  const status = document.getElementById('status');
  await Promise.all(['400','500','600','700'].map(w => document.fonts.load(w + ' 40px NST', 'กขabc')));
  const SF = window.STYLEFRAME;
  let cachedManga = null, cachedBase = null;

  function showManga(){{
    cv.width = SF.W; cv.height = SF.H;
    if (!cachedManga) cachedManga = SF.renderMangaFrame();
    cv.getContext('2d').drawImage(cachedManga, 0, 0);
    status.textContent = 'READY · ukiyoe-manga (1080×1920)';
  }}

  function showVs(){{
    cv.width = SF.W * 2 + 24; cv.height = SF.H;
    if (!cachedBase) cachedBase = SF.renderBaseUkiyoFrame();
    if (!cachedManga) cachedManga = SF.renderMangaFrame();
    const x = cv.getContext('2d');
    x.fillStyle = '#161a22';
    x.fillRect(0, 0, cv.width, cv.height);
    x.drawImage(cachedBase, 0, 0);
    x.drawImage(cachedManga, SF.W + 24, 0);
    status.textContent = 'READY · Base ukiyoe (ซ้าย) vs ukiyoe-manga (ขวา)';
  }}

  document.getElementById('btnManga').onclick = showManga;
  document.getElementById('btnVs').onclick = showVs;
  const mode = new URLSearchParams(location.search).get('mode');
  if (mode === 'vs') showVs(); else showManga();
}})();
</script>
</body>
</html>
"""

with open(OUT_HTML, "w", encoding="utf-8") as f:
    f.write(html)
print("Built:", OUT_HTML, "bytes:", os.path.getsize(OUT_HTML))
