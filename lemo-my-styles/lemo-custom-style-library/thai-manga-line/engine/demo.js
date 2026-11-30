// Thai Manga Line — DEMO: มุจจลินทสูตร (Ud 2.1) · 1080x1920 · 100% Canvas 2D + Web Audio
// A = one-line (one continuous chalk line, crosses panels) · B = ipad-sketch (pencil + offset colour blocks, per panel)
// Exports window.FILM = { DUR, init, frame, scheduleAudio, setVariant }
(function () {
  const W = 1080, H = 1920, DUR = 34.0, S = 1.5; // S = page buffer scale for clean push-ins
  const PAL = {
    ground: '#15120f', groundL: '#211c17', chalk: '#ece4d2', chalkD: '#9d937f',
    gold: '#d9aa4c', goldL: '#f2d184', ver: '#b4432c', ivory: '#ead9b8',
    skin: '#e9d2b0', pink: '#d98f8a', jade: '#5c8f7b', indigo: '#33476f', rust: '#a4502f', ochre: '#c59342',
  };
  let VAR = 'B', TONE = 'thai';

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
    { id: 1, poly: [[40, 58], [1040, 58], [1040, 812], [40, 830]] },
    { id: 2, poly: [[40, 874], [524, 866], [516, 1336], [40, 1344]] },
    { id: 3, poly: [[566, 865], [1040, 858], [1040, 1330], [558, 1335]] },
    { id: 4, poly: [[40, 1388], [1040, 1374], [1040, 1712], [40, 1712]] },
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
  // ---------- the drawing: มุจจลินทสูตร (Ud 2.1) ----------
  // Buddha in meditation, front view, design units (x symmetric about 0, flame tip y=0, seat y~434), mapped into panel 1
  const BS = 1.25, BX = 540, BY = 150;
  const Bm = pts => pts.map(([x, y]) => [BX + x * BS, BY + y * BS]);
  const mir = pts => pts.map(([x, y]) => [-x, y]);
  const both = (pts) => [pts, mir(pts)];
  const HEAD_C = [0, 118];
  // silhouette of the Buddha (used for its gold block and to keep every other line OUT of the figure)
  const SIL_R = [[0, 0], [11, 30], [8, 46], [20, 57], [36, 68], [42, 96], [52, 106], [54, 130], [48, 176], [22, 180], [60, 190], [88, 204], [102, 228], [108, 262], [114, 300], [114, 330], [122, 348], [168, 376], [180, 402], [162, 424], [100, 432], [0, 436]];
  const SIL = SIL_R.concat(mir(SIL_R).reverse().slice(1, -1));
  function expandPoly(poly, m) { // push each vertex away from the figure's centre line by m
    return poly.map(([x, y]) => { const cx = 0, cy = Math.min(Math.max(y, 120), 380); const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1; return [x + dx / d * m, y + dy / d * m]; });
  }
  const SIL_PAGE = Bm(SIL), KEEP_OUT = Bm(expandPoly(SIL, 14));
  function clipOut(paths, poly) { const out = []; for (const p of paths) { let cur = []; for (const q of p) { if (!inPoly(q[0], q[1], poly)) cur.push(q); else { if (cur.length > 2) out.push(cur); cur = []; } } if (cur.length > 2) out.push(cur); } return out; }

  // naga hood: seven heads fanned behind the Buddha's head
  const HOOD_R = 162, HOOD_N = 7, HOOD_SPAN = 1.12;
  const hoodAng = i => -Math.PI / 2 + (i - (HOOD_N - 1) / 2) * (2 * HOOD_SPAN / (HOOD_N - 1));
  const hp = (r, a) => [HEAD_C[0] + Math.cos(a) * r, HEAD_C[1] + Math.sin(a) * r];
  // Thai naga head in profile (local frame: snout along +x, up = -y, ~110 units long): curled snout, open jaws with a fang,
  // eye under a flicked brow, a flame crest (หงอน) of three kanok on the crown, a kanok beard (เครา) under the jaw
  function nagaHead(ox, oy, a, sc, f) {
    f = f || (Math.cos(a) < 0 ? -1 : 1);
    const T = pts => pts.map(([x, y]) => [ox + (Math.cos(a) * x - Math.sin(a) * y * f) * sc, oy + (Math.sin(a) * x + Math.cos(a) * y * f) * sc]);
    const upper = cr([[0, -20], [28, -30], [52, -27], [80, -20], [98, -22], [106, -31], [99, -36], [94, -28], [100, -14], [90, -8], [60, -5], [28, 0]], 1.5);
    const lower = cr([[28, 0], [60, 5], [86, 7], [96, 3], [93, 13], [64, 18], [30, 20], [4, 18]], 1.5);
    const fang = cr([[74, -7], [77, 4], [81, -6]], 1);
    const eye = ellipseLoop(48, -17, 6.5, 4.2, 0, -0.15);
    const brow = cr([[34, -26], [48, -32], [62, -30], [68, -36]], 1.5);
    const crests = [kanok(36, -28, 64, -Math.PI + 0.85, 0.9, 0.18), kanok(20, -25, 54, -Math.PI + 0.6, 0.8, 0.18), kanok(6, -21, 42, -Math.PI + 0.35, 0.7, 0.18)];
    const beard = kanok(42, 17, 40, Math.PI - 0.6, -0.9, 0.18);
    const headPoly = upper.concat(lower);
    return { upper: T(upper), lower: T(lower), fang: T(fang), eye: T(eye), brow: T(brow), crests: crests.map(T), beard: T(beard), poly: T(headPoly) };
  }
  // hood heads seen from the front (นาคเจ็ดเศียร): spade-shaped head, two eyes, a flame crest rising above it
  const hoodHead = i => {
    const a = hoodAng(i), b = hp(HOOD_R - 40, a), ux = Math.cos(a), uy = Math.sin(a), rx = -uy, ry = ux;
    const T = pts => pts.map(([x, y]) => [b[0] + x * rx - y * ux, b[1] + x * ry - y * uy]);
    const head = cr([[-9, 22], [-8, 2], [-15, -13], [-13, -25], [-6, -33], [0, -35], [6, -33], [13, -25], [15, -13], [8, 2], [9, 22]], 1);
    const crest = kanok(0, -24, 34, -Math.PI / 2 + (i < (HOOD_N - 1) / 2 ? -0.35 : 0.35), i < (HOOD_N - 1) / 2 ? -0.9 : 0.9, 0.22);
    const eyes = [ellipseLoop(-6, -19, 3.2, 1.7, 0, 0.45), ellipseLoop(6, -19, 3.2, 1.7, 0, -0.45), cr([[-11, -23], [-6, -25], [-2, -23]], 1), cr([[11, -23], [6, -25], [2, -23]], 1)];
    const mouth = cr([[-6, -29], [0, -26], [6, -29]], 1).concat([[3, -27.5], [2, -24], [1, -27]]);
    const scales = [cr([[-5, 6], [0, 9], [5, 6]], 1), cr([[-5, 13], [0, 16], [5, 13]], 1)];
    return { head: T(head), crests: [T(crest)], eyes: eyes.map(T), mouth: T(mouth), scales: scales.map(T), poly: T(head) };
  };

  function buildStrokes() {
    const S_ = [];
    const add = (pts, o = {}) => S_.push(Object.assign({ pts, beat: 1, layer: 'buddha' }, o));
    // ---- beat 1: the Buddha (contours) ----
    add(cr(Bm([[0, 0], [7, 14], [11, 30], [8, 44], [0, 50], [-8, 44], [-11, 30], [-7, 14], [0, 0]]), 2)); // รัศมีเปลว
    add(cr(Bm([[-20, 64], [-15, 52], [0, 47], [15, 52], [20, 64]]), 2)); // เกตุมาลา
    add(cr(Bm([[-40, 98], [-38, 74], [-24, 61], [0, 57], [24, 61], [38, 74], [40, 98]]), 2)); // skull
    add(cr(Bm([[-40, 96], [-42, 120], [-37, 142], [-24, 158], [0, 165], [24, 158], [37, 142], [42, 120], [40, 96]]), 2)); // face
    for (const e of both([[-41, 104], [-50, 108], [-53, 126], [-51, 150], [-47, 170], [-41, 175], [-38, 160], [-40, 140]])) add(cr(Bm(e), 2)); // long ears
    for (const e of both([[-15, 163], [-18, 180]])) add(cr(Bm(e), 2)); // neck
    for (const e of both([[-18, 180], [-60, 190], [-88, 204], [-102, 228], [-108, 262], [-114, 300], [-114, 328], [-102, 344], [-76, 353]])) add(cr(Bm(e), 2)); // shoulders + outer arms
    for (const e of both([[-62, 236], [-66, 282], [-60, 322]])) add(cr(Bm(e), 2)); // inner arms / torso
    add(cr(Bm([[-76, 353], [-40, 346], [-8, 344], [0, 338], [8, 344], [40, 346], [76, 353]]), 2)); // hands, thumbs touching
    add(cr(Bm([[-70, 360], [-36, 370], [0, 373], [36, 370], [70, 360]]), 2)); // palms in the lap
    add(cr(Bm([[-102, 344], [-140, 356], [-170, 380], [-178, 402], [-162, 422], [-100, 431], [0, 435], [100, 431], [162, 422], [178, 402], [170, 380], [140, 356], [102, 344]]), 2)); // crossed legs
    add(cr(Bm([[40, 384], [70, 375], [98, 382], [92, 396], [62, 400], [42, 393], [40, 384]]), 2)); // upturned sole
    add(cr(Bm([[18, 181], [2, 212], [-28, 250], [-60, 284]]), 2)); // robe edge over the left shoulder
    add(cr(Bm([[30, 186], [28, 250], [30, 300], [24, 306], [30, 314], [36, 306], [42, 314], [48, 304], [50, 250], [50, 190]]), 2)); // สังฆาฏิ flap
    // ---- beat 2: storm (panel 2) ----
    const st = { beat: 2, layer: 'main' };
    add(cloud(170, 980, 58, 1), st); add(cloud(400, 945, 46, -1), st); add(cloud(300, 1070, 42, 1), st);
    add(cr([[352, 1112], [326, 1170], [350, 1176], [312, 1262], [336, 1196], [312, 1190], [332, 1130]], 2), st); // lightning
    add(cr([[70, 1180], [140, 1170], [210, 1186], [250, 1176]], 2).concat(spiral(258, 1166, 12, Math.PI / 2, 1.2, -1, 0.15)), st); // wind
    add(cr([[90, 1250], [170, 1240], [240, 1256]], 2).concat(spiral(248, 1244, 10, Math.PI / 2, 1.2, -1, 0.15)), st);
    // ---- beat 3: the naga king leaves his dwelling (panel 3) ----
    const nb = { beat: 3, layer: 'main' };
    add(NAGA.left, nb); add(NAGA.right, nb); for (const f of NAGA.fins) add(f, nb); for (const c of NAGA.H.crests) add(c, nb); add(NAGA.H.upper, nb); add(NAGA.H.lower, nb); add(NAGA.H.beard, nb);
    add(cr([[580, 1236], [700, 1228], [820, 1240], [1030, 1232]], 2), nb); // water line
    // ---- beat 4: coils + hood (panel 1) ----
    const nk = { beat: 4, layer: 'naga' };
    for (let k = 0; k < 3; k++) { const cy = 446 + k * 26, rx = 190 + k * 15; add(cr(Bm(arc(0, cy, 1, -0.04, Math.PI + 0.04, 40).map(([x, y]) => [x * rx, cy + (y - cy) * 20])), 2), nk); }
    for (const sgn of [-1, 1]) for (let k = 0; k < 3; k++) { const rx = 190 + k * 15, cy = 446 + k * 26; add(cr(Bm(arc(sgn * rx, cy + 13, 13, -Math.PI / 2, Math.PI / 2, 10).map(([x, y]) => [sgn > 0 ? x : 2 * sgn * rx - x, y])), 2), nk); }
    add(Bm(kanok(232, 506, 70, -0.5, -0.9, 0.18)), nk); // tail tip
    const a0 = hoodAng(0), a6 = hoodAng(HOOD_N - 1);
    for (const sgn of [-1, 1]) { const b = hp(HOOD_R - 28, sgn < 0 ? a0 : a6); add(cr(Bm([b, [sgn * 150, 230], [sgn * 168, 330], [sgn * 192, 440]]), 2), nk); }
    for (const p of clipOut([cr(Bm(arc(HEAD_C[0], HEAD_C[1], HOOD_R - 28, a0, a6, 40)), 2)], KEEP_OUT)) add(p, nk);
    // ---- beat 5: the youth with joined palms (panel 4) + clear sky ----
    const yb = { beat: 5, layer: 'main' };
    for (const p of YOUTH.strokes) add(p, yb);
    add(ellipseLoop(220, 1490, 46, 46, 0.3), yb); // the sun after the storm
    add(cloud(400, 1470, 30, 1), yb);
    return S_.filter(x => x.pts && x.pts.length > 1);
  }
  // the naga rising from the water in panel 3: a tube around an S-shaped centre line, head turned up-left toward panel 1
  const NAGA = (() => {
    const c = cr([[700, 1330], [688, 1272], [736, 1212], [846, 1172], [898, 1104], [884, 1034], [836, 990]], 3);
    const n = c.length, left = [], right = [], nrm = [];
    for (let i = 0; i < n; i++) {
      const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const s = i / (n - 1), w = 28 + 10 * Math.sin(Math.PI * Math.min(1, s * 1.15)) - 14 * Math.pow(s, 3); // thick middle, slimmer neck
      nrm.push([-dy, dx]); left.push([c[i][0] - dy * w, c[i][1] + dx * w]); right.push([c[i][0] + dy * w, c[i][1] - dx * w]);
    }
    const tip = c[n - 1], dir = Math.atan2(tip[1] - c[n - 4][1], tip[0] - c[n - 4][0]);
    const H = nagaHead(tip[0] - Math.cos(dir) * 6, tip[1] - Math.sin(dir) * 6, dir, 0.78);
    // belly band (scutes) along the inner side, fish scales on the back, flame fins (ครีบ) along the spine
    const bellyEdge = [], scutes = [], scales = [], fins = [];
    for (let i = 0; i < n; i++) { const L = left[i], R = right[i]; bellyEdge.push([lerp(L[0], R[0], 0.32), lerp(L[1], R[1], 0.32)]); }
    for (let i = 3; i < n - 4; i += 4) scutes.push([left[i], bellyEdge[i]]);
    for (let i = 4, r = 0; i < n - 5; i += 6, r++) for (const f of [0.5, 0.76]) { const q = [lerp(left[i][0], right[i][0], f + (r % 2) * 0.06), lerp(left[i][1], right[i][1], f + (r % 2) * 0.06)], a = Math.atan2(c[i + 1][1] - c[i][1], c[i + 1][0] - c[i][0]); scales.push(arc(q[0], q[1], 6, a + 0.2 + Math.PI / 2, a - 0.2 + Math.PI * 1.5, 8)); }
    for (let i = 10; i < n - 8; i += 11) { const q = right[i], a = Math.atan2(nrm[i][1], nrm[i][0]) + Math.PI; fins.push(kanok(q[0], q[1], 26, a - 0.5, 0.8, 0.22)); }
    return { c, left, right, H, bellyEdge, scutes, scales, fins, body: left.concat(right.slice().reverse()) };
  })();
  // the youth: profile facing left, palms joined at the chest (อัญชลี)
  const YOUTH = (() => {
    const strokes = [
      cr([[760, 1452], [770, 1426], [780, 1404], [790, 1426], [800, 1452]], 2), // small crown
      cr([[758, 1452], [802, 1452]], 2),
      cr([[762, 1454], [758, 1466], [752, 1476], [758, 1480], [756, 1488], [762, 1492], [762, 1500], [774, 1505], [777, 1514]], 2), // face profile
      cr([[800, 1454], [807, 1474], [801, 1494], [795, 1506], [800, 1520], [810, 1546], [808, 1574], [800, 1598]], 2), // head, nape, gently arched back
      cr([[777, 1514], [764, 1526], [757, 1556], [766, 1596]], 2), // chest
      cr([[800, 1526], [810, 1552], [804, 1570], [786, 1566], [768, 1554]], 2), // arm, elbow out to the joined hands
      cr([[760, 1552], [749, 1534], [745, 1510], [751, 1494], [758, 1508], [761, 1532], [764, 1552]], 2), // joined palms
      cr([[766, 1596], [752, 1636], [755, 1664], [800, 1667], [813, 1638], [800, 1598]], 2), // โจงกระเบน
      cr([[758, 1664], [751, 1684], [757, 1700], [735, 1704], [760, 1707]], 2), // front leg, knee eased forward
      cr([[796, 1667], [801, 1686], [795, 1700], [776, 1704], [797, 1704], [804, 1695]], 2), // back leg, heel lifted
      kanok(806, 1604, 62, 1.15, -0.7, 0.2), kanok(802, 1610, 44, 1.5, -0.6, 0.2), // ชายไหว flowing behind
      kanok(802, 1522, 28, -0.95, 0.8, 0.22), // shoulder flame (อินทรธนู)
    ];
    const details = [cr([[786, 1602], [776, 1640], [770, 1662]], 1.5), cr([[794, 1604], [797, 1642]], 1.5), cr([[764, 1600], [806, 1600]], 1.5), cr([[798, 1530], [806, 1538]], 1.5), cr([[752, 1508], [758, 1504]], 1)];
    const dark = [cr([[760, 1466], [766, 1464], [770, 1467]], 1), cr([[759, 1460], [768, 1457]], 1), cr([[792, 1466], [796, 1474], [794, 1482]], 1)];
    return { strokes, details, dark };
  })();

  function buildDetailsB() {
    const d = [];
    const grp = (paths, beat, kind, layer = 'main') => d.push({ paths: paths.filter(p => p && p.length > 1), beat, kind, layer });
    // Buddha face (dark ink over gold): hairline, brows, downcast lids, nose, smile, neck folds
    grp([cr(Bm([[-38, 96], [-18, 90], [0, 100], [18, 90], [38, 96]]), 1.5),
      ...both([[-31, 110], [-18, 104], [-4, 109]]).map(p => cr(Bm(p), 1.2)),
      ...both([[-28, 123], [-18, 118], [-8, 123]]).map(p => cr(Bm(p), 1.2)),
      ...both([[-26, 125], [-17, 127.5], [-9, 124.5]]).map(p => cr(Bm(p), 1.2)),
      cr(Bm([[-3, 112], [-4, 132], [-8, 138], [0, 141], [8, 138], [4, 132]]), 1.2),
      cr(Bm([[-11, 150], [0, 153], [11, 150]]), 1.2), cr(Bm([[-5, 156], [5, 156]]), 1.2),
      cr(Bm([[-14, 170], [0, 172], [14, 170]]), 1.2), cr(Bm([[-17, 176], [0, 178], [17, 176]]), 1.2)], 1, 'dark', 'buddha');
    // hair curls (ขมวดพระเกศา) and body/robe folds (chalk detail over gold)
    const curls = []; for (let y = 64, r = 0; y < 92; y += 8, r++) for (let x = -34 + (r % 2) * 4; x <= 34; x += 8) { if (Math.hypot(x / 38, (y - 88) / 30) > 1 || y < 58 + Math.abs(x) * 0.35) continue; curls.push(cr(Bm(spiral(x, y, 3.2, 0, 1.2, 1, 0.2)), 1)); }
    grp(curls, 1, 'dark', 'buddha');
    grp([cr(Bm([[-150, 412], [-70, 420], [0, 422], [70, 420], [150, 412]]), 2), cr(Bm([[-130, 396], [-60, 406], [20, 404]]), 2), cr(Bm([[-120, 368], [-80, 380]]), 2), cr(Bm([[120, 368], [100, 376]]), 2),
      cr(Bm([[-58, 300], [0, 306], [58, 300]]), 2), cr(Bm([[60, 220], [76, 260], [80, 300]]), 2), cr(Bm([[40, 200], [56, 240]]), 2)], 1, 'detail', 'buddha');
    // storm: double-contour clouds
    grp([cloud(170, 990, 36, 1), cloud(400, 953, 28, -1), cloud(300, 1078, 26, 1)], 2, 'detail');
    // naga in panel 3: belly ladder, back scales, head eye + mouth
    grp([NAGA.bellyEdge].concat(NAGA.scutes), 3, 'detail');
    grp(NAGA.scales, 3, 'detail');
    grp([NAGA.H.eye, NAGA.H.brow, NAGA.H.fang], 3, 'dark');
    const wv = []; for (const [y, off] of [[1262, 0], [1292, 30], [1320, 12]]) for (let x = 590 + off; x < 1020; x += 64) wv.push(cr([[x, y], [x + 14, y - 6], [x + 30, y - 11], [x + 42, y - 7]], 2).concat(spiral(x + 38, y - 2, 6, -Math.PI / 2, 1.1, 1, 0.2)));
    grp(wv, 3, 'detail');
    // coils: scales (ลายเกล็ด) on the bands, hood: concentric belly bands + per-head double contours — all kept OUT of the Buddha
    const coilSc = []; for (let k = 0; k < 3; k++) { const cy = 446 + k * 26, rx = 190 + k * 15; for (let x = -rx + 16; x < rx - 10; x += 18) { const yy = cy + 20 * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) - 10; coilSc.push(Bm(arc(x, yy - 4, 7, 0.15, Math.PI - 0.15, 8))); } }
    grp(clipOut(coilSc, KEEP_OUT), 4, 'detail', 'naga');
    const hoodLines = []; for (const r of [HOOD_R - 48, HOOD_R - 64, HOOD_R - 80]) hoodLines.push(cr(Bm(arc(HEAD_C[0], HEAD_C[1], r, hoodAng(0) + 0.06, hoodAng(HOOD_N - 1) - 0.06, 50)), 2));
    grp(clipOut(hoodLines, KEEP_OUT), 4, 'detail', 'naga');
    const hh = []; for (let i = 0; i < HOOD_N; i++) { const H = hoodHead(i); hh.push(H.head, ...H.crests, ...H.scales); }
    grp(hh.map(Bm), 4, 'detail', 'naga');
    const heads = []; for (let i = 0; i < HOOD_N; i++) { const H = hoodHead(i); heads.push(...H.eyes, H.mouth); }
    grp(heads.map(Bm), 4, 'dark', 'naga');
    // youth: cloth pleats + face
    grp(YOUTH.details, 5, 'detail'); grp(YOUTH.dark, 5, 'dark');
    grp([ellipseLoop(220, 1490, 34, 34, 0.5), ...Array.from({ length: 12 }, (_, k) => { const a = k / 12 * Math.PI * 2; return [[220 + Math.cos(a) * 56, 1490 + Math.sin(a) * 56], [220 + Math.cos(a) * 70, 1490 + Math.sin(a) * 70]]; })], 5, 'detail');
    return d;
  }
  function buildConsB() {
    const c = [];
    const add = (pts, beat, layer = 'main') => c.push({ pts, beat, layer });
    // no construction line ever crosses the Buddha: only a ground line under the seat
    add(Bm([[-200, 442], [200, 442]]), 1, 'buddha');
    add([[600, 1236], [1020, 1230]], 3);
    return c;
  }
  function buildBlocksB() {
    const b = [];
    const add = (poly, col, beat, o = {}) => b.push(Object.assign({ poly, col, beat, stop: 1, layer: 'main' }, o));
    add(SIL_PAGE, PAL.gold, 1, { rim: PAL.ver, layer: 'buddha' });
    add(Bm([[18, 181], [60, 190], [88, 204], [102, 228], [108, 262], [114, 300], [114, 328], [60, 322], [0, 326], [-60, 322], [-60, 284], [-28, 250], [2, 212]]), '#b9802f', 1, { layer: 'buddha', a: 0.55 });
    add([[60, 1010], [470, 940], [470, 1110], [60, 1130]], '#3a4058', 2, { a: 0.75, stop: 0.85 });
    add(cloud(170, 980, 58, 1).concat([[230, 1010], [110, 1010]]), '#7d86a3', 2);
    add([[352, 1112], [326, 1170], [350, 1176], [312, 1262], [336, 1196], [312, 1190], [332, 1130]], PAL.goldL, 2);
    add([[566, 1236], [1040, 1228], [1040, 1330], [566, 1335]], PAL.indigo, 3, { a: 0.7 });
    add(NAGA.body, PAL.jade, 3); add(NAGA.left.concat(NAGA.bellyEdge.slice().reverse()), PAL.ochre, 3, { a: 0.85 }); for (const f of NAGA.fins) add(f, PAL.gold, 3, { rim: PAL.ver }); for (const c of NAGA.H.crests) add(c, PAL.gold, 3, { rim: PAL.ver }); add(NAGA.H.poly, PAL.jade, 3, { rim: PAL.ver }); add(NAGA.H.beard, PAL.gold, 3);
    // naga in panel 1: drawn on its own layer, under the Buddha's gold
    const hood = []; for (let i = 0; i <= 40; i++) hood.push(hp(HOOD_R - 22, lerp(hoodAng(0) - 0.1, hoodAng(HOOD_N - 1) + 0.1, i / 40)));
    add(Bm(hood.concat([[168, 330], [192, 444], [-192, 444], [-168, 330]])), PAL.jade, 4, { layer: 'naga', a: 0.92 });
    add(Bm(ellipseLoop(0, 474, 226, 56)), PAL.jade, 4, { layer: 'naga' });
    for (let i = 0; i < HOOD_N; i++) { const H = hoodHead(i); for (const c of H.crests) add(Bm(c), PAL.gold, 4, { layer: 'naga', rim: PAL.ver }); add(Bm(H.poly), PAL.ochre, 4, { layer: 'naga', rim: PAL.ver }); }
    add([[766, 1596], [752, 1636], [755, 1664], [800, 1667], [813, 1638], [800, 1598]], PAL.jade, 5); add(kanok(806, 1604, 62, 1.15, -0.7, 0.2), PAL.ver, 5); add(kanok(802, 1610, 44, 1.5, -0.6, 0.2), PAL.gold, 5); add(kanok(802, 1522, 28, -0.95, 0.8, 0.22), PAL.gold, 5);
    add([[762, 1454], [758, 1466], [752, 1476], [758, 1480], [756, 1488], [762, 1500], [777, 1514], [757, 1556], [766, 1596], [800, 1598], [808, 1574], [810, 1546], [800, 1520], [801, 1494], [807, 1474], [800, 1454]], PAL.skin, 5);
    add([[760, 1552], [749, 1534], [745, 1510], [751, 1494], [758, 1508], [761, 1532], [764, 1552], [780, 1566], [800, 1574], [808, 1552], [800, 1524]], PAL.skin, 5);
    add([[760, 1452], [780, 1404], [800, 1452]], PAL.gold, 5, { rim: PAL.ver });
    add(ellipseLoop(220, 1490, 44, 44), '#e8cf86', 5);
    return b;
  }

  // ---------- action timeline (beats of the story) ----------
  const BEATS = { 1: [1.0, 8.6], 2: [9.2, 14.6], 3: [15.0, 19.8], 4: [20.2, 26.0], 5: [27.2, 31.4] };
  const NAGA_OUT = [26.9, 28.4]; // the naga unwinds (Ud 2.1): its coils and hood fade from panel 1
  let ACTS = null;
  function buildActs(strokes, details, cons, blocks) {
    const acts = [];
    for (const bt of [1, 2, 3, 4, 5]) {
      const A = [];
      cons.filter(c => c.beat === bt).forEach(c => A.push({ k: 'cons', pts: c.pts, layer: c.layer, dur: clamp(plen(c.pts) / 1500, 0.12, 0.5) }));
      strokes.filter(s => s.beat === bt).forEach(s => A.push({ k: 'line', pts: s.pts, layer: s.layer, dur: clamp(plen(s.pts) / 620, 0.14, 1.3) }));
      details.filter(s => s.beat === bt).forEach(s => { const L = s.paths.reduce((a, q) => a + plen(q), 0); A.push({ k: 'multi', paths: s.paths, kind: s.kind, layer: s.layer, dur: clamp(L / 1000, 0.12, 1.1) }); });
      blocks.filter(b => b.beat === bt).forEach(b => { const bb = bbox(b.poly); A.push({ k: 'block', blk: b, layer: b.layer, dur: clamp(Math.sqrt((bb[2] - bb[0]) * (bb[3] - bb[1])) / 460, 0.2, 0.7) * b.stop }); });
      const lift = 0.08; let tot = 0; A.forEach(a => tot += a.dur + lift);
      const [t0, t1] = BEATS[bt], k = (t1 - t0) / tot; let t = t0;
      A.forEach(a => { a.beat = bt; a.t0 = t; a.t1 = t + a.dur * k; t = a.t1 + lift * k; acts.push(a); });
    }
    return { acts };
  }

  // ---------- textures & static layers ----------
  let ctx, paper, panelTone = [], panelFrame = [], strip, chalkPat, goldPat, pencilPat, inkPat, lineL, consL, colDone, colTmp, nagaLine, nagaCol, blkCache = new Map();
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
      const cov1 = (x, y) => { const d = Math.hypot(x - 540, y - 300); return (d < 300 ? 0 : 0.2 * Math.exp(-(d - 300) / 180)) + (y > 700 ? 0.06 : 0); };
      const cov2 = (x, y) => 0.03;
      const cov3 = (x, y) => { const d = Math.hypot(x - 820, y - 975); return d < 70 ? 0 : 0.18 * Math.exp(-(d - 70) / 120); };
      const cov4 = (x, y) => 0.14 * clamp((1480 - y) / 90 + 0.4, 0, 1);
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
        if (P.id === 4) toneFlowers(g, P.poly, cov4, 99);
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
    for (const c of [lineL, consL, colDone, nagaLine, nagaCol]) c.getContext('2d').clearRect(0, 0, c.width, c.height);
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
    const gl = lineL.getContext('2d'), gc = consL.getContext('2d'), gd = colDone.getContext('2d'), nl = nagaLine.getContext('2d'), nc = nagaCol.getContext('2d');
    for (const g of [gl, gc, nl]) { g.setTransform(S, 0, 0, S, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round'; }
    for (let i = drawnB + 1; i <= last; i++) {
      const a = acts[i], naga = a.layer === 'naga';
      if (a.k === 'line' || a.k === 'multi') drawAct(naga ? nl : gl, a, 1);
      else if (a.k === 'cons') drawAct(gc, a, 1);
      else if (a.k === 'block') { const st = a.blk.stop; drawBlock(naga ? nc : gd, a.blk, st); }
    }
    drawnB = Math.max(drawnB, last);
    // the act in progress (drawn to screen per frame, not cached)
    const cur = acts.find(a => a.t0 <= t && t < a.t1);
    return cur ? { a: cur, p: (t - cur.t0) / (cur.t1 - cur.t0) } : null;
  }

  // ---------- camera ----------
  function camDemo(t) {
    const keys = [[0, 540, 960, 1, 0], [0.9, 540, 440, 1.22, 0.01], [8.8, 540, 440, 1.22, 0.01], [9.2, 290, 1100, 1.4, -0.02], [14.7, 290, 1100, 1.4, -0.02], [15.0, 800, 1100, 1.4, 0.02],
      [19.9, 800, 1100, 1.4, 0.02], [20.2, 540, 430, 1.22, 0], [26.6, 540, 430, 1.22, 0], [27.0, 540, 700, 1.0, 0], [27.4, 560, 1540, 1.35, -0.012], [31.6, 560, 1540, 1.35, -0.012], [32.2, 540, 960, 1, 0]];
    let a = keys[0], b = keys[0];
    for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i][0]) { a = keys[i]; b = keys[i + 1]; }
    if (t >= keys[keys.length - 1][0]) a = b = keys[keys.length - 1];
    const u = a === b ? 1 : clamp((t - a[0]) / Math.min(b[0] - a[0], 0.85), 0, 1), e = 1 - Math.pow(1 - u, 3);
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
    const x = 70, y = 96, w = 262, h = 108;
    g.save(); g.globalAlpha = a;
    g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x + 9, y + 9, w, h);
    g.fillStyle = '#1d1813'; g.fillRect(x, y, w, h);
    g.strokeStyle = PAL.gold; g.lineWidth = 4; g.strokeRect(x, y, w, h); g.lineWidth = 1.4; g.strokeRect(x + 7, y + 7, w - 14, h - 14);
    g.fillStyle = PAL.chalk; g.font = '700 44px NST'; g.textBaseline = 'middle';
    const s1 = 'มุจจลินทสูตร', n1 = Math.floor(clamp((t - 1.8) / 0.6, 0, 1) * [...s1].length);
    g.fillText([...s1].slice(0, n1).join(''), x + 22, y + 42);
    g.font = '500 26px NST'; g.fillStyle = PAL.goldL; const s2 = 'ขุททกนิกาย อุทาน', n2 = Math.floor(clamp((t - 2.4) / 0.7, 0, 1) * [...s2].length);
    g.fillText([...s2].slice(0, n2).join(''), x + 22, y + 82);
    g.restore();
  }
  const SUBS = [
    [1.4, 8.8, 'เมื่อตรัสรู้ใหม่ ๆ พระผู้มีพระภาคประทับนั่ง', 'ณ โคนต้นมุจลินท์ ตลอดเจ็ดวัน'],
    [9.2, 14.8, 'เกิดเมฆฝนใหญ่นอกฤดู', 'ฝนตก ลมหนาว มืดครึ้มอยู่เจ็ดวัน'],
    [15.0, 20.0, 'พญานาคมุจลินท์', 'ออกจากที่อยู่ของตน'],
    [20.2, 26.6, 'เอาขนดวงล้อมพระวรกายเจ็ดรอบ', 'แผ่พังพานใหญ่ไว้เหนือพระเศียร'],
    [26.9, 31.8, 'ครบเจ็ดวัน ฟ้าโปร่ง นาคคลายขนด', 'แปลงเป็นมาณพ ยืนประนมมืออยู่เบื้องหน้า'],
    [32.0, 34.5, 'ที่มา: พระไตรปิฎก ขุททกนิกาย อุทาน', 'มุจจลินทสูตร (Ud 2.1)'],
  ];
  function subtitle(g, t) {
    const s = SUBS.find(s => t >= s[0] && t < s[1]); if (!s) return;
    const a = Math.min(ease((t - s[0]) / 0.3), ease((s[1] - t) / 0.3));
    g.save(); g.globalAlpha = a; g.font = '600 40px NST'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = Math.max(g.measureText(s[2]).width, g.measureText(s[3]).width), y = 1784;
    g.fillStyle = 'rgba(10,8,6,0.78)'; g.fillRect(540 - tw / 2 - 26, y - 34, tw + 52, 116);
    g.fillStyle = PAL.gold; g.fillRect(540 - tw / 2 - 26, y + 82, (tw + 52) * clamp((t - s[0]) / 0.4, 0, 1), 3);
    g.lineWidth = 7; g.strokeStyle = PAL.ground; g.lineJoin = 'round';
    [[s[2], y], [s[3], y + 50]].forEach(([tx, yy]) => { g.strokeText(tx, 540, yy); g.fillStyle = PAL.chalk; g.fillText(tx, 540, yy); });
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
  const PANEL_T = [0.1, 9.0, 14.8, 26.9];
  function panelReveal(i, t) { return easeOut((t - PANEL_T[i]) / 0.25); }
  function nagaAlpha(t) { return 1 - ease((t - NAGA_OUT[0]) / (NAGA_OUT[1] - NAGA_OUT[0])); }
  function rain(g, t) {
    const on = Math.min(ease((t - 9.4) / 0.8), 1 - ease((t - 26.6) / 0.8)); if (on <= 0) return;
    const r = rng(77); g.save(); g.strokeStyle = PAL.chalk; g.lineCap = 'round';
    // panel 1: everywhere except the Buddha (and the hood once it is spread) — rain never crosses the figure
    const keep = t > 21.5 ? Bm(expandPoly(SIL, 14)) : KEEP_OUT;
    for (const [P, n] of [[PANELS[0], 220], [PANELS[1], 160]]) {
      if (P === PANELS[1] && panelReveal(1, t) < 1) continue;
      g.save(); polyPath(g, P.poly); g.clip();
      const [x0, y0, x1, y1] = P.bb;
      for (let i = 0; i < n; i++) {
        const sx = x0 + r() * (x1 - x0 + 200), sp = 700 + r() * 500, y = y0 + ((r() * 3000 + t * sp) % (y1 - y0 + 60)) - 30, x = sx - (y - y0) * 0.32, L = 16 + r() * 16;
        if (P === PANELS[0]) { if (inPoly(x, y, keep) || inPoly(x - 5, y + L, keep)) continue; if (t > 21.5 && Math.hypot((x - BX) / BS - HEAD_C[0], (y - BY) / BS - HEAD_C[1]) < HOOD_R + 6 && y < BY + 450 * BS) continue; }
        g.globalAlpha = on * (0.25 + r() * 0.35); g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x - L * 0.32, y + L); g.stroke();
      }
      g.restore();
    }
    g.restore();
  }
  function frame(t) {
    const g = ctx; g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#0b0a08'; g.fillRect(0, 0, W, H);
    const cur = updateB(t);
    const cam = camDemo(t), na = nagaAlpha(t);
    g.save();
    g.translate(W / 2, H / 2); g.rotate(cam.r); g.scale(cam.z, cam.z); g.translate(-cam.cx, -cam.cy);
    g.drawImage(paper, 0, 0, W, H);
    PANELS.forEach((P, pi) => {
      const p = panelReveal(pi, t); if (p <= 0) return; const [x0, y0, x1, y1] = P.bb;
      g.save(); g.beginPath(); g.rect(x0, y0, (x1 - x0) * p, y1 - y0); g.clip(); g.drawImage(panelTone[pi], x0, y0, x1 - x0, y1 - y0); g.restore();
    });
    const sp = easeOut((t - 27.2) / 0.3); if (sp > 0) { g.save(); g.beginPath(); g.rect(40, 1718, 1000 * sp, 50); g.clip(); g.drawImage(strip, 0, 1722, W, 40); g.restore(); }
    g.save(); g.beginPath(); PANELS.forEach(P => { P.poly.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }); g.clip();
    // naga (own layers, under the Buddha's gold) → everything else
    g.globalAlpha = na; g.drawImage(nagaCol, 0, 0, W, H);
    if (cur && cur.a.k === 'block' && cur.a.layer === 'naga') { const tmp = mk(W * S, H * S); drawBlock(tmp.getContext('2d'), cur.a.blk, cur.p * cur.a.blk.stop); g.drawImage(tmp, 0, 0, W, H); }
    g.globalAlpha = 1;
    g.drawImage(colDone, 0, 0, W, H);
    if (cur && cur.a.k === 'block' && cur.a.layer !== 'naga') { const tmp = mk(W * S, H * S); drawBlock(tmp.getContext('2d'), cur.a.blk, cur.p * cur.a.blk.stop); g.drawImage(tmp, 0, 0, W, H); }
    g.drawImage(consL, 0, 0, W, H);
    g.globalAlpha = na; g.drawImage(nagaLine, 0, 0, W, H); g.globalAlpha = 1;
    g.drawImage(lineL, 0, 0, W, H);
    if (cur && cur.a.k !== 'block') drawAct(g, cur.a, cur.p);
    rain(g, t);
    g.restore();
    PANELS.forEach((P, pi) => { const p = panelReveal(pi, t); if (p <= 0) return; const [x0, y0, x1, y1] = P.bb; g.save(); g.beginPath(); g.rect(x0, y0, (x1 - x0) * p, y1 - y0); g.clip(); g.drawImage(panelFrame[pi], x0, y0, x1 - x0, y1 - y0); g.restore(); });
    // thunder: far from the Buddha, in the storm panel only
    sfx(g, 'ครืน', 120, 1286, 70, 10.6, t);
    // stylus: shown for everything except the Buddha image itself (it never lies across the figure)
    if (cur && cur.a.layer !== 'buddha') {
      if (cur.a.k !== 'block') { const q = actPoint(cur.a, cur.p); stylus(g, q[0], q[1], 0); }
      else { const o = blockShape(cur.a.blk), L = o.L * cur.p * cur.a.blk.stop; let left = L, q = o.path[0]; for (let i = 1; i < o.path.length; i++) { const a = o.path[i - 1], b = o.path[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= left) { left -= d; q = b; } else { q = [a[0] + (b[0] - a[0]) * left / d, a[1] + (b[1] - a[1]) * left / d]; break; } } stylus(g, q[0] + 6, q[1] + 6, 0); }
    }
    g.restore();
    narrBox(g, t); subtitle(g, t);
  }

  // ---------- audio ----------
  function scheduleAudio(ac, dest) {
    const SR = ac.sampleRate, nb = ac.createBuffer(1, SR * 2, SR), d = nb.getChannelData(0), r = rng(5);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    const noise = (filter, f, q) => { const src = ac.createBufferSource(); src.buffer = nb; src.loop = true; const bp = ac.createBiquadFilter(); bp.type = filter; bp.frequency.value = f; bp.Q.value = q; const gn = ac.createGain(); gn.gain.value = 0; src.connect(bp); bp.connect(gn); gn.connect(dest); src.start(0); return gn; };
    // brush on khoi paper, following the drawing
    const pen = noise('bandpass', 1900, 0.8);
    for (let t = 0; t < DUR; t += 1 / 40) { const a = ACTS.acts.find(a => a.t0 <= t && t < a.t1); pen.gain.setValueAtTime(a ? (a.k === 'block' ? 0.045 : a.k === 'cons' ? 0.02 : 0.05) : 0, t); }
    // rain bed, then silence when the sky clears
    const rainG = noise('highpass', 3200, 0.5);
    rainG.gain.setValueAtTime(0, 9.2); rainG.gain.linearRampToValueAtTime(0.05, 10.2); rainG.gain.setValueAtTime(0.05, 26.4); rainG.gain.linearRampToValueAtTime(0, 27.4);
    // thunder (low rumble) — in the storm panel's time only
    const th = noise('lowpass', 140, 0.7); th.gain.setValueAtTime(0, 10.5); th.gain.linearRampToValueAtTime(0.55, 10.62); th.gain.exponentialRampToValueAtTime(0.001, 12.8);
    const ching = (t, vol = 0.12) => { for (const [f, dec] of [[2380, 1.6], [3410, 1.1], [5120, 0.7]]) { const o = ac.createOscillator(), e = ac.createGain(); o.type = 'sine'; o.frequency.value = f; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol / (f / 2380), t + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, t + dec); o.connect(e); e.connect(dest); o.start(t); o.stop(t + dec + 0.05); } };
    PANEL_T.forEach(t => ching(t + 0.05, 0.07));
    // a temple bell (ระฆัง) when the Buddha is complete and when the sky clears
    const bell = (t, f = 196, vol = 0.12) => { for (const [m, v, dec] of [[1, 1, 5], [2.01, 0.5, 3.5], [2.76, 0.3, 2.6], [5.4, 0.12, 1.4]]) { const o = ac.createOscillator(), e = ac.createGain(); o.type = 'sine'; o.frequency.value = f * m; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol * v, t + 0.01); e.gain.exponentialRampToValueAtTime(0.0001, t + dec); o.connect(e); e.connect(dest); o.start(t); o.stop(t + dec + 0.1); } };
    bell(8.7); bell(27.0, 220, 0.1); bell(32.2, 196, 0.1);
    // sparse plucked pentatonic notes (จะเข้-like), resting during the storm
    const notes = [392, 440, 523.25, 587.33, 659.25, 783.99], R2 = rng(21);
    for (let t = 1.4, k = 0; t < DUR - 1.5; t += 1.8 + R2() * 1.0, k++) {
      if (t > 9.2 && t < 15) continue;
      const f = notes[(k * 3 + Math.floor(R2() * 2)) % notes.length] / (k % 4 === 3 ? 2 : 1);
      for (const [mul, vol] of [[1, 0.05], [2, 0.018], [3, 0.008]]) { const o = ac.createOscillator(), e = ac.createGain(); o.type = 'triangle'; o.frequency.value = f * mul; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + 1.8); o.connect(e); e.connect(dest); o.start(t); o.stop(t + 1.9); }
    }
  }

  async function init(cv) {
    ctx = cv.getContext('2d');
    chalkPat = ctx.createPattern(patCanvas(PAL.chalk, 0.35, 1), 'repeat');
    goldPat = ctx.createPattern(patCanvas(PAL.goldL, 0.25, 2), 'repeat');
    pencilPat = ctx.createPattern(patCanvas('#efe7d6', 0.5, 3), 'repeat');
    inkPat = ctx.createPattern(patCanvas('#f3ecdc', 0.02, 4), 'repeat');
    buildPaper(); buildPanels();
    lineL = mk(W * S, H * S); consL = mk(W * S, H * S); colDone = mk(W * S, H * S); nagaLine = mk(W * S, H * S); nagaCol = mk(W * S, H * S); colTmp = mk(10, 10);
    STROKES = buildStrokes(); DETAILS = buildDetailsB(); CONS = buildConsB(); BLOCKS = buildBlocksB();
    ACTS = buildActs(STROKES, DETAILS, CONS, BLOCKS);
  }
  function setVariant(v) { VAR = v; resetLayers(); }
  function setTone(m) { TONE = m; panelTone = []; panelFrame = []; buildPanels(); resetLayers(); }
  window.FILM = { DUR, init, frame, scheduleAudio, setVariant, setTone, get variant() { return VAR; }, get tone() { return TONE; } };
})();
