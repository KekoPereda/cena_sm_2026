/* =====================================================================
   BACKGROUND — escenario permanente en Canvas
   Capas: cielo → estrellas → sol → skyline → suelo/reflejo → cuadrícula
          → horizonte → palmeras
   El escenario nunca se reinicia: cada diapositiva solo pide una
   interpolación suave hacia nuevos colores / posiciones.
   ===================================================================== */
window.SM = window.SM || {};

(function () {
  'use strict';

  const W = 1920, H = 1080, HZ = 700;
  const TAU = Math.PI * 2;

  let canvas, ctx, res = 1;
  let clock = 0;
  let sunCv, sunCx, sunRes = 1;
  let cityCv, cityScale = 1.5;
  const stars = [];
  const palms = [];
  let pulse = 0;

  const opts = { gridSpeed: 1, sun: true, palms: true, city: true, low: false };
  const vis = { sun: 1, palms: 1, city: 1 };

  /* ---------- color helpers ---------- */
  function hex(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

  /* ---------- estado de escena (interpolado) ---------- */
  const S = {
    sky0: hex('#060820'), sky1: hex('#1d0c4a'), sky2: hex('#6d1a6c'),
    horizon: hex('#FF5CA8'), grid: hex('#FF5CA8'), grid2: hex('#BC6CFF'), glow: hex('#FF8736'),
    sun0: hex('#FFE27A'), sun1: hex('#FF8736'), sun2: hex('#FF5CA8'), sun3: hex('#8B3CE0'),
    sunX: 960, sunY: 690, sunR: 390, sunA: 1,
    gridA: 1, palmsA: 1, cityA: 1, cam: 0,
    bright: 0.3, hz: 0
  };
  let anims = [];

  function tweenKey(key, to, dur, delay) {
    anims = anims.filter(a => a.key !== key);
    const from = Array.isArray(S[key]) ? S[key].slice() : S[key];
    anims.push({ key, from, to, start: clock + (delay || 0), dur: Math.max(0.001, dur) });
  }

  function updateAnims() {
    for (let i = anims.length - 1; i >= 0; i--) {
      const a = anims[i];
      const k = (clock - a.start) / a.dur;
      if (k < 0) continue;
      const e = ease(clamp01(k));
      S[a.key] = Array.isArray(a.from) ? mix(a.from, a.to, e) : a.from + (a.to - a.from) * e;
      if (k >= 1) anims.splice(i, 1);
    }
  }

  /* ---------- construcción ---------- */
  function buildStars() {
    stars.length = 0;
    for (let i = 0; i < 170; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.pow(Math.random(), 1.4) * HZ * 0.85,
        r: Math.random() < 0.85 ? 1 : 2,
        ph: Math.random() * TAU,
        sp: 0.3 + Math.random() * 1.2,
        a: 0.25 + Math.random() * 0.55
      });
    }
  }

  function buildCity() {
    const cw = W + 320, ch = 270;
    cityCv = document.createElement('canvas');
    cityCv.width = cw * cityScale; cityCv.height = ch * cityScale;
    const c = cityCv.getContext('2d');
    c.scale(cityScale, cityScale);
    const center = cw / 2;

    function layer(color, rim, maxH, minW, maxW, windows, seedShift) {
      let x = -10 + seedShift;
      while (x < cw) {
        const w = minW + Math.random() * (maxW - minW);
        const d = Math.abs(x + w / 2 - center) / center;           // 0 centro → 1 extremos
        const hgt = (18 + Math.pow(d, 1.3) * maxH) * (0.55 + Math.random() * 0.55);
        const top = ch - hgt;
        c.fillStyle = color;
        c.beginPath();
        const style = Math.random();
        if (style < 0.22 && hgt > 70) {                               // escalonado art-déco
          const s1 = w * 0.18, s2 = hgt * 0.12;
          c.moveTo(x, ch); c.lineTo(x, top + s2 * 2); c.lineTo(x + s1, top + s2 * 2);
          c.lineTo(x + s1, top + s2); c.lineTo(x + s1 * 2, top + s2); c.lineTo(x + s1 * 2, top);
          c.lineTo(x + w - s1 * 2, top); c.lineTo(x + w - s1 * 2, top + s2); c.lineTo(x + w - s1, top + s2);
          c.lineTo(x + w - s1, top + s2 * 2); c.lineTo(x + w, top + s2 * 2); c.lineTo(x + w, ch);
        } else if (style < 0.32 && hgt > 90) {                        // torre con antena
          c.rect(x, top, w, hgt);
          c.rect(x + w / 2 - 1.5, top - 34, 3, 34);
        } else if (style < 0.42) {                                    // techo inclinado
          c.moveTo(x, ch); c.lineTo(x, top + 14); c.lineTo(x + w, top); c.lineTo(x + w, ch);
        } else {
          c.rect(x, top, w, hgt);
        }
        c.fill();
        // filo de luz superior
        c.fillStyle = rim;
        c.fillRect(x, top, w, 1.2);
        // ventanas
        if (windows) {
          for (let wy = top + 8; wy < ch - 6; wy += 9) {
            for (let wx = x + 5; wx < x + w - 5; wx += 8) {
              if (Math.random() < 0.13) {
                const r = Math.random();
                c.fillStyle = r < 0.4 ? 'rgba(255,184,107,.75)' : r < 0.7 ? 'rgba(0,240,255,.6)' : 'rgba(255,92,168,.65)';
                c.fillRect(wx, wy, 3, 4);
              }
            }
          }
        }
        x += w + (Math.random() < 0.3 ? Math.random() * 14 : 0);
      }
    }
    layer('#2a1352', 'rgba(255,92,168,.28)', 230, 40, 110, false, 0);
    layer('#130a2e', 'rgba(255,140,200,.4)', 190, 28, 80, true, 17);
  }

  function buildPalms() {
    palms.length = 0;
    const left = [
      { x: 520, y: 742, h: 235, lean: 0.06, d: 0.32 },
      { x: 330, y: 1040, h: 650, lean: 0.09, d: 0.72 },
      { x: -70, y: 1090, h: 760, lean: 0.26, d: 0.86 },
      { x: 80, y: 1120, h: 950, lean: 0.15, d: 1 }
    ];
    left.forEach((p, i) => {
      palms.push(Object.assign({}, p, { ph: Math.random() * TAU, fr: 8 + (i % 2) }));
      palms.push(Object.assign({}, p, { x: W - p.x + (i === 0 ? 30 : 0), lean: -p.lean * (i === 2 ? 0.8 : 1), h: p.h * (0.94 + Math.random() * 0.1), ph: Math.random() * TAU, fr: 9 - (i % 2) }));
    });
    palms.sort((a, b) => a.d - b.d);
  }

  /* ---------- capas ---------- */
  function drawSky() {
    const m = 0.5 + 0.5 * Math.sin(clock * 0.045);
    const m2 = 0.5 + 0.5 * Math.sin(clock * 0.031 + 1.7);
    const s1 = mix(S.sky1, S.grid2, 0.12 * m);
    const s2 = mix(S.sky1, S.sky2, 0.35 + 0.65 * S.hz);
    const hzc = mix(s2, S.horizon, 0.55 * S.hz);
    const g = ctx.createLinearGradient(0, 0, 0, HZ);
    g.addColorStop(0, rgb(S.sky0));
    g.addColorStop(0.48, rgb(s1));
    g.addColorStop(0.84, rgb(s2));
    g.addColorStop(1, rgb(hzc));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, HZ + 1);

    // luz ambiental difusa que deriva muy lentamente
    const bx = 420 + Math.sin(clock * 0.05) * 220, by = 260 + Math.cos(clock * 0.04) * 60;
    let rg = ctx.createRadialGradient(bx, by, 0, bx, by, 760);
    rg.addColorStop(0, rgba(S.horizon, 0.12 * m2));
    rg.addColorStop(1, rgba(S.horizon, 0));
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, HZ);
    const cx = 1500 + Math.cos(clock * 0.037) * 200;
    rg = ctx.createRadialGradient(cx, 200, 0, cx, 200, 700);
    rg.addColorStop(0, rgba(S.grid2, 0.1 * (1 - m2 * 0.5)));
    rg.addColorStop(1, rgba(S.grid2, 0));
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, HZ);
  }

  function drawStars() {
    ctx.fillStyle = '#f4f7ff';
    const ox = S.cam * -0.04;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      ctx.globalAlpha = s.a * (0.55 + 0.45 * Math.sin(clock * s.sp + s.ph)) * (0.4 + 0.6 * (1 - S.hz * 0.3));
      ctx.fillRect((s.x + ox + W) % W, s.y, s.r, s.r);
    }
    ctx.globalAlpha = 1;
  }

  function drawSun() {
    const a = S.sunA * vis.sun * (0.25 + 0.75 * S.hz);
    if (a < 0.01) return;
    const R = S.sunR;
    const cx = S.sunX - S.cam * 0.1;
    const cy = S.sunY + Math.sin(clock * 0.21) * 2.5;
    const breathe = 0.86 + 0.14 * Math.sin(clock * 0.55) + pulse * 0.4;

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, HZ); ctx.clip();

    // resplandor exterior
    const gl = ctx.createRadialGradient(cx, cy, R * 0.5, cx, cy, R * 2.4);
    gl.addColorStop(0, rgba(S.glow, 0.42 * a * breathe));
    gl.addColorStop(0.4, rgba(S.sun2, 0.16 * a * breathe));
    gl.addColorStop(1, rgba(S.sun2, 0));
    ctx.fillStyle = gl;
    ctx.fillRect(cx - R * 2.4, cy - R * 2.4, R * 4.8, R * 4.8);

    // disco con cortes horizontales en un canvas auxiliar
    const size = Math.ceil((R * 2 + 4) * sunRes);
    if (sunCv.width < size) { sunCv.width = sunCv.height = size + 64; }
    sunCx.setTransform(1, 0, 0, 1, 0, 0);
    sunCx.clearRect(0, 0, size + 2, size + 2);
    sunCx.setTransform(sunRes, 0, 0, sunRes, 0, 0);
    sunCx.globalCompositeOperation = 'source-over';
    const g = sunCx.createLinearGradient(0, 2, 0, 2 + R * 2);
    g.addColorStop(0, rgb(S.sun0));
    g.addColorStop(0.36, rgb(S.sun1));
    g.addColorStop(0.68, rgb(S.sun2));
    g.addColorStop(1, rgb(S.sun3));
    sunCx.fillStyle = g;
    sunCx.beginPath(); sunCx.arc(R + 2, R + 2, R, 0, TAU); sunCx.fill();
    sunCx.globalCompositeOperation = 'destination-out';
    const n = 10, y0 = R + 2 - R * 0.42, y1 = R * 2 + 2;
    const phase = (clock * 0.07) % 1;
    for (let i = 0; i < n; i++) {
      const u = (i + phase) / n;
      const y = y0 + u * (y1 - y0);
      const gap = 2.5 + u * R * 0.075;
      sunCx.fillRect(0, y, R * 2 + 4, gap);
    }
    sunCx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = a;
    ctx.drawImage(sunCv, 0, 0, size, size, cx - R - 2, cy - R - 2, size / sunRes, size / sunRes);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawCity() {
    const a = S.cityA * vis.city * (0.35 + 0.65 * S.hz);
    if (a < 0.01 || !cityCv) return;
    ctx.globalAlpha = a;
    const w = cityCv.width / cityScale, h = cityCv.height / cityScale;
    ctx.drawImage(cityCv, -160 - S.cam * 0.25, HZ - h + 1, w, h);
    ctx.globalAlpha = 1;
  }

  function drawGround() {
    const g = ctx.createLinearGradient(0, HZ, 0, H);
    g.addColorStop(0, rgb(mix(mix(S.sky1, S.sky2, 0.5), S.horizon, 0.3 * S.hz)));
    g.addColorStop(0.16, rgb(mix(S.sky1, [4, 3, 14], 0.45)));
    g.addColorStop(1, '#04030d');
    ctx.fillStyle = g;
    ctx.fillRect(0, HZ, W, H - HZ);

    // reflejo del sol sobre la superficie
    const a = S.sunA * vis.sun * S.hz;
    if (a > 0.01) {
      const cx = S.sunX - S.cam * 0.1;
      ctx.save();
      ctx.translate(cx, HZ);
      ctx.scale(1, 0.32);
      const R = S.sunR * 1.5;
      const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
      rg.addColorStop(0, rgba(S.sun1, 0.38 * a * (1 + pulse * 0.4)));
      rg.addColorStop(0.5, rgba(S.sun2, 0.14 * a));
      rg.addColorStop(1, rgba(S.sun2, 0));
      ctx.fillStyle = rg;
      ctx.fillRect(-R, 0, R * 2, R);
      ctx.restore();
    }
  }

  function drawGrid() {
    const ga = S.gridA * (0.25 + 0.75 * S.hz) * (1 + pulse * 0.5);
    if (ga < 0.01) return;
    const vpx = W / 2 - S.cam * 0.6;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, HZ, W, H - HZ); ctx.clip();
    ctx.globalCompositeOperation = 'lighter';

    // líneas hacia el punto de fuga
    const vg = ctx.createLinearGradient(0, HZ, 0, H);
    vg.addColorStop(0, rgba(S.grid, 0));
    vg.addColorStop(0.18, rgba(S.grid, 0.35 * ga));
    vg.addColorStop(1, rgba(S.grid, 0.95 * ga));
    const vg2 = ctx.createLinearGradient(0, HZ, 0, H);
    vg2.addColorStop(0, rgba(S.grid2, 0));
    vg2.addColorStop(1, rgba(S.grid2, 0.28 * ga));
    ctx.beginPath();
    const NV = 26, sp = 165;
    for (let k = -NV; k <= NV; k++) {
      ctx.moveTo(vpx + k * sp * 0.012, HZ);
      ctx.lineTo(vpx + k * sp, H);
    }
    if (!opts.low) { ctx.strokeStyle = vg2; ctx.lineWidth = 7; ctx.stroke(); }
    ctx.strokeStyle = vg; ctx.lineWidth = 1.8; ctx.stroke();

    // líneas horizontales que avanzan hacia el espectador
    const frac = (clock * 0.55 * opts.gridSpeed) % 1;
    const span = H - HZ;
    for (let i = 0; i < 34; i++) {
      const z = i + 1 - frac;
      if (z < 0.6) continue;
      const y = HZ + (span * 0.92) / z;
      if (y > H + 4) continue;
      const fade = clamp01(1.25 / Math.pow(z, 0.7)) * clamp01((y - HZ) / 26);
      const lw = 0.8 + 2.4 / z;
      if (!opts.low) {
        ctx.strokeStyle = rgba(S.grid2, 0.22 * ga * fade);
        ctx.lineWidth = lw * 4;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      ctx.strokeStyle = rgba(S.grid, 0.9 * ga * fade);
      ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.restore();
  }

  function drawHorizon() {
    const a = (0.2 + 0.8 * S.hz) * (1 + pulse * 0.6);
    const g = ctx.createLinearGradient(0, HZ - 46, 0, HZ + 46);
    g.addColorStop(0, rgba(S.horizon, 0));
    g.addColorStop(0.5, rgba(S.horizon, 0.55 * a));
    g.addColorStop(1, rgba(S.horizon, 0));
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = g;
    ctx.fillRect(0, HZ - 46, W, 92);
    const lg = ctx.createLinearGradient(0, 0, W, 0);
    lg.addColorStop(0, rgba([255, 230, 250], 0));
    lg.addColorStop(0.5, rgba([255, 235, 250], 0.85 * a));
    lg.addColorStop(1, rgba([255, 230, 250], 0));
    ctx.fillStyle = lg;
    ctx.fillRect(0, HZ - 1, W, 2);
    ctx.globalCompositeOperation = 'source-over';
  }

  /* palmera procedural con hojas que se mecen */
  function palmGeometry(p, ox, oy) {
    const sway = Math.sin(clock * 0.45 + p.ph) * 0.022 + Math.sin(clock * 0.21 + p.ph * 1.7) * 0.014;
    const px = p.x - S.cam * p.d * 0.9 + ox;
    const by = p.y + oy;
    const tx = px + p.lean * p.h + sway * p.h * 0.12;
    const ty = by - p.h;
    const qx = px + p.lean * p.h * 0.15, qy = by - p.h * 0.55;
    return { sway, px, by, tx, ty, qx, qy };
  }

  function drawPalm(p, color, ox, oy, leaflets) {
    const g = palmGeometry(p, ox, oy);
    const h = p.h;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;

    // tronco curvo y afinado
    const N = 14, L = [], Rt = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, it = 1 - t;
      const x = it * it * g.px + 2 * it * t * g.qx + t * t * g.tx;
      const y = it * it * g.by + 2 * it * t * g.qy + t * t * g.ty;
      const dx = 2 * it * (g.qx - g.px) + 2 * t * (g.tx - g.qx);
      const dy = 2 * it * (g.qy - g.by) + 2 * t * (g.ty - g.qy);
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const w = h * (0.03 - 0.015 * t);
      L.push([x + nx * w, y + ny * w]); Rt.push([x - nx * w, y - ny * w]);
    }
    ctx.beginPath();
    ctx.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < L.length; i++) ctx.lineTo(L[i][0], L[i][1]);
    for (let i = Rt.length - 1; i >= 0; i--) ctx.lineTo(Rt[i][0], Rt[i][1]);
    ctx.closePath();
    ctx.fill();

    // hojas
    const cx = g.tx, cy = g.ty;
    const base = [-3.3, -2.85, -2.35, -1.9, -1.35, -0.85, -0.35, 0.12, -1.62];
    const spines = new Path2D();
    const leaves = new Path2D();
    for (let f = 0; f < p.fr; f++) {
      const a0 = base[f % base.length] + Math.sin(clock * 0.6 + p.ph + f * 1.3) * 0.035 + g.sway * (1 + f * 0.08);
      const up = Math.max(0, -Math.sin(a0));
      const Lf = h * 0.36 * (0.72 + 0.3 * (1 - up)) * (f === 8 ? 0.6 : 1);
      const dx = Math.cos(a0), dy = Math.sin(a0);
      const droop = Lf * (0.18 + 0.42 * Math.abs(dx));
      const c1x = cx + dx * Lf * 0.55, c1y = cy + dy * Lf * 0.55 - Lf * 0.08;
      const ex = cx + dx * Lf, ey = cy + dy * Lf + droop;
      spines.moveTo(cx, cy);
      spines.quadraticCurveTo(c1x, c1y, ex, ey);
      for (let j = 1; j <= leaflets; j++) {
        const t = j / leaflets, it = 1 - t;
        const x = it * it * cx + 2 * it * t * c1x + t * t * ex;
        const y = it * it * cy + 2 * it * t * c1y + t * t * ey;
        let tx = 2 * it * (c1x - cx) + 2 * t * (ex - c1x);
        let ty = 2 * it * (c1y - cy) + 2 * t * (ey - c1y);
        const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
        const ll = Lf * 0.24 * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.95)) * (1 - 0.3 * t) + 3;
        for (let s = -1; s <= 1; s += 2) {
          let ux = -ty * s * 0.75 + tx * 0.5, uy = tx * s * 0.75 + ty * 0.5 + 0.55;
          const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
          leaves.moveTo(x, y);
          leaves.lineTo(x + ux * ll, y + uy * ll);
        }
      }
    }
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.2, h * 0.0105);
    ctx.stroke(spines);
    ctx.lineWidth = Math.max(1, h * 0.0062);
    ctx.stroke(leaves);
    // cocos
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      ctx.moveTo(cx + (k - 1) * h * 0.016 + h * 0.012, cy + h * 0.014);
      ctx.arc(cx + (k - 1) * h * 0.016, cy + h * 0.014, h * 0.012, 0, TAU);
    }
    ctx.fill();
  }

  function drawPalms() {
    const a = S.palmsA * vis.palms;
    if (a < 0.01) return;
    const far = [52, 26, 96], near = [6, 3, 22];
    const leaflets = opts.low ? 10 : 18;
    ctx.globalAlpha = a;
    for (let i = 0; i < palms.length; i++) {
      const p = palms[i];
      const col = rgb(mix(mix(far, S.sky1, 0.35), near, p.d));
      if (p.d > 0.7 && !opts.low) {
        ctx.globalAlpha = a * 0.45 * (0.4 + 0.6 * S.hz);
        drawPalm(p, rgb(mix(S.horizon, [255, 255, 255], 0.1)), p.lean > 0 ? 2.2 : -2.2, -1.6, leaflets);
        ctx.globalAlpha = a;
      }
      drawPalm(p, col, 0, 0, leaflets);
    }
    ctx.globalAlpha = 1;
  }

  function drawDim() {
    if (S.bright >= 0.999) return;
    ctx.fillStyle = `rgba(3,2,10,${(1 - S.bright).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }

  /* ---------- API ---------- */
  const B = SM.Background = {
    HZ,
    init(cv) {
      canvas = cv;
      ctx = canvas.getContext('2d', { alpha: false });
      sunCv = document.createElement('canvas');
      sunCv.width = sunCv.height = 1000;
      sunCx = sunCv.getContext('2d');
      buildStars();
      buildCity();
      buildPalms();
    },
    resize(r) {
      res = r;
      canvas.width = Math.round(W * res);
      canvas.height = Math.round(H * res);
      sunRes = Math.min(1.6, Math.max(0.6, res));
    },
    setOptions(o) { Object.assign(opts, o); },
    /* transición de ambiente: tema + ajustes de fondo + cámara */
    setScene(theme, bg, cam, dur) {
      bg = bg || {};
      const sun = bg.sun || {};
      const d = dur || 1.2;
      tweenKey('sky0', hex(theme.sky[0]), d);
      tweenKey('sky1', hex(theme.sky[1]), d);
      tweenKey('sky2', hex(theme.sky[2]), d);
      tweenKey('horizon', hex(theme.horizon), d);
      tweenKey('grid', hex(theme.grid), d);
      tweenKey('grid2', hex(theme.grid2), d);
      tweenKey('glow', hex(theme.glow), d);
      ['sun0', 'sun1', 'sun2', 'sun3'].forEach((k, i) => tweenKey(k, hex(theme.sun[i]), d));
      tweenKey('sunX', sun.x != null ? sun.x : 960, d * 1.15);
      tweenKey('sunY', sun.y != null ? sun.y : 690, d * 1.15);
      tweenKey('sunR', sun.r != null ? sun.r : 360, d * 1.15);
      tweenKey('sunA', sun.opacity != null ? sun.opacity : 1, d);
      tweenKey('gridA', bg.grid && bg.grid.alpha != null ? bg.grid.alpha : 1, d);
      tweenKey('palmsA', bg.palms != null ? bg.palms : 1, d);
      tweenKey('cityA', bg.city != null ? bg.city : 1, d);
      tweenKey('cam', cam || 0, d * 1.3);
    },
    /* escenario tenue en espera */
    standby() { S.bright = 0.32; S.hz = 0; },
    /* encendido progresivo: escenario → horizonte */
    intro(fast) {
      if (fast) { tweenKey('bright', 1, 0.8); tweenKey('hz', 1, 1.0); return; }
      tweenKey('bright', 1, 1.4);
      tweenKey('hz', 1, 2.0, 0.8);
    },
    pulse(v) { pulse = Math.max(pulse, v || 0.8); },
    /* distancia recorrida por las líneas del suelo (1 = una línea) */
    travel() { return clock * 0.55 * opts.gridSpeed; },
    render(dt) {
      clock += dt;
      updateAnims();
      const k = 1 - Math.exp(-dt * 2.5);
      vis.sun += ((opts.sun ? 1 : 0) - vis.sun) * k;
      vis.palms += ((opts.palms ? 1 : 0) - vis.palms) * k;
      vis.city += ((opts.city ? 1 : 0) - vis.city) * k;
      pulse *= Math.exp(-dt * 1.8);

      ctx.setTransform(res, 0, 0, res, 0, 0);
      drawSky();
      drawStars();
      drawSun();
      drawCity();
      drawGround();
      drawGrid();
      drawHorizon();
      drawPalms();
      drawDim();
    }
  };
})();
