// Thai Manga Line (draft) — style frame A/B · 1080x1920 · 100% Canvas 2D + Web Audio
// A = one-line (one continuous chalk line, crosses panels) · B = ipad-sketch (pencil + offset colour blocks, per panel)
// Exports window.FILM = { DUR, init, frame, scheduleAudio, setVariant }
(function () {
  const W = 1080, H = 1920, DUR = 24.0, S = 1.5; // S = page buffer scale for clean push-ins
  const PAL = {
    ground: '#15120f', groundL: '#211c17', chalk: '#ece4d2', chalkD: '#9d937f',
    gold: '#d9aa4c', goldL: '#f2d184', ver: '#b4432c', ivory: '#ead9b8',
    skin: '#e9d2b0', pink: '#d98f8a', jade: '#5c8f7b', indigo: '#33476f', rust: '#a4502f', ochre: '#c59342',
  };
  let VAR = 'A', TONE = 'thai';

  // ---------- utils ----------
  function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  function vnoise(seed) { const r = rng(seed), T = []; for (let i = 0; i < 512; i++) T.push(r() * 2 - 1); return x => { const i = Math.floor(x), f = x - i, a = T[i & 511], b = T[(i + 1) & 511], u = f * f * (3 - 2 * f); return a + (b - a) * u; }; }
  function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

  // Catmull-Rom sampled at ~step px
  function cr(pts, step = 3, closed = false) {
    const n = pts.length, out = [];
    if (n < 2) return pts.slice();
    const P = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      const m = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let j = 0; j < m; j++) {
        const t = j / m, t2 = t * t, t3 = t2 * t;
        const f = k => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
        out.push([f(0), f(1)]);
      }
    }
    out.push(closed ? P(0).slice() : P(n - 1).slice());
    return out;
  }
  function plen(p) { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
  function bezier(a, c1, c2, b, step = 3) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c1[0] - a[0], c1[1] - a[1]) + Math.hypot(b[0] - c2[0], b[1] - c2[1]);
    const m = Math.max(4, Math.ceil(L / step)), out = [];
    for (let i = 1; i <= m; i++) { const t = i / m, u = 1 - t; out.push([u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0], u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1]]); }
    return out;
  }
  function tang(p, atEnd) { const n = p.length; let a, b; if (atEnd) { a = p[Math.max(0, n - 6)]; b = p[n - 1]; } else { a = p[0]; b = p[Math.min(n - 1, 5)]; } const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; }

  // ---------- Thai ornament generators (original, procedural) ----------
  // spiral inward (ก้านขด curl)
  function spiral(cx, cy, r, a0, turns, cw = 1, rEnd = 0.12) {
    const out = [], N = Math.ceil(turns * 40);
    for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + cw * t * turns * Math.PI * 2, rr = r * lerp(1, rEnd, Math.pow(t, 0.85)); out.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    return out;
  }
  // kanok flame leaf loop (กนก): base at (x,y), length L, direction ang, bend b (+/-), returns closed outline points
  function kanok(x, y, L, ang, b = 0.6, wid = 0.16) {
    // slender flame leaf: S-curved spine, tip hooks back into a tight curl, outline goes out one side and back the other
    const N = 60, sg = Math.sign(b || 1), sp = [], an = [];
    let px = x, py = y;
    for (let i = 0; i <= N; i++) {
      const s = i / N;
      const a = ang - 0.35 * b * Math.sin(Math.PI * s) + b * 1.3 * s * s + (s > 0.78 ? sg * 3.4 * Math.pow((s - 0.78) / 0.22, 2) : 0);
      an.push(a); if (i) { const st = L / N * (s > 0.78 ? lerp(1, 0.45, (s - 0.78) / 0.22) : 1); px += Math.cos(a) * st; py += Math.sin(a) * st; } sp.push([px, py]);
    }
    const left = [], right = [];
    for (let i = 0; i <= N; i++) {
      const s = i / N, a = an[i], nx = -Math.sin(a), ny = Math.cos(a);
      const w = L * wid * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.7)), 0.8) * Math.pow(1 - s, 0.35);
      left.push([sp[i][0] + nx * w * sg, sp[i][1] + ny * w * sg]); right.push([sp[i][0] - nx * w * 0.55 * sg, sp[i][1] - ny * w * 0.55 * sg]);
    }
    const out = left.concat(right.reverse()); out.spine = sp; return out;
  }
  // ลายเมฆ cloud: three bumps then a curl inside the last
  function cloud(cx, cy, s, flip = 1) {
    const out = [];
    const bumps = [[-1.25 * s, 0.25 * s, 0.62 * s], [0, 0, 0.9 * s], [1.2 * s, 0.32 * s, 0.6 * s]];
    if (flip < 0) bumps.reverse();
    for (let k = 0; k < bumps.length; k++) {
      const [bx, by, r] = bumps[k];
      const a0 = flip > 0 ? Math.PI * 0.95 : Math.PI * 0.05 + Math.PI, steps = 22;
      for (let i = 0; i <= steps; i++) { const a = flip > 0 ? lerp(Math.PI * 0.95, Math.PI * 2.05, i / steps) : lerp(Math.PI * 2.05, Math.PI * 0.95, i / steps); out.push([cx + flip * bx + Math.cos(a) * r, cy + by + Math.sin(a) * r]); }
    }
    const lb = bumps[bumps.length - 1];
    const c = spiral(cx + flip * lb[0] - flip * lb[2] * 0.12, cy + lb[1] + lb[2] * 0.05, lb[2] * 0.85, flip > 0 ? 0.1 : Math.PI - 0.1, 1.25, flip > 0 ? 1 : -1, 0.15);
    return out.concat(c);
  }
  function ellipseLoop(cx, cy, rx, ry, a0 = 0, rot = 0, notch = 0) {
    const out = [], N = 64;
    for (let i = 0; i <= N; i++) {
      const a = a0 + i / N * Math.PI * 2; let rr = 1;
      if (notch) { const d = Math.abs(Math.atan2(Math.sin(a - notch), Math.cos(a - notch))); if (d < 0.18) rr = lerp(0.15, 1, d / 0.18); }
      const x = Math.cos(a) * rx * rr, y = Math.sin(a) * ry * rr;
      out.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
    }
    return out;
  }

  // ---------- page layout: manga panels + สินเทา gutters ----------
  const PANELS = [
    { id: 1, poly: [[40, 58], [1040, 58], [1040, 546], [40, 574]] },
    { id: 2, poly: [[40, 618], [684, 604], [672, 1342], [40, 1352]] },
    { id: 3, poly: [[724, 602], [1040, 596], [1040, 1336], [712, 1341]] },
    { id: 4, poly: [[40, 1396], [1040, 1382], [1040, 1712], [40, 1712]] },
  ];
  function bbox(poly, pad = 0) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0 - pad, y0 - pad, x1 + pad, y1 + pad]; }
  function polyPath(c, poly) { c.beginPath(); poly.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }
  // stepped zigzag (สินเทา) along an edge, teeth pointing outward (dir normal)
  function sinthao(a, b, amp, period, out) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, nx = uy * out, ny = -ux * out;
    const n = Math.max(2, Math.round(L / period)), per = L / n, pts = [];
    for (let i = 0; i < n; i++) {
      const s0 = i * per; // valley -> step -> peak -> step -> valley
      const prof = [[0, 0], [0.32, 0.42], [0.38, 0.36], [0.5, 1], [0.62, 0.36], [0.68, 0.42], [1, 0]];
      for (const [f, h] of prof) { if (i > 0 && f === 0) continue; const s = s0 + f * per; pts.push([a[0] + ux * s + nx * h * amp, a[1] + uy * s + ny * h * amp]); }
    }
    return pts;
  }

  // ---------- the drawing (shared by A and B) ----------
  // kinnari designed in a 0..480 x 0..700 box, facing right, mapped into panel 2
  const KX = 150, KY = 628;
  const K = pts => pts.map(([x, y]) => [x + KX, y + KY]);
  function buildStrokes() {
    const S_ = [];
    const add = (pts, o = {}) => { S_.push(Object.assign({ pts, panel: 1, tag: '', b: true, a: true }, o)); };
    const rev = p => p.slice().reverse();
    // ---- panel 1: full moon + ลายเมฆ clouds (drawn right -> left so the line ends near panel 2) ----
    add(ellipseLoop(800, 290, 118, 118, -0.25), { panel: 1, tag: 'moon' });
    add(cloud(820, 412, 50, -1), { panel: 1 });
    add(cloud(500, 200, 44, -1), { panel: 1 });
    add(cloud(250, 340, 62, -1), { panel: 1 });
    // ---- panel 2: kinnari ----
    add(cr([[150, 560], [96, 700], [120, 900], [230, 1060], [355, 1134]]), { panel: 2, b: false }); // A: flourish down the left side, across the gutter
    add(K(KN.plume1), { panel: 2, tag: 'plume' });
    add(K(KN.plume2), { panel: 2, tag: 'plume' });
    add(K(KN.plume3), { panel: 2, tag: 'plume' });
    add(cr(K([[206, 528], [228, 552], [260, 572], [296, 580]])), { panel: 2 }); // underbelly
    add(cr(K([[296, 580], [293, 614], [291, 648], [291, 672], [304, 684], [318, 700], [300, 694], [288, 686], [272, 699], [268, 687], [284, 674], [281, 644], [284, 604], [300, 586], [332, 578]])), { panel: 2 }); // leg 2
    add(cr(K([[332, 578], [340, 612], [338, 646], [337, 672], [351, 681], [373, 696], [354, 694], [339, 686], [323, 699], [313, 688], [328, 676], [327, 646], [325, 610], [342, 570]])), { panel: 2 }); // leg 1
    add(cr(K([[342, 570], [368, 546], [384, 510], [386, 468], [368, 432], [338, 410]])), { panel: 2 }); // breast
    add(cr(K([[338, 410], [318, 416], [298, 410], [270, 432], [240, 462], [214, 490], [205, 506], [214, 490], [240, 462], [270, 432], [298, 410], [292, 392], [286, 360], [290, 330], [292, 320]])), { panel: 2, tag: 'sash' }); // belt + bird back (retraced) + back
    add(K(KN.wing1), { panel: 2, tag: 'wing' });
    add(K(KN.wing2), { panel: 2, tag: 'wing' });
    add(cr(K(KN.backArm)), { panel: 2, tag: 'arm2' });
    add(cr(K([[296, 346], [292, 322], [300, 304], [298, 286], [284, 266], [272, 244], [272, 222]])), { panel: 2 }); // neck back + back of head
    add(K(KN.flap), { panel: 2, tag: 'gold' }); // กรรเจียก
    add(K(KN.crown), { panel: 2, tag: 'gold' }); // ชฎา
    add(cr(K([[338, 192], [300, 200], [262, 195], [300, 200], [338, 192]])), { panel: 2, tag: 'gold' }); // crown band (retraced)
    add(cr(K([[340, 194], [344, 204], [349, 214], [347, 220], [340, 222], [333, 220], [326, 224], [334, 227], [343, 224], [352, 226], [359, 236], [351, 241], [355, 247], [349, 251], [353, 255], [348, 265], [336, 276], [324, 288], [322, 300], [326, 312]])), { panel: 2 }); // face profile + eye
    add(cr(K([[326, 312], [342, 326], [350, 346], [346, 372], [340, 398], [338, 410], [340, 398], [346, 372], [350, 346]])), { panel: 2 }); // chest (retraced)
    add(cr(K(KN.frontArm)), { panel: 2, tag: 'arm' });
    // ---- panel 3: lotus bud close-up (the line arrives from the kinnari's fingertips) ----
    add(cr([[838, 800], [852, 756], [880, 712], [908, 756], [922, 800], [915, 846], [880, 882], [846, 846], [838, 800], [858, 812], [880, 882], [872, 822], [880, 760], [872, 822], [880, 882]]), { panel: 3, tag: 'bud' });
    add(cr([[880, 882], [884, 962], [878, 1062], [886, 1160], [881, 1262], [880, 1330]]), { panel: 3, tag: 'stem' });
    // ---- panel 4: pond ----
    add(cr([[880, 1420], [884, 1470], [872, 1500], [828, 1520], [760, 1528]]), { panel: 4, b: false });
    add(cr([[760, 1528], [748, 1488], [760, 1446], [772, 1488], [760, 1528], [724, 1508], [704, 1478], [736, 1484], [756, 1508], [796, 1508], [816, 1478], [784, 1484], [764, 1508]]), { panel: 4, tag: 'flower' });
    add(ellipseLoop(910, 1618, 92, 24, Math.PI * 1.1, 0.05, -Math.PI / 2), { panel: 4, tag: 'leaf2' });
    add(ellipseLoop(560, 1560, 128, 34, Math.PI * 0.1, -0.04, -Math.PI / 2 + 0.3), { panel: 4, tag: 'leaf' });
    add(cr([[380, 1640], [300, 1650], [230, 1640], [210, 1626], [240, 1614], [310, 1612], [360, 1622], [330, 1630], [270, 1628]]), { panel: 4, tag: 'ripple' });
    add(spiral(160, 1600, 34, Math.PI * 0.2, 1.4, -1, 0.1), { panel: 4, tag: 'ripple' });
    return S_;
  }
  // kinnari parts (design space 0..480 x 0..700, facing right)
  const KN = (() => {
    const crown = [];
    const hw = y => 38 * Math.pow((y - 40) / 152, 0.85) + [160, 126, 92].reduce((s, yk) => s + 6 * Math.exp(-Math.pow((y - yk) / 6, 2)) * ((y - 40) / 152 + 0.3), 0);
    for (let y = 192; y >= 45; y -= 3) crown.push([300 - hw(y), y]);
    crown.push([300, 40]);
    for (let y = 45; y <= 192; y += 3) crown.push([300 + hw(y), y]);
    const P = { plume1: [205, 506, 280, -2.2, 0.8, 0.15], plume2: [206, 514, 230, -2.75, 0.7, 0.15], plume3: [207, 526, 175, 2.95, -0.7, 0.16], wing1: [286, 352, 170, -2.45, 0.65, 0.2], wing2: [286, 366, 130, -2.85, 0.6, 0.2], flap: [274, 222, 66, Math.PI - 0.2, 0.9, 0.2] };
    const plume1 = kanok(...P.plume1), plume2 = kanok(...P.plume2), plume3 = kanok(...P.plume3), wing1 = kanok(...P.wing1), wing2 = kanok(...P.wing2), flap = kanok(...P.flap);
    const frontArm = [[350, 346], [366, 330], [384, 312], [398, 290], [408, 262], [416, 236], [424, 220], [434, 212], [446, 204], [458, 194], [464, 184], [458, 180], [448, 188], [440, 196], [438, 188], [432, 196], [424, 204], [414, 218], [404, 240], [394, 266], [380, 290], [364, 308], [346, 320], [364, 308], [380, 290], [394, 266], [404, 240], [414, 218], [424, 204], [438, 188], [448, 182], [460, 178]];
    const backArm = [[292, 320], [270, 334], [246, 352], [226, 374], [212, 394], [202, 398], [194, 388], [190, 372], [186, 362], [196, 364], [204, 380], [212, 382], [222, 402], [240, 382], [262, 362], [284, 350], [296, 346]];
    return { P, crown, plume1, plume2, plume3, wing1, wing2, flap, frontArm, backArm };
  })();
  // B-only detail: manuscript-style ornament (double contours, veins, scales, petal rows, jewellery, water curls)
  function inPoly(x, y, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
  function clipPaths(paths, poly) { const out = []; for (const p of paths) { let cur = []; for (const q of p) { if (inPoly(q[0], q[1], poly)) cur.push(q); else { if (cur.length > 2) out.push(cur); cur = []; } } if (cur.length > 2) out.push(cur); } return out; }
  function arc(cx, cy, r, a0, a1, n = 14) { const o = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; }
  function kanokDetail(P) { // inner contour + vein + two side curls
    const [x, y, L, ang, bb, wid] = P, inner = kanok(x, y, L, ang, bb, wid * 0.5), sp = inner.spine, n = sp.length;
    const vein = sp.slice(Math.floor(n * 0.08), Math.floor(n * 0.62));
    const paths = [inner, vein];
    for (const f of [0.3, 0.5]) { const q = sp[Math.floor(n * f)], q2 = sp[Math.floor(n * f) + 2]; const a = Math.atan2(q2[1] - q[1], q2[0] - q[0]) + Math.PI / 2 * Math.sign(bb); paths.push(spiral(q[0] + Math.cos(a) * L * 0.05, q[1] + Math.sin(a) * L * 0.05, L * 0.035, a + Math.PI, 0.9, Math.sign(bb), 0.25)); }
    return paths;
  }
  function buildDetailsB() {
    const d = [];
    const grp = (paths, panel, kind) => d.push({ paths: paths.filter(p => p.length > 1), panel, kind });
    // panel 1: double contour clouds + moon ring
    grp([cloud(250, 352, 40, -1), cloud(820, 420, 32, -1), cloud(500, 208, 28, -1), ellipseLoop(800, 290, 104, 104, 0.4)], 1);
    // kinnari: crown petal rows (กลีบบัว), center line, band pattern
    const crownPoly = K(KN.crown), rows = [];
    for (let y = 184, r = 0; y > 58; y -= 11, r++) { const hwid = (300 - KN.crown.find(q => q[1] <= y)[0]) * 0.86, pw = 11, n = Math.max(1, Math.floor(hwid * 2 / pw)), x0 = 300 - n * pw / 2 + (r % 2) * pw / 2 - (r % 2 ? pw / 2 : 0); for (let k = 0; k < n; k++) { const xa = x0 + k * pw; rows.push(cr([[xa, y], [xa + pw * 0.2, y - 6], [xa + pw / 2, y - 9], [xa + pw * 0.8, y - 6], [xa + pw, y]], 1.5)); } }
    grp(clipPaths(rows.map(K), crownPoly), 2);
    const band = []; for (let x = 266; x < 334; x += 10) band.push(cr(K([[x, 194], [x + 5, 188], [x + 10, 194], [x + 5, 200], [x, 194]]), 1.5));
    grp(band, 2);
    // kanok double contours (ear flap, wings, plumes)
    grp(kanokDetail(KN.P.flap).map(K), 2);
    grp([].concat(kanokDetail(KN.P.wing1), kanokDetail(KN.P.wing2)).map(K), 2);
    grp([].concat(kanokDetail(KN.P.plume1), kanokDetail(KN.P.plume2), kanokDetail(KN.P.plume3)).map(K), 2);
    // face (dark ink over skin, like mural line work): hairline + pointed sideburn, eye, pupil, brow, ear, earring; lips in vermilion
    grp([cr(K([[290, 200], [304, 202], [314, 208], [320, 216], [318, 230], [313, 240], [308, 228], [300, 220], [292, 222]]), 1.2),
      cr(K([[321, 223], [327, 219], [336, 217.5], [345, 220], [349, 223], [341, 226], [331, 226.5], [321, 223]]), 1.0),
      ellipseLoop(KX + 337, KY + 222, 2.8, 3.2), cr(K([[318, 213], [330, 207.5], [342, 208], [349, 212]]), 1.2),
      cr(K([[299, 232], [307, 240], [307, 252], [300, 260]]), 1.5), cr(K([[302, 262], [297, 274], [302, 286], [307, 274], [302, 262]]), 1.2),
      cr(K([[338, 262], [344, 264], [346, 268]]), 1.2)], 2, 'dark');
    grp([cr(K([[345, 250], [350, 249], [355, 251]]), 1), cr(K([[346, 253], [350, 254.5], [353, 253]]), 1)], 2, 'red');
    // jewellery: กรองศอ pendants, armlets, bracelets, belt diamonds
    const neck = []; for (let k = 0; k <= 6; k++) { const t = k / 6, x = lerp(292, 340, t), y = lerp(306, 318, t) + Math.sin(t * Math.PI) * 12; neck.push(cr([[x - 4, y], [x, y + 9], [x + 4, y]], 1.2)); }
    neck.push(cr(K([[290, 304], [300, 316], [316, 322], [340, 316]])), cr(K([[290, 312], [304, 328], [320, 333], [342, 324]])));
    grp(neck.map((p, i) => i < 7 ? K(p) : p).concat([cr(K([[398, 290], [384, 280]])), cr(K([[402, 296], [388, 284]])), cr(K([[424, 220], [413, 213]])), cr(K([[218, 386], [228, 396]])), cr(K([[262, 342], [270, 352]]))]), 2);
    grp([310, 324].map(x => cr(K([[x, 412], [x + 5, 406], [x + 10, 412], [x + 5, 418], [x, 412]]), 1.5)), 2);
    // bird body: fish-scale feathers (ลายเกล็ด) with tiny inner curls
    const body = K([[298, 410], [338, 410], [368, 432], [386, 468], [384, 510], [368, 546], [342, 570], [300, 580], [260, 572], [228, 552], [206, 528], [205, 506], [214, 490], [240, 462], [270, 432]]);
    const sc = []; for (let y = 428, r = 0; y < 580; y += 17, r++) for (let x = 190 + (r % 2) * 11; x < 400; x += 22) { if (!inPoly(KX + x + 11, KY + y + 6, body)) continue; sc.push(K(arc(x + 11, y, 11, 0.1, Math.PI - 0.1))); sc.push(K(spiral(x + 11, y + 5, 3.6, -Math.PI / 2, 0.8, 1, 0.3))); }
    grp(clipPaths(sc, body), 2);
    // legs: scale ticks
    const lt = []; for (let y = 600; y < 668; y += 9) { lt.push(cr(K([[328, y], [336, y + 3]]))); lt.push(cr(K([[284, y], [292, y + 3]]))); }
    grp(lt, 2);
    // panel 3: bud petal veins
    grp([cr([[866, 872], [850, 812], [862, 758]]), cr([[894, 872], [910, 812], [898, 758]]), cr([[880, 876], [872, 812], [880, 736]]), cr([[856, 856], [846, 818]]), cr([[904, 856], [914, 818]])], 3);
    const sl = []; for (let y = 990; y < 1300; y += 70) sl.push(cr([[878, y], [870, y + 10]]), cr([[884, y + 30], [892, y + 40]]));
    grp(sl, 3);
    // panel 4: leaf veins, flower petals, Thai water curls (ลายน้ำ)
    const veins = []; for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + 0.3 + (k + 0.5) / 9 * Math.PI * 2; veins.push([[560, 1560], [560 + Math.cos(a) * 118, 1560 + Math.sin(a) * 30]]); }
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k + 0.5) / 7 * Math.PI * 2; veins.push([[910, 1618], [910 + Math.cos(a) * 84, 1618 + Math.sin(a) * 21]]); }
    grp(veins, 4);
    grp([cr([[760, 1520], [754, 1488], [760, 1458]]), cr([[740, 1510], [722, 1488]]), cr([[780, 1510], [798, 1488]])], 4);
    const waves = []; for (const [y, off] of [[1668, 0], [1696, 35]]) for (let x = 70 + off; x < 1000; x += 70) { const w = cr([[x, y], [x + 14, y - 6], [x + 30, y - 12], [x + 44, y - 8]], 2); waves.push(w.concat(spiral(x + 40, y - 3, 6, -Math.PI / 2, 1.1, 1, 0.2))); }
    grp(waves, 4);
    return d;
  }
  function buildConsB() {
    const c = [];
    const add = (pts, panel) => c.push({ pts, panel });
    add(ellipseLoop(800, 290, 124, 124, 0), 1);
    add([[110, 370], [600, 300]], 1);
    add(ellipseLoop(KX + 312, KY + 236, 44, 48, 0), 2);
    add([[KX + 300, KY + 30], [KX + 300, KY + 700]], 2);
    add(ellipseLoop(KX + 298, KY + 495, 94, 86, 0), 2);
    add([[KX + 205, KY + 506], [KX + 60, KY + 300]], 2);
    add(ellipseLoop(880, 800, 48, 86, 0), 3);
    add([[60, 1520], [1020, 1510]], 4);
    add(ellipseLoop(560, 1560, 132, 38, 0), 4);
    return c;
  }
  // colour blocks for B (polygons in page space)
  function buildBlocksB() {
    const b = [];
    const add = (poly, col, panel, o = {}) => b.push(Object.assign({ poly, col, panel, stop: 1 }, o));
    add(ellipseLoop(800, 290, 116, 116), '#e6d39a', 1);
    add(cloud(250, 340, 62, 1).concat([[330, 372], [170, 372]]), PAL.ivory, 1, { stop: 0.7 });
    add(K(KN.plume1), PAL.jade, 2); add(K(KN.plume2), PAL.jade, 2); add(K(KN.plume3), PAL.ver, 2);
    add(K(KN.wing1), PAL.rust, 2); add(K(KN.wing2), PAL.ver, 2);
    add(K([[298, 410], [338, 410], [368, 432], [386, 468], [384, 510], [368, 546], [342, 570], [300, 580], [260, 572], [228, 552], [206, 528], [205, 506], [214, 490], [240, 462], [270, 432]]), PAL.ochre, 2, { rim: PAL.ver });
    add(K([[300, 200], [340, 194], [349, 214], [359, 236], [351, 241], [353, 255], [348, 265], [324, 288], [322, 300], [342, 326], [350, 346], [340, 398], [338, 410], [298, 410], [286, 360], [292, 322], [300, 304], [284, 266], [272, 244], [274, 206]]), PAL.skin, 2);
    add(K(KN.frontArm.slice(0, 23)), PAL.skin, 2);
    add(K(KN.backArm), PAL.skin, 2);
    add(K(KN.crown), PAL.gold, 2, { rim: PAL.ver });
    add(K(KN.flap), PAL.gold, 2, { rim: PAL.ver });
    add(K([[298, 404], [338, 404], [340, 418], [320, 422], [298, 418]]), PAL.ver, 2);
    add([[880, 882], [846, 846], [838, 800], [852, 756], [880, 712], [908, 756], [922, 800], [915, 846]], PAL.pink, 3);
    add(ellipseLoop(560, 1560, 128, 34, 0, -0.04, -Math.PI / 2 + 0.3), PAL.jade, 4);
    add(ellipseLoop(910, 1618, 92, 24, 0, 0.05, -Math.PI / 2), PAL.jade, 4, { stop: 0.6 });
    add([[760, 1528], [724, 1508], [704, 1478], [748, 1488], [760, 1446], [772, 1488], [816, 1478], [796, 1508]], PAL.pink, 4);
    add([[44, 1600], [1036, 1590], [1036, 1708], [44, 1708]], PAL.indigo, 4, { stop: 0.55, a: 0.55 });
    return b;
  }

  // ---------- A: one continuous path ----------
  let PATH = null; // {pts:[[x,y]], t:[], w:[], gold:[]}
  const A_T0 = 1.1, A_T1 = 16.6;
  function buildPathA(strokes) {
    const pts = [], gold = [];
    let prev = null;
    // entry stroke: the pen is already moving when the film opens (mid-line at speed)
    const first = strokes[0].pts;
    const entry = bezier([1070, 120], [1000, 140], [first[0][0] + 60, first[0][1] - 40], first[0]);
    for (const p of entry) { pts.push(p); gold.push(0); }
    prev = first;
    strokes.forEach((s, si) => {
      if (!s.a) return;
      if (si > 0) {
        const a = pts[pts.length - 1], b = s.pts[0], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (d > 2) {
          const ta = tang(pts.slice(-8), true), tb = tang(s.pts, false), L = Math.min(160, d * 0.42);
          for (const p of bezier(a, [a[0] + ta[0] * L, a[1] + ta[1] * L], [b[0] - tb[0] * L, b[1] - tb[1] * L], b)) { pts.push(p); gold.push(0); }
        }
      }
      for (const p of s.pts) { pts.push(p); gold.push(s.tag === 'gold' ? 1 : 0); }
    });
    // time per point: length x (1 + K*turn), smoothed
    const n = pts.length, wgt = new Float64Array(n);
    for (let i = 1; i < n; i++) {
      const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      let turn = 0;
      if (i > 1 && i < n - 1) { const a1 = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]), a2 = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]); turn = Math.abs(Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1))); }
      wgt[i] = seg * (1 + 4 * turn) * (gold[i] ? 1.6 : 1);
    }
    const sm = new Float64Array(n);
    for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let k = -6; k <= 6; k++) { const j = i + k; if (j > 0 && j < n) { s += wgt[j]; c++; } } sm[i] = i ? s / c : 0; }
    let tot = 0; for (let i = 1; i < n; i++) tot += sm[i];
    const t = new Float64Array(n); let acc = 0;
    for (let i = 1; i < n; i++) { acc += sm[i]; t[i] = A_T0 + (A_T1 - A_T0) * acc / tot; }
    t[0] = A_T0;
    const w = new Float64Array(n), nz = vnoise(7);
    for (let i = 1; i < n; i++) {
      const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), v = seg / Math.max(1e-4, t[i] - t[i - 1]);
      w[i] = 4.6 * (0.66 + 0.8 * Math.exp(-v / 300)) * (1 + 0.08 * nz(i * 0.05));
    }
    w[0] = w[1];
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < n - 1; i++) w[i] = (w[i - 1] + w[i] * 2 + w[i + 1]) / 4;
    return { pts, t, w, gold, n };
  }
  function idxAt(t) { // binary search last index with time <= t
    const T = PATH.t; if (t < T[0]) return -1; let lo = 0, hi = PATH.n - 1; if (t >= T[hi]) return hi;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= t) lo = m; else hi = m; } return lo;
  }
  function nibAt(t) { const i = idxAt(t); if (i < 0) return PATH.pts[0]; if (i >= PATH.n - 1) return PATH.pts[PATH.n - 1]; const T = PATH.t, f = (t - T[i]) / Math.max(1e-6, T[i + 1] - T[i]); const a = PATH.pts[i], b = PATH.pts[i + 1]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; }
  function speedAt(t) { const a = nibAt(t - 0.02), b = nibAt(t + 0.02); return Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.04; }

  // ---------- B: action timeline ----------
  let ACTS = null; const B_T0 = 1.1, B_T1 = 21.0;
  function buildActsB(strokes, details, cons, blocks) {
    const acts = [];
    for (const p of [1, 2, 3, 4]) {
      cons.filter(c => c.panel === p).forEach(c => acts.push({ k: 'cons', pts: c.pts, panel: p, dur: clamp(plen(c.pts) / 1500, 0.12, 0.5) }));
      strokes.filter(s => s.panel === p && s.b).forEach(s => acts.push({ k: 'line', pts: s.pts, panel: p, dur: clamp(plen(s.pts) / 560, 0.18, 1.5) }));
      details.filter(s => s.panel === p).forEach(s => { const L = s.paths.reduce((a, q) => a + plen(q), 0); acts.push({ k: 'multi', paths: s.paths, kind: s.kind, panel: p, dur: clamp(L / 900, 0.12, 1.2) }); });
      blocks.filter(b => b.panel === p).forEach(b => { const bb = bbox(b.poly); acts.push({ k: 'block', blk: b, panel: p, dur: clamp(Math.sqrt((bb[2] - bb[0]) * (bb[3] - bb[1])) / 420, 0.22, 0.75) * b.stop }); });
    }
    const lift = 0.1; let tot = 0; acts.forEach(a => tot += a.dur + lift);
    const k = (B_T1 - B_T0) / tot; let t = B_T0;
    acts.forEach(a => { a.t0 = t; a.t1 = t + a.dur * k; t = a.t1 + lift * k; });
    // panel windows for camera
    const win = {}; acts.forEach(a => { win[a.panel] = win[a.panel] || [1e9, -1e9]; win[a.panel][0] = Math.min(win[a.panel][0], a.t0); win[a.panel][1] = Math.max(win[a.panel][1], a.t1); });
    return { acts, win };
  }

  // ---------- textures & static layers ----------
  let ctx, paper, panelTone = [], panelFrame = [], strip, chalkPat, goldPat, pencilPat, inkPat, lineL, consL, colDone, colTmp, blkCache = new Map();
  let STROKES, DETAILS, CONS, BLOCKS;
  function patCanvas(col, holes, seed) {
    const c = mk(256, 256), g = c.getContext('2d'), r = rng(seed);
    g.fillStyle = col; g.fillRect(0, 0, 256, 256);
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 256 * 256 * holes / 6; i++) { g.globalAlpha = 0.35 + r() * 0.65; g.fillRect(r() * 256, r() * 256, 1 + r() * 1.6, 1 + r() * 1.6); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    return c;
  }
  function buildPaper() {
    paper = mk(W * S, H * S); const g = paper.getContext('2d'), r = rng(11);
    g.fillStyle = PAL.ground; g.fillRect(0, 0, paper.width, paper.height);
    // large mottling
    for (let i = 0; i < 260; i++) { const x = r() * paper.width, y = r() * paper.height, rr = 80 + r() * 320; const gr = g.createRadialGradient(x, y, 0, x, y, rr); const a = (r() * 0.05).toFixed(3); gr.addColorStop(0, r() < 0.5 ? `rgba(60,48,36,${a})` : `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    // khoi fibres
    g.lineCap = 'round';
    for (let i = 0; i < 2600; i++) { const x = r() * paper.width, y = r() * paper.height, L = 6 + r() * 40, a = (r() - 0.5) * 0.9; g.strokeStyle = `rgba(${r() < 0.6 ? '120,104,84' : '0,0,0'},${(0.05 + r() * 0.12).toFixed(3)})`; g.lineWidth = 0.6 + r() * 0.9; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + (r() - 0.5) * 6, y + Math.sin(a) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
    // chalk dust ghosts (old erased lines) — faint
    for (let i = 0; i < 40; i++) { const x = r() * paper.width, y = r() * paper.height; g.strokeStyle = `rgba(236,228,210,${(0.012 + r() * 0.02).toFixed(3)})`; g.lineWidth = 6 + r() * 14; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + r() * 300 - 150, y + r() * 200 - 100, x + r() * 300 - 150, y + r() * 200 - 100, x + r() * 400 - 200, y + r() * 300 - 150); g.stroke(); }
    // samut thai fold crease (accordion page fold)
    const fy = 984 * S;
    const gr = g.createLinearGradient(0, fy - 26, 0, fy + 26); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.35)'); gr.addColorStop(0.5, 'rgba(110,96,78,0.22)'); gr.addColorStop(0.56, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, fy - 26, paper.width, 52);
    // speckle
    for (let i = 0; i < 9000; i++) { g.fillStyle = r() < 0.7 ? `rgba(200,188,164,${(r() * 0.08).toFixed(3)})` : `rgba(0,0,0,${(r() * 0.25).toFixed(3)})`; g.fillRect(r() * paper.width, r() * paper.height, 1 + r() * 1.5, 1 + r() * 1.5); }
  }
  // chalk screentone dots at 45°: coverage fn(x,y) in page coords
  function toneDots(g, poly, cov, cell = 9) {
    const [x0, y0, x1, y1] = bbox(poly, 4);
    g.save(); polyPath(g, poly); g.clip();
    const c = Math.cos(Math.PI / 4), s = Math.sin(Math.PI / 4), R = Math.hypot(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    g.fillStyle = PAL.chalk;
    for (let u = -R / 2; u < R / 2; u += cell) for (let v = -R / 2; v < R / 2; v += cell) {
      const x = cx + u * c - v * s, y = cy + u * s + v * c; if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const k = clamp(cov(x, y), 0, 0.62); if (k < 0.015) continue;
      g.globalAlpha = 0.78; g.beginPath(); g.arc(x, y, Math.sqrt(k) * cell * 0.56, 0, Math.PI * 2); g.fill();
    }
    g.restore(); g.globalAlpha = 1;
  }
  // ดอกดวง: small 4-petal flowers sprinkled on the ground (mural practice), density from the same coverage map
  function toneFlowers(g, poly, cov, seed) {
    const [x0, y0, x1, y1] = bbox(poly, 4), r = rng(seed + 7), cell = 30;
    g.save(); polyPath(g, poly); g.clip();
    for (let y = y0; y < y1; y += cell) for (let x = x0 + ((y / cell) % 2) * cell / 2; x < x1; x += cell) {
      const px = x + (r() - 0.5) * 12, py = y + (r() - 0.5) * 12, k = cov(px, py), roll = r();
      if (roll > k * 3.4) continue;
      const gold = r() < 0.35, rot = r() * Math.PI, sz = 3 + k * 7;
      g.fillStyle = gold ? PAL.gold : PAL.chalk; g.globalAlpha = gold ? 0.75 : 0.6;
      g.save(); g.translate(px, py); g.rotate(rot);
      if (r() < 0.75) { for (let q = 0; q < 4; q++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -sz * 0.62, sz * 0.32, sz * 0.6, 0, 0, Math.PI * 2); g.fill(); } g.fillStyle = gold ? PAL.ver : PAL.gold; g.beginPath(); g.arc(0, 0, sz * 0.22, 0, Math.PI * 2); g.fill(); }
      else { for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(Math.cos(q * 2.1) * sz * 0.5, Math.sin(q * 2.1) * sz * 0.5, sz * 0.2, 0, Math.PI * 2); g.fill(); } }
      g.restore();
    }
    g.restore(); g.globalAlpha = 1;
  }
  function toneLines(g, poly, cov, gap = 10) {
    const [x0, y0, x1, y1] = bbox(poly, 4);
    g.save(); polyPath(g, poly); g.clip(); g.strokeStyle = PAL.chalk; g.globalAlpha = 0.7;
    for (let y = y0; y < y1; y += gap) for (let x = x0; x < x1; x += 14) { const k = clamp(cov(x, y), 0, 0.5); if (k < 0.02) continue; g.lineWidth = k * gap * 0.9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y); g.stroke(); }
    g.restore(); g.globalAlpha = 1;
  }
  function buildPanels() {
    PANELS.forEach((P, i) => {
      const [x0, y0, x1, y1] = bbox(P.poly, 40);
      P.bb = [x0, y0, x1, y1];
      const tc = mk((x1 - x0) * S, (y1 - y0) * S), g = tc.getContext('2d');
      g.scale(S, S); g.translate(-x0, -y0);
      // a slightly lifted panel ground, like a re-blackened page
      polyPath(g, P.poly); g.fillStyle = 'rgba(30,25,20,0.55)'; g.fill();
      const cov1 = (x, y) => { const d = Math.hypot(x - 800, y - 290); return (d < 128 ? 0 : 0.34 * Math.exp(-(d - 128) / 150)) + 0.05 * clamp((y - 58) / 500, 0, 1); };
      const cov2 = (x, y) => 0.10 * clamp((y - 900) / 440, 0, 1) + 0.05 * Math.exp(-Math.hypot(x - 450, y - 860) / 260);
      const cov3 = (x, y) => { const d = Math.hypot(x - 880, y - 800); return d < 110 ? 0 : 0.26 * Math.exp(-(d - 110) / 170); };
      const cov4 = (x, y) => 0.08 + 0.16 * clamp((y - 1500) / 200, 0, 1) + 0.06 * Math.sin(x * 0.03 + y * 0.12);
      if (TONE === 'full') {
        if (P.id === 1) toneDots(g, P.poly, cov1, 9); if (P.id === 2) toneDots(g, P.poly, cov2, 9);
        if (P.id === 3) toneDots(g, P.poly, cov3, 8); if (P.id === 4) toneLines(g, P.poly, cov4, 11);
      } else if (TONE === 'less') {
        g.globalAlpha = 0.55;
        if (P.id === 1) toneDots(g, P.poly, (x, y) => { const d = Math.hypot(x - 800, y - 290); return d < 128 ? 0 : 0.2 * Math.exp(-(d - 128) / 90); }, 7);
        if (P.id === 3) toneDots(g, P.poly, (x, y) => { const d = Math.hypot(x - 880, y - 800); return d < 110 ? 0 : 0.16 * Math.exp(-(d - 110) / 80); }, 7);
        g.globalAlpha = 1;
      } else if (TONE === 'thai') {
        const k = { 1: cov1, 2: cov2, 3: cov3 }[P.id];
        if (k) toneFlowers(g, P.poly, k, P.id * 31);
        if (P.id === 4) toneLines(g, P.poly, (x, y) => 0.5 * cov4(x, y), 16);
      }
      panelTone[i] = tc;
      // frame: border triple line + สินเทา on top edges + kanok corner ornaments
      const fc = mk((x1 - x0) * S, (y1 - y0) * S), f = fc.getContext('2d');
      f.scale(S, S); f.translate(-x0, -y0); f.lineJoin = 'miter'; f.lineCap = 'butt';
      const p = P.poly;
      const edges = [[p[0], p[1]], [p[1], p[2]], [p[2], p[3]], [p[3], p[0]]];
      edges.forEach(([a, b], ei) => {
        const horiz = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
        const isTop = ei === 0, isBot = ei === 2;
        if (horiz && ((isTop && P.id !== 1) || (isBot && P.id !== 4))) {
          const z = sinthao(a, b, 17, 58, 1); // teeth outward into the gutter
          const z2 = z.map(([x, y]) => [x, y + (isTop ? 4 : -4)]);
          for (const [col, lw, pts] of [[PAL.gold, 3.2, z], [PAL.ver, 2.2, z2], [PAL.chalk, 1.4, z2.map(([x, y]) => [x, y + (isTop ? 4 : -4)])]]) { f.strokeStyle = col; f.lineWidth = lw; f.beginPath(); pts.forEach(([x, y], k) => k ? f.lineTo(x, y) : f.moveTo(x, y)); f.stroke(); }
        }
        f.strokeStyle = PAL.chalk; f.lineWidth = 5.5; f.beginPath(); f.moveTo(a[0], a[1]); f.lineTo(b[0], b[1]); f.stroke();
      });
      // inner gold hairline
      f.save(); polyPath(f, p); f.clip(); f.strokeStyle = PAL.gold; f.lineWidth = 2; f.globalAlpha = 0.8;
      const inset = p.map(([x, y]) => { const c = [(x0 + x1) / 2, (y0 + y1) / 2], d = Math.hypot(c[0] - x, c[1] - y); return [x + (c[0] - x) / d * 12, y + (c[1] - y) / d * 12]; });
      polyPath(f, inset); f.stroke(); f.restore();
      // corner kanok ornaments (gold hairline)
      f.strokeStyle = PAL.gold; f.lineWidth = 1.8; f.globalAlpha = 0.9;
      const cs = [[p[0], 0.25, 0.45], [p[1], Math.PI - 0.25, -0.45], [p[2], Math.PI + 0.25, 0.45], [p[3], -0.25, -0.45]];
      cs.forEach(([q, ang, bend], k) => {
        const into = [(x0 + x1) / 2 - q[0], (y0 + y1) / 2 - q[1]], d = Math.hypot(into[0], into[1]);
        const bx = q[0] + into[0] / d * 22, by = q[1] + into[1] / d * 22, a2 = Math.atan2(into[1], into[0]);
        for (const [off, L] of [[-0.55, 34], [0.55, 34], [0, 46]]) { const loop = kanok(bx, by, L, a2 + off, off === 0 ? 0.5 : off > 0 ? 0.7 : -0.7, 0.2); f.beginPath(); loop.forEach(([x, y], j) => j ? f.lineTo(x, y) : f.moveTo(x, y)); f.stroke(); }
      });
      f.globalAlpha = 1;
      panelFrame[i] = fc;
    });
    // bottom ornament strip: ประจำยาม chain (original simplified)
    strip = mk(W * S, 40 * S); const g = strip.getContext('2d'); g.scale(S, S);
    g.strokeStyle = PAL.gold; g.lineWidth = 1.6; g.fillStyle = PAL.ver;
    g.beginPath(); g.moveTo(40, 4); g.lineTo(1040, 4); g.moveTo(40, 36); g.lineTo(1040, 36); g.stroke();
    for (let x = 70; x < 1030; x += 60) {
      g.save(); g.translate(x, 20);
      for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -7, 4.2, 7, 0, 0, Math.PI * 2); g.globalAlpha = 0.85; g.fill(); g.globalAlpha = 1; g.stroke(); }
      g.beginPath(); g.arc(0, 0, 3, 0, Math.PI * 2); g.fillStyle = PAL.gold; g.fill(); g.fillStyle = PAL.ver;
      g.restore();
      g.beginPath(); g.moveTo(x + 14, 20); g.quadraticCurveTo(x + 30, 6, x + 46, 20); g.quadraticCurveTo(x + 30, 34, x + 14, 20); g.stroke();
    }
  }

  // ---------- incremental line layers ----------
  let drawnA = -1, drawnB = -1;
  function resetLayers() {
    for (const c of [lineL, consL, colDone]) c.getContext('2d').clearRect(0, 0, c.width, c.height);
    drawnA = -1; drawnB = -1; blkDoneSet.clear();
  }
  function strokeSeg(g, a, b, w, style) { g.strokeStyle = style; g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  function updateA(t) {
    const g = lineL.getContext('2d'); g.setTransform(S, 0, 0, S, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    const i1 = Math.min(PATH.n - 1, idxAt(t));
    if (i1 < drawnA) { resetLayers(); }
    for (let i = Math.max(1, drawnA + 1); i <= i1; i++) {
      const style = PATH.gold[i] ? goldPat : chalkPat;
      // soft bleed halo then the core
      g.globalAlpha = 0.12; strokeSeg(g, PATH.pts[i - 1], PATH.pts[i], PATH.w[i] * 2.4, style);
      g.globalAlpha = 1; strokeSeg(g, PATH.pts[i - 1], PATH.pts[i], PATH.w[i], style);
      // chalk pooling at slow points
      if (PATH.t[i] - PATH.t[i - 1] > 0.012) { g.fillStyle = style; g.beginPath(); g.arc(PATH.pts[i][0], PATH.pts[i][1], PATH.w[i] * 0.72, 0, Math.PI * 2); g.fill(); }
    }
    drawnA = Math.max(drawnA, i1);
  }
  const blkDoneSet = new Set();
  // crisp tapered chalk-ink line (like a manuscript drawing): filled polygon, tapers at both ends
  function inkLine(g, pts, n, kind) {
    n = Math.min(n, pts.length); if (n < 2) return;
    if (kind === 'cons') { g.strokeStyle = 'rgba(236,228,210,0.22)'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < n; i++) i ? g.lineTo(pts[i][0], pts[i][1]) : g.moveTo(pts[i][0], pts[i][1]); g.stroke(); return; }
    // brush profile: long tapers (thin-thick-thin) + calligraphic nib angle (thick on down-strokes, thin across)
    const W0 = kind === 'detail' ? 2.1 : kind === 'dark' ? 2.2 : kind === 'red' ? 2.4 : 4.6;
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = cum[cum.length - 1] || 1, tap = Math.min(L * 0.45, kind === 'contour' ? 70 : 22), NIB = -0.78;
    const Lf = [], Rt = [], ws = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 2)], c = pts[Math.min(pts.length - 1, i + 2)];
      const th = Math.atan2(c[1] - a[1], c[0] - a[0]), e = Math.min(cum[i], L - cum[i]);
      const taper = Math.sin(Math.PI / 2 * Math.pow(clamp(e / tap, 0, 1), 0.85));
      ws.push(W0 * (0.08 + 0.92 * taper) * (0.42 + 0.58 * Math.abs(Math.sin(th - NIB))) / 2);
    }
    for (let k = 0; k < 2; k++) for (let i = 1; i < ws.length - 1; i++) ws[i] = (ws[i - 1] + 2 * ws[i] + ws[i + 1]) / 4;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)]; let dx = c[0] - a[0], dy = c[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const w = ws[i];
      Lf.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); Rt.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
    }
    if (kind === 'contour' || kind === 'detail') { g.save(); g.strokeStyle = 'rgba(21,18,15,0.55)'; g.lineWidth = 2.2; g.lineJoin = 'round'; g.beginPath(); Lf.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); for (let i = Rt.length - 1; i >= 0; i--) g.lineTo(Rt[i][0], Rt[i][1]); g.closePath(); g.stroke(); g.restore(); }
    g.fillStyle = kind === 'dark' ? '#2b1d15' : kind === 'red' ? PAL.ver : inkPat; g.beginPath(); Lf.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); for (let i = Rt.length - 1; i >= 0; i--) g.lineTo(Rt[i][0], Rt[i][1]); g.closePath(); g.fill();
  }
  function drawAct(g, a, p) { // p in 0..1 (1 = complete)
    if (a.k === 'line' || a.k === 'cons') { inkLine(g, a.pts, p >= 1 ? a.pts.length : Math.floor(p * a.pts.length), a.k === 'cons' ? 'cons' : 'contour'); return; }
    if (a.k === 'multi') { const tot = a.paths.reduce((s, q) => s + q.length, 0); let left = p >= 1 ? 1e9 : Math.floor(p * tot); for (const q of a.paths) { if (left <= 0) break; inkLine(g, q, Math.min(q.length, left), a.kind || 'detail'); left -= q.length; } }
  }
  function actPoint(a, p) { if (a.k === 'multi') { const tot = a.paths.reduce((s, q) => s + q.length, 0); let k = Math.floor(p * tot); for (const q of a.paths) { if (k < q.length) return q[k]; k -= q.length; } const l = a.paths[a.paths.length - 1]; return l[l.length - 1]; } return a.pts[Math.min(a.pts.length - 1, Math.floor(p * a.pts.length))]; }
  function blockShape(b) {
    if (blkCache.has(b)) return blkCache.get(b);
    const [x0, y0, x1, y1] = bbox(b.poly, 30), c = mk((x1 - x0) * S, (y1 - y0) * S), g = c.getContext('2d');
    g.scale(S, S); g.translate(-x0, -y0);
    const nz = vnoise(b.poly.length * 13 + 5), dense = cr(b.poly, 4, true);
    g.beginPath(); dense.forEach(([x, y], i) => { const d = nz(i * 0.21) * 1.6; const X = x + 6 + d, Y = y + 6 - d; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath();
    g.fillStyle = b.col; g.globalAlpha = b.a || 0.92; g.fill(); g.globalAlpha = 1;
    if (b.rim) { g.save(); g.strokeStyle = b.rim; g.lineWidth = 1.6; g.globalAlpha = 0.9; g.stroke(); g.restore(); }
    // chalky grain: knock out speckles
    g.globalCompositeOperation = 'destination-out'; const r = rng(3);
    for (let i = 0; i < (x1 - x0) * (y1 - y0) / 30; i++) { g.globalAlpha = r() * 0.5; g.fillRect(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 1.5, 1.5); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // colouring path (boustrophedon at 35°)
    const ang = -0.6, ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2, path = [];
    let dir = 1; for (let v = -R; v <= R; v += 16) { const a = [-R * dir, v], bb = [R * dir, v]; for (const [u, w] of [a, bb]) path.push([cx + u * ca - w * sa, cy + u * sa + w * ca]); dir = -dir; }
    const o = { c, x0, y0, x1, y1, path, L: plen(path) };
    blkCache.set(b, o); return o;
  }
  function drawBlock(dst, b, p) {
    const o = blockShape(b); if (p <= 0) return;
    if (p >= 1) { dst.drawImage(o.c, o.x0 * S, o.y0 * S); return; }
    const tmp = colTmp; tmp.width = o.c.width; tmp.height = o.c.height; const g = tmp.getContext('2d');
    g.setTransform(S, 0, 0, S, -o.x0 * S, -o.y0 * S); g.lineWidth = 30; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#000';
    let left = o.L * p; g.beginPath(); g.moveTo(o.path[0][0], o.path[0][1]);
    for (let i = 1; i < o.path.length && left > 0; i++) { const a = o.path[i - 1], bq = o.path[i], d = Math.hypot(bq[0] - a[0], bq[1] - a[1]); if (d <= left) { g.lineTo(bq[0], bq[1]); left -= d; } else { g.lineTo(a[0] + (bq[0] - a[0]) * left / d, a[1] + (bq[1] - a[1]) * left / d); left = 0; } }
    g.stroke(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.drawImage(o.c, 0, 0); g.globalCompositeOperation = 'source-over';
    dst.drawImage(tmp, o.x0 * S, o.y0 * S);
  }
  function updateB(t) {
    const acts = ACTS.acts;
    let last = -1; for (let i = 0; i < acts.length; i++) if (acts[i].t1 <= t) last = i;
    if (last < drawnB) resetLayers();
    const gl = lineL.getContext('2d'), gc = consL.getContext('2d'), gd = colDone.getContext('2d');
    for (const g of [gl, gc]) { g.setTransform(S, 0, 0, S, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round'; }
    for (let i = drawnB + 1; i <= last; i++) {
      const a = acts[i];
      if (a.k === 'line' || a.k === 'multi') drawAct(gl, a, 1);
      else if (a.k === 'cons') drawAct(gc, a, 1);
      else if (a.k === 'block') { const st = a.blk.stop; drawBlock(gd, a.blk, st); }
    }
    drawnB = Math.max(drawnB, last);
    // the act in progress (drawn to screen per frame, not cached)
    const cur = acts.find(a => a.t0 <= t && t < a.t1);
    return cur ? { a: cur, p: (t - cur.t0) / (cur.t1 - cur.t0) } : null;
  }

  // ---------- camera ----------
  function camA(t) {
    // follow the nib with lag + anticipation, zoomed in; pull back to the whole page at the end
    let fx = 0, fy = 0, c = 0;
    for (let k = -0.55; k <= 0.4; k += 0.05) { const q = nibAt(clamp(t + k, A_T0, A_T1)); fx += q[0]; fy += q[1]; c++; }
    fx /= c; fy /= c;
    const zin = ease((t - 0.4) / 1.6), zout = ease((t - A_T1 - 0.2) / 1.8);
    const z = lerp(1, 1.32, zin * (1 - zout));
    const fw = 1 - zout, cx = lerp(540, fx, fw * zin), cy = lerp(960, fy, fw * zin);
    const roll = 0.012 * Math.sin(t * 0.4) * zin * (1 - zout);
    return clampCam(cx, cy, z, roll);
  }
  function camB(t) {
    const keys = [[0, 540, 960, 1, 0]];
    const pc = { 1: [540, 330, 1.38, 0.015], 2: [380, 980, 1.42, -0.03], 3: [870, 960, 1.5, 0.022], 4: [540, 1540, 1.4, -0.012] };
    [1, 2, 3, 4].forEach(p => { const w = ACTS.win[p]; keys.push([w[0] - 0.35, ...pc[p]]); keys.push([w[1] - 0.25, ...pc[p]]); });
    keys.push([B_T1 + 0.3, 540, 960, 1, 0]);
    let a = keys[0], b = keys[0];
    for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i][0]) { a = keys[i]; b = keys[i + 1]; }
    if (t >= keys[keys.length - 1][0]) { a = b = keys[keys.length - 1]; }
    const span = Math.max(0.01, b[0] - a[0]), u = a === b ? 1 : clamp((t - a[0]) / Math.min(span, 0.85), 0, 1);
    const e = 1 - Math.pow(1 - u, 3) * (1 + 0 * u);
    // a slow drift between gestures
    const drift = Math.sin(t * 0.7) * 3;
    return clampCam(lerp(a[1], b[1], e) + drift, lerp(a[2], b[2], e), lerp(a[3], b[3], e), lerp(a[4], b[4], e));
  }
  function clampCam(cx, cy, z, r) {
    const hw = W / 2 / z, hh = H / 2 / z;
    return { cx: clamp(cx, hw, W - hw), cy: clamp(cy, hh, H - hh), z, r };
  }

  // ---------- lettering ----------
  function sfx(g, text, x, y, size, t0, t) {
    if (t < t0) return; const chars = [...new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(text)].map(s => s.segment); let xx = x;
    const r = rng(99);
    chars.forEach((ch, i) => {
      const lt = t - t0 - i * 0.06; const rot = (r() - 0.5) * 0.3, ox = (r() - 0.5) * 8; if (lt < 0) return;
      const k = lt < 0.16 ? lerp(1.8, 0.94, lt / 0.16) : lt < 0.26 ? lerp(0.94, 1, (lt - 0.16) / 0.1) : 1;
      const boil = Math.floor(t * 10) % 3; const bx = (boil - 1) * 1.2, by = ((boil * 7) % 3 - 1) * 1.2;
      g.save(); g.translate(xx + ox + bx, y + by); g.rotate(rot); g.scale(k, k);
      g.font = `700 ${size}px NST`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.lineWidth = size * 0.34; g.strokeStyle = PAL.ground; g.strokeText(ch, 0, 0);
      g.lineWidth = size * 0.2; g.strokeStyle = PAL.chalk; g.strokeText(ch, 0, 0);
      g.fillStyle = PAL.gold; g.fillText(ch, 0, 0); g.restore();
      xx += size * 0.78;
    });
  }
  function narrBox(g, t) {
    const a = ease((t - 1.6) / 0.35); if (a <= 0) return;
    const x = 78, y = 100, w = 250, h = 108;
    g.save(); g.globalAlpha = a;
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x + 9, y + 9, w, h);
    g.fillStyle = '#1d1813'; g.fillRect(x, y, w, h);
    g.strokeStyle = PAL.gold; g.lineWidth = 4; g.strokeRect(x, y, w, h); g.lineWidth = 1.4; g.strokeRect(x + 7, y + 7, w - 14, h - 14);
    g.fillStyle = PAL.chalk; g.font = '700 44px NST'; g.textBaseline = 'middle';
    const s1 = 'ป่าหิมพานต์', n1 = Math.floor(clamp((t - 1.8) / 0.6, 0, 1) * [...s1].length);
    g.fillText([...s1].slice(0, n1).join(''), x + 22, y + 42);
    g.font = '500 26px NST'; g.fillStyle = PAL.goldL; const s2 = 'สระบัวใต้แสงจันทร์', n2 = Math.floor(clamp((t - 2.4) / 0.7, 0, 1) * [...s2].length);
    g.fillText([...s2].slice(0, n2).join(''), x + 22, y + 82);
    g.restore();
  }
  const SUBS = [
    [2.6, 10.6, 'ตำนานเล่าว่า ในป่าหิมพานต์ มีสระบัวใต้แสงจันทร์'],
    [11.0, 24.5, 'กินรี ครึ่งหญิงครึ่งนก ยื่นมือหาดอกบัวตูม'],
  ];
  function subtitle(g, t) {
    const s = SUBS.find(s => t >= s[0] && t < s[1]); if (!s) return;
    const a = Math.min(ease((t - s[0]) / 0.3), ease((s[1] - t) / 0.3));
    g.save(); g.globalAlpha = a; g.font = '600 42px NST'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(s[2]).width, y = 1808;
    g.fillStyle = 'rgba(10,8,6,0.78)'; g.fillRect(540 - tw / 2 - 26, y - 34, tw + 52, 68);
    g.fillStyle = PAL.gold; g.fillRect(540 - tw / 2 - 26, y + 34, (tw + 52) * clamp((t - s[0]) / 0.4, 0, 1), 3);
    g.lineWidth = 7; g.strokeStyle = PAL.ground; g.lineJoin = 'round'; g.strokeText(s[2], 540, y);
    g.fillStyle = PAL.chalk; g.fillText(s[2], 540, y);
    g.restore();
  }
  function stylus(g, x, y, lift, ang = -0.62) {
    g.save(); g.translate(x, y - lift * 26); g.rotate(ang);
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(26 + lift * 30, 30 + lift * 30, 12, 150, ang * 0.3, 0, Math.PI * 2); g.fill();
    const L = 300;
    g.fillStyle = '#e8e6e1'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-9, -34); g.lineTo(-11, -L); g.arcTo(-11, -L - 10, 0, -L - 10, 10); g.arcTo(11, -L - 10, 11, -L, 10); g.lineTo(9, -34); g.closePath(); g.fill();
    g.fillStyle = '#b9b6ae'; g.fillRect(-11, -120, 3, 70);
    g.fillStyle = '#d6d3cc'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-9, -34); g.lineTo(9, -34); g.closePath(); g.fill();
    g.fillStyle = '#7d7a73'; g.beginPath(); g.arc(0, -2, 2.4, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  // ---------- frame ----------
  function panelReveal(i, t) { return easeOut((t - 0.15 - i * 0.2) / 0.22); }
  function frame(t) {
    const g = ctx; g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#0b0a08'; g.fillRect(0, 0, W, H);
    let cur = null;
    if (VAR === 'A') updateA(t); else cur = updateB(t);
    const cam = VAR === 'A' ? camA(t) : camB(t);
    g.save();
    g.translate(W / 2, H / 2); g.rotate(cam.r); g.scale(cam.z, cam.z); g.translate(-cam.cx, -cam.cy);
    g.drawImage(paper, 0, 0, W, H);
    // panels ink in, reading order (left->right, top->bottom); wipe from the reading side
    const order = [0, 1, 2, 3];
    order.forEach((pi, k) => {
      const p = panelReveal(k, t); if (p <= 0) return; const P = PANELS[pi], [x0, y0, x1, y1] = P.bb;
      g.save(); g.beginPath(); g.rect(x0, y0, (x1 - x0) * p, y1 - y0); g.clip();
      g.drawImage(panelTone[pi], x0, y0, x1 - x0, y1 - y0);
      if (VAR === 'A') g.drawImage(panelFrame[pi], x0, y0, x1 - x0, y1 - y0);
      g.restore();
    });
    const sp = easeOut((t - 0.95) / 0.3); if (sp > 0) { g.save(); g.beginPath(); g.rect(40, 1718, 1000 * sp, 50); g.clip(); g.drawImage(strip, 0, 1722, W, 40); g.restore(); }
    if (VAR === 'B') {
      // B: colour under pencil, everything kept inside its panel
      g.save(); g.beginPath(); PANELS.forEach(P => { P.poly.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }); g.clip();
      g.drawImage(colDone, 0, 0, W, H);
      if (cur && cur.a.k === 'block') { const tmp = mk(W * S, H * S); drawBlock(tmp.getContext('2d'), cur.a.blk, cur.p * cur.a.blk.stop); g.drawImage(tmp, 0, 0, W, H); }
      g.drawImage(consL, 0, 0, W, H);
      g.drawImage(lineL, 0, 0, W, H);
      if (cur && cur.a.k !== 'block') drawAct(g, cur.a, cur.p);
      g.restore();
      PANELS.forEach((P, pi) => { if (panelReveal(pi, t) >= 1) { const [x0, y0, x1, y1] = P.bb; g.drawImage(panelFrame[pi], x0, y0, x1 - x0, y1 - y0); } else { const p = panelReveal(pi, t), [x0, y0, x1, y1] = P.bb; if (p > 0) { g.save(); g.beginPath(); g.rect(x0, y0, (x1 - x0) * p, y1 - y0); g.clip(); g.drawImage(panelFrame[pi], x0, y0, x1 - x0, y1 - y0); g.restore(); } } });
    } else {
      // A: the one line rides over gutters and borders (breaks the frame)
      g.drawImage(lineL, 0, 0, W, H);
      if (t >= A_T0 && t < A_T1 + 0.05) { const q = nibAt(t); g.fillStyle = 'rgba(242,209,132,0.9)'; g.beginPath(); g.arc(q[0], q[1], 3.2, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(242,209,132,0.18)'; g.beginPath(); g.arc(q[0], q[1], 14, 0, Math.PI * 2); g.fill(); }
      if (t >= A_T1) { const q = PATH.pts[PATH.n - 1], k = easeOut((t - A_T1) / 0.8); g.fillStyle = chalkPat; g.beginPath(); g.ellipse(q[0], q[1] + 3 * k, 6 * k, 9 * k, 0, 0, Math.PI * 2); g.fill(); }
    }
    // page-space SFX at the pond
    const sfxT = VAR === 'A' ? (PATH ? PATH.t[PATH.n - 1] - 4.2 : 99) : (ACTS.win[4][0] + 1.0);
    sfx(g, 'จ๋อม', 800, 1446, 86, sfxT, t);
    // stylus (B)
    if (VAR === 'B') {
      if (cur && cur.a.k !== 'block') { const q = actPoint(cur.a, cur.p); stylus(g, q[0], q[1], 0); }
      else if (cur && cur.a.k === 'block') { const o = blockShape(cur.a.blk), L = o.L * cur.p * cur.a.blk.stop; let left = L, q = o.path[0]; for (let i = 1; i < o.path.length; i++) { const a = o.path[i - 1], b = o.path[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= left) { left -= d; q = b; } else { q = [a[0] + (b[0] - a[0]) * left / d, a[1] + (b[1] - a[1]) * left / d]; break; } } stylus(g, q[0] + 8, q[1] + 8, 0); }
      else { const nx = ACTS.acts.find(a => a.t0 > t); const pv = [...ACTS.acts].reverse().find(a => a.t1 <= t); if (nx && pv && nx.t0 - t < 0.6) { const end = pv.k === 'block' ? [(pv.blk.poly[0][0]), pv.blk.poly[0][1]] : actPoint(pv, 1); const st = nx.k === 'block' ? blockShape(nx.blk).path[0] : actPoint(nx, 0); const u = clamp((t - pv.t1) / Math.max(0.01, nx.t0 - pv.t1), 0, 1); stylus(g, lerp(end[0], st[0], u), lerp(end[1], st[1], u), Math.sin(u * Math.PI)); } }
    }
    g.restore();
    // screen-space: narration box + subtitle (subtitle low, below the panels)
    narrBox(g, t); subtitle(g, t);
  }

  // ---------- audio ----------
  function scheduleAudio(ac, dest) {
    const SR = ac.sampleRate, nb = ac.createBuffer(1, SR * 2, SR), d = nb.getChannelData(0), r = rng(5);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    // chalk/pencil on khoi paper, driven by the drawing
    const src = ac.createBufferSource(); src.buffer = nb; src.loop = true;
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = VAR === 'A' ? 2600 : 1900; bp.Q.value = 0.8;
    const gn = ac.createGain(); gn.gain.value = 0; src.connect(bp); bp.connect(gn); gn.connect(dest); src.start(0);
    for (let t = 0; t < DUR; t += 1 / 40) {
      let v = 0;
      if (VAR === 'A') { if (t > A_T0 && t < A_T1) v = Math.sqrt(speedAt(t)) / 40; }
      else { const a = ACTS.acts.find(a => a.t0 <= t && t < a.t1); if (a) v = a.k === 'block' ? 0.5 : a.k === 'cons' ? 0.25 : 0.6; }
      gn.gain.setValueAtTime(clamp(v, 0, 1) * 0.10, t);
      if (VAR === 'A') bp.frequency.setValueAtTime(1600 + clamp(speedAt(t), 0, 1400), t);
    }
    // ฉิ่ง (small cymbals) on panel ink-ins and the pond sound effect
    const ching = (t, vol = 0.18) => { for (const [f, dec] of [[2380, 1.6], [3410, 1.1], [5120, 0.7]]) { const o = ac.createOscillator(), e = ac.createGain(); o.type = 'sine'; o.frequency.value = f; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol / (f / 2380), t + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, t + dec); o.connect(e); e.connect(dest); o.start(t); o.stop(t + dec + 0.05); } };
    [0.15, 0.35, 0.55, 0.75].forEach(t => ching(t, 0.07));
    // plucked จะเข้-like notes, pentatonic, unhurried
    const notes = [392, 440, 523.25, 587.33, 659.25, 783.99, 659.25, 523.25], R2 = rng(21);
    for (let t = 1.2, k = 0; t < DUR - 1; t += 1.6 + R2() * 0.9, k++) {
      const f = notes[(k * 3 + Math.floor(R2() * 2)) % notes.length] / (k % 4 === 3 ? 2 : 1);
      for (const [mul, vol] of [[1, 0.06], [2, 0.022], [3, 0.01]]) { const o = ac.createOscillator(), e = ac.createGain(); o.type = 'triangle'; o.frequency.value = f * mul; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + 1.8); o.connect(e); e.connect(dest); o.start(t); o.stop(t + 1.9); }
    }
    const sfxT = VAR === 'A' ? PATH.t[PATH.n - 1] - 4.2 : ACTS.win[4][0] + 1.0;
    // water plop
    { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.setValueAtTime(620, sfxT); o.frequency.exponentialRampToValueAtTime(140, sfxT + 0.16); e.gain.setValueAtTime(0.22, sfxT); e.gain.exponentialRampToValueAtTime(0.0001, sfxT + 0.25); o.connect(e); e.connect(dest); o.start(sfxT); o.stop(sfxT + 0.3); }
    ching(sfxT + 0.05, 0.12);
    ching(DUR - 2.4, 0.14);
  }

  async function init(cv) {
    ctx = cv.getContext('2d');
    chalkPat = ctx.createPattern(patCanvas(PAL.chalk, 0.35, 1), 'repeat');
    goldPat = ctx.createPattern(patCanvas(PAL.goldL, 0.25, 2), 'repeat');
    pencilPat = ctx.createPattern(patCanvas('#efe7d6', 0.5, 3), 'repeat');
    inkPat = ctx.createPattern(patCanvas('#f3ecdc', 0.02, 4), 'repeat');
    buildPaper(); buildPanels();
    lineL = mk(W * S, H * S); consL = mk(W * S, H * S); colDone = mk(W * S, H * S); colTmp = mk(10, 10);
    STROKES = buildStrokes(); DETAILS = buildDetailsB(); CONS = buildConsB(); BLOCKS = buildBlocksB();
    PATH = buildPathA(STROKES);
    ACTS = buildActsB(STROKES, DETAILS, CONS, BLOCKS);
  }
  function setVariant(v) { VAR = v; resetLayers(); }
  function setTone(m) { TONE = m; panelTone = []; panelFrame = []; buildPanels(); resetLayers(); }
  window.FILM = { DUR, init, frame, scheduleAudio, setVariant, setTone, get variant() { return VAR; }, get tone() { return TONE; } };
})();
