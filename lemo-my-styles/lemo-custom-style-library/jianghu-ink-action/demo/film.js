// โอฆตรณสูตร v2 — Jianghu Ink Action (draft style: lemo-my-styles / jianghu-ink-action, based on ink-wash)
// deterministic render(t): Canvas2D ink brush engine (bristles, loaded strokes, wet bleed + dry paper-tooth) on procedural rice paper.
// Export: WebCodecs H.264 + AAC (voice + procedural score) -> mp4-muxer. Render on the owner's GPU only.
(function () {
  'use strict';
  const W = 1080, H = 1920, FPS = 60, DUR = 59.9;
  const VOICE_B64 = window.__VOICE_B64;
  const FT = '"PromptE","Leelawadee UI",Tahoma,sans-serif';

  // ---------- math ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, x) => a + (b - a) * x;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const sm = (x) => x * x * x * (x * (x * 6 - 15) + 10);
  const ease = (x) => 1 - Math.pow(1 - clamp(x), 2.2);
  const prog = (t, t0, d) => clamp((t - t0) / d);
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const h1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const vnoise = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(h1(i), h1(i + 1), u); };
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); return lerp(lerp(h2(i, j), h2(i + 1, j), ux), lerp(h2(i, j + 1), h2(i + 1, j + 1), ux), uy); };
  const fbm2 = (x, y) => { let a = 0, w = .5; for (let i = 0; i < 5; i++) { a += w * vn2(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; w *= .5; } return a; };

  // ---------- palette (STYLE.md §3) ----------
  const INK = [37, 46, 50], SUP = [83, 106, 114], ACC = [181, 140, 72];
  const TONE = { jiao: .96, nong: .82, zhong: .6, dan: .34, qing: .16 };

  // ---------- DOM ----------
  document.body.style.cssText = 'margin:0;background:#15181a;color:#e9dfc8;font-family:PromptE,sans-serif;';
  const ui = document.createElement('div');
  ui.style.cssText = 'padding:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap';
  ui.innerHTML =
    '<button id="play" style="padding:6px 14px">▶ เล่น</button>' +
    '<input id="seek" type="range" min="0" max="' + DUR + '" step="0.01" value="0" style="width:520px">' +
    '<span id="clock" style="font-size:14px;min-width:90px">0:00 / 0:00</span>' +
    '<button id="mute" style="padding:6px 10px">🔊</button>' +
    '<button id="test" style="padding:6px 12px">ทดสอบ 5 วิ</button>' +
    '<button id="render" style="padding:6px 14px;background:#B58C48;border:0;font-weight:700">Render MP4 (GPU)</button>' +
    '<label style="font-size:13px;cursor:pointer"><input id="acc" type="checkbox" checked> เส้นพู่กันเชื่อมสองท่า (A/B)</label>' +
    '<span id="log" style="font-size:14px"></span>';
  document.body.appendChild(ui);
  const out = document.createElement('canvas');
  out.width = W; out.height = H; out.id = 'out';
  out.style.cssText = 'height:min(88vh,1000px);max-width:96vw;display:block;margin:0 10px;border:1px solid #222';
  document.body.appendChild(out);
  const ctx = out.getContext('2d', { alpha: false });
  const $ = (id) => document.getElementById(id);
  const log = (s) => { $('log').textContent = s; window.__log = s; };
  let ACCENT = true;

  // ---------- brush engine (adapted from lemo-opuscar ink-wash ink.js: centreline x pressure x bristles) ----------
  function densify(P, per = 8) {
    if (P.length < 3) { const o = [], a = P[0], b = P[P.length - 1]; for (let i = 0; i <= per; i++) { const t = i / per; o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2] ?? 1, b[2] ?? 1, t)]); } return o; }
    const o = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let k = 0; k < per; k++) {
        const t = k / per, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        o.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), lerp(p1[2] ?? 1, p2[2] ?? 1, t)]);
      }
    }
    const l = P[P.length - 1]; o.push([l[0], l[1], l[2] ?? 1]); return o;
  }
  function resample(D, ds) {
    const acc = [0]; for (let i = 1; i < D.length; i++) acc.push(acc[i - 1] + Math.hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]));
    const L = acc[acc.length - 1] || 1e-6, n = Math.max(2, Math.min(600, Math.ceil(L / ds) + 1)), o = []; let j = 0;
    for (let i = 0; i < n; i++) { const s = L * i / (n - 1); while (j < D.length - 2 && acc[j + 1] < s) j++; const u = clamp((s - acc[j]) / ((acc[j + 1] - acc[j]) || 1e-6)); o.push([lerp(D[j][0], D[j + 1][0], u), lerp(D[j][1], D[j + 1][1], u), lerp(D[j][2], D[j + 1][2], u)]); }
    return { pts: o, len: L };
  }
  const PROF = {
    brush: s => Math.min(1, .45 + s / .1 * .55) * Math.pow(1 - s * .9, .45),
    even: s => Math.min(1, .55 + s / .05 * .45) * Math.min(1, .5 + (1 - s) / .06 * .5),
    tip: s => Math.pow(Math.sin(Math.PI * clamp(s * .96 + .02)), .6),
    lens: s => Math.pow(Math.sin(Math.PI * clamp(s)), .75),
    flick: s => Math.min(1, .3 + s / .12 * .7) * Math.pow(1 - s, .9)
  };
  function mk(pts, o = {}) {
    const w = o.w ?? 4, seed = o.seed ?? 1, ds = o.ds ?? Math.max(.25, w * .18);
    const { pts: P, len } = resample(densify(pts, o.per ?? 10), ds);
    const n = P.length, prof = typeof o.prof === 'function' ? o.prof : PROF[o.prof || 'brush'];
    const rough = o.rough ?? .12, ws = [], nx = [], ny = [];
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1);
      ws.push(Math.max(w * .04, w * prof(s) * P[i][2] * (1 + rough * (vnoise(seed * .013 + s * len / (w * 1.3 + 1)) * 2 - 1))));
      const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      nx.push(-dy / L); ny.push(dx / L);
    }
    const dry = o.dry ?? .25, nb = o.nb ?? Math.round(clamp(w * 1.1, 4, 56)), R = mulberry(seed), br = [];
    for (let j = 0; j < nb; j++) {
      const off = (j + .5) / nb - .5 + (R() - .5) * .6 / nb, edge = Math.abs(off) * 2;
      br.push({ off, bw: w / nb * (1 + R() * 1.1), a: .55 + R() * .45, ph: R() * 1000, load: 1 - dry * (.15 + .85 * edge) * (.5 + R() * .7), gs: .5 + R() * 1.6, end: 1 - R() * dry * .35 });
    }
    return { P, n, len, ws, nx, ny, w, tone: o.tone ?? TONE.nong, dry, wet: o.wet ?? 0, br, seed, fade: o.fade ?? dry * .55, bodyK: o.body ?? 1, brK: o.bristle ?? 1, color: o.color || INK, solid: !!o.solid };
  }
  function draw(L, s, p = 1, am = 1) {
    if (p <= 0 || am <= 0) return; p = clamp(p);
    const { P, n, ws, nx, ny } = s, m = (n - 1) * p, k = Math.floor(m), f = m - k;
    const cnt = f > .001 && k < n - 1 ? k + 2 : k + 1;
    const X = i => i <= k ? P[i][0] : lerp(P[k][0], P[k + 1][0], f), Y = i => i <= k ? P[i][1] : lerp(P[k][1], P[k + 1][1], f);
    const CC = s.color.join(',');
    const WW = i => ws[Math.min(i, n - 1)] * (p < 1 && i >= cnt - 2 ? .75 : 1);
    const bodyA = s.tone * Math.pow(1 - s.dry, 1.6) * s.bodyK * am;
    if (bodyA > .004) {
      const path = new Path2D();
      for (let i = 0; i < cnt; i++) { const j = Math.min(i, n - 1), hw = WW(i) / 2, x = X(i) + nx[j] * hw, y = Y(i) + ny[j] * hw; i ? path.lineTo(x, y) : path.moveTo(x, y); }
      for (let i = cnt - 1; i >= 0; i--) { const j = Math.min(i, n - 1), hw = WW(i) / 2; path.lineTo(X(i) - nx[j] * hw, Y(i) - ny[j] * hw); }
      path.closePath();
      const gf = (c, a) => { if (a <= .003) return; const gr = c.createLinearGradient(P[0][0], P[0][1], P[n - 1][0], P[n - 1][1]); gr.addColorStop(0, `rgba(${CC},${clamp(a)})`); gr.addColorStop(1, `rgba(${CC},${clamp(a * (1 - s.fade))})`); c.fillStyle = gr; c.fill(path); };
      if (s.solid) { gf(L.dry, bodyA * .92); if (s.wet > 0) gf(L.wet, bodyA * s.wet); }
      else { if (s.wet > 0) gf(L.wet, bodyA * s.wet); if (s.wet < 1) gf(L.dry, bodyA * (1 - s.wet) * .8); }
    }
    const c = L.dry; if (s.brK <= 0) return;
    const brA = s.tone * am * s.brK * (s.wet > .6 ? .12 : 1);
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = `rgb(${CC})`;
    const dsl = s.len / (n - 1);
    for (const b of s.br) {
      const e = Math.min(m, (n - 1) * b.end), kk = Math.floor(e); if (kk < 1) continue;
      c.globalAlpha = clamp(brA * b.a); c.lineWidth = b.bw; c.beginPath(); let on = false;
      const gsc = Math.max(6, s.w * 1.4) * b.gs;
      for (let i = 0; i <= kk; i++) {
        const u = i / (n - 1), sl = i * dsl;
        const ink = b.load - s.dry * (.08 + 1.15 * Math.pow(u, 1.25));
        const v = ink + (vnoise(b.ph + sl / gsc) - .5) * .9 * s.dry + (vnoise(b.ph * 1.7 + sl / (gsc * .18)) - .5) * .25 * s.dry;
        if (v > .42 * s.dry + .02) { const hw = ws[i] * (b.off + (vnoise(b.ph * 3 + sl / (gsc * 2)) - .5) * .07), x = P[i][0] + nx[i] * hw, y = P[i][1] + ny[i] * hw; on ? c.lineTo(x, y) : c.moveTo(x, y); on = true; }
        else on = false;
      }
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  function mass(c, poly, a, jit, seed, gr, col) {
    if (a <= .003) return; const CC = (col || INK).join(','); const pts = [], N = poly.length;
    for (let i = 0; i < N; i++) {
      const p = poly[i], q = poly[(i + 1) % N], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const k = jit ? Math.max(1, Math.min(24, Math.round(L / Math.max(2, jit * 2.5)))) : 1;
      const nx = -(q[1] - p[1]) / (L || 1), ny = (q[0] - p[0]) / (L || 1);
      for (let j = 0; j < k; j++) { const u = j / k, d = jit ? (vnoise(seed * 3.1 + i * 5.3 + u * k * .8) - .5) * jit * 2 : 0; pts.push([lerp(p[0], q[0], u) + nx * d, lerp(p[1], q[1], u) + ny * d]); }
    }
    c.globalAlpha = 1;
    if (gr) { const G = c.createLinearGradient(gr[0], gr[1], gr[2], gr[3]); G.addColorStop(0, `rgba(${CC},${clamp(a * gr[4])})`); G.addColorStop(1, `rgba(${CC},${clamp(a * gr[5])})`); c.fillStyle = G; }
    else c.fillStyle = `rgba(${CC},${clamp(a)})`;
    c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill();
  }
  function blot(c, x, y, r, a, rot, sq, seed, col) {
    if (a <= .003 || r <= .05) return; c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, sq); c.globalAlpha = clamp(a); c.fillStyle = `rgb(${(col || INK).join(',')})`;
    c.beginPath(); const N = 18, ph = seed * 7.13 + x * .01;
    for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2, rr = r * (.78 + .44 * vnoise(ph + i * .9) + .12 * Math.sin(t * 3 + ph)); i ? c.lineTo(Math.cos(t) * rr, Math.sin(t) * rr) : c.moveTo(Math.cos(t) * rr, Math.sin(t) * rr); }
    c.fill(); c.restore(); c.globalAlpha = 1;
  }
  function qpts(x0, y0, cx, cy, x1, y1, n = 8, p0 = 1, p1 = 1) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1, lerp(p0, p1, t)]); } return o; }
  function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  // ---------- procedural rice paper (seeded once, world-anchored) ----------
  const PAPER = (() => {
    const c = makeCanvas(W, H), x = c.getContext('2d'), id = x.createImageData(W, H), d = id.data, base = [233, 223, 200];
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
      const cl = fbm2(xx * .0028, yy * .0028) - .5, cl2 = fbm2(xx * .011 + 3, yy * .011 + 3) - .5, gr = h2(xx * .91, yy * 1.13) - .5;
      const k = 1 + cl * .07 + cl2 * .03 + gr * .035, i = (yy * W + xx) * 4;
      d[i] = base[0] * k; d[i + 1] = base[1] * k; d[i + 2] = base[2] * k; d[i + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    const R = mulberry(2024); x.lineCap = 'round';
    for (let i = 0; i < 1700; i++) {
      const px = R() * W, py = R() * H, a = R() * Math.PI * 2, len = 26 + R() * 90, cu = (R() - .5) * 30, light = R() < .62;
      x.strokeStyle = light ? 'rgba(255,251,238,.26)' : 'rgba(120,100,70,.07)'; x.lineWidth = light ? .8 + R() * .9 : .7;
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * len * .5 + cu * Math.sin(a), py + Math.sin(a) * len * .5 - cu * Math.cos(a), px + Math.cos(a) * len, py + Math.sin(a) * len); x.stroke();
    }
    for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(110,95,70,' + (.05 + R() * .07) + ')'; x.beginPath(); x.arc(R() * W, R() * H, .6 + R() * 1.4, 0, 7); x.fill(); }
    const vg = x.createRadialGradient(W / 2, H * .48, H * .32, W / 2, H * .48, H * .78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(60,45,25,.10)');
    x.globalCompositeOperation = 'multiply'; x.fillStyle = vg; x.fillRect(0, 0, W, H);
    return c;
  })();
  const TOOTH = (() => {
    const n = 256, c = makeCanvas(n, n), x = c.getContext('2d'), id = x.createImageData(n, n);
    for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) { const v = vn2(xx * .35, yy * .35) * .6 + h2(xx, yy) * .4, i = (yy * n + xx) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = 0; id.data[i + 3] = v > .62 ? Math.min(255, (v - .62) * 900) : 0; }
    x.putImageData(id, 0, 0); return ctx.createPattern(c, 'repeat');
  })();

  // ---------- layers ----------
  const wetC = makeCanvas(W, H), dryC = makeCanvas(W, H), wet = wetC.getContext('2d'), dry = dryC.getContext('2d');
  const LY = { wet, dry };

  // ---------- timeline (seconds, from the voice's word timings) ----------
  const T = { water: 0.3, far: 2.0, near: 3.2, banks: 3.9, title: 5.76, ringA: 7.6, ringFade: 11.9, ask2: 10.3, poseA: 12.1, arc: 16.9, poseB: 17.6,
    detailIn: 19.9, sink1: 21.52, float1: 22.88, sink2: 34.48, float2: 37.0, detailOut: 38.9, anger: 41.28 };
  const CURT = [28.64, 29.28, 29.88, 30.72];

  // ---------- scene description ----------
  const OPS = [], POSEA = [], POSEB = [], ACCENT_OPS = [];
  const SINK = {}, FLOAT = {}, RING = {};
  function ridge(x0, x1, step, fn) { const o = []; for (let x = x0; x <= x1; x += step) o.push([x, fn(x)]); return o; }
  function buildBackground() {
    const R = mulberry(41);
    // water: faint wash + a column of depth, parallel wave lines (blank paper is the water)
    // water wash: stacked soft blobs (no hard edges), widest in the middle of the stream
    [[1.0, .05], [.82, .05], [.64, .05], [.46, .05]].forEach(([k, al], i) => {
      const poly = Array.from({ length: 28 }, (_, j) => { const th = j / 28 * 6.2832; return [540 + Math.cos(th) * 250 * k, 1318 + Math.sin(th) * 118 * k]; });
      OPS.push({ type: 'mass', t0: T.water + i * .25, d: 1.8, poly, a: al, jit: 9, seed: 17 + i, col: SUP, wa: 1 });
    });
    for (let i = 0; i < 7; i++) { const y = 1296 + i * 18, x0 = 372 + R() * 40 + i * 6, x1 = 708 - R() * 40 - i * 6; OPS.push({ type: 'stroke', t0: T.water + .3 + i * .22, d: 1.1, s: mk(qpts(x0, y, (x0 + x1) / 2, y + (i % 2 ? 5 : -5), x1, y + R() * 3, 6), { w: 3, tone: .34 - .035 * i, dry: .6, seed: 170 + i, prof: 'tip', color: SUP }) }); }
    for (let i = 0; i < 9; i++) { const y = 1262 + i * 9, x0 = 432 + R() * 14, x1 = 668 - R() * 12; OPS.push({ type: 'stroke', t0: T.water + .1 + i * .18, d: 1.0, s: mk(qpts(x0, y, (x0 + x1) / 2, y + (i % 2 ? 4 : -4), x1, y + R() * 3, 6), { w: 2.6, tone: .42 - .025 * i, dry: .55, seed: 140 + i, prof: 'tip', color: SUP }) }); }
    for (let i = 0; i < 4; i++) { const x0 = 470 + i * 50, y = 1244 + R() * 5; OPS.push({ type: 'stroke', t0: T.water + 1.6 + i * .2, d: .8, s: mk([[x0, y, 1], [x0 + 54, y + 2, 1]], { w: 4, tone: .3, dry: .8, seed: 160 + i, prof: 'tip', color: SUP }) }); }
    // far range (qing) dissolving into mist, valley gap in the centre
    const far = ridge(-20, 1100, 60, x => 590 + 70 * Math.sin(x * .011 + 1) + 28 * vnoise(x * .03) + 150 * Math.exp(-Math.pow((x - 540) / 230, 2)));
    OPS.push({ type: 'mass', t0: T.far, d: 2.0, poly: far.concat([[1100, 930], [-20, 930]]), a: .20, jit: 5, seed: 3, col: SUP, gr: [0, 520, 0, 920, 1, 0], wa: 1 });
    const nl = [[-20, 830], [40, 708], [112, 646], [172, 694], [232, 764], [304, 806], [384, 868], [-20, 930]];
    const nr = [[1100, 780], [1042, 690], [962, 612], [900, 650], [830, 722], [760, 792], [690, 868], [1100, 930]];
    OPS.push({ type: 'mass', t0: T.near, d: 2.0, poly: nl, a: .34, jit: 4, seed: 5, col: SUP, gr: [0, 640, 0, 930, 1, 0], wa: 1 });
    OPS.push({ type: 'mass', t0: T.near + .3, d: 2.0, poly: nr, a: .34, jit: 4, seed: 7, col: SUP, gr: [0, 610, 0, 930, 1, 0], wa: 1 });
    OPS.push({ type: 'stroke', t0: T.near + 1, d: 1.3, s: mk([[-10, 828, 1], [40, 708, 1], [112, 646, 1], [172, 694, 1], [232, 764, 1]], { w: 8, tone: .5, dry: .55, seed: 21, prof: 'brush', color: SUP }) });
    OPS.push({ type: 'stroke', t0: T.near + 1.3, d: 1.3, s: mk([[1090, 778, 1], [1042, 690, 1], [962, 612, 1], [900, 650, 1], [830, 722, 1]], { w: 8, tone: .5, dry: .55, seed: 22, prof: 'brush', color: SUP }) });
    for (let i = 0; i < 7; i++) { const x = 70 + i * 26 + R() * 12, y = 720 + i * 8; OPS.push({ type: 'stroke', t0: T.near + 1.8 + i * .08, d: .6, s: mk([[x, y, 1], [x - 12 + R() * 8, y + 60 + R() * 30, 1], [x - 20 + R() * 10, y + 120 + R() * 30, 1]], { w: 5, tone: .30, dry: .8, seed: 60 + i, prof: 'tip', color: SUP }) }); }
    for (let i = 0; i < 7; i++) { const x = 900 + i * 24 + R() * 12, y = 668 + i * 10; OPS.push({ type: 'stroke', t0: T.near + 2.0 + i * .08, d: .6, s: mk([[x, y, 1], [x + 10 + R() * 8, y + 60 + R() * 30, 1], [x + 16 + R() * 10, y + 120 + R() * 30, 1]], { w: 5, tone: .30, dry: .8, seed: 80 + i, prof: 'tip', color: SUP }) }); }
    // banks: mid-tone rock masses dissolving downward, edge strokes, axe-cut texture, moss dots
    const bl = [[-20, 1196], [60, 1188], [150, 1190], [250, 1184], [330, 1194], [392, 1214], [428, 1262], [420, 1330], [-20, 1330]];
    const br = [[1100, 1236], [1020, 1238], [930, 1232], [840, 1240], [760, 1238], [708, 1250], [680, 1290], [690, 1340], [1100, 1340]];
    OPS.push({ type: 'mass', t0: T.banks, d: 1.5, poly: bl, a: .62, jit: 5, seed: 11, col: INK, gr: [0, 1180, 0, 1345, 1, 0], wa: .9, da: .25 });
    OPS.push({ type: 'mass', t0: T.banks + .3, d: 1.5, poly: br, a: .62, jit: 5, seed: 13, col: INK, gr: [0, 1230, 0, 1345, 1, 0], wa: .9, da: .25 });
    OPS.push({ type: 'stroke', t0: T.banks + .6, d: 1.2, s: mk([[-10, 1197, 1], [60, 1189, 1], [150, 1191, 1], [250, 1185, 1], [330, 1195, 1], [392, 1215, 1], [430, 1264, 1]], { w: 13, tone: .86, dry: .45, seed: 31, prof: 'even', color: INK }) });
    OPS.push({ type: 'stroke', t0: T.banks + .9, d: 1.2, s: mk([[1090, 1237, 1], [1020, 1239, 1], [930, 1233, 1], [840, 1241, 1], [760, 1239, 1], [708, 1251, 1], [682, 1292, 1]], { w: 13, tone: .86, dry: .45, seed: 32, prof: 'even', color: INK }) });
    for (let i = 0; i < 7; i++) { const x = 40 + i * 52 + R() * 20; OPS.push({ type: 'stroke', t0: T.banks + 1.2 + i * .05, d: .5, s: mk([[x + 30, 1204, 1], [x + 8, 1250 + R() * 14, 1], [x - 14, 1300 + R() * 14, 1]], { w: 9, tone: .6, dry: .72, seed: 100 + i, prof: 'tip', color: INK }) }); }
    for (let i = 0; i < 5; i++) { const x = 720 + i * 66 + R() * 20; OPS.push({ type: 'stroke', t0: T.banks + 1.4 + i * .05, d: .5, s: mk([[x + 26, 1252, 1], [x + 6, 1290 + R() * 10, 1], [x - 12, 1330 + R() * 8, 1]], { w: 9, tone: .6, dry: .72, seed: 120 + i, prof: 'tip', color: INK }) }); }
    for (let i = 0; i < 16; i++) { const onL = i < 9, x = onL ? 30 + i * 40 + R() * 16 : 730 + (i - 9) * 44 + R() * 16, y = (onL ? 1190 : 1238) + R() * 16; OPS.push({ type: 'blot', t0: T.banks + 1.6 + i * .03, d: .2, x, y, r: 3 + R() * 3.5, a: .8, rot: R() * 3, sq: .6 + R() * .3, seed: i }); }
  }
  function buildPose(arr, v, ox, oy, sc, t0, d, seedB) {
    const P = a => a.map(q => [ox + q[0] * sc, oy + q[1] * sc]);
    const S = (pts, o) => mk(pts.map(q => [ox + q[0] * sc, oy + q[1] * sc, q[2] ?? 1]), Object.assign({ solid: true, wet: .28, dry: 0, tone: .95, bristle: .3 }, o));
    const M = (poly, o) => ({ type: 'mass', poly: P(poly), a: o.a ?? .95, jit: o.jit ?? 1.6, seed: o.seed, col: o.col || INK, wa: o.wa ?? .35, da: o.da ?? 1, t0: t0 + d * (o.at ?? .35), d: d * .4 });
    const ST = (s, i, n) => ({ type: 'stroke', s, t0: t0 + d * .55 * (i / n), d: d * .45 });
    const strokes = [], masses = [];
    if (v === 'A') {
      masses.push(M([[14, -186], [58, -182], [70, -120], [96, -78], [70, -46], [-8, -58], [-34, -98], [-10, -140]], { seed: seedB + 1 }));
      masses.push(M([[38, -258], [56, -232], [112, -210], [100, -198], [-26, -192], [-34, -202], [16, -232]], { seed: seedB + 2, jit: 1.2 }));
      masses.push(M([[26, -196], [52, -196], [52, -176], [28, -176]], { seed: seedB + 3, a: .22, da: .2, wa: 1, jit: 2 }));
      strokes.push(S([[-6, -70, 1], [-40, -44, 1], [-72, -4, 1]], { w: 24, seed: seedB + 10, prof: 'even' }));
      strokes.push(S([[40, -62, 1], [84, -60, 1], [80, -2, 1]], { w: 22, seed: seedB + 11, prof: 'even' }));
      strokes.push(S([[22, -165, 1], [-30, -150, 1], [-78, -122, 1]], { w: 15, seed: seedB + 12, prof: 'even' }));
      strokes.push(S([[56, -166, 1], [96, -150, 1], [128, -172, 1]], { w: 14, seed: seedB + 13, prof: 'even' }));
      strokes.push(S([[-96, -112, 1], [10, -150, 1], [120, -206, 1]], { w: 6, seed: seedB + 14, prof: 'even', wet: .1 }));
      strokes.push(S([[-14, -100, 1], [-70, -98, 1], [-122, -80, 1]], { w: 15, seed: seedB + 15, prof: 'tip', solid: false, dry: .5, wet: .2, tone: .8, bristle: 1 }));
    } else {
      masses.push(M([[-34, -150], [16, -146], [34, -100], [70, -70], [54, -34], [-30, -46], [-56, -86], [-44, -122]], { seed: seedB + 1 }));
      masses.push(M([[-6, -230], [16, -202], [70, -174], [60, -162], [-62, -172], [-70, -182], [-30, -206]], { seed: seedB + 2, jit: 1.2 }));
      masses.push(M([[-14, -166], [10, -166], [10, -146], [-12, -146]], { seed: seedB + 3, a: .22, da: .2, wa: 1, jit: 2 }));
      strokes.push(S([[14, -56, 1], [60, -62, 1], [88, -2, 1]], { w: 24, seed: seedB + 10, prof: 'even' }));
      strokes.push(S([[-20, -50, 1], [-52, -14, 1], [-92, -4, 1]], { w: 22, seed: seedB + 11, prof: 'even' }));
      strokes.push(S([[-30, -140, 1], [-84, -160, 1], [-132, -188, 1]], { w: 15, seed: seedB + 12, prof: 'even' }));
      strokes.push(S([[6, -140, 1], [40, -96, 1], [58, -12, 1]], { w: 14, seed: seedB + 13, prof: 'even' }));
      strokes.push(S([[100, 0, 1], [96, -110, 1], [88, -232, 1]], { w: 6, seed: seedB + 14, prof: 'even', wet: .1 }));
      strokes.push(S([[40, -60, 1], [100, -102, 1], [152, -152, 1]], { w: 20, seed: seedB + 15, prof: 'tip', solid: false, dry: .5, wet: .2, tone: .8, bristle: 1 }));
      strokes.push(S([[50, -50, 1], [120, -72, 1], [172, -94, 1]], { w: 13, seed: seedB + 16, prof: 'tip', solid: false, dry: .6, wet: .15, tone: .75, bristle: 1 }));
    }
    masses.forEach(m => arr.push(m));
    strokes.forEach((s, i) => arr.push(ST(s, i, strokes.length)));
  }
  function buildAccent() {
    const path = [[392, 1000, 1], [470, 826, 1], [590, 742, 1], [704, 806, 1], [790, 960, 1]];
    ACCENT_OPS.push({ s: mk(path, { w: 64, tone: .22, dry: 0, wet: 1, seed: 201, prof: 'lens', color: ACC, solid: true, bristle: 0, fade: .35 }), am: .9 });
    ACCENT_OPS.push({ s: mk(path, { w: 54, tone: .95, dry: .74, wet: 0, seed: 202, prof: 'lens', rough: .2, nb: 46, color: INK, fade: .15 }), am: 1 });
    ACCENT_OPS.push({ s: mk([[404, 1034, 1], [500, 872, 1], [606, 804, 1], [714, 852, 1], [792, 996, 1]], { w: 20, tone: .75, dry: .88, wet: 0, seed: 203, prof: 'lens', rough: .2, nb: 20, color: INK, fade: .15 }), am: 1 });
    const R = mulberry(77);
    for (let i = 0; i < 6; i++) { const x = 440 + i * 30 + R() * 10, y = 770 - i * 10 + R() * 8; ACCENT_OPS.push({ s: mk([[x, y + 60, 1], [x + 60, y + 8, 1], [x + 128, y - 8, 1]], { w: 6 + R() * 4, tone: .55, dry: .93, wet: 0, seed: 300 + i, prof: 'flick', color: INK, nb: 6 }), am: .9, flick: i }); }
  }
  function arcPts(cx, cy, r, a0, a1, n) { const o = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1]); } return o; }
  function buildExtras() {
    // เทวดา: a pale open ring with a wash disc — no figure is drawn
    RING.A = { cx: 300, cy: 742, r: 62, s: mk(arcPts(300, 742, 62, -1.4, 4.6, 16), { w: 9, tone: .5, dry: .45, seed: 610, prof: 'lens', color: SUP, wet: .5, nb: 10 }) };
    RING.B = { cx: 770, cy: 760, r: 58, s: mk(arcPts(770, 760, 58, -1.9, 4.2, 16), { w: 9, tone: .5, dry: .45, seed: 611, prof: 'lens', color: SUP, wet: .5, nb: 10 }) };
    // "ยังจมอยู่": an ink drop slips below the surface, leaving a thinning trail
    SINK.trail = mk([[540, 1258, 1], [538, 1300, 1], [542, 1350, 1], [540, 1410, 1]], { w: 20, tone: .5, dry: 0, wet: 1, seed: 640, prof: 'cone' in PROF ? 'cone' : 'tip', color: INK, solid: true, bristle: 0, fade: .8 });
    // "ยังลอยอยู่": a small ink crescent rides the surface; dry flicks stir the water around it
    FLOAT.boat = mk([[496, 1252, 1], [540, 1268, 1], [584, 1252, 1]], { w: 15, tone: .9, dry: 0, wet: .2, seed: 650, prof: 'lens', color: INK, solid: true, bristle: .4 });
    FLOAT.flicks = [];
    const R = mulberry(88);
    [[-1, 0], [1, 0], [-1, 1], [1, 1], [0, 2]].forEach(([sd, k], i) => { const x = 540 + sd * (60 + k * 14), y = 1244 - k * 10; FLOAT.flicks.push(mk([[x - sd * 6, y + 24, 1], [x + sd * 22, y - 2, 1], [x + sd * 60, y - 14 + R() * 6, 1]], { w: 7, tone: .6, dry: .9, wet: 0, seed: 660 + i, prof: 'flick', color: INK, nb: 6 })); });
  }
  const CUR = [], STR = [];
  function buildExtras2() {
    [0, 1, 2, 3].forEach(i => CUR.push(mk(qpts(376 + i * 10, 1292 + i * 15, 540, 1270 + i * 15 + (i % 2 ? 10 : -10), 704 - i * 10, 1294 + i * 15, 8), { w: 13 - i * 1.5, tone: .5, dry: .62, seed: 900 + i, prof: 'lens', color: INK, nb: 12 })));
    CUR.push(mk(qpts(350, 1336, 540, 1304, 730, 1340, 10), { w: 5, tone: .4, dry: .7, seed: 910, prof: 'tip', color: SUP, nb: 6 }));
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + .3, r0 = 64, r1 = 120 + (i % 3) * 22; STR.push(mk([[540 + Math.cos(a) * r0, 610 + Math.sin(a) * r0 * .9, 1], [540 + Math.cos(a + .15) * (r0 + r1) / 2, 610 + Math.sin(a + .15) * (r0 + r1) / 2 * .9, 1], [540 + Math.cos(a + .25) * r1, 610 + Math.sin(a + .25) * r1 * .9, 1]], { w: 9, tone: .6, dry: .85, seed: 930 + i, prof: 'flick', color: INK, nb: 6 })); }
  }
  function buildAll() {
    buildExtras2();
    buildBackground();
    buildPose(POSEA, 'A', 255, 1190, 1.15, T.poseA, 2.2, 400);
    buildPose(POSEB, 'B', 830, 1236, 1.25, T.poseB, 1.4, 500);
    buildAccent(); buildExtras();
  }

  // ---------- helpers drawn per frame ----------
  function runOp(op, t, mult = 1) {
    const p = ease(prog(t, op.t0, op.d)); if (p <= 0) return;
    if (op.type === 'mass') { const wa = (op.wa ?? 1) * op.a * p * mult, da = (op.da ?? 0) * op.a * p * mult; if (wa > 0) mass(wet, op.poly, wa, op.jit, op.seed, op.gr, op.col); if (da > 0) mass(dry, op.poly, da, op.jit, op.seed, op.gr, op.col); }
    else if (op.type === 'stroke') draw(LY, op.s, p, (op.am ?? 1) * mult);
    else if (op.type === 'blot') blot(dry, op.x, op.y, op.r * p, op.a * mult, op.rot, op.sq, op.seed);
  }
  function ripple(cx, cy, rx0, ry0, phase, n, am, seed) {
    for (let k = 0; k < n; k++) {
      const ph = (((phase + k / n) % 1) + 1) % 1, a = am * Math.pow(1 - ph, 1.3) * Math.sin(Math.PI * clamp(ph * 1.4)); if (a < .02) continue;
      const rx = rx0 * (.25 + ph), ry = ry0 * (.25 + ph), pts = [];
      for (let j = 0; j < 9; j++) { const th = Math.PI * (.08 + j / 8 * .84); pts.push([cx - Math.cos(th) * rx, cy + Math.sin(th) * ry, 1]); }
      draw(LY, mk(pts, { w: 3, tone: .5, dry: .55, seed: seed + k, prof: 'tip', color: SUP }), 1, a);
    }
  }
  function ring(R, t, t0, tFade, tEnd) {
    const p = ease(prog(t, t0, 1.4)); if (p <= 0) return;
    const hold = 1 - sm(seg(t, tFade, tEnd)); if (hold <= 0) return;
    const pulse = 1 + .25 * (bump(t, T.ask2, T.ask2 + 1.6) * (R === RING.A ? 1 : 0)) + .12 * Math.sin(t * 1.6);
    mass(wet, Array.from({ length: 20 }, (_, i) => [R.cx + Math.cos(i / 20 * 6.2832) * R.r * .92, R.cy + Math.sin(i / 20 * 6.2832) * R.r * .92]), .09 * p * hold, 3, 77, null, SUP);
    draw(LY, R.s, p, hold * pulse);
  }
  function bump(t, a, b) { return sm(seg(t, a, a + (b - a) * .3)) * (1 - sm(seg(t, b - (b - a) * .3, b))); }

  function sinkScene(t, ts, te) {
    if (t < ts - .1 || t > te + 1) return;
    const ps = prog(t, ts, 1.5), vis = 1 - sm(seg(t, te - .6, te + .4)); if (vis <= 0) return;
    draw(LY, SINK.trail, ease(ps), .8 * vis);
    const y = 1258 + 150 * ease(ps), r = lerp(17, 11, ps), a = lerp(.85, .25, ps) * vis * ease(prog(t, ts - .1, .3));
    blot(wet, 540, y, r, a, .3, 1.15, 3); blot(dry, 540, y, r * .8, a * .5, .3, 1.15, 5);
    ripple(540, 1258, 70, 12, (t - ts) * .5, 3, .7 * vis * ease(prog(t, ts, .5)), 720);
  }
  function floatScene(t, tf, te) {
    if (t < tf - .1 || t > te + 1.2) return;
    const pf = ease(prog(t, tf, .9)), vis = 1 - sm(seg(t, te - .4, te + .8)), bob = 3 * Math.sin((t - tf) * 2.3); if (vis <= 0) return;
    dry.save(); wet.save(); dry.translate(0, bob); wet.translate(0, bob); draw(LY, FLOAT.boat, pf, vis); dry.restore(); wet.restore();
    FLOAT.flicks.forEach((s, i) => draw(LY, s, ease(prog(t, tf + .3 + i * .15, .7)), .75 * vis));
    ripple(540, 1262 + bob, 80, 13, (t - tf) * .55, 3, .8 * vis * pf, 740);
  }
  function angerScene(t) {
    const ta = T.anger; if (t < ta - .1 || t > 46.6) return;
    const p = ease(prog(t, ta, 1.2)), out = 1 - sm(seg(t, 44.8, 46.4)), r = 74 * p * (1 + .05 * Math.sin(t * 3));
    blot(wet, 540, 610, r, .55 * out, .2, .9, 11); blot(dry, 540, 610, r * .7, .5 * out, .2, .9, 13);
    const q = ease(prog(t, 43.36, .9)); if (q > 0) STR.forEach((s, i) => draw(LY, s, clamp(q * 1.3 - i * .03), .8 * out));
  }

  // ---------- camera ----------
  const detAmt = (t) => sm(seg(t, T.detailIn, T.detailIn + 1.8)) * (1 - sm(seg(t, T.detailOut, T.detailOut + 2.0)));
  function camera(t) {
    const zb = 1 + .045 * seg(t, 0, DUR);
    const open = 1 - sm(seg(t, 0.5, 6.0));                         // opening: macro on the stream, pull back to the landscape
    const det = detAmt(t);
    const dz = Math.max(open, det);
    const z = lerp(zb, 1.85 + .12 * seg(t, T.detailIn, T.detailOut), dz), cx = 540 + 26 * Math.sin(t * .4) * dz, cy = lerp(1000, 1262, dz), A = lerp(1000, 900, dz);
    return { z, tx: W / 2 - cx * z, ty: A - cy * z };
  }

  // ---------- subtitles ----------
  const SUBS = [
    [0.05, 3.15, 'หยุดนิ่งก็จม ดิ้นรนก็ลอย'], [3.15, 5.65, 'แล้วข้ามห้วงน้ำใหญ่ได้อย่างไร'],
    [5.70, 7.55, 'โอฆตรณสูตร'], [7.55, 11.95, 'เทวดาทูลถามพระผู้มีพระภาคว่า\nข้ามโอฆะได้อย่างไร'],
    [12.0, 14.8, 'พระองค์ตรัสตอบ\nถอดความได้ว่า'], [14.8, 18.5, 'ไม่พักอยู่ ไม่เพียรอยู่\nจึงข้ามได้'],
    [18.7, 21.4, 'เหตุผลในสูตร\nถอดความได้ว่า'], [21.4, 24.5, 'พักอยู่ก็จม\nเพียรอยู่ก็ลอย'],
    [24.5, 28.55, 'ตามอรรถกถา\nโอฆะคือกระแสกิเลสสี่อย่าง'], [28.55, 31.75, 'กาม · ภพ\nความเห็นผิด · อวิชชา'],
    [31.8, 36.05, 'ตามอรรถกถา\nติดสุขในกาม คือพักอยู่แล้วจม'], [36.05, 39.05, 'ทรมานตน\nคือเพียรอยู่แล้วลอย'],
    [39.1, 41.2, 'ตัวอย่างประกอบ\nไม่ใช่ตัวบท'], [41.2, 45.45, 'โกรธแล้วจมกับมัน ก็ทุกข์\nเกลียดความโกรธ ก็ทุกข์'],
    [45.5, 49.3, 'ข้อคิด ทั้งการติดอยู่\nและการดิ้นรนด้วยความอยาก'], [49.3, 51.05, 'ยังไม่ใช่การข้าม'],
    [51.1, 55.6, 'ที่มา พระไตรปิฎกฉบับหลวง\nเล่ม ๑๕ ข้อ ๑–๓'], [55.6, 59.3, 'และอรรถกถาสารัตถปกาสินี\n(ฉบับสยามรัฐ)']
  ];
  const TAGS = [[12.0, 24.5, 'ถอดความจากพระสูตร'], [24.5, 39.05, 'อรรถกถา สารัตถปกาสินี'], [39.1, 45.45, 'ตัวอย่างประกอบ · ไม่ใช่ตัวบท'], [45.5, 51.05, 'ข้อคิดประกอบ']];
  function drawText(t) {
    const fade = 1 - sm(seg(t, 59.0, 59.9));
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#252E32';
    // title (top safe area), appears when the name is spoken
    const a1 = sm(seg(t, T.title, T.title + .9)) * fade * (1 - detAmt(t));
    if (a1 > 0) { ctx.globalAlpha = a1; ctx.font = '600 80px ' + FT; ctx.fillText('โอฆตรณสูตร', W / 2, 262); ctx.globalAlpha = a1 * .85; ctx.font = '500 34px ' + FT; ctx.fillText('สังยุตตนิกาย สคาถวรรค · เทวตาสังยุต', W / 2, 338); }
    // subtitles: low, screen space, 1x
    for (const [a, b, s] of SUBS) {
      if (t < a - .12 || t > b + .12) continue;
      const al = Math.min(seg(t, a - .12, a + .05), 1 - seg(t, b - .05, b + .12)) * fade; if (al <= 0) continue;
      const lines = s.split('\n'), base = lines.length > 1 ? 1452 : 1482;
      lines.forEach((ln, j) => { let fs = j === 0 ? 52 : 44; ctx.font = '500 ' + fs + 'px ' + FT; const w = ctx.measureText(ln).width; if (w > 820) { fs = Math.floor(fs * 820 / w); ctx.font = '500 ' + fs + 'px ' + FT; } ctx.globalAlpha = al * (j === 0 ? 1 : .88); ctx.fillText(ln, W / 2, base + j * 62); });
    }
    for (const [a, b, s] of TAGS) { if (t < a - .3 || t > b + .3) continue; const al = Math.min(seg(t, a - .3, a + .1), 1 - seg(t, b - .1, b + .3)) * fade; ctx.globalAlpha = al * .7; ctx.font = '400 30px ' + FT; ctx.fillText(s, W / 2, 1398); }
    ctx.restore();
  }

  // ---------- render(t) ----------
  function render(t) {
    const cam = camera(t), z = cam.z, tx = cam.tx, ty = cam.ty;
    for (const c of [wet, dry]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.setTransform(z, 0, 0, z, tx, ty); }
    // 1) landscape
    for (const op of OPS) runOp(op, t);
    // slow mist drift (world-anchored, continuous so no frame is ever static)
    const mp = ease(prog(t, T.near, 3)); if (mp > 0) { const dx = Math.sin(t * .35) * 18; mass(wet, [[-60 + dx, 868], [300 + dx, 850], [620 + dx, 884], [980 + dx, 852], [1160 + dx, 880], [1160 + dx, 940], [-60 + dx, 940]], .07 * mp, 6, 31, [0, 850, 0, 940, 1, 0], SUP); }
    // water: continuous faint streaks
    const wp = ease(prog(t, T.water + 1, 2)); if (wp > 0) for (let i = 0; i < 3; i++) { const y = 1272 + i * 22, x0 = 452 + Math.sin(t * .5 + i * 2) * 14; draw(LY, mk([[x0, y, 1], [x0 + 70, y + 1, 1], [x0 + 150, y, 1]], { w: 3, tone: .35, dry: .7, seed: 800 + i, prof: 'tip', color: SUP }), 1, wp * .8); }
    // 2) เทวดา rings (no figure)
    ring(RING.A, t, T.ringA, T.ringFade, T.ringFade + 1.0);
    // 3) traveler pose A (held first pose, lighter)
    const dd = detAmt(t);
    for (const op of POSEA) runOp(op, t, .62 * (1 - .65 * dd));
    // 4) hybrid accent: dry brush arc, amount 0..1
    const amount = ACCENT ? ease(prog(t, T.arc, 1.9)) : 0;
    if (amount > 0) for (const op of ACCENT_OPS) { if (op.flick !== undefined) draw(LY, op.s, clamp((amount - .35 - op.flick * .05) / .5), op.am * (1 - .75 * dd)); else draw(LY, op.s, amount, op.am * (1 - .75 * dd)); }
    // 5) pose B (landing, dominant) + ripples where it lands
    for (const op of POSEB) runOp(op, t, 1 - .65 * dd);
    if (t > T.poseB + .9) ripple(706, 1268, 90, 16, (t - T.poseB - .9) * .42, 3, ease(prog(t, T.poseB + .9, 1.2)) * .8, 700);
    // 6) ink metaphors on the water: sink / float (literal to the text), the four currents, and the anger example
    sinkScene(t, T.sink1, T.sink1 + 1.3); floatScene(t, T.float1, T.float1 + 1.6);
    sinkScene(t, T.sink2, T.sink2 + 1.7); floatScene(t, T.float2, T.detailOut - .2);
    { const flow = ease(prog(t, 26.2, 1.4)) * (1 - sm(seg(t, 32.4, 33.4))); if (flow > 0) draw(LY, CUR[4], flow, .8);
      CURT.forEach((tc, i) => { const p = ease(prog(t, tc, 1.0)) * (1 - sm(seg(t, 32.4, 33.4))); if (p > 0) draw(LY, CUR[i], p, .9); }); }
    angerScene(t);
    // 7) composite on paper (world-anchored): wet bleed + edge pooling, dry with paper-tooth bite
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.fillStyle = '#E9DFC8'; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(z, 0, 0, z, tx, ty); ctx.drawImage(PAPER, 0, 0); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.filter = 'blur(5px)'; ctx.drawImage(wetC, 0, 0);
    ctx.filter = 'blur(1.4px)'; ctx.globalAlpha = .45; ctx.drawImage(wetC, 0, 0);
    ctx.filter = 'none'; ctx.globalAlpha = 1;
    TOOTH.setTransform(new DOMMatrix([z, 0, 0, z, tx, ty]));
    dry.setTransform(1, 0, 0, 1, 0, 0); dry.globalCompositeOperation = 'destination-out'; dry.globalAlpha = .5; dry.fillStyle = TOOTH; dry.fillRect(0, 0, W, H);
    dry.globalCompositeOperation = 'source-over'; dry.globalAlpha = 1;
    ctx.drawImage(dryC, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    drawText(t);
  }

  // ---------- audio: narration + procedural score (guqin-like plucks, soft xiao, brush rasp, room air) ----------
  function b64ToBuf(b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
  async function buildAudio() {
    const SR = 44100, oc = new OfflineAudioContext(2, Math.ceil(DUR * SR), SR);
    const voice = await oc.decodeAudioData(b64ToBuf(VOICE_B64));
    const master = oc.createGain(); master.gain.value = 1;
    const lim = oc.createDynamicsCompressor(); lim.threshold.value = -2.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .08;
    master.connect(lim); lim.connect(oc.destination);
    // voice: gentle levelling + make-up gain (source is about -25 LUFS)
    const vs = oc.createBufferSource(); vs.buffer = voice;
    const vc = oc.createDynamicsCompressor(); vc.threshold.value = -26; vc.knee.value = 10; vc.ratio.value = 3; vc.attack.value = .01; vc.release.value = .2;
    const vg = oc.createGain(); vg.gain.value = 2.6; vs.connect(vc); vc.connect(vg); vg.connect(master); vs.start(0);
    const mus = oc.createGain(); mus.gain.value = 1; mus.connect(master);
    const mf = (m) => 440 * Math.pow(2, (m - 69) / 12), rnd = mulberry(9);
    // soft drone (D + A), slow swell, very low
    for (const [m, g0] of [[38, .008], [45, .005]]) { const os = oc.createOscillator(); os.type = 'sine'; os.frequency.value = mf(m); const g = oc.createGain(); g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(g0, 4); g.gain.setValueAtTime(g0, DUR - 5); g.gain.linearRampToValueAtTime(0, DUR); os.connect(g); g.connect(mus); os.start(0); os.stop(DUR); }
    // room air: quiet low-passed noise
    { const nb = oc.createBuffer(1, Math.floor(DUR * SR), SR), d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .985 + (rnd() * 2 - 1) * .1; d[i] = b; } const ns = oc.createBufferSource(); ns.buffer = nb; const g = oc.createGain(); g.gain.value = .05; ns.connect(g); g.connect(mus); ns.start(0); }
    const pluck = (tt, m, amp, decay = 2.6) => { const f = mf(m); for (const [mul, a] of [[1, 1], [2.0, .28], [3.01, .1], [4.2, .04]]) { const os = oc.createOscillator(); os.type = 'sine'; os.frequency.value = f * mul; const g = oc.createGain(); g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(amp * a, tt + .008); g.gain.exponentialRampToValueAtTime(.0001, tt + decay / Math.sqrt(mul)); os.connect(g); g.connect(mus); os.start(tt); os.stop(tt + decay + .1); } };
    const flute = (tt, m, amp, dur) => { const os = oc.createOscillator(); os.type = 'sine'; os.frequency.value = mf(m); const lf = oc.createOscillator(); lf.frequency.value = 4.6; const lg = oc.createGain(); lg.gain.value = 3; lf.connect(lg); lg.connect(os.detune); const g = oc.createGain(); g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(amp, tt + dur * .35); g.gain.linearRampToValueAtTime(0, tt + dur); os.connect(g); g.connect(mus); os.start(tt); lf.start(tt); os.stop(tt + dur + .1); lf.stop(tt + dur + .1); };
    const noiseBand = (tt, dur, f0, f1, amp) => { const len = Math.ceil(dur * SR), nb = oc.createBuffer(1, len, SR), d = nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = rnd() * 2 - 1; const ns = oc.createBufferSource(); ns.buffer = nb; const bp = oc.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(f0, tt); bp.frequency.linearRampToValueAtTime(f1, tt + dur); const g = oc.createGain(); g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(amp, tt + dur * .5); g.gain.linearRampToValueAtTime(0, tt + dur); ns.connect(bp); bp.connect(g); g.connect(mus); ns.start(tt); };
    // D pentatonic: D E F# A B
    flute(0.6, 74, .010, 3.2);
    pluck(T.title + .1, 62, .035, 4);
    pluck(T.ringA + .1, 74, .03, 4); flute(T.ringA, 78, .007, 3.4);
    pluck(T.poseA + 1.5, 69, .02, 3);
    [62, 66, 69, 74].forEach((m, j) => pluck(T.arc + j * .45, m, .03, 2.8)); noiseBand(T.arc, 1.9, 1500, 2600, .02);
    pluck(T.poseB + .7, 50, .06, 4.5);
    pluck(T.sink1, 57, .05, 3.5); noiseBand(T.sink1, .5, 900, 400, .012);
    pluck(T.float1, 81, .03, 3); noiseBand(T.float1 + .2, 1.2, 2200, 1500, .012);
    [64, 69, 71, 74].forEach((m, j) => pluck(CURT[j], m, .022, 2.4));
    pluck(T.sink2, 57, .05, 3.5); noiseBand(T.sink2, .5, 900, 400, .012);
    pluck(T.float2, 81, .03, 3); noiseBand(T.float2 + .2, 1.2, 2200, 1500, .012);
    pluck(T.anger, 45, .05, 4);
    flute(T.detailOut + 3, 71, .008, 4);
    pluck(51.2, 62, .03, 5); pluck(51.6, 69, .02, 5); flute(54, 74, .006, 4);
    return await oc.startRendering();
  }

  // ---------- preview / transport ----------
  let audioBuf = null, actx = null, src = null, muted = false, playing = false, tStart = 0, tBase = 0, cur = 0;
  const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function show(t) { cur = t; render(t); $('seek').value = t; $('clock').textContent = fmt(t) + ' / ' + fmt(DUR); }
  function stopAudio() { if (src) { try { src.stop(); } catch (e) { } src = null; } }
  function startAudio(at) { stopAudio(); if (!audioBuf || muted) return; actx = actx || new AudioContext(); src = actx.createBufferSource(); src.buffer = audioBuf; src.connect(actx.destination); src.start(0, at); }
  function tick() { if (!playing) return; const t = tBase + (performance.now() - tStart) / 1000; if (t >= DUR) { playing = false; $('play').textContent = '▶ เล่น'; stopAudio(); show(DUR - 0.01); return; } show(t); requestAnimationFrame(tick); }
  function play() { if (window.__busy) return; playing = true; tBase = cur >= DUR - 0.05 ? 0 : cur; tStart = performance.now(); $('play').textContent = '⏸ หยุด'; if (actx && actx.state === 'suspended') actx.resume(); startAudio(tBase); requestAnimationFrame(tick); }
  function pause() { playing = false; $('play').textContent = '▶ เล่น'; stopAudio(); }
  $('play').onclick = () => (playing ? pause() : play());
  $('seek').oninput = (e) => { const t = parseFloat(e.target.value); const was = playing; if (was) pause(); show(t); if (was) play(); };
  $('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? '🔇' : '🔊'; if (playing) { muted ? stopAudio() : startAudio(cur); } };
  $('acc').onchange = (e) => { ACCENT = e.target.checked; show(cur); };
  document.addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') { e.preventDefault(); playing ? pause() : play(); } });

  // ---------- MP4 export (WebCodecs, GPU) ----------
  async function renderMP4(maxSec) {
    if (window.__busy) return; window.__busy = true; pause();
    try {
      if (!('VideoEncoder' in window)) throw new Error('เบราว์เซอร์นี้ไม่มี WebCodecs (ใช้ Chrome)');
      if (!audioBuf) { log('กำลังสร้างเสียง…'); audioBuf = await buildAudio(); }
      const dur = maxSec || DUR, total = Math.round(dur * FPS);
      const cands = [
        { codec: 'avc1.64002A', mux: 'avc', hw: 'prefer-hardware', q: true, tag: 'q19' },
        { codec: 'avc1.64002A', mux: 'avc', hw: 'prefer-hardware', q: false, tag: 'br18' },
        { codec: 'avc1.64002A', mux: 'avc', hw: 'prefer-software', q: false, tag: 'br18' },
        { codec: 'vp09.00.40.08', mux: 'vp9', hw: 'no-preference', q: false, tag: 'vp9' }
      ];
      let cfg = null;
      for (const c of cands) {
        const conf = { codec: c.codec, width: W, height: H, framerate: FPS, hardwareAcceleration: c.hw, latencyMode: 'quality' };
        if (c.q) conf.bitrateMode = 'quantizer'; else conf.bitrate = 18e6;
        if (c.codec.startsWith('avc')) conf.avc = { format: 'avc' };
        try { const r = await VideoEncoder.isConfigSupported(conf); if (r.supported) { cfg = { c, conf: r.config || conf }; break; } } catch (e) { }
      }
      if (!cfg) throw new Error('ไม่พบ encoder ที่รองรับ');
      const hasAudio = 'AudioEncoder' in window && (await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 44100, numberOfChannels: 2, bitrate: 192000 })).supported;
      const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: cfg.c.mux, width: W, height: H, frameRate: FPS }, audio: hasAudio ? { codec: 'aac', numberOfChannels: 2, sampleRate: 44100 } : undefined, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
      let outCount = 0, err = null;
      const venc = new VideoEncoder({ output: (chunk, meta) => { outCount++; muxer.addVideoChunk(chunk, meta); }, error: (e) => { err = e; } });
      venc.configure(cfg.conf);
      let aenc = null;
      if (hasAudio) {
        aenc = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: (e) => { err = e; } });
        aenc.configure({ codec: 'mp4a.40.2', sampleRate: 44100, numberOfChannels: 2, bitrate: 192000 });
        const L = audioBuf.getChannelData(0), R = audioBuf.getChannelData(1), step = 4096, n = Math.min(L.length, Math.floor(dur * 44100));
        for (let o2 = 0; o2 < n; o2 += step) { const m = Math.min(step, n - o2), d = new Float32Array(m * 2); d.set(L.subarray(o2, o2 + m), 0); d.set(R.subarray(o2, o2 + m), m); const ad = new AudioData({ format: 'f32-planar', sampleRate: 44100, numberOfFrames: m, numberOfChannels: 2, timestamp: Math.round(o2 / 44100 * 1e6), data: d }); aenc.encode(ad); ad.close(); }
      }
      const t0 = performance.now();
      for (let f = 0; f < total; f++) {
        if (err) throw err;
        render(f / FPS);
        const frame = new VideoFrame(out, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
        venc.encode(frame, cfg.c.q ? { keyFrame: f % 120 === 0, avc: { quantizer: 19 } } : { keyFrame: f % 120 === 0 });
        frame.close();
        while (venc.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 1));
        if (f % 30 === 0) { log('เรนเดอร์ ' + f + '/' + total + ' (' + Math.round(f / total * 100) + '%)'); await new Promise((r) => setTimeout(r, 0)); }
      }
      await venc.flush(); if (aenc) await aenc.flush();
      if (err) throw err;
      muxer.finalize();
      const blob = new Blob([muxer.target.buffer], { type: 'video/mp4' });
      const ok = outCount === total, name = 'โอฆตรณสูตร_v2_916_' + cfg.c.tag + (maxSec ? '_test' : '') + '.mp4';
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      log((ok ? 'ตรวจเฟรม ✓ ครบ ' : 'ตรวจเฟรม ✗ เข้า ' + total + ' ออก ') + outCount + '/' + total + ' · ' + name + ' · ' + (blob.size / 1048576).toFixed(1) + ' MB · ' + ((performance.now() - t0) / 1000).toFixed(0) + ' วิ' + (hasAudio ? ' · มีเสียง' : ' · ไม่มีเสียง'));
      window.__result = { ok, frames: total, out: outCount, size: blob.size, codec: cfg.c.tag, audio: hasAudio };
    } catch (e) { log('เรนเดอร์ไม่สำเร็จ: ' + e.message); window.__result = { error: e.message }; }
    window.__busy = false;
  }
  $('render').onclick = () => renderMP4();
  $('test').onclick = () => renderMP4(5);

  window.__api = { render, show, renderMP4, buildAudio, DUR, FPS, setAccent: (v) => { ACCENT = v; } };
  (async function () {
    log('โหลดฟอนต์…');
    try { await Promise.all([document.fonts.load('600 80px PromptE', 'โอฆตรณสูตร'), document.fonts.load('500 52px PromptE', 'กขค ๑๕'), document.fonts.load('400 30px PromptE', 'ถอดความ')]); } catch (e) { }
    buildAll(); show(0);
    log('สร้างเสียง…');
    try { audioBuf = await buildAudio(); log('พร้อม · ' + DUR + ' วิ'); } catch (e) { log('สร้างเสียงไม่ได้ (' + e.message + ')'); }
    window.__ready = true;
  })();
})();
