"""ประกอบไฟล์ .html คลิปเดียวจบ (Sacred Lotus Light engine v0.2)
ใช้:  python3 build.py <film.js> <out.html> [--voice voice.mp3] [--srt subs.srt] [--title "ชื่อ"]
- engine.js อยู่ข้างไฟล์นี้ · mp4-muxer.js + ฟอนต์ OFL อยู่ที่ TOOLS (ค่าเริ่มต้น: @Sawasdee Record/tools หรือ env SLL_TOOLS)
- ไม่ใส่ --voice = ไฟล์เทสต์ (มีแต่เสียงประกอบ) · film.js ใช้ cues:'srt' + dur:'auto' เพื่อให้เวลาตามเสียง/ไฟล์ซับ
- เช็กพื้นที่ดิสก์ของโฟลเดอร์ปลายทางก่อน build (เตือนถ้าเหลือ < 5 GB — กันเฟรมดำตอนเรนเดอร์)"""
import argparse, base64, json, os, shutil, sys
ap = argparse.ArgumentParser(); ap.add_argument('film'); ap.add_argument('out'); ap.add_argument('--voice'); ap.add_argument('--srt'); ap.add_argument('--title', default='clip 9:16')
a = ap.parse_args()
D = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.environ.get('SLL_TOOLS') or next((p for p in [
    os.path.join(D, 'tools'),
    os.path.normpath(os.path.join(D, *(['..'] * 6), '@Sawasdee Record', 'tools'))] if os.path.exists(os.path.join(p, 'mp4-muxer.js'))), None)
if not TOOLS: sys.exit('ไม่พบ tools/mp4-muxer.js — ตั้ง env SLL_TOOLS ให้ชี้ไปที่โฟลเดอร์ tools')
free = shutil.disk_usage(os.path.dirname(os.path.abspath(a.out)) or '.').free / 1e9
print(f'พื้นที่ดิสก์ว่าง {free:.1f} GB' + ('  ⚠ น้อยกว่า 5 GB — เคลียร์ก่อนเรนเดอร์ (กันเฟรมดำ)' if free < 5 else '  ✓'))
F = os.path.join(TOOLS, 'fonts'); b = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
TH = "U+02D7,U+0303,U+0331,U+0E01-0E5B,U+200C-200D,U+25CC"
css = ""
for w in (400, 500, 600):
    css += f"@font-face{{font-family:'PromptE';font-weight:{w};src:url(data:font/woff2;base64,{b(f'{F}/prompt-thai-{w}-normal.woff2')}) format('woff2');unicode-range:{TH};}}\n"
    css += f"@font-face{{font-family:'PromptE';font-weight:{w};src:url(data:font/woff2;base64,{b(f'{F}/prompt-latin-{w}-normal.woff2')}) format('woff2');unicode-range:U+0000-00FF,U+2000-206F;}}\n"
film = open(a.film, encoding='utf8').read()
eng = open(os.path.join(D, 'engine.js'), encoding='utf8').read(); mux = open(os.path.join(TOOLS, 'mp4-muxer.js'), encoding='utf8').read()
pre = ''
if a.voice: pre += f'<script>window.__VOICE_B64="{b(a.voice)}";</script>\n'
if a.srt: pre += '<script>window.__SRT=' + json.dumps(open(a.srt, encoding='utf-8-sig').read()).replace('</', '<\\/') + ';</script>\n'
html = f"""<!DOCTYPE html>
<html lang="th"><head><meta charset="utf-8"><title>{a.title}</title><meta name="viewport" content="width=device-width,initial-scale=1">
<!-- ฟอนต์ Prompt: SIL OFL 1.1 · mp4-muxer: MIT · engine: Sacred Lotus Light (ของเจ้าของ) -->
<style>{css}</style></head><body>
<script>
{mux}
</script>
{pre}<script>
{eng}
</script>
<script>
{film}
</script>
</body></html>"""
open(a.out, 'w', encoding='utf8').write(html); print(a.out, round(len(html) / 1e6, 2), 'MB')
