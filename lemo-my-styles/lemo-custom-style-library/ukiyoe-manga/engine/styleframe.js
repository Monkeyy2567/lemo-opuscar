// Style Frame proof for Ukiyo-e Manga Panels (ukiyoe-manga) — 1080x1920 100% Canvas 2D
// Supports single-frame 1080x1920 ('manga') and side-by-side comparison ('vs': base ukiyoe left vs ukiyoe-manga right)
window.STYLEFRAME = (function () {
  const W = 1080, H = 1920;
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

  function fibers(x, w, h, n, col, a, lw, seed, len = 64) {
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
  function buildTextures() {
    if (TX.ready) return;
    // 1. Washi paper base (1080x1920)
    {
      const c = mk(), x = c.getContext('2d');
      const pw = 270, ph = 480, m = fbm(pw, ph, [70, 24, 8, 3], 17);
      const sm = mk(pw, ph), sx = sm.getContext('2d'), id = sx.createImageData(pw, ph);
      const [r, g, b] = hex(PAL.paper);
      for (let i = 0; i < pw * ph; i++) {
        const v = (m[i] - 0.5) * 22;
        id.data[i * 4] = r + v;
        id.data[i * 4 + 1] = g + v * 0.95;
        id.data[i * 4 + 2] = b + v * 0.8;
        id.data[i * 4 + 3] = 255;
      }
      sx.putImageData(id, 0, 0);
      x.imageSmoothingQuality = 'high';
      x.drawImage(sm, 0, 0, W, H);
      fibers(x, W, H, 5400, '#fbf6e9', 0.30, 1.0, 7, 58);
      fibers(x, W, H, 1600, '#c7b893', 0.16, 0.8, 8, 52);
      fibers(x, W, H, 170, '#f9f3e3', 0.34, 1.5, 9, 130);
      const R = mulberry(5);
      for (let i = 0; i < 85; i++) {
        x.fillStyle = `rgba(150,110,60,${0.03 + R() * 0.055})`;
        x.beginPath();
        x.arc(R() * W, R() * H, 0.7 + R() * 2.2, 0, TAU);
        x.fill();
      }
      const gr = x.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1280);
      gr.addColorStop(0, 'rgba(160,120,60,0)');
      gr.addColorStop(1, 'rgba(145,105,52,0.17)');
      x.fillStyle = gr;
      x.fillRect(0, 0, W, H);
      TX.paper = c;
    }
    // 2. Light over-ink fibres
    {
      const c = mk(), x = c.getContext('2d');
      fibers(x, W, H, 2800, '#f4ead4', 0.09, 0.85, 21, 55);
      fibers(x, W, H, 110, '#f4ead4', 0.13, 1.3, 22, 145);
      TX.fiber = c;
    }
    // 3. Goma-zuri speckles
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
    // 4. Woodgrain contour field
    {
      const gw = 1080, gh = 1920, m = fbm(gw / 2, gh / 2, [140, 44, 14], 41, [1, 0.45, 0.2]);
      const c = mk(gw, gh), x = c.getContext('2d'), id = x.createImageData(gw, gh);
      const knots = [[260, 290], [820, 740], [320, 1280], [870, 1490]];
      for (let y = 0; y < gh; y++) {
        for (let X = 0; X < gw; X++) {
          const i = y * gw + X;
          const mv = m[(y >> 1) * (gw >> 1) + (X >> 1)];
          let u = X * 0.032 + mv * 8.5 + Math.sin(y * 0.0024) * 1.3;
          for (const [kx, ky] of knots) {
            const d = Math.hypot(X - kx, (y - ky) * 0.5);
            u += 2.1 * Math.exp(-d * d / 5400);
          }
          const f = u - Math.floor(u);
          const d = Math.abs(f - 0.5) * 2;
          const line = d > 0.82 ? Math.pow((d - 0.82) / 0.18, 1.55) : 0;
          const band = 0.5 + 0.5 * Math.sin(u * 0.9);
          id.data[i * 4] = 24;
          id.data[i * 4 + 1] = 20;
          id.data[i * 4 + 2] = 30;
          id.data[i * 4 + 3] = (line * 0.85 + band * 0.26) * 255;
        }
      }
      x.putImageData(id, 0, 0);
      TX.grain = c;
    }
    // 5. Baren circular rubbing marks
    {
      const c = mk(), x = c.getContext('2d'), R = mulberry(61);
      x.filter = 'blur(7px)';
      x.lineCap = 'round';
      for (let i = 0; i < 240; i++) {
        const cx = R() * W, cy = R() * H, r = 40 + R() * 170, a0 = R() * TAU;
        x.strokeStyle = `rgba(0,0,0,${0.05 + R() * 0.12})`;
        x.lineWidth = 14 + R() * 38;
        x.beginPath();
        x.arc(cx, cy, r, a0, a0 + 1 + R() * 3.4);
        x.stroke();
      }
      for (let i = 0; i < 65; i++) {
        let px = R() * W, py = R() * H;
        x.strokeStyle = `rgba(0,0,0,${0.04 + R() * 0.08})`;
        x.lineWidth = 18 + R() * 28;
        x.beginPath();
        x.moveTo(px, py);
        for (let k = 0; k < 6; k++) {
          px += (k % 2 ? 1 : -1) * (30 + R() * 48);
          py += 55 + R() * 80;
          x.lineTo(px, py);
        }
        x.stroke();
      }
      x.filter = 'none';
      TX.baren = c;
    }
    TX.ready = true;
  }

  function inkify(c, { grain = 0.13, baren = 0.26, speck = 0.28, seedOffset = 0 } = {}) {
    const x = c.getContext('2d');
    x.save();
    if (grain) {
      x.globalCompositeOperation = 'source-atop';
      x.globalAlpha = grain;
      x.drawImage(TX.grain, seedOffset, 0, W, H);
    }
    if (baren) {
      x.globalCompositeOperation = 'destination-out';
      x.globalAlpha = baren;
      x.drawImage(TX.baren, 0, 0, W, H);
    }
    if (speck) {
      x.globalCompositeOperation = 'destination-out';
      x.globalAlpha = speck;
      x.drawImage(TX.speck, 0, 0, W, H);
    }
    x.restore();
  }

  // Per-pixel bokashi sky/water wipe (no vertical strips)
  function bokashiBand(ctx, x0, y0, w, h, topCol, botCol, seed = 101) {
    const c = mk(w, h), cx = c.getContext('2d'), id = cx.createImageData(w, h);
    const c1 = hex(topCol), c2 = hex(botCol);
    const R = mulberry(seed);
    const colNoise = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      colNoise[x] = Math.sin(x * 0.019 + seed) * 14 + Math.sin(x * 0.053) * 7 + (R() - 0.5) * 4;
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const edge = y + colNoise[x];
        const t = clamp(edge / h);
        const s = t * t * (3 - 2 * t);
        const i = (y * w + x) * 4;
        id.data[i] = lerp(c1[0], c2[0], s);
        id.data[i + 1] = lerp(c1[1], c2[1], s);
        id.data[i + 2] = lerp(c1[2], c2[2], s);
        id.data[i + 3] = Math.round(lerp(240, 24, s));
      }
    }
    cx.putImageData(id, 0, 0);
    ctx.drawImage(c, x0, y0);
  }

  // Carved sumi ink line with subtle organic width taper/jitter
  function carvedPath(ctx, pts, width = 3.0, col = PAL.sumi, closed = false) {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (closed) ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // 45-degree halftone screentone fill inside a vertical gradient ramp
  function drawDotTone(ctx, x0, y0, w, h, cell, covFn, col = PAL.sumi) {
    ctx.save();
    ctx.fillStyle = col;
    const ang = Math.PI / 4;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const cx = x0 + w * 0.5, cy = y0 + h * 0.5;
    const diag = Math.ceil(Math.hypot(w, h) * 0.6);
    for (let gx = -diag; gx <= diag; gx += cell) {
      for (let gy = -diag; gy <= diag; gy += cell) {
        const px = cx + gx * ca - gy * sa;
        const py = cy + gx * sa + gy * ca;
        if (px < x0 - cell || px > x0 + w + cell || py < y0 - cell || py > y0 + h + cell) continue;
        const u = clamp((px - x0) / w), v = clamp((py - y0) / h);
        const cov = clamp(covFn(u, v), 0, 0.72);
        if (cov < 0.04) continue;
        const r = Math.sqrt(cov / Math.PI) * cell * 0.74;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 45-degree or angled line-tone speed streaks
  function drawLineTone(ctx, x0, y0, w, h, step = 11, angleDeg = -22, covFn, col = PAL.sumi) {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineCap = 'butt';
    const ang = (angleDeg * Math.PI) / 180;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const nx = -dy, ny = dx;
    const cx = x0 + w * 0.5, cy = y0 + h * 0.5;
    const rad = Math.hypot(w, h) * 0.65;
    for (let d = -rad; d <= rad; d += step) {
      const px = cx + nx * d, py = cy + ny * d;
      const u = clamp((px - x0) / w), v = clamp((py - y0) / h);
      const cov = clamp(covFn(u, v), 0, 0.9);
      if (cov < 0.08) continue;
      ctx.lineWidth = cov * step * 0.58;
      ctx.beginPath();
      ctx.moveTo(px - dx * rad, py - dy * rad);
      ctx.lineTo(px + dx * rad, py + dy * rad);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Flat-topped pine foliage needle pad (ukiyoe rule: never semicircle parasol)
  function pinePad(ctx, cx, cy, rw, rh, seed = 1) {
    const R = mulberry(seed);
    ctx.beginPath();
    ctx.moveTo(cx - rw, cy + rh * 0.25);
    ctx.quadraticCurveTo(cx - rw * 0.6, cy - rh * 0.95, cx, cy - rh * 0.85);
    ctx.quadraticCurveTo(cx + rw * 0.65, cy - rh * 0.92, cx + rw, cy + rh * 0.22);
    ctx.quadraticCurveTo(cx, cy + rh * 0.52, cx - rw, cy + rh * 0.25);
    ctx.closePath();
    ctx.fill();
    // carved needle fans on top edge
    ctx.save();
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 2.0;
    for (let i = -3; i <= 3; i++) {
      const fx = cx + i * rw * 0.24, fy = cy - rh * (0.55 - Math.abs(i) * 0.08);
      for (let k = -2; k <= 2; k++) {
        const a = -Math.PI / 2 + k * 0.26 + (R() - 0.5) * 0.08;
        ctx.beginPath();
        ctx.moveTo(fx, fy + 4);
        ctx.lineTo(fx + Math.cos(a) * (14 + R() * 8), fy + Math.sin(a) * (14 + R() * 8));
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Woodblock vermilion seal stamp
  function drawSeal(ctx, x, y, w, h, label, seed = 99) {
    ctx.save();
    ctx.fillStyle = PAL.beni;
    ctx.fillRect(x, y, w, h);
    // chipped edge speckles
    const R = mulberry(seed);
    ctx.fillStyle = PAL.paper;
    for (let i = 0; i < 16; i++) {
      const ex = R() < 0.5 ? x + R() * 4 : x + w - R() * 4;
      const ey = y + R() * h;
      ctx.fillRect(ex, ey, 2.5, 2.5);
    }
    ctx.strokeStyle = PAL.paper;
    ctx.lineWidth = 2.2;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    ctx.fillStyle = PAL.paper;
    const fs = label.length > 2 ? Math.round(w * 0.34) : Math.round(w * 0.44);
    ctx.font = `700 ${fs}px NST, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w * 0.5, y + h * 0.54, w - 12);
    ctx.restore();
  }

  // Vertical Edo Cartouche with beni header tab, intact Thai syllable stack, and red seal
  function drawViewCartouche(ctx, cx, cy, cw, ch, tabLabel, lines, sealLabel) {
    ctx.save();
    ctx.fillStyle = PAL.cart;
    ctx.fillRect(cx, cy, cw, ch);
    ctx.fillStyle = PAL.beni;
    ctx.fillRect(cx, cy, cw, 46);
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 3;
    ctx.strokeRect(cx, cy, cw, ch);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - 4, cy - 4, cw + 8, ch + 8);

    ctx.fillStyle = PAL.paper;
    ctx.font = '700 18px NST, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tabLabel, cx + cw / 2, cy + 24);

    ctx.fillStyle = PAL.sumi;
    ctx.font = '700 21px NST, sans-serif';
    const bodyTop = cy + 72;
    const step = (ch - 88) / Math.max(1, lines.length);
    lines.forEach((ln, idx) => ctx.fillText(ln, cx + cw / 2, bodyTop + idx * step, cw - 10));

    drawSeal(ctx, cx + (cw - 48) / 2, cy + ch + 14, 48, 48, sealLabel, 71);
    ctx.restore();
  }

  // Manga Narration box with solid sumi offset shadow
  function drawNarrationBox(ctx, x, y, w, h, lines) {
    ctx.save();
    ctx.fillStyle = PAL.sumi;
    ctx.fillRect(x + 6, y + 6, w, h);
    ctx.fillStyle = PAL.cart;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 4.5;
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = PAL.sumi;
    ctx.font = '700 28px NST, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const step = 36;
    const startY = y + h * 0.5 - ((lines.length - 1) * step) * 0.5;
    lines.forEach((ln, idx) => ctx.fillText(ln, x + 22, startY + idx * step));
    ctx.restore();
  }

  // Thai brush/slam SFX with 3 layers: outer sumi -> washi rim -> fill
  function drawThaiSFX(ctx, text, cx, cy, size, rotDeg, fillCol = PAL.beni) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rotDeg * Math.PI) / 180);
    ctx.font = `700 ${size}px NST, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.fillStyle = PAL.sumi;
    ctx.fillText(text, 7, 8);
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = size * 0.25;
    ctx.strokeText(text, 0, 0);
    ctx.strokeStyle = PAL.paper;
    ctx.lineWidth = size * 0.14;
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = fillCol;
    ctx.fillText(text, 0, 0);
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 2.5;
    ctx.strokeText(text, 0, 0);
    ctx.restore();
  }

  // Shorts-safe bottom cream subtitle cartouche
  function drawSubtitleCartouche(ctx, text, fontSize = 31) {
    const x = 92, y = 1676, w = 896, h = 104;
    ctx.save();
    ctx.fillStyle = 'rgba(243, 231, 198, 0.96)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 3.2;
    ctx.strokeRect(x, y, w, h);
    ctx.lineWidth = 1.1;
    ctx.strokeRect(x - 6, y - 6, w + 12, h + 12);
    drawSeal(ctx, x + 20, y + 20, 56, 64, 'บท', 301);
    ctx.fillStyle = PAL.sumi;
    ctx.font = `700 ${fontSize}px NST, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 94, y + h * 0.52, w - 116);
    ctx.restore();
  }

  // Woodblock wave polygon helper (shared by both base & manga panel breakout!)
  function waveOutlinePath(ctx, ox, oy, sc) {
    const P = (x, y) => [ox + x * sc, oy + y * sc];
    ctx.beginPath();
    let p = P(-340, 210); ctx.moveTo(p[0], p[1]);
    p = P(-190, 90); ctx.quadraticCurveTo(ox - 260 * sc, oy + 185 * sc, p[0], p[1]);
    p = P(-45, -145); ctx.quadraticCurveTo(ox - 125 * sc, oy - 35 * sc, p[0], p[1]);
    p = P(130, -250); ctx.quadraticCurveTo(ox + 35 * sc, oy - 235 * sc, p[0], p[1]);
    const claws = [
      [175, -310, 145, -245],
      [215, -265, 255, -328],
      [268, -245, 325, -280],
      [285, -195, 355, -205],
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

  function drawHeroWaveWithBreakout(ctx, ox, oy, sc, withHalo = true, withMangaTone = true) {
    // When breaking out from Panel 4, allow top & upper-right crest above y=1040, keep lower body clipped inside Panel 4 bounds
    ctx.save();
    if (withHalo) {
      ctx.beginPath();
      ctx.rect(54, 68, 972, 955); // upper page open for breakout!
      ctx.rect(57.5, 968, 965, 674.5); // keep lower body strictly inside Panel 4
      ctx.clip();

      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      waveOutlinePath(ctx, ox, oy, sc);
      ctx.strokeStyle = PAL.paper;
      ctx.lineWidth = 24;
      ctx.stroke();
      ctx.strokeStyle = PAL.sumi;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.restore();
    }

    const blk = mk();
    const bx = blk.getContext('2d');
    bx.save();
    waveOutlinePath(bx, ox, oy, sc);
    bx.clip();

    bx.fillStyle = PAL.deep;
    bx.fillRect(0, 0, W, H);
    bx.fillStyle = PAL.prus;
    waveOutlinePath(bx, ox - 24 * sc, oy - 30 * sc, sc * 0.96);
    bx.fill();
    bx.fillStyle = PAL.prusL;
    waveOutlinePath(bx, ox - 48 * sc, oy - 65 * sc, sc * 0.9);
    bx.fill();
    if (withMangaTone) {
      drawDotTone(bx, ox - 280 * sc, oy - 40 * sc, 560 * sc, 300 * sc, 7, (u, v) => clamp(v * 0.58 - u * 0.14), PAL.sumi);
    }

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
    const foamPts = [
      [145, -245, 22], [175, -295, 16], [255, -318, 17], [318, -274, 15],
      [345, -200, 15], [305, -128, 14], [95, -220, 26], [35, -188, 22], [-25, -142, 18],
    ];
    for (const [fx, fy, fr] of foamPts) {
      bx.beginPath();
      bx.arc(ox + fx * sc, oy + fy * sc, fr * sc, 0, TAU);
      bx.fill();
    }
    const R = mulberry(404);
    for (let i = 0; i < 42; i++) {
      const sx = ox + (60 + R() * 310) * sc, sy = oy + (-340 + R() * 210) * sc;
      bx.beginPath();
      bx.arc(sx, sy, (2 + R() * 6.5) * sc, 0, TAU);
      bx.fill();
    }
    bx.restore();

    inkify(blk, { grain: 0.14, baren: 0.22, speck: 0.25, seedOffset: 40 });
    ctx.drawImage(blk, 0, 0);

    ctx.save();
    waveOutlinePath(ctx, ox, oy, sc);
    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 3.2;
    ctx.stroke();

    if (withMangaTone) {
      ctx.fillStyle = PAL.beni;
      ctx.beginPath();
      ctx.ellipse(ox + 108 * sc, oy - 115 * sc, 20 * sc, 10 * sc, -0.22, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = PAL.sumi;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = PAL.paper;
      ctx.beginPath();
      ctx.arc(ox + 112 * sc, oy - 116 * sc, 4.5 * sc, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  // Draw one quadrilateral manga panel cleanly (clipping interior + double ink frame)
  function withPanel(ctx, poly, drawFn) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
    ctx.closePath();
    ctx.clip();
    drawFn();
    ctx.restore();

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

  // Render the full 1080x1920 Ukiyo-e Manga Style Frame
  function renderMangaFrame() {
    buildTextures();
    const out = mk();
    const ctx = out.getContext('2d');
    ctx.drawImage(TX.paper, 0, 0);

    // — PANEL 1 (Top Wide Establish: Coastal Shrine Horizon + Edo Cartouche) —
    const p1 = [[54, 68], [1026, 68], [1026, 488], [54, 540]];
    withPanel(ctx, p1, () => {
      const bSky = mk(), sx = bSky.getContext('2d');
      bokashiBand(sx, 54, 68, 972, 340, PAL.prus, PAL.skyL, 12);
      sx.globalCompositeOperation = 'destination-out';
      sx.beginPath();
      sx.arc(240, 200, 48, 0, TAU);
      sx.fill();
      sx.globalCompositeOperation = 'source-over';
      sx.fillStyle = PAL.prus;
      sx.beginPath();
      sx.arc(258, 192, 42, 0, TAU);
      sx.fill();
      inkify(bSky, { grain: 0.15, baren: 0.25, speck: 0.25 });
      ctx.drawImage(bSky, 2, -1.5);

      ctx.fillStyle = PAL.paper;
      ctx.beginPath();
      ctx.roundRect(110, 272, 520, 26, 13);
      ctx.roundRect(420, 315, 490, 22, 11);
      ctx.fill();

      const bLand = mk(), lx = bLand.getContext('2d');
      lx.fillStyle = PAL.ai;
      lx.beginPath();
      lx.moveTo(54, 385);
      lx.quadraticCurveTo(320, 330, 560, 378);
      lx.lineTo(1026, 370);
      lx.lineTo(1026, 550);
      lx.lineTo(54, 550);
      lx.closePath();
      lx.fill();

      lx.fillStyle = PAL.greenD;
      lx.beginPath();
      lx.moveTo(560, 550);
      lx.lineTo(640, 360);
      lx.quadraticCurveTo(840, 310, 1026, 335);
      lx.lineTo(1026, 550);
      lx.closePath();
      lx.fill();

      pinePad(lx, 755, 315, 75, 34, 14);
      pinePad(lx, 845, 290, 92, 38, 19);
      pinePad(lx, 930, 325, 65, 30, 23);
      inkify(bLand, { grain: 0.12, baren: 0.28, speck: 0.24, seedOffset: 80 });
      ctx.drawImage(bLand, -1.8, 1.6);

      ctx.fillStyle = PAL.beni;
      ctx.fillRect(790, 250, 11, 105);
      ctx.fillRect(855, 250, 11, 105);
      ctx.fillRect(772, 248, 112, 13);
      ctx.fillRect(782, 272, 92, 9);
      carvedPath(ctx, [[772, 248], [884, 248], [884, 261], [772, 261]], 2.5, PAL.sumi, true);

      ctx.fillStyle = PAL.ochre;
      ctx.fillRect(712, 322, 24, 34);
      carvedPath(ctx, [[708, 320], [740, 320], [724, 306]], 2.5, PAL.sumi, true);

      drawViewCartouche(ctx, 924, 88, 74, 224, 'ตำนาน', ['ยาม', 'คลื่น', 'คืน', 'ฝั่ง'], 'พิมพ์');
    });

    // — PANEL 2 (Mid-Right: Traveller turns in alarm, 45° dot screentone + lantern glow) —
    const p2 = [[546, 535], [1026, 511], [1026, 945], [546, 971]];
    withPanel(ctx, p2, () => {
      const b2 = mk(), x2 = b2.getContext('2d');
      bokashiBand(x2, 546, 510, 480, 465, PAL.prusD, PAL.sky, 33);
      inkify(b2, { grain: 0.13, baren: 0.25, speck: 0.22 });
      ctx.drawImage(b2, 1.5, -1.2);

      drawDotTone(ctx, 546, 510, 480, 465, 8, (u, v) => clamp((u * 0.55 + (1 - v) * 0.35) - 0.12), PAL.sumi);

      ctx.fillStyle = PAL.ai;
      ctx.beginPath();
      ctx.moveTo(645, 975);
      ctx.lineTo(685, 765);
      ctx.quadraticCurveTo(790, 740, 860, 795);
      ctx.lineTo(895, 975);
      ctx.closePath();
      ctx.fill();
      carvedPath(ctx, [[645, 975], [685, 765], [860, 795], [895, 975]], 3.5, PAL.sumi);

      ctx.fillStyle = PAL.ochre;
      ctx.beginPath();
      ctx.moveTo(615, 748);
      ctx.quadraticCurveTo(765, 650, 915, 742);
      ctx.quadraticCurveTo(765, 770, 615, 748);
      ctx.closePath();
      ctx.fill();
      carvedPath(ctx, [[615, 748], [765, 675], [915, 742], [765, 762]], 3.2, PAL.sumi, true);

      ctx.fillStyle = PAL.ochre;
      ctx.beginPath();
      ctx.ellipse(655, 845, 34, 46, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = PAL.beni;
      ctx.lineWidth = 4;
      ctx.stroke();
      carvedPath(ctx, [[622, 845], [688, 845], [626, 825], [684, 825], [626, 865], [684, 865]], 1.8, PAL.sumi);

      ctx.strokeStyle = PAL.sumi;
      ctx.lineWidth = 2.6;
      for (let i = 0; i < 14; i++) {
        const a = -0.3 + i * 0.15;
        ctx.beginPath();
        ctx.moveTo(575 + Math.cos(a) * 45, 665 + Math.sin(a) * 45);
        ctx.lineTo(575 + Math.cos(a) * 145, 665 + Math.sin(a) * 145);
        ctx.stroke();
      }

      drawThaiSFX(ctx, 'กึก...!', 640, 608, 42, -8, PAL.cart);
    });

    // — PANEL 3 (Mid-Left: Snapping Shrine Rope + Speed Line-Tone) —
    const p3 = [[54, 563], [522, 538], [522, 972], [54, 997]];
    withPanel(ctx, p3, () => {
      const b3 = mk(), x3 = b3.getContext('2d');
      bokashiBand(x3, 54, 535, 468, 465, PAL.deep, PAL.prusL, 51);
      inkify(b3, { grain: 0.14, baren: 0.24, speck: 0.26 });
      ctx.drawImage(b3, -1.6, 1.4);

      drawLineTone(ctx, 54, 535, 468, 465, 11, -32, (u, v) => clamp((1 - u) * 0.72 + v * 0.25), PAL.sumi);

      ctx.strokeStyle = PAL.ochre;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(40, 745);
      ctx.quadraticCurveTo(260, 680, 535, 790);
      ctx.stroke();
      carvedPath(ctx, [[40, 739], [260, 674], [535, 784]], 2.8, PAL.sumi);

      const shides = [[165, 712], [295, 720], [420, 756]];
      for (const [sx, sy] of shides) {
        ctx.fillStyle = PAL.paper;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - 24, sy + 32);
        ctx.lineTo(sx + 6, sy + 44);
        ctx.lineTo(sx - 28, sy + 82);
        ctx.lineTo(sx + 16, sy + 72);
        ctx.lineTo(sx + 26, sy + 20);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = PAL.sumi;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }

      ctx.fillStyle = PAL.cart;
      ctx.beginPath();
      ctx.ellipse(245, 625, 165, 46, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = PAL.sumi;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = PAL.sumi;
      ctx.font = '700 25px NST, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('อย่าก้าวข้ามเขตหิน...', 245, 627);
    });

    // — PANEL 4 (Lower Hero Climax: Banded Sea + Radial Focus Lines; Hero Wave breaks frame!) —
    const p4 = [[54, 1020], [1026, 968], [1026, 1646], [54, 1646]];
    withPanel(ctx, p4, () => {
      const b4 = mk(), x4 = b4.getContext('2d');
      bokashiBand(x4, 54, 968, 972, 680, PAL.skyL, PAL.prus, 77);
      inkify(b4, { grain: 0.14, baren: 0.24, speck: 0.22 });
      ctx.drawImage(b4, 0, 0);

      ctx.fillStyle = PAL.beni;
      ctx.beginPath();
      ctx.arc(360, 1185, 86, 0, TAU);
      ctx.fill();

      ctx.save();
      ctx.strokeStyle = PAL.sumi;
      const R = mulberry(909);
      for (let i = 0; i < 88; i++) {
        const a = (i / 88) * TAU + (R() - 0.5) * 0.03;
        const rIn = 185 + R() * 145;
        ctx.lineWidth = 1.6 + R() * 4.2;
        ctx.beginPath();
        ctx.moveTo(540 + Math.cos(a) * rIn, 1290 + Math.sin(a) * rIn);
        ctx.lineTo(540 + Math.cos(a) * 820, 1290 + Math.sin(a) * 820);
        ctx.stroke();
      }
      ctx.restore();

      ctx.fillStyle = PAL.deep;
      ctx.fillRect(54, 1465, 972, 185);
      drawDotTone(ctx, 54, 1440, 972, 206, 7, (u, v) => clamp(v * 0.65), PAL.sumi);
    });

    // — SIGNATURE BREAK-THE-FRAME (白フチ): Upper crest & claws burst cleanly UP into gutters! —
    drawHeroWaveWithBreakout(ctx, 558, 1348, 1.32, true, true);

    drawNarrationBox(ctx, 78, 398, 390, 96, ['คืนเดือนดับ ณ ผาศักดิ์สิทธิ์', 'เสียงคลื่นคำรามผิดธรรมชาติ']);
    drawThaiSFX(ctx, 'ครืนนน!!', 822, 1086, 86, -10, PAL.beni);

    drawSubtitleCartouche(ctx, 'ทันใดนั้น เกลียวคลื่นมืดก็พุ่งทะลุกรอบคำสาปขึ้นมา!', 31);
    ctx.drawImage(TX.fiber, 0, 0);

    ctx.fillStyle = 'rgba(35,31,28,0.45)';
    ctx.font = '600 18px NST, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('UKIYOE-MANGA · อุกิโยเอะ ช่องมังงะ (1080×1920 STYLE FRAME)', W / 2, 1874);

    return out;
  }

  // Render pure Base Ukiyo-e equivalent (1080x1920) for side-by-side comparison
  function renderBaseUkiyoFrame() {
    buildTextures();
    const out = mk();
    const ctx = out.getContext('2d');
    ctx.drawImage(TX.paper, 0, 0);

    const px = 64, py = 74, pw = 952, ph = 1560;
    ctx.save();
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();

    const bSky = mk(), sx = bSky.getContext('2d');
    bokashiBand(sx, px, py, pw, 720, PAL.prus, PAL.skyL, 19);
    inkify(bSky, { grain: 0.14, baren: 0.25, speck: 0.25 });
    ctx.drawImage(bSky, 2, -1.5);

    ctx.fillStyle = PAL.paper;
    ctx.beginPath();
    ctx.roundRect(120, 420, 610, 32, 16);
    ctx.roundRect(380, 480, 560, 26, 13);
    ctx.fill();

    const bLand = mk(), lx = bLand.getContext('2d');
    lx.fillStyle = PAL.greenD;
    lx.beginPath();
    lx.moveTo(640, 960);
    lx.lineTo(720, 620);
    lx.quadraticCurveTo(880, 580, 1020, 600);
    lx.lineTo(1020, 960);
    lx.closePath();
    lx.fill();
    pinePad(lx, 845, 575, 86, 36, 19);
    inkify(bLand, { grain: 0.12, baren: 0.28, speck: 0.24, seedOffset: 80 });
    ctx.drawImage(bLand, -1.8, 1.6);

    ctx.fillStyle = PAL.beni;
    ctx.fillRect(820, 520, 10, 90);
    ctx.fillRect(878, 520, 10, 90);
    ctx.fillRect(804, 518, 98, 12);

    ctx.fillStyle = PAL.ai;
    ctx.fillRect(px, 950, pw, 690);
    drawHeroWaveWithBreakout(ctx, 470, 1280, 1.02, false, false);

    // Traditional small ukiyoe traveller (flat indigo cloak + straw hat + bamboo staff)
    ctx.fillStyle = PAL.ai;
    ctx.beginPath();
    ctx.moveTo(844, 922);
    ctx.lineTo(855, 830);
    ctx.lineTo(892, 830);
    ctx.lineTo(902, 922);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PAL.ochre;
    ctx.beginPath();
    ctx.moveTo(834, 830);
    ctx.quadraticCurveTo(873, 788, 912, 830);
    ctx.closePath();
    ctx.fill();
    carvedPath(ctx, [[834, 830], [873, 795], [912, 830]], 2.4, PAL.sumi, true);

    drawViewCartouche(ctx, 922, 104, 72, 224, 'ตำนาน', ['ยาม', 'คลื่น', 'คืน', 'ฝั่ง'], 'พิมพ์');

    ctx.restore();

    ctx.strokeStyle = PAL.sumi;
    ctx.lineWidth = 4.2;
    ctx.strokeRect(px, py, pw, ph);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(px - 8, py - 8, pw + 16, ph + 16);

    drawSubtitleCartouche(ctx, 'ฐานเดิม (ukiyoe): ภาพพิมพ์เดี่ยว ไม่มีช่องมังงะ/SFX', 28);
    ctx.drawImage(TX.fiber, 0, 0);
    ctx.fillStyle = 'rgba(35,31,28,0.45)';
    ctx.font = '600 18px NST, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BASE: UKIYOE (ภาพพิมพ์เดี่ยว)', W / 2, 1874);
    return out;
  }

  return { W, H, renderMangaFrame, renderBaseUkiyoFrame };
})();
