"""Assemble thai-manga-line_styleframe_AB_916.html (single file: NST font + mp4-muxer + film + controls)."""
import re, sys, os
D = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(D, '..', 'ref', 'um.html'), encoding='utf-8').read().split('\n')
font = '\n'.join(re.findall(r"@font-face\{font-family:NST[^}]+\}", '\n'.join(src[:12])))
muxer = '\n'.join(src[12:1916])  # <script>var Mp4Muxer ... </script>
assert muxer.startswith('<script>var Mp4Muxer') and muxer.rstrip().endswith('</script>'), muxer[-200:]
film = open(os.path.join(D, 'film.js'), encoding='utf-8').read()
html = f'''<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>Thai Manga Line · ลายเส้นมังงะไทย — Style Frame B v2 (draft)</title>
<style>{font}
*{{box-sizing:border-box}}body{{margin:0;background:#0b0a08;color:#ece4d2;font-family:NST,sans-serif;display:flex;flex-direction:column;align-items:center;gap:10px;padding:12px}}
canvas{{height:78vh;aspect-ratio:9/16;background:#15120f;box-shadow:0 0 32px #000}}
.row{{display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center}}
button{{font:inherit;padding:8px 16px;border:0;border-radius:6px;background:#d9aa4c;color:#15120f;font-weight:700;cursor:pointer}}button:disabled{{opacity:.4}}
button.on{{background:#b4432c;color:#ece4d2}}button.sec{{background:#33476f;color:#ece4d2}}
#log{{min-height:22px;color:#f2d184}}#cmp{{display:none;gap:12px}}#cmp img{{height:78vh;box-shadow:0 0 24px #000}}</style></head><body>
<div class="row"><button id="vA">A · one-line (เดิม)</button><button id="vB" class="on">B · เส้นคม + บล็อกสี (เลือกแล้ว)</button><button id="vs" class="sec">เทียบ A | B (ภาพจบ)</button></div>
<div class="row">พื้นหลังช่อง: <button class="tn" data-m="full">สกรีนโทนเต็ม (เดิม)</button><button class="tn" data-m="less">1 ลดลง</button><button class="tn on" data-m="thai">2 ดอกดวงไทย (ค่าหลัก)</button><button class="tn" data-m="none">3 ไม่มี</button></div>
<canvas id="cv" width="1080" height="1920"></canvas><div id="cmp"></div>
<div class="row"><button id="play">เล่น (1x พร้อมเสียง)</button><input id="sl" type="range" min="0" max="20" value="0" style="width:340px"><span id="tt"></span></div>
<div class="row"><button id="ex5">Export ทดสอบ 5 วินาที</button><button id="exall">Export MP4 เต็มคลิป</button><button id="png" class="sec">บันทึก PNG เฟรมนี้</button></div><div id="log">กำลังเตรียมภาพ...</div>
{muxer}
<script>{film}</script>
<script>(async function(){{
const $=id=>document.getElementById(id),log=m=>{{$('log').textContent=m}};
const cv=$('cv');log('กำลังโหลดฟอนต์...');
await Promise.all(['400','500','600','700'].map(w=>document.fonts.load(w+' 40px NST','กขabc')));
const F=window.FILM;await F.init(cv);
const q=new URLSearchParams(location.search);F.setVariant(q.get('v')==='A'?'A':'B');
const E={{W:1080,H:1920,FPS:30,DUR:F.DUR,render:(_c,tt)=>F.frame(tt),scheduleAudio:F.scheduleAudio}};const c=null;
let t=+(q.get('t')||F.DUR),playing=false,ac=null,t0=0,raf=0;
function draw(){{E.render(c,t);$('sl').value=t;$('tt').textContent=t.toFixed(1)+' / '+E.DUR+' s'}}
$('sl').max=E.DUR;$('sl').step=.05;
function setV(v){{if(playing)stop();F.setVariant(v);$('vA').className=v==='A'?'on':'';$('vB').className=v==='B'?'on':'';$('cmp').style.display='none';cv.style.display='';draw()}}
document.querySelectorAll('.tn').forEach(b=>b.onclick=()=>{{F.setTone(b.dataset.m);document.querySelectorAll('.tn').forEach(x=>x.className='tn'+(x===b?' on':''));draw()}});
$('vA').onclick=()=>setV('A');$('vB').onclick=()=>setV('B');
$('vs').onclick=()=>{{if(playing)stop();const v0=F.variant,imgs=[];for(const v of ['A','B']){{F.setVariant(v);E.render(c,E.DUR);imgs.push(cv.toDataURL('image/jpeg',0.9))}}F.setVariant(v0);
 $('cmp').innerHTML=imgs.map((s,i)=>'<div style="text-align:center"><div>'+(i?'B · ipad-sketch':'A · one-line')+'</div><img src="'+s+'"></div>').join('');$('cmp').style.display='flex';cv.style.display='none';t=E.DUR;draw();cv.style.display='none'}};
$('sl').oninput=()=>{{if(playing)return;t=+$('sl').value;$('cmp').style.display='none';cv.style.display='';draw()}};
$('play').onclick=()=>{{if(playing){{stop();return}}$('cmp').style.display='none';cv.style.display='';if(t>=E.DUR-0.05)t=0;
 ac=new (window.AudioContext||window.webkitAudioContext)();
 const sub=new OfflineAudioContext(2,44100*E.DUR,44100);E.scheduleAudio(sub,sub.destination);
 log('กำลังเตรียมเสียง...');sub.startRendering().then(buf=>{{if(!ac)return;const s=ac.createBufferSource();s.buffer=buf;s.connect(ac.destination);const st=ac.currentTime+.05;s.start(st,t);t0=st-t;playing=true;$('play').textContent='หยุด';log('กำลังเล่น 1x · '+F.variant);
  const loop=()=>{{if(!playing)return;t=ac.currentTime-t0;if(t>=E.DUR){{stop();t=E.DUR-.001}}draw();raf=requestAnimationFrame(loop)}};loop()}})}};
function stop(){{playing=false;cancelAnimationFrame(raf);if(ac){{ac.close();ac=null}}$('play').textContent='เล่น (1x พร้อมเสียง)'}}
$('png').onclick=()=>{{const a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download='thai-manga-line_'+F.variant+'_t'+t.toFixed(1)+'.png';a.click()}};
async function exportMp4(maxT,name){{
 if(!window.VideoEncoder){{log('เบราว์เซอร์นี้ไม่รองรับ WebCodecs — ใช้ Chrome/Edge รุ่นใหม่');return}}
 if(playing)stop();$('cmp').style.display='none';cv.style.display='';$('ex5').disabled=$('exall').disabled=true;
 try{{
 const W=E.W,H=E.H,FPS=E.FPS,frames=Math.round(maxT*FPS),SR=44100;
 const target=new Mp4Muxer.ArrayBufferTarget();let hasA=!!window.AudioEncoder;
 const muxer=new Mp4Muxer.Muxer({{target,video:{{codec:'avc',width:W,height:H}},...(hasA?{{audio:{{codec:'aac',numberOfChannels:2,sampleRate:SR}}}}:{{}}),fastStart:'in-memory'}});
 let err=null,nV=0,cfgSeen=false;const venc=new VideoEncoder({{output:(ch,m)=>{{nV++;if(m&&m.decoderConfig)cfgSeen=true;try{{muxer.addVideoChunk(ch,m)}}catch(e){{err=e}}}},error:e=>{{err=e}}}});
 let cfg={{codec:'avc1.640032',width:W,height:H,bitrate:14e6,framerate:FPS,avc:{{format:'avc'}},latencyMode:'quality'}};
 if(!(await VideoEncoder.isConfigSupported(cfg)).supported){{cfg.codec='avc1.4d0032';if(!(await VideoEncoder.isConfigSupported(cfg)).supported)throw new Error('GPU/เบราว์เซอร์ไม่รองรับ H.264 1080x1920')}}
 venc.configure(cfg);
 if(hasA){{log('กำลังสร้างเสียง...');const off=new OfflineAudioContext(2,SR*Math.ceil(maxT),SR);E.scheduleAudio(off,off.destination);const buf=await off.startRendering();
  const aenc=new AudioEncoder({{output:(ch,m)=>muxer.addAudioChunk(ch,m),error:e=>{{err=e}}}});aenc.configure({{codec:'mp4a.40.2',sampleRate:SR,numberOfChannels:2,bitrate:160000}});
  const L=buf.getChannelData(0),Rr=buf.getChannelData(1),N=Math.min(L.length,Math.round(maxT*SR)),Bk=4096;
  for(let i=0;i<N;i+=Bk){{const n=Math.min(Bk,N-i),d=new Float32Array(n*2);d.set(L.subarray(i,i+n),0);d.set(Rr.subarray(i,i+n),n);aenc.encode(new AudioData({{format:'f32-planar',sampleRate:SR,numberOfFrames:n,numberOfChannels:2,timestamp:Math.round(i/SR*1e6),data:d}}))}}
  await aenc.flush();aenc.close()}}
 const t1=performance.now();
 for(let i=0;i<frames;i++){{if(err)throw err;E.render(c,i/FPS);const vf=new VideoFrame(cv,{{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)}});while(venc.encodeQueueSize>8)await new Promise(r=>setTimeout(r,2));venc.encode(vf,{{keyFrame:i%60===0}});vf.close();
  if(i%6===0){{const el=(performance.now()-t1)/1000;log(`เรนเดอร์ ${{i}}/${{frames}} เฟรม · ${{(i/Math.max(.1,el)).toFixed(1)}} fps`);t=i/FPS;$('sl').value=t;$('tt').textContent=t.toFixed(1)+' s';await new Promise(r=>setTimeout(r,0))}}}}
 await venc.flush();venc.close();if(err)throw err;if(!nV)throw new Error('ตัวเข้ารหัสวิดีโอไม่ส่งข้อมูลออกมาเลย');if(!cfgSeen)throw new Error('ตัวเข้ารหัสไม่ส่ง decoderConfig');muxer.finalize();
 const url=URL.createObjectURL(new Blob([target.buffer],{{type:'video/mp4'}})),a=document.createElement('a');a.href=url;a.download=name;a.click();log('เสร็จ: '+name+(hasA?'':' (ไม่มีเสียง — AudioEncoder ไม่รองรับ)'));
 }}catch(e){{log('ผิดพลาด: '+(e&&e.message||e))}}
 $('ex5').disabled=$('exall').disabled=false}}
$('ex5').onclick=()=>exportMp4(5,'thai-manga-line_'+F.variant+'_test5s.mp4');
$('exall').onclick=()=>exportMp4(E.DUR,'thai-manga-line_'+F.variant+'_styleframe.mp4');
window.__exp=exportMp4;window.render=tt=>{{t=tt;E.render(c,tt)}};window.__ready=true;
draw();log('พร้อม · เปิดบน Chrome/Edge ที่ใช้ GPU · ภาพนี้คือเฟรมสุดท้าย กด เล่น เพื่อดูการวาด');
}})();</script></body></html>'''
out = os.path.join(D, 'thai-manga-line_styleframe_AB_916.html')
open(out, 'w', encoding='utf-8').write(html)
print(out, len(html))
