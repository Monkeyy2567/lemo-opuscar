/* Sacred Lotus Light — engine v0.2 (WebGL2, ไม่พึ่งไลบรารีภายนอก)
 * สไตล์: กระดาษตัดซ้อนชั้นสว่างจากด้านหลัง สีอำพัน + จุดแสงเบาบาง (ไม่มีรูปเคารพ)
 * สัญญา (ตาม STYLE.md §10):  drawBase(scene,t) · drawAccent(amount) · drawLabels(t) · renderFrame(t)
 * ไฟล์ 1080×1920 · render(t) deterministic · Preview 1x พร้อมเสียง · Export WebCodecs → MP4
 */
(function () {
'use strict';
const W = 1080, H = 1920, TAU = Math.PI * 2;
const ZC0 = 1.6;                       // ระยะกล้องฐาน
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const EASE = { lin: t => t, io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t, s: t => t * t * (3 - 2 * t) };
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hand = x => Math.sin(x * 1.7) * .5 + Math.sin(x * 2.9 + 1.3) * .3 + Math.sin(x * 4.1 + .7) * .2;   // สั่นกล้องเบา ๆ แบบ deterministic
const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255); };
const $ = id => document.getElementById(id);

/* ============ 1) กระดาษ: Canvas2D วาดลายตัด (พิกัดกึ่งกลาง y ลง) ============ */
let GRAIN = null;
function grain() {
  if (GRAIN) return GRAIN;
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), R = mulberry(7);
  const img = x.createImageData(n, n), d = img.data;
  for (let i = 0; i < n * n; i++) { const v = R(); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v < .5 ? 0 : 255; d[i * 4 + 3] = Math.abs(v - .5) * 30; }
  x.putImageData(img, 0, 0); x.lineCap = 'round';
  for (let i = 0; i < n * 1.4; i++) {
    const px = R() * n, py = R() * n, a = R() * TAU, l = 5 + R() * 22;
    x.strokeStyle = R() < .5 ? 'rgba(40,30,20,.10)' : 'rgba(255,255,255,.16)'; x.lineWidth = .5 + R() * .8;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + .5) * l * .5, py + Math.sin(a + .5) * l * .5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  return (GRAIN = c);
}
function cvs(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
// ขอบบนสว่าง ขอบล่างมืด (ทำให้เห็นว่าเป็นกระดาษหนา)
function finish(c, o) {
  const x = c.getContext('2d'), w = c.width, h = c.height, res = o.res;
  x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = o.grainA ?? .9; x.fillStyle = x.createPattern(grain(), 'repeat'); x.fillRect(0, 0, w, h); x.restore();
  const band = (dy, col, blur) => {
    const t = cvs(w, h), y = t.getContext('2d');
    y.drawImage(c, 0, 0); y.globalCompositeOperation = 'destination-out'; y.drawImage(c, 0, dy);
    y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, w, h);
    x.save(); x.globalCompositeOperation = 'source-atop'; x.filter = `blur(${blur}px)`; x.drawImage(t, 0, 0); x.restore();
  };
  const px = Math.max(1, Math.round(3 * res));
  if (o.rim !== 0) band(px, `rgba(255,236,200,${o.rim ?? .32})`, .6 * res);
  if (o.under !== 0) band(-px, `rgba(0,0,0,${o.under ?? .30})`, .8 * res);
}
// ตัดตัวอักษรเป็นรูบนกระดาษ (ใช้ใน draw() ของเลเยอร์) — แสงด้านหลังลอดผ่านตัวอักษร
function holeText(ctx, s, x, y, size, font, weight) { ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.font = `${weight || 600} ${size}px ${font || 'PromptE,Prompt,sans-serif'}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(s, x, y); ctx.restore(); }

/* ---- รูปทรงตัดกระดาษ (ใช้ซ้ำได้) ---- */
const SH = {
  petal(ctx, len, wid) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(wid, -len * .28, wid * .75, -len * .78, 0, -len); ctx.bezierCurveTo(-wid * .75, -len * .78, -wid, -len * .28, 0, 0); ctx.closePath(); },
  lotus(ctx, x, y, r, rings, open) {   // ดอกบัวมองข้าง: กลีบซ้อนเป็นพัด
    ctx.save(); ctx.translate(x, y);
    for (let k = 0; k < rings; k++) {
      const n = 5 + k * 2, spread = lerp(.55, 1.15, open) + k * .06, len = r * (1 - k * .16);
      for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * spread * 2; ctx.save(); ctx.rotate(a); SH.petal(ctx, len, len * .30); ctx.fill(); ctx.restore(); }
    }
    ctx.restore();
  },
  ridge(ctx, R, baseY, amp, step, seed) {   // เทือกเขา/เส้นขอบ
    const a1 = R() * 100, a2 = R() * 100; ctx.beginPath(); ctx.moveTo(-W, H);
    for (let x = -W * .9; x <= W * .9; x += step) { const v = Math.sin(x * .0035 + a1) * .55 + Math.sin(x * .0091 + a2) * .3 + Math.sin(x * .021 + seed) * .15; ctx.lineTo(x, baseY - amp * (v * .5 + .5)); }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  },
  reeds(ctx, R, x0, x1, baseY, n, hmin, hmax, wid, lean) {   // ต้นอ้อ/ใบหญ้า: ใบเรียวเอียง
    for (let i = 0; i < n; i++) {
      const x = lerp(x0, x1, R()), h = lerp(hmin, hmax, R()), w = wid * (.6 + R() * .8), l = (R() - .5) * lean + (x < 0 ? -lean * .15 : lean * .15);
      ctx.beginPath(); ctx.moveTo(x - w, baseY + 40); ctx.quadraticCurveTo(x - w * .4 + l * .3, baseY - h * .55, x + l, baseY - h); ctx.quadraticCurveTo(x + w * .4 + l * .3, baseY - h * .55, x + w, baseY + 40); ctx.closePath(); ctx.fill();
    }
  },
  pad(ctx, x, y, rx, ry, notch) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, notch, TAU - 0.0); ctx.lineTo(x, y); ctx.closePath(); ctx.fill(); },
  chedi(ctx, x, baseY, h) {   // เจดีย์ทรงระฆัง (เงาไกล ๆ)
    ctx.save(); ctx.translate(x, baseY); const u = h / 100;
    ctx.beginPath(); ctx.moveTo(-34 * u, 0); ctx.lineTo(-34 * u, -6 * u); ctx.lineTo(-27 * u, -6 * u); ctx.lineTo(-27 * u, -12 * u); ctx.lineTo(-20 * u, -12 * u); ctx.lineTo(-20 * u, -17 * u);
    ctx.bezierCurveTo(-22 * u, -38 * u, -11 * u, -50 * u, -6 * u, -52 * u); ctx.lineTo(-6 * u, -60 * u); ctx.lineTo(-3 * u, -60 * u); ctx.lineTo(-3 * u, -82 * u); ctx.lineTo(0, -100 * u);
    ctx.lineTo(3 * u, -82 * u); ctx.lineTo(3 * u, -60 * u); ctx.lineTo(6 * u, -60 * u); ctx.lineTo(6 * u, -52 * u);
    ctx.bezierCurveTo(11 * u, -50 * u, 22 * u, -38 * u, 20 * u, -17 * u); ctx.lineTo(20 * u, -12 * u); ctx.lineTo(27 * u, -12 * u); ctx.lineTo(27 * u, -6 * u); ctx.lineTo(34 * u, -6 * u); ctx.lineTo(34 * u, 0); ctx.closePath(); ctx.fill(); ctx.restore();
  },
  bodhi(ctx, len) {   // ใบโพธิ์: ปลายยาวเรียว
    const w = len * .34; ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-w * 1.1, -len * .06, -w * 1.25, -len * .5, -w * .28, -len * .72); ctx.bezierCurveTo(-w * .12, -len * .82, -w * .02, -len * .92, w * .1, -len);
    ctx.bezierCurveTo(w * .1, -len * .9, w * .2, -len * .82, w * .28, -len * .72); ctx.bezierCurveTo(w * 1.25, -len * .5, w * 1.1, -len * .06, 0, 0); ctx.closePath();
  },
  glowDot(ctx, x, y, r, col, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); },
};

/* ============ 2) พาเลตต์ (เลือกต่อช็อตด้วย shot.palette) ============ */
const PAL = {
  // หลัง→หน้า : สว่างโปร่ง → มืดทึบ (ladder คือความลึกของภาพ ห้ามสลับ)
  'amber-night': { ground: '#17243B', support: '#4B6782', light: '#F0C988', accent: '#EFE5CD', lightRGB: [1.0, .80, .52], ambRGB: [.58, .68, .90], bg: '#04070d',
    sky: ['#1b2c4c', '#4f6a90', '#95a6bd'], ladder: ['#7f93ad', '#5b7494', '#3f5a7c', '#2b4163', '#1c2c48', '#0d1626'], ring: ['#9bb0c9', '#7d95b3', '#617ca0', '#486484', '#334d70', '#22385a'],
    orb: { x: 190, y: -560, r: 96, core: '#fff3d6', halo: 'rgba(255,214,150,A)', stars: true }, deep: '#16233c', core: '#4d6a94' },
  'dawn-gold': { ground: '#2a2a46', support: '#8d6f7a', light: '#F6D9A0', accent: '#F6E4C4', lightRGB: [1.0, .78, .50], ambRGB: [.78, .64, .66], bg: '#0a0710',
    sky: ['#3d4a6b', '#c98f78', '#f2cf9c'], ladder: ['#b08a85', '#8d6f7a', '#6a5670', '#473e5c', '#2b2a46', '#15162b'], ring: ['#d1a79a', '#b58a89', '#946f7c', '#6f5670', '#4b3f5e', '#2d2848'],
    orb: { x: 120, y: -120, r: 120, core: '#fff0cc', halo: 'rgba(255,200,130,A)', stars: false }, deep: '#2a2540', core: '#c98f78' },
  'jade-moon': { ground: '#173238', support: '#5b8a86', light: '#F2E2A8', accent: '#EAF2DC', lightRGB: [.96, .86, .58], ambRGB: [.55, .76, .76], bg: '#03090a',
    sky: ['#0f2a2e', '#2f5c5c', '#8db5ad'], ladder: ['#7fa6a0', '#5b8a86', '#3f6c6c', '#2a4f52', '#173238', '#0a1a1f'], ring: ['#a6c8bf', '#82aaa3', '#648f8c', '#487275', '#2f5457', '#1b3a40'],
    orb: { x: -170, y: -600, r: 90, core: '#f6f6e4', halo: 'rgba(220,240,210,A)', stars: true }, deep: '#0f2528', core: '#3d7a78' },
};

/* ============ 3) ฉาก (scene builders) — (P, o) → { layers[], halo } · o.seed เปลี่ยนรายละเอียดของฉากเดียวกัน ============ */
// layer: { z, draw(ctx), glow?(ctx), trans, amb?, res?, sway?:[amp,freq,ky], acc?:{k,K}, mw?, mh?, rim? }
const sky3 = (P) => (c) => { const g = c.createLinearGradient(0, -1150, 0, 700); g.addColorStop(0, P.sky[0]); g.addColorStop(.55, P.sky[1]); g.addColorStop(1, P.sky[2]); c.fillStyle = g; c.fillRect(-W, -H, W * 2, H * 2); };
const orbGlow = (P, seed) => (c) => { const O = P.orb; if (O.stars) { const r = mulberry(5 + seed); for (let i = 0; i < 150; i++) { const x = (r() - .5) * W * 1.15, y = -1000 + r() * 900, rr = .6 + r() * r() * 2.2; c.fillStyle = `rgba(255,240,205,${.25 + r() * .6})`; c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); } }
  SH.glowDot(c, O.x, O.y, O.r * 3.4, O.halo, .30); c.fillStyle = O.core; c.beginPath(); c.arc(O.x, O.y, O.r, 0, TAU); c.fill(); };
const SCENES = {
  // บึงบัวยามค่ำ/รุ่งอรุณ: ฟ้า–เขา–เจดีย์ไกล–อ้อ–ใบบัว–ดอกบัวเอก–อ้อมืดด้านหน้า
  lotusPond(P, o) {
    const sd = o.seed | 0, R = mulberry(11 + sd * 101), L = P.ladder, ly = [];
    ly.push({ name: 'sky', z: -1, res: .5, trans: .95, amb: .5, draw: sky3(P), glow: orbGlow(P, sd) });
    ly.push({ name: 'far', z: -.82, res: .6, trans: .8, amb: .55, draw(c) { c.fillStyle = L[1]; SH.ridge(c, R, -10, 260, 14, 1 + sd); } });
    const cx1 = -300 + (sd % 3 - 1) * 90;
    ly.push({ name: 'near', z: -.62, res: .7, trans: .6, amb: .55,
      draw(c) { c.fillStyle = L[2]; SH.ridge(c, R, 190, 190, 12, 3 + sd); c.fillStyle = L[2]; SH.chedi(c, cx1, 160, 260); SH.chedi(c, 330 - (sd % 3 - 1) * 60, 190, 150); },
      glow(c) { c.fillStyle = 'rgba(255,205,130,.95)'; c.beginPath(); c.arc(cx1, 50, 6, 0, TAU); c.fill(); SH.glowDot(c, cx1, 50, 60, 'rgba(255,200,120,A)', .5); } });
    ly.push({ name: 'reedsMid', z: -.4, res: .8, trans: .32, amb: .6, sway: [3.5, .9, .003],
      draw(c) { c.fillStyle = L[3]; c.beginPath(); c.moveTo(-W, 250); for (let x = -W; x <= W; x += 30) c.lineTo(x, 250 + Math.sin(x * .02) * 6); c.lineTo(W, H); c.lineTo(-W, H); c.fill();
        SH.reeds(c, R, -760, -200, 300, 38, 180, 380, 9, 60); SH.reeds(c, R, 220, 760, 300, 38, 160, 360, 9, -60); } });
    ly.push({ name: 'pads', z: -.22, res: .9, trans: .2, amb: .6,
      draw(c) { c.fillStyle = L[4]; c.fillRect(-W, 470, W * 2, 1000); [[-330, 430, 190, 36], [300, 480, 220, 40], [-80, 560, 250, 44], [430, 640, 170, 32], [-470, 620, 160, 30]].forEach(([x, y, rx, ry]) => SH.pad(c, x + (R() - .5) * 60, y, rx, ry, .22)); } });
    ly.push({ name: 'hero', z: -.1, trans: .72, amb: .5, sway: [2, .6, .002],
      draw(c) { c.fillStyle = P.accent; c.strokeStyle = L[4]; c.lineWidth = 9; c.beginPath(); c.moveTo(0, 960); c.bezierCurveTo(-20, 640, 18, 480, 0, 360); c.stroke();
        SH.lotus(c, 0, 375, 285, 3, .5 + (sd % 3) * .12); c.fillStyle = L[4]; SH.lotus(c, -250, 560, 120, 2, .3); SH.lotus(c, 280, 600, 100, 2, .25); },
      glow(c) { SH.glowDot(c, 0, 320, 190, 'rgba(255,200,120,A)', .55); } });
    ly.push({ name: 'front', z: .05, trans: .05, amb: .45, sway: [8, 1.0, .0035],
      draw(c) { c.fillStyle = L[5]; SH.reeds(c, R, -700, -300, 840, 36, 640, 1150, 16, 110); SH.reeds(c, R, 300, 700, 840, 36, 600, 1100, 16, -110);
        c.beginPath(); c.ellipse(-640, 760, 280, 70, -.25, 0, TAU); c.fill(); c.beginPath(); c.ellipse(640, 790, 300, 70, .22, 0, TAU); c.fill(); } });
    return { layers: ly, halo: { count: 70, after: 4, zr: [-.5, -.05], area: [1.0, 1.05], y0: 80, size: [3, 9], drift: 26 } };
  },
  // มณฑลบัว: วงกลีบบัวซ้อนกัน แสงเดินทางจากแกนกลางออกด้านนอก (accent หลักของสไตล์)
  lotusMandala(P, o) {
    const K = 6, L = P.ring, ly = [], cy = -80, sd = o.seed | 0;
    ly.push({ name: 'sky', z: -1, res: .5, trans: .9, amb: .4,
      draw(c) { const g = c.createRadialGradient(0, cy, 0, 0, cy, 1100); g.addColorStop(0, P.core); g.addColorStop(.6, P.ground); g.addColorStop(1, P.deep); c.fillStyle = g; c.fillRect(-W, -H, W * 2, H * 2); },
      glow(c) { SH.glowDot(c, 0, cy, 330, 'rgba(255,205,130,A)', .75); c.fillStyle = 'rgba(255,236,190,.95)'; c.beginPath(); c.arc(0, cy, 52, 0, TAU); c.fill(); } });
    for (let k = 0; k < K; k++) {
      const rIn = 95 + k * 112, rOut = rIn + 150, n = 8 + 4 * k + (sd % 2) * 2, col = L[Math.min(k, 5)], rot = (k % 2) * Math.PI / n + sd * .13;
      ly.push({ name: 'ring' + k, z: -.82 + k * .15, res: k < 3 ? .8 : 1, trans: .70 - k * .05, amb: .9 - k * .04, rim: .55, acc: { k, K }, sway: [0, 0, 0],
        draw(c) {
          c.save(); c.translate(0, cy); c.fillStyle = col; c.beginPath(); c.arc(0, 0, rOut, 0, TAU); c.arc(0, 0, rIn * .72, 0, TAU, true); c.fill('evenodd');
          c.globalCompositeOperation = 'destination-out';
          for (let i = 0; i < n; i++) { c.save(); c.rotate(rot + i / n * TAU); c.translate(0, -(rIn + 8)); SH.petal(c, rOut - rIn - 14, 28 + 2.2 * (6 - k)); c.fill(); c.restore(); }
          c.restore();
        } });
    }
    ly.push({ name: 'frame', z: .05, trans: .04, amb: .4, mw: 1.2, mh: 1.2,
      draw(c) { c.fillStyle = P.ladder[5]; c.beginPath(); c.rect(-W, -H, W * 2, H * 2); c.moveTo(-470, 860); c.lineTo(-470, -120); c.bezierCurveTo(-470, -760, 470, -760, 470, -120); c.lineTo(470, 860); c.closePath(); c.fill('evenodd'); } });
    return { layers: ly, halo: { count: 46, after: K, zr: [-.7, .0], area: [.9, .9], y0: -80, size: [3, 8], drift: 20 } };
  },
  // ใบโพธิ์ซ้อนชั้นและโคมแสง
  bodhiLeaves(P, o) {
    const sd = o.seed | 0, L = P.ladder, ly = [];
    ly.push({ name: 'sky', z: -1, res: .5, trans: .95, amb: .5,
      draw(c) { const g = c.createLinearGradient(0, -1000, 0, 1000); g.addColorStop(0, P.sky[0]); g.addColorStop(1, P.sky[2]); c.fillStyle = g; c.fillRect(-W, -H, W * 2, H * 2); },
      glow(c) { SH.glowDot(c, 150, -200, 380, 'rgba(255,205,130,A)', .5); } });
    const sizes = [150, 200, 270, 350, 450], zs = [-.78, -.58, -.38, -.18, .02];
    for (let k = 0; k < 5; k++) {
      const col = L[Math.min(5, k + 1)], n = 6 + k, rr = mulberry(100 + k + sd * 37), items = [];
      for (let i = 0; i < n; i++) items.push({ x: (rr() - .5) * 1000, y: (rr() - .35) * 1500, a: (rr() - .5) * 2.4 + (rr() < .5 ? 0 : Math.PI), s: sizes[k] * (.75 + rr() * .5) });
      ly.push({ name: 'leaf' + k, z: zs[k], res: k < 2 ? .7 : 1, trans: .55 - k * .1, amb: .5, sway: [4 + k * 1.5, .7 + k * .1, .0025],
        draw(c) { c.fillStyle = col; items.forEach(it => { c.save(); c.translate(it.x, it.y); c.rotate(it.a); SH.bodhi(c, it.s); c.fill();
          c.globalCompositeOperation = 'destination-out'; c.lineWidth = Math.max(1.5, it.s * .012); c.beginPath(); c.moveTo(0, -it.s * .02); c.lineTo(0, -it.s * .8); c.stroke();
          for (let v = 1; v < 5; v++) { const yy = -it.s * (.12 + v * .13); c.beginPath(); c.moveTo(0, yy); c.lineTo(-it.s * .2, yy - it.s * .08); c.moveTo(0, yy); c.lineTo(it.s * .2, yy - it.s * .08); c.stroke(); }
          c.globalCompositeOperation = 'source-over'; c.restore(); }); } });
    }
    const lx = 150 - (sd % 3 - 1) * 120;
    ly.push({ name: 'lantern', z: -.3, res: 1, trans: .3, amb: .4, sway: [3, .5, .0015],
      draw(c) { c.fillStyle = L[3]; c.beginPath(); c.moveTo(lx, -960); c.lineTo(lx, -330); c.lineTo(lx - 3, -330); c.lineTo(lx - 3, -960); c.fill(); c.beginPath(); c.ellipse(lx, -150, 110, 150, 0, 0, TAU); c.fill(); c.globalCompositeOperation = 'destination-out'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(lx + i * 40, -150, 18, 128, 0, 0, TAU); c.fill(); } },
      glow(c) { c.fillStyle = 'rgba(255,205,130,.95)'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(lx + i * 40, -150, 18, 128, 0, 0, TAU); c.fill(); } SH.glowDot(c, lx, -150, 260, 'rgba(255,200,120,A)', .45); } });
    ly.sort((a, b) => a.z - b.z);
    return { layers: ly, halo: { count: 56, after: 3, zr: [-.7, -.1], area: [1.0, 1.0], y0: 0, size: [3, 8], drift: 24 } };
  },
  // เจดีย์บนเนินยามรุ่งสาง: เมฆริบบิ้นกระดาษ ต้นไม้ ยอดเจดีย์เรืองแสง (ไม่มีรูปบุคคล)
  chediDawn(P, o) {
    const sd = o.seed | 0, R = mulberry(31 + sd * 53), L = P.ladder, ly = [], cxh = (sd % 3 - 1) * 70;
    ly.push({ name: 'sky', z: -1, res: .5, trans: .95, amb: .5, draw: sky3(P), glow: orbGlow(P, sd) });
    ly.push({ name: 'cloud', z: -.9, res: .5, trans: .85, amb: .5, sway: [10, .25, .001],
      draw(c) { c.fillStyle = P.sky[2]; for (let i = 0; i < 6; i++) { const y = -520 + i * 170 + R() * 40, x = (R() - .5) * 700; c.beginPath(); c.moveTo(x - 520, y); for (let t = 0; t <= 1; t += .05) c.lineTo(x - 520 + t * 1040, y - Math.sin(t * Math.PI) * (30 + R() * 22)); for (let t = 1; t >= 0; t -= .05) c.lineTo(x - 520 + t * 1040, y + 14 + Math.sin(t * Math.PI) * 10); c.closePath(); c.fill(); } } });
    ly.push({ name: 'far', z: -.8, res: .6, trans: .8, amb: .55, draw(c) { c.fillStyle = L[0]; SH.ridge(c, R, 140, 300, 14, 2 + sd); } });
    ly.push({ name: 'mid', z: -.62, res: .7, trans: .6, amb: .55, draw(c) { c.fillStyle = L[1]; SH.ridge(c, R, 380, 240, 12, 5 + sd); } });
    ly.push({ name: 'chedi', z: -.46, res: 1, trans: .5, amb: .55,
      draw(c) { c.fillStyle = L[2]; SH.chedi(c, cxh, 470, 820);
        c.beginPath(); c.moveTo(-W, 470); c.bezierCurveTo(-400, 380, 400, 380, W, 470); c.lineTo(W, H); c.lineTo(-W, H); c.fill();
        c.globalCompositeOperation = 'destination-out'; for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(cxh + i * 62, 360, 9, 21, 0, 0, TAU); c.fill(); } },
      glow(c) { c.fillStyle = 'rgba(255,215,140,.95)'; for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(cxh + i * 62, 360, 9, 21, 0, 0, TAU); c.fill(); } SH.glowDot(c, cxh, 470 - 820 * .98, 170, 'rgba(255,215,140,A)', .8); } });
    ly.push({ name: 'trees', z: -.26, res: .9, trans: .25, amb: .6, sway: [5, .6, .002],
      draw(c) { c.fillStyle = L[3]; c.beginPath(); c.moveTo(-W, 560); for (let x = -W; x <= W; x += 40) c.lineTo(x, 560 + Math.sin(x * .013 + sd) * 24); c.lineTo(W, H); c.lineTo(-W, H); c.fill();
        [[-420, 560, 330], [-250, 560, 240], [380, 560, 290], [250, 560, 200]].forEach(([x, y, h]) => { c.fillRect(x - 6, y - h * .5, 12, h * .5 + 30); c.beginPath(); c.ellipse(x, y - h * .62, h * .38, h * .26, 0, 0, TAU); c.fill(); }); } });
    ly.push({ name: 'front', z: .05, trans: .05, amb: .45, sway: [7, 1, .0035],
      draw(c) { c.fillStyle = L[5]; SH.reeds(c, R, -700, -250, 900, 40, 500, 1000, 15, 110); SH.reeds(c, R, 250, 700, 900, 40, 480, 980, 15, -110); } });
    return { layers: ly, halo: { count: 60, after: 5, zr: [-.5, -.1], area: [1.0, 1.0], y0: 120, size: [3, 8], drift: 22 } };
  },
  // โคมดอกบัวลอยตามสายน้ำยามค่ำ
  riverLamps(P, o) {
    const sd = o.seed | 0, R = mulberry(47 + sd * 71), L = P.ladder, ly = [];
    ly.push({ name: 'sky', z: -1, res: .5, trans: .95, amb: .5, draw: sky3(P), glow: orbGlow(P, sd) });
    ly.push({ name: 'bank', z: -.8, res: .7, trans: .6, amb: .55,
      draw(c) { c.fillStyle = L[1]; SH.ridge(c, R, 130, 170, 12, 4 + sd); c.fillStyle = L[2]; for (let i = 0; i < 16; i++) { const x = -W * .8 + i * 120 + R() * 50, h = 130 + R() * 160; c.fillRect(x - 5, 130 - h * .45, 10, h * .5); c.beginPath(); c.ellipse(x, 130 - h * .6, h * .34, h * .26, 0, 0, TAU); c.fill(); } },
      glow(c) { const r = mulberry(9); for (let i = 0; i < 7; i++) { const x = (r() - .5) * 900, y = 110 + r() * 40; c.fillStyle = 'rgba(255,205,130,.9)'; c.fillRect(x - 5, y - 4, 10, 8); SH.glowDot(c, x, y, 36, 'rgba(255,200,120,A)', .4); } } });
    const bands = [[-.55, 330, L[3], .35, 5], [-.38, 520, L[4], .25, 6], [-.2, 760, L[5], .12, 8]];
    bands.forEach(([z, y0, col, tr, amp], bi) => {
      const lamps = []; for (let i = 0; i < 3 + bi * 2; i++) lamps.push({ x: (R() - .5) * 820, y: y0 + 30 + R() * 110, r: 38 + bi * 22 + R() * 14 });
      ly.push({ name: 'water' + bi, z, res: .9, trans: tr, amb: .6, sway: [amp * .5, .5 + bi * .15, .002],
        draw(c) { c.fillStyle = col; c.beginPath(); c.moveTo(-W, H); for (let x = -W; x <= W; x += 24) c.lineTo(x, y0 + Math.sin(x * .02 + bi * 2) * amp); c.lineTo(W, H); c.closePath(); c.fill();
          c.fillStyle = P.accent; lamps.forEach(l => { c.save(); c.translate(l.x, l.y); SH.lotus(c, 0, 0, l.r, 2, .5); c.restore(); }); },
        glow(c) { lamps.forEach(l => SH.glowDot(c, l.x, l.y - l.r * .4, l.r * 2.2, 'rgba(255,200,120,A)', .6)); } });
    });
    ly.push({ name: 'front', z: .05, trans: .05, amb: .45, sway: [7, 1, .0035], draw(c) { c.fillStyle = L[5]; SH.reeds(c, R, -720, -380, 960, 30, 600, 1100, 15, 100); SH.reeds(c, R, 380, 720, 960, 30, 560, 1050, 15, -100); } });
    return { layers: ly, halo: { count: 64, after: 4, zr: [-.5, 0], area: [1.0, 1.0], y0: 240, size: [3, 8], drift: 22 } };
  },
};

/* ============ 4) WebGL ============ */
const VS_FS = `#version 300 es
out vec2 vUv; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2), float(gl_VertexID&2)); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const FS_LAYER = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uTex,uGlow,uFr; uniform vec2 uRes,uCam,uL,uLF,uLightS; uniform vec3 uXf,uXfF,uSway,uLightCol,uAmbCol;
uniform float uHasFr,uHasGlow,uLightR,uLit,uFloor,uTrans,uAmb,uGlowK,uTime,uShad,uShadR,uShadOff,uSeed,uCloudS,uPulse,uGlowOn;
out vec4 o;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float cloud(vec2 p){ return .5*vn(p)+.3*vn(p*2.3+7.)+.2*vn(p*5.1+3.); }
vec2 toP(vec2 sp, vec3 xf){ return (sp-uRes*.5+uCam*xf.y)/xf.x; }
float shadowAt(vec2 sp){
  if(uHasFr<.5) return 0.; float s=0.;
  for(int i=0;i<8;i++){ float a=float(i)*.785398; vec2 q=sp+vec2(cos(a),sin(a))*uShadR+vec2(0.,uShadOff); vec2 uvf=(toP(q,uXfF)+uLF*.5)/uLF;
    if(uvf.x>0.&&uvf.x<1.&&uvf.y>0.&&uvf.y<1.) s+=texture(uFr,uvf).a; }
  return s/8.; }
void main(){
  vec2 sp=vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);
  vec2 p=toP(sp,uXf);
  float sw=uSway.x*sin(uTime*uSway.y+p.y*uSway.z+p.x*.0017)*smoothstep(900.,-250.,p.y);
  vec2 pp=vec2(p.x+sw,p.y);
  vec2 uv=(pp+uL*.5)/uL;
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) discard;
  vec4 t=texture(uTex,uv); float a=t.a;
  vec3 al=t.rgb/max(a,1e-3);
  float d=length(sp-uLightS);
  float fall=mix(uFloor,1.,exp(-d*d/(uLightR*uLightR)));
  float cl=cloud((p+uSeed)/uCloudS);
  float sh=1.-uShad*shadowAt(sp);
  vec3 trans=al*uLightCol*((uTrans+uPulse*1.5)*uLit*fall*(.35+1.3*cl));
  vec3 front=al*uAmbCol*uAmb*sh;
  vec3 col=front+trans;
  vec4 g=vec4(0.); if(uHasGlow>.5) g=texture(uGlow,uv)*uGlowK*uGlowOn;
  vec3 pg=vec3(1.,.78,.45)*uPulse*.55*a*(.4+cl);   // แสง accent ไหลผ่านเนื้อกระดาษ
  o=vec4(col*a+g.rgb+pg, max(a,g.a));
}`;
const VS_PT = `#version 300 es
in vec2 aP; in vec4 aM; uniform vec2 uRes,uCam; uniform float uTime,uZc,uAmount,uCount; out float vA;
void main(){
  float zi=aM.x, s=(${ZC0.toFixed(2)}-zi)/(uZc-zi), g=${ZC0.toFixed(2)}/(uZc-zi), ph=aM.z;
  vec2 p=aP+vec2(sin(uTime*.31+ph)*aM.w, sin(uTime*.23+ph*1.7)*aM.w*.8);
  vec2 sp=uRes*.5+p*s-uCam*g;
  gl_Position=vec4(sp.x/uRes.x*2.-1., 1.-sp.y/uRes.y*2., 0., 1.);
  float br=.35+.65*(.5+.5*sin(uTime*.7+ph*3.));
  float vis=step(aM.y*0.+float(gl_VertexID), uCount*uAmount);
  vA=br*vis; gl_PointSize=(aM.y)*(.7+.3*br)*s*vis;
}`;
const FS_PT = `#version 300 es
precision highp float; in float vA; uniform vec3 uCol; out vec4 o;
void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); float core=exp(-r*r*9.); float ring=exp(-pow((r-.62)/.09,2.))*.30; float a=(core+ring)*(1.-smoothstep(.85,1.,r)); o=vec4(uCol*a*vA*1.6,1.); }`;
const FS_BRIGHT = `#version 300 es
precision highp float; uniform sampler2D uSrc; uniform vec2 uTexel; uniform float uTh; in vec2 vUv; out vec4 o;
void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 q=vec2(float(i&1)*2.-1., float(i>>1)*2.-1.)*uTexel; c+=texture(uSrc,vUv+q).rgb; } c*=.25; float l=max(c.r,max(c.g,c.b)); c*=smoothstep(uTh,uTh+.5,l); o=vec4(c,1.); }`;
const FS_DOWN = `#version 300 es
precision highp float; uniform sampler2D uSrc; uniform vec2 uTexel; in vec2 vUv; out vec4 o;
void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 q=vec2(float(i&1)*2.-1., float(i>>1)*2.-1.)*uTexel*.5; c+=texture(uSrc,vUv+q).rgb; } o=vec4(c*.25,1.); }`;
const FS_BLUR = `#version 300 es
precision highp float; uniform sampler2D uSrc; uniform vec2 uDir; in vec2 vUv; out vec4 o;
void main(){ float w[5]=float[5](.2270270,.1945946,.1216216,.0540541,.0162162); vec3 c=texture(uSrc,vUv).rgb*w[0]; for(int i=1;i<5;i++){ c+=texture(uSrc,vUv+uDir*float(i)).rgb*w[i]; c+=texture(uSrc,vUv-uDir*float(i)).rgb*w[i]; } o=vec4(c,1.); }`;
const FS_FINAL = `#version 300 es
precision highp float; uniform sampler2D uScene,uB1,uB2,uSub; uniform float uBloom,uExpo,uVig,uSubA,uSat; uniform vec3 uLift,uGain; in vec2 vUv; out vec4 o;
vec3 neutral(vec3 color){ const float S=.76,D=.15; float x=min(color.r,min(color.g,color.b)); float off=x<.08?x-6.25*x*x:.04; color-=off; float peak=max(color.r,max(color.g,color.b)); if(peak<S) return color; float d=1.-S; float np=1.-d*d/(peak+d-S); color*=np/peak; float g=1.-1./(D*(peak-np)+1.); return mix(color,vec3(np),g); }
void main(){
  vec3 c=texture(uScene,vUv).rgb + (texture(uB1,vUv).rgb*.65+texture(uB2,vUv).rgb*.55)*uBloom;
  c*=uExpo; float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,uSat);
  vec2 d=vUv-.5; d.x*=.8; c*=1.-uVig*smoothstep(.28,.85,length(d));
  c=neutral(c); c=c*uGain+uLift*(1.-c); c=clamp(c,0.,1.);
  vec4 s=texture(uSub,vec2(vUv.x,1.-vUv.y)); c=c*(1.-s.a*uSubA)+s.rgb*uSubA;
  o=vec4(c,1.); }`;

/* ============ 5) ตัวเอนจิน ============ */
function biquad(x, b, a) { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
function lufs(L, R, fs = 44100) {   // ITU-R BS.1770-4 integrated loudness (K-weighting + gate)
  const f1 = (() => { const f0 = 1681.974450955533, G = 3.999843853973347, Q = .7071752369554196, K = Math.tan(Math.PI * f0 / fs), Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, .4996667741545416), a0 = 1 + K / Q + K * K; return { b: [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0], a: [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0] }; })();
  const f2 = (() => { const f0 = 38.13547087602444, Q = .5003270373238773, K = Math.tan(Math.PI * f0 / fs), a0 = 1 + K / Q + K * K; return { b: [1, -2, 1], a: [1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0] }; })();
  const kw = x => biquad(biquad(x, f1.b, f1.a), f2.b, f2.a), kl = kw(L), kr = kw(R), blk = Math.round(.4 * fs), st = Math.round(.1 * fs), z = [];
  for (let o = 0; o + blk <= kl.length; o += st) { let a = 0, b = 0; for (let i = o; i < o + blk; i++) { a += kl[i] * kl[i]; b += kr[i] * kr[i]; } z.push((a + b) / blk); }
  const ldb = v => -.691 + 10 * Math.log10(v), g1 = z.filter(v => v > 0 && ldb(v) > -70); if (!g1.length) return -Infinity;
  const thr = ldb(g1.reduce((p, c) => p + c, 0) / g1.length) - 10, g2 = g1.filter(v => ldb(v) > thr); return g2.length ? ldb(g2.reduce((p, c) => p + c, 0) / g2.length) : -Infinity;
}
function parseSrt(txt, off) {
  const tm = x => { const m = x.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/); return m ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (+m[4].padEnd(3, '0').slice(0, 3)) / 1000 : 0; };
  return txt.replace(/\r/g, '').split(/\n\s*\n/).map(b => { const l = b.split('\n').filter(x => x.trim()); const k = l.findIndex(x => x.includes('-->')); if (k < 0) return null; const [a, z] = l[k].split('-->'); return { t0: tm(a) + (off || 0), t1: tm(z) + (off || 0), text: l.slice(k + 1).join(' ').trim() }; }).filter(c => c && c.text);
}
const SLL = { lufs, parseSrt, SCENES, PAL, SH, holeText, mulberry, EASE, lerp, clamp, version: '0.2' };
window.SLL = SLL;

SLL.start = async function (film) {
  const FPS = film.fps || 30, SR = 44100; let DUR = film.dur, mix = null, voiceDur = 0, audioInfo = null;
  const palOf = s => PAL[s.palette || film.palette || 'amber-night'];
  const out = document.createElement('canvas'); out.width = W; out.height = H; out.id = 'out';
  const gl = out.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  const log = m => { const e = $('log'); if (e) e.textContent = m; };
  if (!gl) { log('เบราว์เซอร์นี้ไม่มี WebGL2 — ใช้ Chrome/Edge ล่าสุด'); throw new Error('no webgl2'); }
  const dbg = gl.getExtension('WEBGL_debug_renderer_info'); const glInfo = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'WebGL2';
  const floatOK = !!gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float');
  const IF = floatOK ? gl.RGBA16F : gl.RGBA8, TY = floatOK ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;

  // ---- program helpers ----
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n').slice(0, 3000)); return s; };
  const prog = (vs, fs, attrs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); if (attrs) attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); p._u = {}; return p; };
  const U = (p, n) => (n in p._u) ? p._u[n] : (p._u[n] = gl.getUniformLocation(p, n));
  const u1 = (p, n, v) => gl.uniform1f(U(p, n), v), u2 = (p, n, a, b) => gl.uniform2f(U(p, n), a, b), u3 = (p, n, a, b, c) => gl.uniform3f(U(p, n), a, b, c), ui = (p, n, v) => gl.uniform1i(U(p, n), v);
  const pLayer = prog(VS_FS, FS_LAYER), pPt = prog(VS_PT, FS_PT, ['aP', 'aM']), pBright = prog(VS_FS, FS_BRIGHT), pDown = prog(VS_FS, FS_DOWN), pBlur = prog(VS_FS, FS_BLUR), pFinal = prog(VS_FS, FS_FINAL);
  const vaoEmpty = gl.createVertexArray();
  const fbo = (w, h, int, ty) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, gl.RGBA, ty, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  const rtS = fbo(W, H, IF, TY), q4 = [fbo(W / 4, H / 4, IF, TY), fbo(W / 4, H / 4, IF, TY)], q8 = [fbo(W / 8, H / 8, IF, TY), fbo(W / 8, H / 8, IF, TY)];
  const bindTex = (unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); };
  const tri = () => { gl.bindVertexArray(vaoEmpty); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const target = r => { gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); gl.viewport(0, 0, r ? r.w : W, r ? r.h : H); };

  // ---- เลเยอร์ → texture ----
  function upload(c, mip) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
  const built = {};
  function buildScene(shot) {
    const name = shot.scene, P = palOf(shot), key = name + '|' + (shot.seed | 0) + '|' + (shot.palette || film.palette || 'amber-night');
    if (built[key]) return built[key];
    const def = SCENES[name]; if (!def) throw new Error('ไม่มีฉาก ' + name);
    const sc = def(P, { seed: shot.seed | 0 }); const layers = sc.layers.slice().sort((a, b) => a.z - b.z); sc.layers = layers;
    layers.forEach((o, idx) => {
      const mw = o.mw ?? 1.2, mh = o.mh ?? 1.2, res = o.res ?? 1, LW = W * mw, LH = H * mh;
      const c = cvs(LW * res, LH * res), x = c.getContext('2d'); x.setTransform(res, 0, 0, res, c.width / 2, c.height / 2); o.draw(x);
      x.setTransform(1, 0, 0, 1, 0, 0); finish(c, { res, rim: o.rim, under: o.under, grainA: o.grainA });
      o.tex = upload(c, true); o.L = [LW, LH];
      if (o.glow) { const gr = o.glowRes ?? .5, g = cvs(LW * gr, LH * gr), gx = g.getContext('2d'); gx.setTransform(gr, 0, 0, gr, g.width / 2, g.height / 2); o.glow(gx); o.gtex = upload(g, false); }
      c.width = c.height = 1;
    });
    // จุดแสง (halo points)
    const hd = sc.halo; if (hd) {
      const R = mulberry(77), n = hd.count, arr = new Float32Array(n * 6);
      for (let i = 0; i < n; i++) { const z = lerp(hd.zr[0], hd.zr[1], R()); arr.set([(R() - .5) * W * hd.area[0], hd.y0 + (R() - .5) * H * hd.area[1] * .85, z, lerp(hd.size[0], hd.size[1], R() * R()) * 2.2, R() * TAU, hd.drift * (.5 + R() * .8)], i * 6); }
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      // aP = (x,y)  aM = (z, size, phase, drift)
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);
      // อ่านแบบ interleaved: (x,y | z,size,phase,drift)
      sc.hvao = vao; sc.hn = n; sc.haloAfter = Math.min(hd.after, sc.layers.length - 1);
    }
    sc.layers = layers; return (built[key] = sc);
  }

  // ---- ซับไตเติล (screen space) ----
  const subC = cvs(W, H), subX = subC.getContext('2d'), subTex = (() => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; })();
  const SUB = Object.assign({ y: 1470, size: 46, maxW: 920, font: "600 {s}px PromptE,Prompt,'Noto Sans Thai',sans-serif", fade: .28 }, film.sub || {});
  const seg = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
  function wrap(x, text) {
    const words = seg ? [...seg.segment(text)].map(s => s.segment) : text.split(/(\s+)/), lines = []; let cur = '';
    for (const w of words) { if (w === '\n') { lines.push(cur); cur = ''; continue; } const t = cur + w; if (x.measureText(t).width > SUB.maxW && cur) { lines.push(cur.trim()); cur = w.trimStart(); } else cur = t; }
    if (cur.trim()) lines.push(cur.trim()); return lines;
  }
  let subKey = -2; const subWarn = new Set();
  function setCue(i) {
    if (i === subKey) return; subKey = i; subX.clearRect(0, 0, W, H); if (i < 0) { gl.bindTexture(gl.TEXTURE_2D, subTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, subC); return; }
    const cue = cues[i];
    if (cue.kind === 'source') {   // การ์ดที่มา: กระดาษครีม ตัวอักษรเข้ม (วาดด้วยโค้ด ไม่ฝังในภาพ AI)
      subX.textAlign = 'center'; subX.textBaseline = 'middle'; const fs = Math.round(SUB.size * .8); subX.font = SUB.font.replace('{s}', fs);
      const ls = []; (cue.lines || []).forEach(t => wrap(subX, t).forEach(x => ls.push(x))); if (ls.length > 4) subWarn.add('การ์ดที่มายาว ' + ls.length + ' บรรทัด (>4)');
      const lh = fs * 1.5, hh = fs * 1.4, h = hh + ls.length * lh + 36, w = Math.min(SUB.maxW + 60, Math.max(...ls.map(x => subX.measureText(x).width), 300) + 90), x0 = W / 2 - w / 2, y0 = SUB.y - 10;
      subX.fillStyle = 'rgba(239,229,205,.94)'; subX.beginPath(); subX.roundRect(x0, y0, w, h, 22); subX.fill(); subX.strokeStyle = 'rgba(240,201,136,.9)'; subX.lineWidth = 3; subX.stroke();
      subX.fillStyle = '#8a5a1e'; subX.font = SUB.font.replace('{s}', Math.round(fs * .85)); subX.fillText('— ที่มา —', W / 2, y0 + 12 + hh * .5);
      subX.fillStyle = '#17243B'; subX.font = SUB.font.replace('{s}', fs); ls.forEach((t, k) => subX.fillText(t, W / 2, y0 + hh + 18 + lh * (k + .5)));
      gl.bindTexture(gl.TEXTURE_2D, subTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, subC); return;
    }
    subX.font = SUB.font.replace('{s}', SUB.size); subX.textAlign = 'center'; subX.textBaseline = 'middle';
    const lines = wrap(subX, cue.text); if (lines.length > 2) subWarn.add('ซับ #' + (i + 1) + ' ยาว ' + lines.length + ' บรรทัด (>2) — ตัดข้อความหรือยืดเวลา'); const lh = SUB.size * 1.45, h = lines.length * lh + 34, w = Math.max(...lines.map(l => subX.measureText(l).width)) + 76, y0 = SUB.y, x0 = W / 2 - w / 2;
    subX.fillStyle = 'rgba(9,14,27,.74)'; subX.beginPath(); subX.roundRect(x0, y0 - 17, w, h, 26); subX.fill();
    subX.strokeStyle = 'rgba(240,201,136,.35)'; subX.lineWidth = 2; subX.stroke();
    subX.fillStyle = '#F6EBD3'; lines.forEach((l, k) => subX.fillText(l, W / 2, y0 + 17 + lh * (k + .5) - 17 + 8));
    gl.bindTexture(gl.TEXTURE_2D, subTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, subC);
  }

  // ---- สถานะเฟรม ----
  const iv = (v, u, ez) => Array.isArray(v) ? lerp(v[0], v[1], (EASE[ez] || EASE.io)(u)) : (v ?? 0);
  // เสียงพากย์: ถอดรหัสก่อน เพื่อรู้ความยาว (dur:'auto' = เสียง + หาง) และใช้ซ้ำตอนผสมเสียง
  let voiceBuf = null;
  if (window.__VOICE_B64) { const bin = atob(window.__VOICE_B64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); voiceBuf = await new OfflineAudioContext(2, SR, SR).decodeAudioData(u8.buffer); voiceDur = voiceBuf.duration; }
  if (!DUR || DUR === 'auto') { if (!voiceBuf) throw new Error('dur:auto ต้องมีเสียงพากย์ (voice.mp3)'); DUR = Math.ceil(((film.voiceAt || 0) + voiceDur + (film.tail ?? 1.8)) * FPS) / FPS; }
  const shots = film.shots.map((s, i) => Object.assign({ fadeIn: .6, fadeOut: .6 }, s));
  if (film.stretchLast !== false && shots.length) { const l = shots[shots.length - 1]; if (l.t + l.d < DUR) l.d = DUR - l.t; }
  // ซับ: cues หรือไฟล์ SRT (window.__SRT) + การ์ดที่มา film.source
  const cues = (film.cues === 'srt' || (!film.cues && window.__SRT)) ? parseSrt(window.__SRT || '', film.voiceAt || 0) : (film.cues || []).slice();
  if (film.source) cues.push(Object.assign({ kind: 'source', text: (film.source.lines || []).join(' ') }, film.source));
  cues.sort((a, b) => a.t0 - b.t0);
  const opts = { accentOn: true, clean: false, guide: false };
  function shotAt(t) { let k = 0; for (let i = 0; i < shots.length; i++) if (t >= shots[i].t) k = i; return k; }

  // drawBase + drawAccent + drawLabels รวมเป็น renderFrame(t)
  function renderFrame(t) {
    const si = shotAt(t), s = shots[si], loc = t - s.t, u = clamp(loc / s.d), ez = s.ease || 'io';
    const P = palOf(s), sc = buildScene(s);
    const f = Math.min(EASE.s(clamp(loc / Math.max(.01, s.fadeIn))), EASE.s(clamp((s.d - loc) / Math.max(.01, s.fadeOut))));
    const cam = s.cam || {}; const dolly = iv(cam.dolly, u, ez);
    const cx = iv(cam.x, u, ez) + hand(t * .35) * 1.6, cy = iv(cam.y, u, ez) + hand(t * .31 + 9) * 1.6;
    const zc = ZC0 - dolly * .9, xfOf = z => ({ s: (ZC0 - z) / (zc - z), g: ZC0 / (zc - z) });
    const lt = s.light || {}, lx = iv(lt.x, u, ez), ly = iv(lt.y, u, ez), lr = iv(lt.r ?? 560, u, ez), lit = iv(lt.lit ?? 1, u, ez);
    const xl = xfOf(-.35), lightS = [W / 2 + lx * xl.s - cx * xl.g, H / 2 + ly * xl.s - cy * xl.g];
    const accent = opts.accentOn ? iv(s.accent ?? 0, u, ez) : 0, wave = iv(s.wave ?? 0, u, ez);
    const clean = opts.clean;

    target(rtS); gl.disable(gl.BLEND); const bg = hex(P.bg); gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(pLayer); ui(pLayer, 'uTex', 0); ui(pLayer, 'uGlow', 1); ui(pLayer, 'uFr', 2);
    u2(pLayer, 'uRes', W, H); u2(pLayer, 'uCam', cx, cy); u2(pLayer, 'uLightS', lightS[0], lightS[1]);
    const lc = P.lightRGB, ac = P.ambRGB; u3(pLayer, 'uLightCol', lc[0], lc[1], lc[2]); u3(pLayer, 'uAmbCol', ac[0], ac[1], ac[2]);
    u1(pLayer, 'uLightR', lr); u1(pLayer, 'uLit', lerp(.14, 1, f) * lit); u1(pLayer, 'uFloor', s.floor ?? .2); u1(pLayer, 'uTime', t);
    u1(pLayer, 'uShad', .5); u1(pLayer, 'uShadR', 7); u1(pLayer, 'uShadOff', 9); u1(pLayer, 'uCloudS', 90); u1(pLayer, 'uGlowOn', clean ? 0 : 1);
    const L = sc.layers;
    for (let i = 0; i < L.length; i++) {
      const o = L[i], x = xfOf(o.z), fr = L[i + 1];
      bindTex(0, o.tex); if (o.gtex) bindTex(1, o.gtex); if (fr) bindTex(2, fr.tex);
      u2(pLayer, 'uL', o.L[0], o.L[1]); u3(pLayer, 'uXf', x.s, x.g, 0);
      const fx = fr ? xfOf(fr.z) : { s: 1, g: 1 }; u3(pLayer, 'uXfF', fx.s, fx.g, 0); u2(pLayer, 'uLF', fr ? fr.L[0] : 1, fr ? fr.L[1] : 1); u1(pLayer, 'uHasFr', fr ? 1 : 0);
      u1(pLayer, 'uHasGlow', o.gtex ? 1 : 0); u1(pLayer, 'uGlowK', 1); u1(pLayer, 'uTrans', o.trans ?? .3); u1(pLayer, 'uAmb', o.amb ?? .5); u1(pLayer, 'uSeed', i * 137.7);
      const sw = o.sway || [0, 0, 0]; u3(pLayer, 'uSway', sw[0], sw[1], sw[2]);
      let pulse = 0; if (o.acc) { const c = wave * (o.acc.K + 1.2) - .6 - o.acc.k; pulse = accent * Math.exp(-c * c / (2 * .55 * .55)); }
      u1(pLayer, 'uPulse', pulse); tri();
      if (sc.hvao && i === sc.haloAfter) { drawHalo(sc, s, t, cx, cy, zc, clean, P); gl.useProgram(pLayer); }
    }
    // ---- bloom ----
    gl.disable(gl.BLEND);
    gl.useProgram(pBright); ui(pBright, 'uSrc', 0); u2(pBright, 'uTexel', 1 / W, 1 / H); u1(pBright, 'uTh', .62); target(q4[0]); bindTex(0, rtS.t); tri();
    const blur = (r, dirs) => { gl.useProgram(pBlur); ui(pBlur, 'uSrc', 0); target(r[1]); bindTex(0, r[0].t); u2(pBlur, 'uDir', 1.2 / r[0].w, 0); tri(); target(r[0]); bindTex(0, r[1].t); u2(pBlur, 'uDir', 0, 1.2 / r[0].h); tri(); };
    blur(q4); blur(q4);
    gl.useProgram(pDown); ui(pDown, 'uSrc', 0); u2(pDown, 'uTexel', 1 / q4[0].w, 1 / q4[0].h); target(q8[0]); bindTex(0, q4[0].t); tri();
    blur(q8); blur(q8);
    // ---- final ----
    const g = s.grade || {}, expo = lerp(.3, 1, f) * (g.expo ?? 1);
    // ซับ
    let subA = 0, ci = -1; if (!clean && cues) { for (let i = 0; i < cues.length; i++) { const c = cues[i]; if (t >= c.t0 && t < c.t1) { ci = i; subA = Math.min(clamp((t - c.t0) / SUB.fade), clamp((c.t1 - t) / SUB.fade)); break; } } }
    setCue(ci);
    target(null); gl.useProgram(pFinal); ui(pFinal, 'uScene', 0); ui(pFinal, 'uB1', 1); ui(pFinal, 'uB2', 2); ui(pFinal, 'uSub', 3);
    bindTex(0, rtS.t); bindTex(1, q4[0].t); bindTex(2, q8[0].t); bindTex(3, subTex);
    u1(pFinal, 'uBloom', clean ? 0 : (g.bloom ?? 1)); u1(pFinal, 'uExpo', expo); u1(pFinal, 'uVig', g.vig ?? .38); u1(pFinal, 'uSubA', subA); u1(pFinal, 'uSat', g.sat ?? 1);
    gl.uniform3f(U(pFinal, 'uLift'), 0, .004, .016); gl.uniform3f(U(pFinal, 'uGain'), 1.03, 1, .95); tri();
  }
  function drawHalo(sc, s, t, cx, cy, zc, clean, P) {
    const amt = clean ? 0 : (Array.isArray(s.halo) ? iv(s.halo, clamp((t - s.t) / s.d), s.ease || 'io') : (s.halo ?? .7)); if (amt <= 0) return;
    gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pPt); u2(pPt, 'uRes', W, H); u2(pPt, 'uCam', cx, cy); u1(pPt, 'uTime', t); u1(pPt, 'uZc', zc); u1(pPt, 'uAmount', amt); u1(pPt, 'uCount', sc.hn);
    const c = P.lightRGB; gl.uniform3f(U(pPt, 'uCol'), c[0], c[1], c[2]); gl.bindVertexArray(sc.hvao); gl.drawArrays(gl.POINTS, 0, sc.hn); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /* ---- เสียง: voice (ถ้ามี) + ambience สังเคราะห์ (ลมหายใจห้อง / มัลเล็ตนุ่ม / กระดาษขยับ) ---- */

  async function buildAudio() {
    const A = Object.assign({ seed: 7, drone: [110, 164.81], mallets: true, rustle: true, level: .55 }, film.audio || {});
    const n = Math.ceil(DUR * SR), oc = new OfflineAudioContext(2, n, SR), R = mulberry(A.seed);
    const master = oc.createGain(); master.gain.value = A.level; master.connect(oc.destination);
    // room tone
    const nb = oc.createBuffer(1, n, SR), nd = nb.getChannelData(0); let lp = 0; for (let i = 0; i < n; i++) { lp += (R() * 2 - 1 - lp) * .02; nd[i] = lp; }
    const ns = oc.createBufferSource(); ns.buffer = nb; const nf = oc.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 380; const ng = oc.createGain(); ng.gain.value = 1.8; ns.connect(nf).connect(ng).connect(master); ns.start();
    // drone (ค่อย ๆ swell)
    A.drone.forEach((fq, k) => { const o = oc.createOscillator(); o.type = 'sine'; o.frequency.value = fq; const g = oc.createGain(); g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(.05 / (k + 1), Math.min(4, DUR * .2)); g.gain.setValueAtTime(.05 / (k + 1), Math.max(0, DUR - 3)); g.gain.linearRampToValueAtTime(0, DUR); o.connect(g).connect(master); o.start(); });
    // mallet นุ่ม ๆ (pentatonic) — เบาบาง
    if (A.mallets) { const notes = A.notes || [220, 261.63, 293.66, 329.63, 392, 440], r2 = mulberry(A.seed + 1); let tt = 1.2; while (tt < DUR - 1.5) { const fq = notes[Math.floor(r2() * notes.length)] * (r2() < .25 ? 2 : 1), v = .05 + r2() * .04;
      [[1, 1], [3.99, .2], [9.8, .05]].forEach(([m, a]) => { const o = oc.createOscillator(); o.type = 'sine'; o.frequency.value = fq * m; const g = oc.createGain(); g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(v * a, tt + .012); g.gain.exponentialRampToValueAtTime(.0001, tt + 2.2 / (m > 2 ? 2.5 : 1)); o.connect(g).connect(master); o.start(tt); o.stop(tt + 2.5); });
      tt += 2.4 + r2() * 2.6; } }
    // กระดาษขยับ ตอนเปลี่ยนฉาก
    if (A.rustle) shots.forEach((s, i) => { const t0 = i === 0 ? .3 : s.t - .25, len = Math.floor(SR * .45), b = oc.createBuffer(1, len, SR), d = b.getChannelData(0), rr = mulberry(100 + i); for (let k = 0; k < len; k++) { const e = Math.sin(Math.PI * k / len); d[k] = (rr() * 2 - 1) * e * e * (rr() < .08 ? 1.6 : .5); }
      const bs = oc.createBufferSource(); bs.buffer = b; const bf = oc.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 3800; bf.Q.value = .6; const bg = oc.createGain(); bg.gain.value = .07; bs.connect(bf).connect(bg).connect(master); bs.start(Math.max(0, t0)); });
    const score = await oc.startRendering();
    const L = score.getChannelData(0).slice(), Rr = score.getChannelData(1).slice();
    // เสียงพากย์ (ElevenLabs mp3 base64) + ducking
    if (voiceBuf) {
      const vb = voiceBuf, vl = vb.getChannelData(0), vr = vb.numberOfChannels > 1 ? vb.getChannelData(1) : vl, off = Math.round((film.voiceAt || 0) * SR);
      const win = 1024, env = new Float32Array(Math.ceil(n / win)); for (let w = 0; w < env.length; w++) { let s2 = 0, c = 0; for (let k = w * win; k < Math.min(n, (w + 1) * win); k++) { const v = vl[k - off] || 0; s2 += v * v; c++; } env[w] = Math.sqrt(s2 / Math.max(1, c)); }
      let sm = 0; for (let w = 0; w < env.length; w++) { sm += (Math.min(1, env[w] * 14) - sm) * (env[w] * 14 > sm ? .5 : .06); env[w] = sm; }
      for (let i = 0; i < n; i++) { const duck = 1 - .62 * env[(i / win) | 0], a = vl[i - off] || 0, b = vr[i - off] || 0; L[i] = L[i] * duck + a; Rr[i] = Rr[i] * duck + b; }
    }
    // ปรับความดังรวมเข้าเป้า (มีเสียงพากย์ −14 LUFS · เสียงประกอบล้วน −20) แล้วกันพีคด้วย soft limiter
    const target = A.targetLUFS ?? (voiceBuf ? -14 : -20), m0 = lufs(L, Rr);
    if (isFinite(m0)) { const g = Math.pow(10, (target - m0) / 20); for (let i = 0; i < n; i++) { L[i] *= g; Rr[i] *= g; } }
    const lim = x => { const a = Math.abs(x); return a <= .8 ? x : Math.sign(x) * (.8 + .1 * Math.tanh((a - .8) / .1)); };
    let pk = 0; for (let i = 0; i < n; i++) { L[i] = lim(L[i]); Rr[i] = lim(Rr[i]); pk = Math.max(pk, Math.abs(L[i]), Math.abs(Rr[i])); }
    audioInfo = { target, before: +m0.toFixed(1), after: +lufs(L, Rr).toFixed(1), peakDb: +(20 * Math.log10(pk || 1e-6)).toFixed(1) };
    const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: SR }); const ab = ctx.createBuffer(2, n, SR); ab.copyToChannel(L, 0); ab.copyToChannel(Rr, 1); ctx.close();
    return (mix = ab);
  }

  /* ---- Preview (1x พร้อมเสียง) ---- */
  let ac = null, src = null, playing = false, muted = false, cur = 0, t0a = 0, raf = 0;
  let seek = null, tl = null;
  const fmt = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') + '.' + String(Math.floor(t * 10) % 10);
  function show(t) { cur = clamp(t, 0, DUR - 1 / FPS); renderFrame(cur); if (seek) seek.value = cur; if (tl) tl.textContent = fmt(cur) + ' / ' + fmt(DUR); }
  function startAudio(at) { stopAudio(); if (muted || !mix) return; ac = ac || new AudioContext(); src = ac.createBufferSource(); src.buffer = mix; src.connect(ac.destination); src.start(0, at); }
  function stopAudio() { try { src && src.stop(); } catch (e) { } src = null; }
  function loop() { if (!playing) return; const t = (performance.now() - t0a) / 1000; if (t >= DUR) { pause(); show(DUR - 1 / FPS); return; } show(t); raf = requestAnimationFrame(loop); }
  function play() { if (window.__busy) return; if (cur >= DUR - .1) cur = 0; playing = true; t0a = performance.now() - cur * 1000; startAudio(cur); $('play').textContent = '⏸'; loop(); }
  function pause() { playing = false; cancelAnimationFrame(raf); stopAudio(); $('play').textContent = '▶'; }

  /* ---- QA อัตโนมัติ: เฟรมดำ / ภาพนิ่งนานเกิน 2.5 วิ / ซับ / สรรพนามบุรุษที่ 1 ---- */
  const FIRST_PERSON = ['ผม', 'ฉัน', 'ดิฉัน', 'กระผม', 'เรา', 'หนู', 'กู', 'ข้าพเจ้า', 'อาตมา'];
  function lintText() {
    const msgs = []; (cues || []).forEach((c, i) => {
      const hit = FIRST_PERSON.filter(w => { let k = c.text.indexOf(w); while (k >= 0) { const after = c.text.slice(k + w.length, k + w.length + 2); if (!/^(ะ|ะ|ื|ิ)/.test(after) && !(w === 'เรา' && /^(ะ|ื|า)/.test(after))) return true; k = c.text.indexOf(w, k + 1); } return false; });
      if (hit.length) msgs.push(`ซับ #${i + 1} มีสรรพนามบุรุษที่ 1: ${hit.join(', ')}`);
      const hold = c.t1 - c.t0; if (hold < 1.8 - 1e-6) msgs.push(`ซับ #${i + 1} แสดงแค่ ${hold.toFixed(1)} วิ (<1.8)`);
    });
    if (film.requireSource !== false && !film.source) msgs.push('ไม่มีการ์ดที่มา (film.source) — กฎช่องให้ทุกคลิปบอกที่มา');
    for (let i = 1; i < cues.length; i++) if (cues[i].t0 < cues[i - 1].t1 - .01) msgs.push(`ซับ/การ์ดที่ ${i} กับ ${i + 1} เวลาทับกัน`);
    cues.forEach((c, i) => { if (c.t1 > DUR + .05) msgs.push(`ซับ #${i + 1} เลยความยาวคลิป`); });
    if (voiceDur && (film.voiceAt || 0) + voiceDur > DUR + .05) msgs.push('เสียงพากย์ยาวเกินคลิป ' + ((film.voiceAt || 0) + voiceDur - DUR).toFixed(1) + ' วิ');
    shots.forEach((s, i) => { if (!SCENES[s.scene]) msgs.push('ไม่มีฉาก ' + s.scene); if (!PAL[s.palette || film.palette || 'amber-night']) msgs.push('ไม่มีพาเลตต์ ' + s.palette); if (i && Math.abs(shots[i - 1].t + shots[i - 1].d - s.t) > .02) msgs.push(`ช็อต ${i} กับ ${i + 1} เวลาไม่ต่อกัน`); });
    return msgs;
  }
  async function qa() {
    pause(); const keepOpts = { ...opts }; opts.accentOn = true; opts.clean = false;   // QA ตรวจภาพจริงเหมือนตอน Export (ไม่ใช้โหมดตรวจ)
    const res = { time: [], black: [], still: [], lint: lintText(), subWarn: [] }, N = Math.round(DUR * 2), prev = new Uint8Array(32 * 56), px = new Uint8Array(W * H * 4); let stillRun = 0;
    for (let i = 0; i < N; i++) {
      const t = Math.min(DUR - 1 / FPS, i * .5); renderFrame(t); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let sum = 0, cnt = 0, diff = 0; const grid = new Uint8Array(32 * 56);
      for (let gy = 0; gy < 56; gy++) for (let gx = 0; gx < 32; gx++) { const x = Math.floor((gx + .5) / 32 * W), y = Math.floor((gy + .5) / 56 * H), o = (y * W + x) * 4, l = (px[o] * .3 + px[o + 1] * .59 + px[o + 2] * .11); grid[gy * 32 + gx] = l; sum += l; cnt++; diff += Math.abs(l - prev[gy * 32 + gx]); prev[gy * 32 + gx] = l; }
      const mean = sum / cnt / 255; res.time.push([+t.toFixed(1), +mean.toFixed(3)]); if (mean < .03) res.black.push(t);
      if (i > 0 && diff / cnt < .15) { stillRun += .5; if (stillRun > 2.5) res.still.push(t); } else stillRun = 0;
      if (i % 6 === 0) { log('QA ' + Math.round(i / N * 100) + '%'); await new Promise(r => setTimeout(r, 0)); }
    }
    res.subWarn = [...subWarn]; res.ok = !res.black.length && !res.still.length && !res.lint.length && !res.subWarn.length; log('QA ' + (res.ok ? '✓ ผ่าน' : '✗ ดูคอนโซล') + ' · เฟรมดำ ' + res.black.length + ' · ภาพนิ่งนาน ' + res.still.length + ' · ซับ/สรรพนาม ' + (res.lint.length + res.subWarn.length)); console.log('[SLL QA]', res); window.__qa = res; Object.assign(opts, keepOpts); syncGuide(); show(cur); return res;
  }

  /* ---- Export MP4 (WebCodecs, GPU) ---- */
  async function renderMP4(maxSec) {
    if (window.__busy) return; window.__busy = true; pause(); const keep = { ...opts }; opts.accentOn = true; opts.clean = false; syncGuide();
    try {
      if (!('VideoEncoder' in window)) throw new Error('เบราว์เซอร์นี้ไม่มี WebCodecs (ใช้ Chrome)');
      if (!mix) { log('กำลังสร้างเสียง…'); await buildAudio(); }
      const dur = maxSec || DUR, total = Math.round(dur * FPS);
      const cands = [{ codec: 'avc1.64002A', mux: 'avc', hw: 'prefer-hardware', q: true, tag: 'q19' }, { codec: 'avc1.64002A', mux: 'avc', hw: 'prefer-hardware', q: false, tag: 'br18' }, { codec: 'avc1.64002A', mux: 'avc', hw: 'prefer-software', q: false, tag: 'br18' }, { codec: 'vp09.00.40.08', mux: 'vp9', hw: 'no-preference', q: false, tag: 'vp9' }];
      let cfg = null;
      for (const c of cands) { const conf = { codec: c.codec, width: W, height: H, framerate: FPS, hardwareAcceleration: c.hw, latencyMode: 'quality' }; if (c.q) conf.bitrateMode = 'quantizer'; else conf.bitrate = 18e6; if (c.codec.startsWith('avc')) conf.avc = { format: 'avc' }; try { const r = await VideoEncoder.isConfigSupported(conf); if (r.supported) { cfg = { c, conf: r.config || conf }; break; } } catch (e) { } }
      if (!cfg) throw new Error('ไม่พบ encoder ที่รองรับ');
      const hasAudio = 'AudioEncoder' in window && (await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: SR, numberOfChannels: 2, bitrate: 192000 })).supported;
      const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: cfg.c.mux, width: W, height: H, frameRate: FPS }, audio: hasAudio ? { codec: 'aac', numberOfChannels: 2, sampleRate: SR } : undefined, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
      let outCount = 0, err = null;
      const venc = new VideoEncoder({ output: (ch, meta) => { outCount++; muxer.addVideoChunk(ch, meta); }, error: e => { err = e; } }); venc.configure(cfg.conf);
      let aenc = null;
      if (hasAudio) { aenc = new AudioEncoder({ output: (ch, meta) => muxer.addAudioChunk(ch, meta), error: e => { err = e; } }); aenc.configure({ codec: 'mp4a.40.2', sampleRate: SR, numberOfChannels: 2, bitrate: 192000 });
        const Lc = mix.getChannelData(0), Rc = mix.getChannelData(1), step = 4096, nn = Math.min(Lc.length, Math.floor(dur * SR));
        for (let o = 0; o < nn; o += step) { const m = Math.min(step, nn - o), d = new Float32Array(m * 2); d.set(Lc.subarray(o, o + m), 0); d.set(Rc.subarray(o, o + m), m); const ad = new AudioData({ format: 'f32-planar', sampleRate: SR, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round(o / SR * 1e6), data: d }); aenc.encode(ad); ad.close(); } }
      const tS = performance.now(); let blackN = 0; const gpx = new Uint8Array(W * H * 4);
      for (let f = 0; f < total; f++) {
        if (err) throw err;
        renderFrame(f / FPS);
        if (f % 10 === 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, gpx); let sm = 0, cn = 0; for (let k = 0; k < gpx.length; k += 4 * 997) { sm += gpx[k] + gpx[k + 1] + gpx[k + 2]; cn += 3; } if (sm / cn / 255 < .012) blackN++; }
        const frame = new VideoFrame(out, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
        venc.encode(frame, cfg.c.q ? { keyFrame: f % 120 === 0, avc: { quantizer: 19 } } : { keyFrame: f % 120 === 0 }); frame.close();
        while (venc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 1));
        if (f % 20 === 0) { log('เรนเดอร์ ' + f + '/' + total + ' (' + Math.round(f / total * 100) + '%) · ' + glInfo); await new Promise(r => setTimeout(r, 0)); }
      }
      await venc.flush(); if (aenc) await aenc.flush(); if (err) throw err; muxer.finalize();
      const blob = new Blob([muxer.target.buffer], { type: 'video/mp4' }), ok = outCount === total && !blackN, name = (film.slug || 'sacred-lotus-light') + '_916_' + cfg.c.tag + (maxSec ? '_test' : '') + '.mp4';
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      log((ok ? 'ตรวจเฟรม ✓ ครบ ' : (blackN ? 'พบเฟรมดำ ' + blackN + ' จุด ✗ — เช็กพื้นที่ดิสก์/หน่วยความจำ GPU แล้วเรนเดอร์ใหม่ · ' : 'ตรวจเฟรม ✗ เข้า ' + total + ' ออก ')) + outCount + '/' + total + ' · ' + name + ' · ' + (blob.size / 1048576).toFixed(1) + ' MB · ' + ((performance.now() - tS) / 1000).toFixed(0) + ' วิ');
      window.__result = { ok, black: blackN, frames: total, out: outCount, size: blob.size, codec: cfg.c.tag, audio: hasAudio };
    } catch (e) { log('เรนเดอร์ไม่สำเร็จ: ' + e.message); window.__result = { error: e.message }; }
    Object.assign(opts, keep); syncGuide(); window.__busy = false; show(cur);
  }

  /* ---- UI ---- */
  document.body.insertAdjacentHTML('afterbegin', `<style>
  html,body{margin:0;background:#070a12;color:#e9dfc8;font:14px PromptE,Prompt,system-ui,sans-serif;height:100%;overflow:hidden}
  #wrap{display:flex;flex-direction:column;align-items:center;height:100%}
  #stage{position:relative;flex:1;min-height:0;aspect-ratio:9/16;margin-top:8px}
  #stage canvas{width:100%;height:100%;display:block;border-radius:6px}
  #guide{position:absolute;inset:0;pointer-events:none;display:none}
  #guide i{position:absolute;border:1px dashed rgba(255,90,90,.8);left:8%;right:8%;top:10%;bottom:20%}
  #bar{display:flex;gap:8px;align-items:center;padding:8px;flex-wrap:wrap;justify-content:center;max-width:720px}
  #bar button{background:#1a2338;color:#f0c988;border:1px solid #3a4a6a;border-radius:8px;padding:6px 12px;font:inherit;cursor:pointer}
  #bar button.on{background:#f0c988;color:#17243b}
  #seek{width:260px} #log{font-size:12px;opacity:.85;padding:0 8px 8px;text-align:center;max-width:720px}
  </style><div id="wrap"><div id="stage"><div id="guide"><i></i></div></div>
  <div id="bar"><button id="play">▶</button><input id="seek" type="range" min="0" max="${DUR}" step="${1 / FPS}" value="0"><span id="time"></span>
  <button id="mute">🔊</button><button id="acc" class="on" title="เปิด/ปิดแสงเดินทางผ่านวงกลีบบัว (A/B)">แสงบัว: เปิด</button><button id="clean" title="ปิดแสงเรือง/จุดแสง/ซับ เพื่อตรวจฐานกระดาษ">โหมดตรวจ</button><button id="gd" title="กรอบเขตปลอดภัย Shorts">เขตปลอดภัย</button>
  <button id="sf" title="บันทึกเฟรมนี้เป็น JPG 1080×1920 ไว้ให้เจ้าของอนุมัติ style frame">บันทึก style frame</button><button id="qa">QA</button><button id="render">Export MP4</button></div><div id="log"></div></div>`);
  $('stage').appendChild(out); seek = $('seek'); tl = $('time');
  function syncGuide() { $('guide').style.display = opts.guide ? 'block' : 'none'; $('acc').className = opts.accentOn ? 'on' : ''; $('acc').textContent = 'แสงบัว: ' + (opts.accentOn ? 'เปิด' : 'ปิด'); $('clean').className = opts.clean ? 'on' : ''; }
  $('play').onclick = () => (playing ? pause() : play());
  seek.oninput = e => { const was = playing; if (was) pause(); show(parseFloat(e.target.value)); if (was) play(); };
  $('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? '🔇' : '🔊'; if (playing) { muted ? stopAudio() : startAudio(cur); } };
  $('acc').onclick = () => { opts.accentOn = !opts.accentOn; syncGuide(); show(cur); };
  $('clean').onclick = () => { opts.clean = !opts.clean; syncGuide(); show(cur); };
  $('gd').onclick = () => { opts.guide = !opts.guide; syncGuide(); };
  function styleFrame() {
    if (window.__busy) return; const was = playing; pause(); const keep = { ...opts }; opts.accentOn = true; opts.clean = false; renderFrame(cur);
    const url = out.toDataURL('image/jpeg', .94), a = document.createElement('a'); a.href = url; a.download = (film.slug || 'sacred-lotus-light') + '_styleframe_t' + cur.toFixed(1) + '.jpg'; document.body.appendChild(a); a.click(); a.remove();
    Object.assign(opts, keep); log('บันทึก style frame ที่ ' + cur.toFixed(1) + ' วิ แล้ว (ซับ/แสงตามที่เห็น)'); show(cur); if (was) play();
  }
  $('sf').onclick = styleFrame; $('qa').onclick = () => qa(); $('render').onclick = () => renderMP4();
  document.addEventListener('keydown', e => { if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); playing ? pause() : play(); } });

  // boot
  try { await Promise.all(['400', '600'].map(w => document.fonts.load(w + ' 40px PromptE', 'กขค ABC 123'))); } catch (e) { }
  log('กำลังสร้างกระดาษ…'); await new Promise(r => setTimeout(r, 20));
  shots.forEach(s => buildScene(s));
  show(0); log('สร้างเสียงประกอบ… · ' + glInfo + (floatOK ? '' : ' · (ไม่มี float FBO)'));
  try { await buildAudio(); log('พร้อม · ' + glInfo + ' · ' + DUR + ' วิ · ' + FPS + ' fps' + (voiceDur ? ' · เสียงพากย์ ' + voiceDur.toFixed(1) + ' วิ' : ' · ไม่มีเสียงพากย์ (เทสต์)') + (audioInfo ? ' · ' + audioInfo.after + ' LUFS / พีค ' + audioInfo.peakDb + ' dB' : '')); } catch (e) { log('สร้างเสียงไม่ได้ (' + e.message + ') · ' + glInfo); }
  window.__api = { styleFrame, audioInfo: () => audioInfo, mixData: () => mix, render: renderFrame, show, renderMP4, qa, buildAudio, DUR, FPS, opts, snap: t => { renderFrame(t); return out.toDataURL('image/png'); }, lint: lintText, glInfo: () => glInfo };
  window.__ready = true;
};
})();
