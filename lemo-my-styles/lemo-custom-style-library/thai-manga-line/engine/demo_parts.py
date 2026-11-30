# Builds demo.js (Mucalinda Sutta demo) from film.js by replacing regions.
import re
s = open('film.js', encoding='utf-8').read()

def cut(start, end, new):
    global s
    a = s.index(start); b = s.index(end, a)
    s = s[:a] + new + s[b:]

# ---- header / duration / variant ----
s = s.replace("const W = 1080, H = 1920, DUR = 24.0, S = 1.5;", "const W = 1080, H = 1920, DUR = 34.0, S = 1.5;")
s = s.replace("let VAR = 'A', TONE = 'thai';", "let VAR = 'B', TONE = 'thai';")

# ---- panels ----
cut("  const PANELS = [", "  function bbox(", """  const PANELS = [
    { id: 1, poly: [[40, 58], [1040, 58], [1040, 812], [40, 830]] },
    { id: 2, poly: [[40, 874], [524, 866], [516, 1336], [40, 1344]] },
    { id: 3, poly: [[566, 865], [1040, 858], [1040, 1330], [558, 1335]] },
    { id: 4, poly: [[40, 1388], [1040, 1374], [1040, 1712], [40, 1712]] },
  ];
""")

# ---- drawing ----
DRAW = r'''  // ---------- the drawing: มุจจลินทสูตร (Ud 2.1) ----------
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

'''
cut("  // ---------- the drawing (shared by A and B) ----------", "  // B-only detail:", "")
# keep helpers inPoly/clipPaths/arc/kanokDetail, then replace buildDetailsB..buildBlocksB with DRAW
a = s.index("  function buildDetailsB() {"); b = s.index("  // ---------- A: one continuous path ----------")
s = s[:a] + DRAW + s[b:]

# ---- remove A path, new action timeline by beat ----
cut("  // ---------- A: one continuous path ----------", "  // ---------- textures & static layers ----------", r'''  // ---------- action timeline (beats of the story) ----------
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

''')

# ---- tone coverages per panel ----
cov_old = s[s.index("      const cov1 = "):s.index("      if (TONE === 'full') {")]
s = s.replace(cov_old, r'''      const cov1 = (x, y) => { const d = Math.hypot(x - 540, y - 300); return (d < 300 ? 0 : 0.2 * Math.exp(-(d - 300) / 180)) + (y > 700 ? 0.06 : 0); };
      const cov2 = (x, y) => 0.03;
      const cov3 = (x, y) => { const d = Math.hypot(x - 820, y - 975); return d < 70 ? 0 : 0.18 * Math.exp(-(d - 70) / 120); };
      const cov4 = (x, y) => 0.14 * clamp((1480 - y) / 90 + 0.4, 0, 1);
''')
s = s.replace("if (P.id === 4) toneLines(g, P.poly, (x, y) => 0.5 * cov4(x, y), 16);", "if (P.id === 4) toneFlowers(g, P.poly, cov4, 99);")

# ---- layers: naga line/colour, routing in updateB ----
s = s.replace("let ctx, paper, panelTone = [], panelFrame = [], strip, chalkPat, goldPat, pencilPat, inkPat, lineL, consL, colDone, colTmp,", "let ctx, paper, panelTone = [], panelFrame = [], strip, chalkPat, goldPat, pencilPat, inkPat, lineL, consL, colDone, colTmp, nagaLine, nagaCol,")
s = s.replace("for (const c of [lineL, consL, colDone]) c.getContext('2d').clearRect(0, 0, c.width, c.height);", "for (const c of [lineL, consL, colDone, nagaLine, nagaCol]) c.getContext('2d').clearRect(0, 0, c.width, c.height);")
s = s.replace("""    const gl = lineL.getContext('2d'), gc = consL.getContext('2d'), gd = colDone.getContext('2d');
    for (const g of [gl, gc]) { g.setTransform(S, 0, 0, S, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round'; }
    for (let i = drawnB + 1; i <= last; i++) {
      const a = acts[i];
      if (a.k === 'line' || a.k === 'multi') drawAct(gl, a, 1);
      else if (a.k === 'cons') drawAct(gc, a, 1);
      else if (a.k === 'block') { const st = a.blk.stop; drawBlock(gd, a.blk, st); }
    }""", """    const gl = lineL.getContext('2d'), gc = consL.getContext('2d'), gd = colDone.getContext('2d'), nl = nagaLine.getContext('2d'), nc = nagaCol.getContext('2d');
    for (const g of [gl, gc, nl]) { g.setTransform(S, 0, 0, S, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round'; }
    for (let i = drawnB + 1; i <= last; i++) {
      const a = acts[i], naga = a.layer === 'naga';
      if (a.k === 'line' || a.k === 'multi') drawAct(naga ? nl : gl, a, 1);
      else if (a.k === 'cons') drawAct(gc, a, 1);
      else if (a.k === 'block') { const st = a.blk.stop; drawBlock(naga ? nc : gd, a.blk, st); }
    }""")

# ---- camera ----
cut("  function camA(t) {", "  function clampCam(", r'''  function camDemo(t) {
    const keys = [[0, 540, 960, 1, 0], [0.9, 540, 440, 1.22, 0.01], [8.8, 540, 440, 1.22, 0.01], [9.2, 290, 1100, 1.4, -0.02], [14.7, 290, 1100, 1.4, -0.02], [15.0, 800, 1100, 1.4, 0.02],
      [19.9, 800, 1100, 1.4, 0.02], [20.2, 540, 430, 1.22, 0], [26.6, 540, 430, 1.22, 0], [27.0, 540, 700, 1.0, 0], [27.4, 560, 1540, 1.35, -0.012], [31.6, 560, 1540, 1.35, -0.012], [32.2, 540, 960, 1, 0]];
    let a = keys[0], b = keys[0];
    for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i][0]) { a = keys[i]; b = keys[i + 1]; }
    if (t >= keys[keys.length - 1][0]) a = b = keys[keys.length - 1];
    const u = a === b ? 1 : clamp((t - a[0]) / Math.min(b[0] - a[0], 0.85), 0, 1), e = 1 - Math.pow(1 - u, 3);
    const drift = Math.sin(t * 0.7) * 3;
    return clampCam(lerp(a[1], b[1], e) + drift, lerp(a[2], b[2], e), lerp(a[3], b[3], e), lerp(a[4], b[4], e));
  }
''')

# ---- narration box + subtitles ----
s = s.replace("const s1 = 'ป่าหิมพานต์',", "const s1 = 'มุจจลินทสูตร',")
s = s.replace("const s2 = 'สระบัวใต้แสงจันทร์',", "const s2 = 'ขุททกนิกาย อุทาน',")
s = s.replace("const x = 78, y = 100, w = 250, h = 108;", "const x = 70, y = 96, w = 262, h = 108;")
cut("  const SUBS = [", "  function subtitle(g, t) {", r'''  const SUBS = [
    [1.4, 8.8, 'เมื่อตรัสรู้ใหม่ ๆ พระผู้มีพระภาคประทับนั่ง', 'ณ โคนต้นมุจลินท์ ตลอดเจ็ดวัน'],
    [9.2, 14.8, 'เกิดเมฆฝนใหญ่นอกฤดู', 'ฝนตก ลมหนาว มืดครึ้มอยู่เจ็ดวัน'],
    [15.0, 20.0, 'พญานาคมุจลินท์', 'ออกจากที่อยู่ของตน'],
    [20.2, 26.6, 'เอาขนดวงล้อมพระวรกายเจ็ดรอบ', 'แผ่พังพานใหญ่ไว้เหนือพระเศียร'],
    [26.9, 31.8, 'ครบเจ็ดวัน ฟ้าโปร่ง นาคคลายขนด', 'แปลงเป็นมาณพ ยืนประนมมืออยู่เบื้องหน้า'],
    [32.0, 34.5, 'ที่มา: พระไตรปิฎก ขุททกนิกาย อุทาน', 'มุจจลินทสูตร (Ud 2.1)'],
  ];
''')
s = s.replace("""    g.save(); g.globalAlpha = a; g.font = '600 42px NST'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(s[2]).width, y = 1808;
    g.fillStyle = 'rgba(10,8,6,0.78)'; g.fillRect(540 - tw / 2 - 26, y - 34, tw + 52, 68);
    g.fillStyle = PAL.gold; g.fillRect(540 - tw / 2 - 26, y + 34, (tw + 52) * clamp((t - s[0]) / 0.4, 0, 1), 3);
    g.lineWidth = 7; g.strokeStyle = PAL.ground; g.lineJoin = 'round'; g.strokeText(s[2], 540, y);
    g.fillStyle = PAL.chalk; g.fillText(s[2], 540, y);""", """    g.save(); g.globalAlpha = a; g.font = '600 40px NST'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = Math.max(g.measureText(s[2]).width, g.measureText(s[3]).width), y = 1784;
    g.fillStyle = 'rgba(10,8,6,0.78)'; g.fillRect(540 - tw / 2 - 26, y - 34, tw + 52, 116);
    g.fillStyle = PAL.gold; g.fillRect(540 - tw / 2 - 26, y + 82, (tw + 52) * clamp((t - s[0]) / 0.4, 0, 1), 3);
    g.lineWidth = 7; g.strokeStyle = PAL.ground; g.lineJoin = 'round';
    [[s[2], y], [s[3], y + 50]].forEach(([tx, yy]) => { g.strokeText(tx, 540, yy); g.fillStyle = PAL.chalk; g.fillText(tx, 540, yy); });""")

# ---- frame ----
cut("  // ---------- frame ----------", "  // ---------- audio ----------", r'''  // ---------- frame ----------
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

''')

# ---- audio ----
cut("  // ---------- audio ----------", "  async function init(cv) {", r'''  // ---------- audio ----------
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

''')
# ---- init ----
s = s.replace("lineL = mk(W * S, H * S); consL = mk(W * S, H * S); colDone = mk(W * S, H * S); colTmp = mk(10, 10);", "lineL = mk(W * S, H * S); consL = mk(W * S, H * S); colDone = mk(W * S, H * S); nagaLine = mk(W * S, H * S); nagaCol = mk(W * S, H * S); colTmp = mk(10, 10);")
s = s.replace("""    PATH = buildPathA(STROKES);
    ACTS = buildActsB(STROKES, DETAILS, CONS, BLOCKS);""", "    ACTS = buildActs(STROKES, DETAILS, CONS, BLOCKS);")
s = s.replace("// Thai Manga Line (draft) — style frame A/B", "// Thai Manga Line — DEMO: มุจจลินทสูตร (Ud 2.1)")
open('demo.js', 'w', encoding='utf-8').write(s)
print('ok', len(s))
