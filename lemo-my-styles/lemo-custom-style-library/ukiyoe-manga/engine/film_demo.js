// 24s Demo Film for Ukiyo-e Manga Panels (ukiyoe-manga) — 1080x1920
// Exports window.FILM = { DUR, init, frame, scheduleAudio }
(function () {
  const W = 1080, H = 1920, DUR = 24.0;
  const PAL = {
    paper: '#eee2c6', paperD: '#e2d3b0', cart: '#f3e7c6',
    sumi: '#231f1c', sumiL: '#4a4540',
    prus: '#1d3a66', prusD: '#13284a', prusL: '#4d6f98', deep: '#0f2344',
    sky: '#8db0c6', skyL: '#bcd0d6', ai: '#2f4f73',
    beni: '#b8412f', beniL: '#e3a08a',
    ochre: '#cf9f4a', straw: '#c9a45c',
    green: '#8aa152', greenD: '#50703c', pine: '#3e5a3a',
  };

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const eo = t => 1 - Math.pow(1 - clamp(t), 3);
  const TAU = Math.PI * 2;

  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hex(s) {
    return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  }

  function mk(w = W, h = H) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function field(w, h, cell, seed) {
    const R = mulberry(seed);
    const gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2;
    const g = new Float32Array(gw * gh);
    for (let i = 0; i < g.length; i++) g[i] = R();
    const f = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const fy = y / cell, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < w; x++) {
        const fx = x / cell, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx), o = iy * gw + ix;
        const a = g[o], b = g[o + 1], c = g[o + gw], d = g[o + gw + 1];
        f[y * w + x] = (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sy;
      }
    }
    return f;
  }

  function fbm(w, h, cells, seed, weights) {
    const out = new Float32Array(w * h);
    let tot = 0;
    cells.forEach((c, i) => {
      const wt = weights ? weights[i] : 1 / (i + 1);
      tot += wt;
      const f = field(w, h, c, seed + i * 101);
      for (let k = 0; k < out.length; k++) out[k] += f[k] * wt;
    });
    for (let k = 0; k < out.length; k++) out[k] /= tot;
    return out;
  }

  function fibers(x, w, h, n, col, a, lw, seed, len = 62) {
    const R = mulberry(seed);
    x.save();
    x.strokeStyle = col;
    x.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      let px = R() * w, py = R() * h, ang = R() * TAU;
      const L = len * (0.3 + R()), steps = 5;
      x.globalAlpha = a * (0.4 + R() * 0.6);
      x.lineWidth = lw * (0.5 + R());
      x.beginPath();
      x.moveTo(px, py);
      for (let s = 0; s < steps; s++) {
        ang += (R() - 0.5) * 0.9;
        px += Math.cos(ang) * L / steps;
        py += Math.sin(ang) * L / steps;
        x.lineTo(px, py);
      }
      x.stroke();
    }
    x.restore();
  }

  const TX = {};
  let mainCtx = null;

  function buildTextures() {
    // Paper
    {
      const c = mk(), x = c.getContext('2d');
      const pw = 270, ph = 480, m = fbm(pw, ph, [70, 24, 8, 3], 17);
      const sm = mk(pw, ph), sx = sm.getContext('2d'), id = sx.createImageData(pw, ph);
      const [r, g, b] = hex(PAL.paper);
      for (let i = 0; i < pw * ph; i++) {
        const v = (m[i] - 0.5) * 22;
        id.data[i * 4] = r + v; id.data[i * 4 + 1] = g + v * 0.95; id.data[i * 4 + 2] = b + v * 0.8; id.data[i * 4 + 3] = 255;
      }
      sx.putImageData(id, 0, 0);
      x.imageSmoothingQuality = 'high';
      x.drawImage(sm, 0, 0, W, H);
      fibers(x, W, H, 4800, '#fbf6e9', 0.29, 1.0, 7, 56);
      fibers(x, W, H, 1500, '#c7b893', 0.16, 0.8, 8, 52);
      const gr = x.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1280);
      gr.addColorStop(0, 'rgba(160,120,60,0)');
      gr.addColorStop(1, 'rgba(145,105,52,0.17)');
      x.fillStyle = gr;
      x.fillRect(0, 0, W, H);
      TX.paper = c;
    }
    // Over-ink fibres
    {
      const c = mk(), x = c.getContext('2d');
      fibers(x, W, H, 2600, '#f4ead4', 0.085, 0.85, 21, 52);
      TX.fiber = c;
    }
    // Specks
    {
      const sw = 540, sh = 960, m = fbm(sw, sh, [55, 15], 31), R = mulberry(32);
      const c = mk(sw, sh), x = c.getContext('2d'), id = x.createImageData(sw, sh);
      for (let i = 0; i < sw * sh; i++) {
        const p = 0.02 + 0.30 * Math.pow(m[i], 3.4);
        id.data[i * 4 + 3] = R() < p ? 85 + R() * 145 : 0;
      }
      x.putImageData(id, 0, 0);
      TX.speck = c;
    }
    // Woodgrain
    {
      const gw = 1080, gh = 1920, m = fbm(gw / 2, gh / 2, [140, 44, 14], 41, [1, 0.45, 0.2]);
      const c = mk(gw, gh), x = c.getContext('2d'), id = x.createImageData(gw, gh);
      const knots = [[260, 290], [820, 740], [320, 1280], [870, 1490]];
      for (let y = 0; y < gh; y++) {
        for (let X = 0; X < gw; X++) {
          const i = y * gw + X, mv = m[(y >> 1) * (gw >> 1) + (X >> 1)];
          let u = X * 0.032 + mv * 8.5 + Math.sin(y * 0.0024) * 1.3;
          for (const [kx, ky] of knots) {
            const d = Math.hypot(X - kx, (y - ky) * 0.5);
            u += 2.1 * Math.exp(-d * d / 5400);
          }
          const f = u - Math.floor(u), d = Math.abs(f - 0.5) * 2;
          const line = d > 0.82 ? Math.pow((d - 0.82) / 0.18, 1.55) : 0;
          const band = 0.5 + 0.5 * Math.sin(u * 0.9);
          id.data[i * 4] = 24; id.data[i * 4 + 1] = 20; id.data[i * 4 + 2] = 30;
          id.data[i * 4 + 3] = (line * 0.85 + band * 0.26) * 255;
        }
      }
      x.putImageData(id, 0, 0);
      TX.grain = c;
    }
    // Baren
    {
      const c = mk(), x = c.getContext('2d'), R = mulberry(61);
      x.filter = 'blur(7px)'; x.lineCap = 'round';
      for (let i = 0; i < 220; i++) {
        const cx = R() * W, cy = R() * H, r = 40 + R() * 170, a0 = R() * TAU;
        x.strokeStyle = `rgba(0,0,0,${0.05 + R() * 0.12})`; x.lineWidth = 14 + R() * 38;
        x.beginPath(); x.arc(cx, cy, r, a0, a0 + 1 + R() * 3.4); x.stroke();
      }
      x.filter = 'none';
      TX.baren = c;
    }
  }

  function inkify(c, { grain = 0.13, baren = 0.24, speck = 0.24 } = {}) {
    const x = c.getContext('2d');
    x.save();
    if (grain) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = grain; x.drawImage(TX.grain, 0, 0, W, H); }
    if (baren) { x.globalCompositeOperation = 'destination-out'; x.globalAlpha = baren; x.drawImage(TX.baren, 0, 0, W, H); }
    if (speck) { x.globalCompositeOperation = 'destination-out'; x.globalAlpha = speck; x.drawImage(TX.speck, 0, 0, W, H); }
    x.restore();
  }

  function bokashiBand(ctx, x0, y0, w, h, topCol, botCol, seed = 101) {
    const c = mk(w, h), cx = c.getContext('2d'), id = cx.createImageData(w, h);
    const c1 = hex(topCol), c2 = hex(botCol), R = mulberry(seed);
    const n = new Float32Array(w);
    for (let x = 0; x < w; x++) n[x] = Math.sin(x * 0.019 + seed) * 14 + Math.sin(x * 0.053) * 7 + (R() - 0.5) * 4;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const s = ss((y + n[x]) / h), i = (y * w + x) * 4;
        id.data[i] = lerp(c1[0], c2[0], s);
        id.data[i + 1] = lerp(c1[1], c2[1], s);
        id.data[i + 2] = lerp(c1[2], c2[2], s);
        id.data[i + 3] = Math.round(lerp(240, 24, s));
      }
    }
    cx.putImageData(id, 0, 0);
    ctx.drawImage(c, x0, y0);
  }

  function drawDotTone(ctx, x0, y0, w, h, cell, covFn, col = PAL.sumi) {
    ctx.save(); ctx.fillStyle = col;
    const ang = Math.PI / 4, ca = Math.cos(ang), sa = Math.sin(ang);
    const cx = x0 + w * 0.5, cy = y0 + h * 0.5, diag = Math.ceil(Math.hypot(w, h) * 0.6);
    for (let gx = -diag; gx <= diag; gx += cell) {
      for (let gy = -diag; gy <= diag; gy += cell) {
        const px = cx + gx * ca - gy * sa, py = cy + gx * sa + gy * ca;
        if (px < x0 - cell || px > x0 + w + cell || py < y0 - cell || py > y0 + h + cell) continue;
        const cov = clamp(covFn(clamp((px - x0) / w), clamp((py - y0) / h)), 0, 0.7);
        if (cov < 0.04) continue;
        ctx.beginPath(); ctx.arc(px, py, Math.sqrt(cov / Math.PI) * cell * 0.74, 0, TAU); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawLineTone(ctx, x0, y0, w, h, step, angleDeg, covFn, col = PAL.sumi) {
    ctx.save(); ctx.strokeStyle = col;
    const ang = (angleDeg * Math.PI) / 180, dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    const cx = x0 + w * 0.5, cy = y0 + h * 0.5, rad = Math.hypot(w, h) * 0.65;
    for (let d = -rad; d <= rad; d += step) {
      const px = cx + nx * d, py = cy + ny * d;
      const cov = clamp(covFn(clamp((px - x0) / w), clamp((py - y0) / h)), 0, 0.9);
      if (cov < 0.08) continue;
      ctx.lineWidth = cov * step * 0.56;
      ctx.beginPath(); ctx.moveTo(px - dx * rad, py - dy * rad); ctx.lineTo(px + dx * rad, py + dy * rad); ctx.stroke();
    }
    ctx.restore();
  }

  function pinePad(ctx, cx, cy, rw, rh, seed = 1) {
    const R = mulberry(seed);
    ctx.beginPath();
    ctx.moveTo(cx - rw, cy + rh * 0.25);
    ctx.quadraticCurveTo(cx - rw * 0.6, cy - rh * 0.95, cx, cy - rh * 0.85);
    ctx.quadraticCurveTo(cx + rw * 0.65, cy - rh * 0.92, cx + rw, cy + rh * 0.22);
    ctx.quadraticCurveTo(cx, cy + rh * 0.52, cx - rw, cy + rh * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.save(); ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 2.0;
    for (let i = -3; i <= 3; i++) {
      const fx = cx + i * rw * 0.24, fy = cy - rh * (0.55 - Math.abs(i) * 0.08);
      for (let k = -2; k <= 2; k++) {
        const a = -Math.PI / 2 + k * 0.26 + (R() - 0.5) * 0.08;
        ctx.beginPath(); ctx.moveTo(fx, fy + 4); ctx.lineTo(fx + Math.cos(a) * (14 + R() * 8), fy + Math.sin(a) * (14 + R() * 8)); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawSeal(ctx, x, y, w, h, label, seed = 99) {
    ctx.save();
    ctx.fillStyle = PAL.beni; ctx.fillRect(x, y, w, h);
    const R = mulberry(seed);
    ctx.fillStyle = PAL.paper;
    for (let i = 0; i < 14; i++) ctx.fillRect(R() < 0.5 ? x + R() * 4 : x + w - R() * 4, y + R() * h, 2.5, 2.5);
    ctx.strokeStyle = PAL.paper; ctx.lineWidth = 2.1; ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    ctx.fillStyle = PAL.paper;
    ctx.font = `700 ${label.length > 2 ? Math.round(w * 0.34) : Math.round(w * 0.44)}px NST, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w * 0.5, y + h * 0.54, w - 12);
    ctx.restore();
  }

  function drawViewCartouche(ctx, cx, cy, cw, ch, tabLabel, lines, sealLabel) {
    ctx.save();
    ctx.fillStyle = PAL.cart; ctx.fillRect(cx, cy, cw, ch);
    ctx.fillStyle = PAL.beni; ctx.fillRect(cx, cy, cw, 46);
    ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 3; ctx.strokeRect(cx, cy, cw, ch);
    ctx.lineWidth = 1.2; ctx.strokeRect(cx - 4, cy - 4, cw + 8, ch + 8);
    ctx.fillStyle = PAL.paper; ctx.font = '700 18px NST, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(tabLabel, cx + cw / 2, cy + 24);
    ctx.fillStyle = PAL.sumi; ctx.font = '700 21px NST, sans-serif';
    const bodyTop = cy + 72, step = (ch - 88) / Math.max(1, lines.length);
    lines.forEach((ln, idx) => ctx.fillText(ln, cx + cw / 2, bodyTop + idx * step, cw - 10));
    drawSeal(ctx, cx + (cw - 48) / 2, cy + ch + 14, 48, 48, sealLabel, 71);
    ctx.restore();
  }

  function drawNarrationBox(ctx, x, y, w, h, lines, p = 1) {
    if (p <= 0.01) return;
    ctx.save();
    const sc = lerp(0.92, 1.0, eo(p));
    ctx.translate(x + w * 0.5, y + h * 0.5); ctx.scale(sc, sc); ctx.translate(-w * 0.5, -h * 0.5);
    ctx.fillStyle = PAL.sumi; ctx.fillRect(6, 6, w, h);
    ctx.fillStyle = PAL.cart; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 4.5; ctx.strokeRect(0, 0, w, h);
    ctx.fillStyle = PAL.sumi; ctx.font = '700 28px NST, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const step = 36, startY = h * 0.5 - ((lines.length - 1) * step) * 0.5;
    lines.forEach((ln, idx) => ctx.fillText(ln, 22, startY + idx * step));
    ctx.restore();
  }

  function drawThaiSFX(ctx, text, cx, cy, size, rotDeg, fillCol, age, seed = 1) {
    if (age < 0) return;
    const slam = age < 0.14 ? lerp(1.72, 1.0, eo(age / 0.14)) : 1.0;
    const stepFrame = Math.floor(age * 10);
    const R = mulberry(seed + stepFrame * 17);
    const bx = age > 0.14 ? (R() - 0.5) * 3.0 : 0;
    const by = age > 0.14 ? (R() - 0.5) * 3.0 : 0;
    ctx.save();
    ctx.translate(cx + bx, cy + by);
    ctx.rotate((rotDeg * Math.PI) / 180);
    ctx.scale(slam, slam);
    ctx.font = `700 ${size}px NST, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.miterLimit = 2;
    ctx.fillStyle = PAL.sumi; ctx.fillText(text, 7, 8);
    ctx.strokeStyle = PAL.sumi; ctx.lineWidth = size * 0.25; ctx.strokeText(text, 0, 0);
    ctx.strokeStyle = PAL.paper; ctx.lineWidth = size * 0.14; ctx.strokeText(text, 0, 0);
    ctx.fillStyle = fillCol; ctx.fillText(text, 0, 0);
    ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 2.5; ctx.strokeText(text, 0, 0);
    ctx.restore();
  }

  function waveOutlinePath(ctx, ox, oy, sc, gust = 0) {
    const P = (x, y) => [ox + x * sc, oy + y * sc];
    ctx.beginPath();
    let p = P(-340, 210); ctx.moveTo(p[0], p[1]);
    p = P(-190, 90); ctx.quadraticCurveTo(ox - 260 * sc, oy + 185 * sc, p[0], p[1]);
    p = P(-45, -145 - gust * 14); ctx.quadraticCurveTo(ox - 125 * sc, oy - 35 * sc, p[0], p[1]);
    p = P(130, -250 - gust * 18); ctx.quadraticCurveTo(ox + 35 * sc, oy - 235 * sc, p[0], p[1]);
    const claws = [
      [175, -310 - gust * 16, 145, -245],
      [215, -265, 255 + gust * 10, -328 - gust * 14],
      [268, -245, 325 + gust * 12, -280],
      [285, -195, 355 + gust * 10, -205],
      [255, -145, 315, -125],
    ];
    for (const [cx1, cy1, tx, ty] of claws) {
      let c1 = P(cx1, cy1), t = P(tx, ty);
      ctx.quadraticCurveTo(c1[0], c1[1], t[0], t[1]);
      let back = P(tx - 42, ty + 38);
      ctx.quadraticCurveTo(t[0] - 12 * sc, t[1] + 22 * sc, back[0], back[1]);
    }
    p = P(125, -55); ctx.quadraticCurveTo(ox + 195 * sc, oy - 85 * sc, p[0], p[1]);
    p = P(240, 210); ctx.quadraticCurveTo(ox + 150 * sc, oy + 80 * sc, p[0], p[1]);
    ctx.closePath();
  }

  // Pre-baked static panel backgrounds for buttery 30fps WebCodecs rendering!
  const BK = {};
  function bakePanels() {
    // P1 static layers: sky (g1), land (g2), key torii & cartouche (g0/g3)
    {
      const sky = mk(), sx = sky.getContext('2d');
      bokashiBand(sx, 54, 68, 972, 340, PAL.prus, PAL.skyL, 12);
      sx.globalCompositeOperation = 'destination-out';
      sx.beginPath(); sx.arc(240, 200, 48, 0, TAU); sx.fill();
      sx.globalCompositeOperation = 'source-over';
      sx.fillStyle = PAL.prus;
      sx.beginPath(); sx.arc(258, 192, 42, 0, TAU); sx.fill();
      inkify(sky, { grain: 0.15, baren: 0.25, speck: 0.24 });
      BK.p1Sky = sky;

      const land = mk(), lx = land.getContext('2d');
      lx.fillStyle = PAL.ai;
      lx.beginPath(); lx.moveTo(54, 385); lx.quadraticCurveTo(320, 330, 560, 378); lx.lineTo(1026, 370); lx.lineTo(1026, 550); lx.lineTo(54, 550); lx.closePath(); lx.fill();
      lx.fillStyle = PAL.greenD;
      lx.beginPath(); lx.moveTo(560, 550); lx.lineTo(640, 360); lx.quadraticCurveTo(840, 310, 1026, 335); lx.lineTo(1026, 550); lx.closePath(); lx.fill();
      pinePad(lx, 755, 315, 75, 34, 14);
      pinePad(lx, 845, 290, 92, 38, 19);
      pinePad(lx, 930, 325, 65, 30, 23);
      inkify(land, { grain: 0.12, baren: 0.26, speck: 0.24 });
      BK.p1Land = land;
    }
    // P2 static background (bokashi + 45deg dot screentone)
    {
      const c = mk(), x = c.getContext('2d');
      bokashiBand(x, 546, 510, 480, 465, PAL.prusD, PAL.sky, 33);
      inkify(c, { grain: 0.13, baren: 0.24, speck: 0.22 });
      drawDotTone(x, 546, 510, 480, 465, 8, (u, v) => clamp((u * 0.56 + (1 - v) * 0.34) - 0.10), PAL.sumi);
      BK.p2Bg = c;
    }
    // P3 static background (bokashi + diagonal speed line-tone)
    {
      const c = mk(), x = c.getContext('2d');
      bokashiBand(x, 54, 535, 468, 465, PAL.deep, PAL.prusL, 51);
      inkify(c, { grain: 0.14, baren: 0.24, speck: 0.24 });
      drawLineTone(x, 54, 535, 468, 465, 11, -32, (u, v) => clamp((1 - u) * 0.72 + v * 0.25), PAL.sumi);
      BK.p3Bg = c;
    }
    // P4 static background (bokashi + red sun disc + deep sea base)
    {
      const c = mk(), x = c.getContext('2d');
      bokashiBand(x, 54, 968, 972, 680, PAL.skyL, PAL.prus, 77);
      inkify(c, { grain: 0.14, baren: 0.24, speck: 0.22 });
      x.fillStyle = PAL.beni; x.beginPath(); x.arc(360, 1185, 86, 0, TAU); x.fill();
      x.fillStyle = PAL.deep; x.fillRect(54, 1465, 972, 185);
      drawDotTone(x, 54, 1440, 972, 206, 7, (u, v) => clamp(v * 0.65), PAL.sumi);
      BK.p4Bg = c;
    }
    // P4 Hero wave body baked once (rendered at 8fps slight gust offset during climax!)
    {
      const ox = 558, oy = 1348, sc = 1.32;
      const blk = mk(), bx = blk.getContext('2d');
      bx.save(); waveOutlinePath(bx, ox, oy, sc, 0); bx.clip();
      bx.fillStyle = PAL.deep; bx.fillRect(0, 0, W, H);
      bx.fillStyle = PAL.prus; waveOutlinePath(bx, ox - 24 * sc, oy - 30 * sc, sc * 0.96, 0); bx.fill();
      bx.fillStyle = PAL.prusL; waveOutlinePath(bx, ox - 48 * sc, oy - 65 * sc, sc * 0.9, 0); bx.fill();
      drawDotTone(bx, ox - 280 * sc, oy - 40 * sc, 560 * sc, 300 * sc, 7, (u, v) => clamp(v * 0.58 - u * 0.14), PAL.sumi);
      bx.strokeStyle = PAL.paper;
      for (let g = 0; g < 4; g++) {
        for (let l = 0; l < 3; l++) {
          bx.lineWidth = (3.4 - l * 0.7) * sc;
          bx.beginPath();
          const k = g * 28 + l * 9;
          bx.moveTo(ox + (-285 + k) * sc, oy + 195 * sc);
          bx.quadraticCurveTo(ox + (-140 + k * 0.8) * sc, oy + (-20 + l * 10) * sc, ox + (75 + k * 0.45) * sc, oy + (-175 + g * 24) * sc);
          bx.stroke();
        }
      }
      bx.fillStyle = PAL.paper;
      const foamPts = [[145, -245, 22], [175, -295, 16], [255, -318, 17], [318, -274, 15], [345, -200, 15], [305, -128, 14], [95, -220, 26], [35, -188, 22], [-25, -142, 18]];
      for (const [fx, fy, fr] of foamPts) { bx.beginPath(); bx.arc(ox + fx * sc, oy + fy * sc, fr * sc, 0, TAU); bx.fill(); }
      const R = mulberry(404);
      for (let i = 0; i < 42; i++) { bx.beginPath(); bx.arc(ox + (60 + R() * 310) * sc, oy + (-340 + R() * 210) * sc, (2 + R() * 6.5) * sc, 0, TAU); bx.fill(); }
      bx.restore();
      inkify(blk, { grain: 0.14, baren: 0.22, speck: 0.25 });
      BK.waveBody = blk;
    }
    // Quiet Dawn Aftermath Panel ("Ma / 間": alternate impressions — cool pale blue sky, calm horizon, brass bell)
    {
      const c = mk(), x = c.getContext('2d');
      bokashiBand(x, 120, 420, 840, 820, PAL.skyL, PAL.paper, 202);
      inkify(c, { grain: 0.12, baren: 0.22, speck: 0.20 });
      // Calm horizon water
      x.fillStyle = PAL.sky; x.fillRect(120, 1080, 840, 300);
      inkify(c, { grain: 0.08, baren: 0.15, speck: 0.15 });
      BK.maBg = c;
    }
  }

  function withPanelWipe(ctx, poly, openP, dir, drawFn) {
    if (openP <= 0.005) return;
    const p = eo(openP);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
    ctx.closePath();
    ctx.clip();

    // Reading-direction ink-in wipe + subtle directional content slam
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (const [px, py] of poly) { minX = Math.min(minX, px); maxX = Math.max(maxX, px); minY = Math.min(minY, py); maxY = Math.max(maxY, py); }
    const pw = maxX - minX, ph = maxY - minY;
    if (p < 0.999) {
      ctx.beginPath();
      if (dir === 'rtl') ctx.rect(maxX - pw * p, minY, pw * p, ph);
      else if (dir === 'ltr') ctx.rect(minX, minY, pw * p, ph);
      else ctx.rect(minX, minY, pw, ph * p);
      ctx.clip();
    }
    const slam = (1 - p) * 58;
    const sx = dir === 'rtl' ? slam : (dir === 'ltr' ? -slam : 0);
    const sy = dir === 'ttb' ? -slam : 0;
    ctx.translate(sx, sy);
    drawFn();
    ctx.restore();

    // Panel border draws cleanly around current wipe
    ctx.save();
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 6.5;
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  function drawFullPage(ctx, t, opts = {}) {
    const showAll = opts.showAll || false;
    ctx.drawImage(TX.paper, 0, 0);

    // Subtle step clock for woodblock living detail (8-10 fps)
    const step8 = Math.floor(t * 8) / 8;

    // 1. PANEL 1 (0.15s open; block-by-block printing reveal 0.15..1.8s!)
    const p1 = [[54, 68], [1026, 68], [1026, 488], [54, 540]];
    const p1Open = showAll ? 1 : ss((t - 0.12) / 0.16);
    withPanelWipe(ctx, p1, p1Open, 'rtl', () => {
      const skyP = showAll ? 1 : ss((t - 0.35) / 0.40);
      const landP = showAll ? 1 : ss((t - 0.72) / 0.40);
      const keyP = showAll ? 1 : ss((t - 1.05) / 0.38);
      const sealP = showAll ? 1 : ss((t - 1.42) / 0.25);

      if (skyP > 0.01) {
        ctx.save();
        const off = (1 - eo(skyP)) * 18;
        ctx.drawImage(BK.p1Sky, 2 + off, -1.5 - off * 0.4);
        ctx.restore();
      }
      ctx.fillStyle = PAL.paper;
      const drift = Math.sin(step8 * 0.9) * 14;
      ctx.beginPath();
      ctx.roundRect(110 + drift, 272, 520, 26, 13);
      ctx.roundRect(420 - drift * 0.8, 315, 490, 22, 11);
      ctx.fill();

      if (landP > 0.01) {
        const off = (1 - eo(landP)) * 16;
        ctx.drawImage(BK.p1Land, -1.8 - off, 1.6 + off * 0.5);
      }
      if (keyP > 0.01) {
        ctx.fillStyle = PAL.beni;
        ctx.fillRect(790, 250, 11, 105); ctx.fillRect(855, 250, 11, 105);
        ctx.fillRect(772, 248, 112, 13); ctx.fillRect(782, 272, 92, 9);
        ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 2.4; ctx.strokeRect(772, 248, 112, 13);

        // Glowing ochre shrine lantern with stepped candle flicker
        const flick = 1 + (Math.floor(t * 8) % 2 ? 0.05 : -0.04);
        ctx.fillStyle = PAL.ochre;
        ctx.fillRect(712, 322, 24 * flick, 34);
        ctx.beginPath(); ctx.moveTo(708, 320); ctx.lineTo(740, 320); ctx.lineTo(724, 306); ctx.closePath();
        ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 2.4; ctx.stroke();

        // Hanging brass wind-bell swaying gently
        const sw = Math.sin(step8 * 3.1) * 0.14;
        ctx.save(); ctx.translate(828, 281); ctx.rotate(sw);
        ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 20); ctx.stroke();
        ctx.fillStyle = PAL.ochre; ctx.beginPath(); ctx.arc(0, 22, 7, Math.PI, 0); ctx.lineTo(9, 32); ctx.lineTo(-9, 32); ctx.closePath(); ctx.fill();
        ctx.fillStyle = PAL.paper; ctx.fillRect(-3, 33, 6, 16);
        ctx.restore();
      }
      if (sealP > 0.01) {
        const sScale = sealP < 1 ? lerp(1.35, 1.0, eo(sealP)) : 1.0;
        ctx.save();
        ctx.translate(961, 200); ctx.scale(sScale, sScale); ctx.translate(-961, -200);
        drawViewCartouche(ctx, 924, 88, 74, 224, 'ตำนาน', ['กระ', 'ดิ่ง', 'ลม', 'พายุ'], 'พิมพ์');
        ctx.restore();
      }
    });

    // 2. PANEL 2 (4.5s open right-to-left: traveller turns sharply toward rising gale)
    const p2 = [[546, 535], [1026, 511], [1026, 945], [546, 971]];
    const p2Open = showAll ? 1 : ss((t - 4.5) / 0.16);
    withPanelWipe(ctx, p2, p2Open, 'rtl', () => {
      ctx.drawImage(BK.p2Bg, 0, 0);
      const bob = Math.sin(step8 * 5.0) * 3.5;
      ctx.fillStyle = PAL.ai;
      ctx.beginPath(); ctx.moveTo(645, 975); ctx.lineTo(685, 765 + bob); ctx.quadraticCurveTo(790, 740 + bob, 860, 795 + bob); ctx.lineTo(895, 975); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 3.5; ctx.stroke();

      ctx.fillStyle = PAL.ochre;
      ctx.beginPath(); ctx.moveTo(615, 748 + bob); ctx.quadraticCurveTo(765, 650 + bob, 915, 742 + bob); ctx.quadraticCurveTo(765, 770 + bob, 615, 748 + bob); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 3.2; ctx.stroke();

      // Trembling lantern
      const lx = 655 + (Math.floor(t * 10) % 2 ? 2.5 : -2.5);
      ctx.fillStyle = PAL.ochre; ctx.beginPath(); ctx.ellipse(lx, 845 + bob, 34, 46, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = PAL.beni; ctx.lineWidth = 4; ctx.stroke();

      // Boiling shock rays around traveller head (10 fps)
      const s10 = Math.floor(t * 10);
      const R = mulberry(111 + s10 * 13);
      ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 2.6;
      for (let i = 0; i < 14; i++) {
        const a = -0.3 + i * 0.15 + (R() - 0.5) * 0.05;
        ctx.beginPath(); ctx.moveTo(575 + Math.cos(a) * 45, 665 + Math.sin(a) * 45); ctx.lineTo(575 + Math.cos(a) * 145, 665 + Math.sin(a) * 145); ctx.stroke();
      }
      drawThaiSFX(ctx, 'กริ๊ง...!', 646, 608, 42, -8, PAL.cart, showAll ? 1 : t - 5.1, 21);
    });

    // 3. PANEL 3 (9.0s open: flapping sacred shimenawa + speed lines + omen balloon)
    const p3 = [[54, 563], [522, 538], [522, 972], [54, 997]];
    const p3Open = showAll ? 1 : ss((t - 9.0) / 0.16);
    withPanelWipe(ctx, p3, p3Open, 'rtl', () => {
      ctx.drawImage(BK.p3Bg, 0, 0);
      const wind = Math.sin(step8 * 12.0) * 14;
      ctx.strokeStyle = PAL.ochre; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(40, 745); ctx.quadraticCurveTo(260, 680 + wind * 0.3, 535, 790); ctx.stroke();
      ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(40, 739); ctx.quadraticCurveTo(260, 674 + wind * 0.3, 535, 784); ctx.stroke();

      const shides = [[165, 712], [295, 720], [420, 756]];
      shides.forEach(([sx, sy], idx) => {
        const fl = wind * (idx % 2 ? 1.2 : 0.8);
        ctx.fillStyle = PAL.paper;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 24 + fl, sy + 32); ctx.lineTo(sx + 6 + fl, sy + 44);
        ctx.lineTo(sx - 28 + fl * 1.4, sy + 82); ctx.lineTo(sx + 16 + fl, sy + 72); ctx.lineTo(sx + 26, sy + 20);
        ctx.closePath(); ctx.fill(); ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 2.6; ctx.stroke();
      });

      if (showAll || t > 9.45) {
        const bp = showAll ? 1 : eo((t - 9.45) / 0.18);
        ctx.save(); ctx.translate(245, 625); ctx.scale(bp, bp); ctx.translate(-245, -625);
        ctx.fillStyle = PAL.cart; ctx.beginPath(); ctx.ellipse(245, 625, 168, 46, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 4; ctx.stroke();
        ctx.fillStyle = PAL.sumi; ctx.font = '700 24px NST, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('ลมแรงผิดปกติ...!', 245, 627);
        ctx.restore();
      }
      drawThaiSFX(ctx, 'ฟู่—!', 410, 895, 48, -11, PAL.cart, showAll ? 1 : t - 10.1, 31);
    });

    // 4. PANEL 4 (16.0s Climax Breakout! + radial focus boil at 10fps)
    const p4 = [[54, 1020], [1026, 968], [1026, 1646], [54, 1646]];
    const p4Open = showAll ? 1 : ss((t - 15.95) / 0.14);
    withPanelWipe(ctx, p4, p4Open, 'ttb', () => {
      ctx.drawImage(BK.p4Bg, 0, 0);
      const s10 = Math.floor(t * 10);
      const R = mulberry(909 + s10 * 29);
      ctx.save(); ctx.strokeStyle = PAL.sumi;
      for (let i = 0; i < 88; i++) {
        const a = (i / 88) * TAU + (R() - 0.5) * 0.04;
        const rIn = 185 + R() * 145;
        ctx.lineWidth = 1.6 + R() * 4.2;
        ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * rIn, 1290 + Math.sin(a) * rIn); ctx.lineTo(540 + Math.cos(a) * 820, 1290 + Math.sin(a) * 820); ctx.stroke();
      }
      ctx.restore();
    });

    // Break-the-Frame (白フチ) Wave Crest slamming up through Panel 4 top gutter!
    if (showAll || t >= 16.02) {
      const surge = showAll ? 1 : eo((t - 16.02) / 0.22);
      const dy = (1 - surge) * 260;
      const ox = 558, oy = 1348 + dy, sc = 1.32;
      ctx.save();
      ctx.beginPath();
      ctx.rect(54, 68, 972, 955);
      ctx.rect(57.5, 968, 965, 674.5);
      ctx.clip();

      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      waveOutlinePath(ctx, ox, oy, sc, 0);
      ctx.strokeStyle = PAL.paper; ctx.lineWidth = 24; ctx.stroke();
      ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 7; ctx.stroke();
      ctx.restore();

      ctx.drawImage(BK.waveBody, 0, dy);
      waveOutlinePath(ctx, ox, oy, sc, 0);
      ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 3.2; ctx.stroke();

      // Crimson eye glint pulsing slightly
      const eyeGlow = 1 + Math.sin(step8 * 8) * 0.08;
      ctx.fillStyle = PAL.beni;
      ctx.beginPath(); ctx.ellipse(ox + 108 * sc, oy - 115 * sc, 20 * sc * eyeGlow, 10 * sc * eyeGlow, -0.22, 0, TAU); ctx.fill();
      ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = PAL.paper; ctx.beginPath(); ctx.arc(ox + 112 * sc, oy - 116 * sc, 4.5 * sc, 0, TAU); ctx.fill();
      ctx.restore();

      drawThaiSFX(ctx, 'ครืนนน!!', 822, 1086 + dy * 0.5, 86, -10, PAL.beni, showAll ? 1 : t - 16.12, 41);
    }

    // Narration box on Panel 1 border
    if (showAll || t >= 1.9) {
      drawNarrationBox(ctx, 78, 398, 410, 96, ['คืนเดือนดับ ณ ศาลเจ้าเก่า', 'กระดิ่งลมสั่นโดยไร้กระแสลม'], showAll ? 1 : (t - 1.9) / 0.22);
    }

    // Over-ink light fibres
    ctx.drawImage(TX.fiber, 0, 0);
  }

  function frame(t) {
    const ctx = mainCtx;
    ctx.clearRect(0, 0, W, H);

    // 1. IMPACT FRAME (2 exact frames at 30fps: t = 15.86..15.95s right before climax breakout!)
    if (t >= 15.86 && t < 15.95) {
      ctx.fillStyle = PAL.sumi; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = PAL.paper;
      const R = mulberry(777 + Math.floor(t * 30));
      for (let i = 0; i < 96; i++) {
        const a = (i / 96) * TAU;
        ctx.lineWidth = 2 + R() * 8;
        ctx.beginPath(); ctx.moveTo(540 + Math.cos(a) * 140, 1180 + Math.sin(a) * 140); ctx.lineTo(540 + Math.cos(a) * 1150, 1180 + Math.sin(a) * 1150); ctx.stroke();
      }
      ctx.fillStyle = PAL.beni; ctx.beginPath(); ctx.arc(540, 1180, 95, 0, TAU); ctx.fill();
      drawThaiSFX(ctx, 'เปรี้ยง!', 540, 960, 108, -6, PAL.paper, 0.05, 99);
      return;
    }

    // 2. QUIET PANEL ("Ma / 間", 19.20..20.80s): Stark minimal alternate-impression dawn frame, zero SFX
    if (t >= 19.20 && t < 20.80) {
      ctx.drawImage(TX.paper, 0, 0);
      const px = 120, py = 420, pw = 840, ph = 960;
      ctx.save();
      ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip();
      ctx.drawImage(BK.maBg, 0, 0);
      // Still calm wind-bell & stone shrine lantern in morning air
      ctx.fillStyle = PAL.sumiL; ctx.fillRect(496, 860, 88, 240);
      ctx.fillStyle = PAL.cart; ctx.fillRect(516, 888, 48, 56);
      ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 3; ctx.strokeRect(516, 888, 48, 56);
      ctx.beginPath(); ctx.moveTo(476, 860); ctx.lineTo(604, 860); ctx.lineTo(540, 812); ctx.closePath();
      ctx.fillStyle = PAL.sumi; ctx.fill();
      // Quiet wind-bell hanging completely still
      ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(760, 420); ctx.lineTo(760, 560); ctx.stroke();
      ctx.fillStyle = PAL.ochre; ctx.beginPath(); ctx.arc(760, 568, 18, Math.PI, 0); ctx.lineTo(784, 594); ctx.lineTo(736, 594); ctx.closePath(); ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 6; ctx.strokeRect(px, py, pw, ph);
      ctx.drawImage(TX.fiber, 0, 0);
      return;
    }

    // 3. Camera Framing & Guided Gutter Travel + Climax Shake + Final Full-Page Pull-back!
    let camX = W / 2, camY = H / 2, zoom = 1.0, roll = 0;
    if (t < 4.5) {
      // Gentle focus on Panel 1 then settle
      const p = ss(t / 4.2);
      camX = lerp(560, 540, p); camY = lerp(320, 440, p); zoom = lerp(1.24, 1.08, p);
    } else if (t < 9.0) {
      // Guide into Panel 2 (mid-right)
      const p = ss((t - 4.5) / 0.8);
      camX = lerp(540, 760, p); camY = lerp(440, 740, p); zoom = lerp(1.08, 1.38, p);
    } else if (t < 12.6) {
      // Guide RTL into Panel 3 (mid-left)
      const p = ss((t - 9.0) / 0.8);
      camX = lerp(760, 310, p); camY = lerp(740, 770, p); zoom = lerp(1.38, 1.38, p);
    } else if (t < 15.86) {
      // Escalation push toward shrine lantern / tension seam before impact
      const p = ss((t - 12.6) / 3.2);
      camX = lerp(310, 540, p); camY = lerp(770, 880, p); zoom = lerp(1.38, 1.56, p);
    } else if (t < 19.20) {
      // Climax breakout view + damped impact shake + subtle dramatic roll
      const dt = t - 16.0;
      const shake = dt >= 0 && dt < 0.7 ? Math.exp(-dt * 7.5) * 22 : 0;
      const sx = shake * Math.sin(dt * 95), sy = shake * Math.cos(dt * 83);
      camX = 540 + sx; camY = 1230 + sy;
      zoom = lerp(1.16, 1.06, ss((t - 16.0) / 2.2));
      roll = (dt < 0.5 ? lerp(-0.022, 0, ss(dt / 0.5)) : 0);
    } else {
      // 20.80..24.0s Pull-back to Full Page Spread + End Colophon
      const p = ss((t - 20.80) / 1.1);
      camX = 540; camY = lerp(960, 880, p); zoom = lerp(1.08, 0.86, p);
    }

    ctx.save();
    if (zoom !== 1.0 || roll !== 0) {
      ctx.fillStyle = '#161a22';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.translate(W / 2, H / 2);
    ctx.rotate(roll);
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);
    drawFullPage(ctx, t, { showAll: t >= 20.80 });
    ctx.restore();

    // End Colophon Card (21.3..24.0s) cleanly stamped below the pulled-back sheet
    if (t >= 21.3) {
      const ep = ss((t - 21.3) / 0.45);
      ctx.save();
      ctx.globalAlpha = ep;
      const bx = 110, by = 1650, bw = 860, bh = 160;
      ctx.fillStyle = PAL.cart; ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = PAL.sumi; ctx.lineWidth = 4; ctx.strokeRect(bx, by, bw, bh);
      ctx.lineWidth = 1.4; ctx.strokeRect(bx - 7, by - 7, bw + 14, bh + 14);
      drawSeal(ctx, bx + 26, by + 40, 78, 78, 'จบ', 88);
      ctx.fillStyle = PAL.sumi; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = '700 34px NST, sans-serif';
      ctx.fillText('อุกิโยเอะ ช่องมังงะ (ukiyoe-manga)', bx + 128, by + 58);
      ctx.font = '600 24px NST, sans-serif'; ctx.fillStyle = PAL.sumiL;
      ctx.fillText('เดโมสไตล์ใหม่ · วาดโค้ด 100% · 1080×1920 · 24 วินาที', bx + 128, by + 106);
      ctx.restore();
    }
  }

  // Procedural Japanese Audio: Hyoshigi clappers + Shamisen pulse/ostinato + Shakuhachi + Taiko + Foley + Silent Ma
  function scheduleAudio(ac, dur) {
    const master = ac.createGain();
    master.gain.setValueAtTime(0.86, 0);
    master.connect(ac.destination);

    // Silence envelope for Ma (19.20..20.80s)
    const env = ac.createGain();
    env.gain.setValueAtTime(1.0, 0);
    env.gain.setValueAtTime(1.0, 19.12);
    env.gain.linearRampToValueAtTime(0.0, 19.18);
    env.gain.setValueAtTime(0.0, 20.80);
    env.gain.linearRampToValueAtTime(1.0, 20.88);
    env.connect(master);

    function noiseBuf(sec) {
      const len = Math.floor(ac.sampleRate * sec), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    }
    const nb = noiseBuf(2.0);

    // Hyoshigi / dry wooden block clap
    function clap(at, amp = 0.22, f = 1480) {
      const s = ac.createBufferSource(); s.buffer = nb;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(f, at); bp.Q.setValueAtTime(7, at);
      const g = ac.createGain(); g.gain.setValueAtTime(amp, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
      s.connect(bp); bp.connect(g); g.connect(env); s.start(at); s.stop(at + 0.1);
    }

    // Shamisen pluck (bright metallic sawari twang)
    function shamisen(at, freq, len = 0.45, amp = 0.17) {
      const o1 = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
      o1.type = 'sawtooth'; o1.frequency.setValueAtTime(freq, at);
      o2.type = 'triangle'; o2.frequency.setValueAtTime(freq * 2.01, at);
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(2800, at); lp.frequency.exponentialRampToValueAtTime(620, at + len);
      g.gain.setValueAtTime(0.001, at); g.gain.linearRampToValueAtTime(amp, at + 0.007); g.gain.exponentialRampToValueAtTime(0.001, at + len);
      o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(env);
      o1.start(at); o2.start(at); o1.stop(at + len + 0.02); o2.stop(at + len + 0.02);
    }

    // Taiko drum hit
    function taiko(at, f0 = 118, f1 = 50, amp = 0.36, len = 0.52) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + 0.14);
      g.gain.setValueAtTime(amp, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
      o.connect(g); g.connect(env); o.start(at); o.stop(at + len + 0.02);
    }

    // Paper brush wipe foley
    function brushSwipe(at, amp = 0.14) {
      const s = ac.createBufferSource(); s.buffer = nb;
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(900, at); bp.frequency.linearRampToValueAtTime(2200, at + 0.14); bp.Q.setValueAtTime(1.8, at);
      const g = ac.createGain(); g.gain.setValueAtTime(0.001, at); g.gain.linearRampToValueAtTime(amp, at + 0.03); g.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
      s.connect(bp); bp.connect(g); g.connect(env); s.start(at); s.stop(at + 0.18);
    }

    // Wind-bell chime partials
    function bell(at, amp = 0.09) {
      [2360, 4720].forEach((fr, idx) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(fr, at);
        g.gain.setValueAtTime(amp / (idx + 1), at); g.gain.exponentialRampToValueAtTime(0.0008, at + 1.4);
        o.connect(g); g.connect(env); o.start(at); o.stop(at + 1.45);
      });
    }

    // Shakuhachi breathy tone (miyako-bushi D Eflat G A Bflat)
    function flute(at, freq, len, amp = 0.11) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(freq * 0.94, at); o.frequency.linearRampToValueAtTime(freq, at + 0.16);
      g.gain.setValueAtTime(0.001, at); g.gain.linearRampToValueAtTime(amp, at + 0.22);
      g.gain.setValueAtTime(amp, at + len - 0.25); g.gain.exponentialRampToValueAtTime(0.001, at + len);
      o.connect(g); g.connect(env); o.start(at); o.stop(at + len + 0.04);
    }

    // Panel open cues (brush swipe slightly ahead + clap on lock)
    [0.12, 4.5, 9.0, 15.95].forEach(t0 => { brushSwipe(Math.max(0, t0 - 0.05)); clap(t0); });
    bell(1.2, 0.08); bell(5.1, 0.11);

    // Miyako-bushi shamisen motif: slow pulse (0..9s) -> fast ostinato (9..15.8s)
    const scale = [146.83, 155.56, 196.0, 220.0, 233.08, 293.66]; // D Eb G A Bb D'
    for (let t0 = 0.6; t0 < 8.6; t0 += 0.8) {
      shamisen(t0, scale[Math.floor(t0 * 2) % 4], 0.55, 0.14);
    }
    for (let t0 = 9.1; t0 < 15.7; t0 += 0.36) {
      shamisen(t0, scale[(Math.floor(t0 * 3) % 5) + 1], 0.30, 0.17);
      taiko(t0, 110, 54, 0.18, 0.22);
    }

    // Shakuhachi phrases
    flute(1.4, 587.33, 2.8, 0.09);
    flute(5.4, 466.16, 2.5, 0.10);

    // Climax strike + rumble (15.86..19.0s)
    taiko(15.86, 155, 42, 0.50, 0.9);
    clap(15.88, 0.30, 1850);
    taiko(16.05, 130, 44, 0.44, 0.85);
    shamisen(16.12, 293.66, 0.9, 0.22);

    // 19.20..20.80s: Absolute Silence (Ma / 間) enforced by env gain = 0

    // Dawn resolution after Ma (20.85..23.8s)
    bell(20.88, 0.10);
    flute(21.0, 587.33, 2.4, 0.09);
    shamisen(21.45, 293.66, 1.8, 0.17);
    taiko(21.45, 105, 48, 0.26, 0.7);
  }

  async function init(cv) {
    mainCtx = cv.getContext('2d');
    buildTextures();
    bakePanels();
  }

  window.FILM = { DUR, init, frame, scheduleAudio };
})();
