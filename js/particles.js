/* =====================================================================
   PARTICLES — partículas luminosas y destellos de cuatro puntas
   Dos instancias:
     • ambient: detrás de las diapositivas (partículas + destellos sueltos)
     • glints:  delante de las diapositivas, solo destellos sobre
                "puntos calientes" (esquinas de letras cromadas, marcos)
   Todo se dibuja con sprites pre-renderizados (sin crear nodos HTML).
   ===================================================================== */
window.SM = window.SM || {};

(function () {
  'use strict';

  const W = 1920, H = 1080, TAU = Math.PI * 2;
  const spriteCache = {};
  const rand = (a, b) => a + Math.random() * (b - a);

  function hexToRgb(h) {
    const n = parseInt(h.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function makeGlow(hex) {
    const s = 64, c = document.createElement('canvas');
    c.width = c.height = s;
    const x = c.getContext('2d');
    const [r, g, b] = hexToRgb(hex);
    const gr = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.12, `rgba(${r},${g},${b},0.95)`);
    gr.addColorStop(0.35, `rgba(${r},${g},${b},0.28)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr;
    x.fillRect(0, 0, s, s);
    return c;
  }

  function makeStar(hex) {
    const s = 160, m = s / 2, c = document.createElement('canvas');
    c.width = c.height = s;
    const x = c.getContext('2d');
    const [r, g, b] = hexToRgb(hex);
    x.globalCompositeOperation = 'lighter';
    // halo central
    let gr = x.createRadialGradient(m, m, 0, m, m, 30);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.25, `rgba(${r},${g},${b},0.7)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr;
    x.fillRect(0, 0, s, s);
    // rayos principales (cruz) y secundarios (diagonales)
    function ray(angle, len, width, alpha) {
      x.save();
      x.translate(m, m);
      x.rotate(angle);
      const lg = x.createLinearGradient(-len, 0, len, 0);
      lg.addColorStop(0, `rgba(${r},${g},${b},0)`);
      lg.addColorStop(0.42, `rgba(255,255,255,${alpha * 0.7})`);
      lg.addColorStop(0.5, `rgba(255,255,255,${alpha})`);
      lg.addColorStop(0.58, `rgba(255,255,255,${alpha * 0.7})`);
      lg.addColorStop(1, `rgba(${r},${g},${b},0)`);
      x.fillStyle = lg;
      x.beginPath();
      x.moveTo(-len, 0);
      x.quadraticCurveTo(0, -width, len, 0);
      x.quadraticCurveTo(0, width, -len, 0);
      x.fill();
      x.restore();
    }
    ray(0, m - 2, 4.2, 1);
    ray(Math.PI / 2, m - 2, 4.2, 1);
    ray(Math.PI / 4, m * 0.36, 2, 0.55);
    ray(-Math.PI / 4, m * 0.36, 2, 0.55);
    return c;
  }

  function sprites(hex) {
    if (!spriteCache[hex]) spriteCache[hex] = { glow: makeGlow(hex), star: makeStar(hex) };
    return spriteCache[hex];
  }

  class Field {
    constructor(canvas, cfg) {
      this.cv = canvas;
      this.ctx = canvas.getContext('2d');
      this.ambient = !!cfg.ambient;
      this.res = 1;
      this.clock = 0;
      this.count = cfg.count || 0;
      this.intensity = 1;
      this.colors = ['#F4F7FF', '#00F0FF', '#FF5CA8', '#BC6CFF', '#FFB86B'];
      this.pool = [];
      this.sparks = [];
      this.hot = [];
      this.nextSpark = 1.5;
      this.dirty = true;
    }

    resize(r) {
      this.res = r;
      this.cv.width = Math.round(W * r);
      this.cv.height = Math.round(H * r);
    }

    setColors(list) { if (list && list.length) this.colors = list.slice(); }
    setIntensity(v) { this.intensity = v; }
    setCount(n) { this.count = Math.max(0, Math.round(n)); }
    setHotspots(list) { this.hot = list || []; }

    pickColor(whiteBias) {
      if (Math.random() < whiteBias) return '#F4F7FF';
      return this.colors[(Math.random() * this.colors.length) | 0];
    }

    spawnParticle(p, initial) {
      p = p || {};
      p.x = Math.random() * W;
      p.y = H * Math.pow(Math.random(), 1.25);
      const big = Math.random();
      p.r = big < 0.7 ? rand(0.7, 1.8) : big < 0.95 ? rand(1.8, 3.2) : rand(3.2, 4.6);
      p.col = this.pickColor(0.3);
      p.dur = rand(4, 11);
      p.age = initial ? Math.random() * p.dur : 0;
      p.vx = rand(-5, 5);
      p.vy = rand(-7, 2);
      p.tf = rand(0.8, 2.6);
      p.tp = Math.random() * TAU;
      p.max = rand(0.35, 1);
      return p;
    }

    spawnSpark(x, y, opt) {
      opt = opt || {};
      this.sparks.push({
        x, y,
        start: this.clock + (opt.delay || 0),
        dur: opt.dur || rand(0.9, 1.6),
        size: opt.size || (this.ambient ? rand(28, 70) : rand(46, 110)),
        rot: rand(-0.25, 0.25),
        spin: rand(-0.35, 0.35),
        col: opt.col || this.pickColor(0.5)
      });
    }

    /* destellos alrededor de un marco recién revelado */
    burst(x, y, r, opt) {
      opt = opt || {};
      const n = opt.count || 8;
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (i / n) * TAU + rand(-0.3, 0.3);
        this.spawnSpark(x + Math.cos(a) * r, y + Math.sin(a) * r, {
          delay: (opt.delay || 0) + i * 0.09 + rand(0, 0.12),
          size: rand(50, 120) * (opt.scale || 1),
          dur: rand(0.9, 1.4),
          col: this.pickColor(0.55)
        });
      }
    }

    hotPoint() {
      const h = this.hot[(Math.random() * this.hot.length) | 0];
      if (h.kind === 'ring') {
        const a = rand(-Math.PI * 0.95, -Math.PI * 0.05) + (Math.random() < 0.3 ? Math.PI : 0);
        return [h.cx + Math.cos(a) * h.r, h.cy + Math.sin(a) * h.r];
      }
      const c = Math.random();
      if (c < 0.25) return [h.x + rand(-6, 10), h.y + rand(-4, 12)];
      if (c < 0.5) return [h.x + h.w + rand(-10, 6), h.y + rand(-4, 12)];
      if (c < 0.85) return [h.x + Math.random() * h.w, h.y + rand(-2, h.h * 0.25)];
      return [h.x + h.w + rand(-12, 4), h.y + h.h + rand(-14, 0)];
    }

    render(dt) {
      this.clock += dt;
      const ctx = this.ctx, I = this.intensity;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.cv.width, this.cv.height);
      ctx.setTransform(this.res, 0, 0, this.res, 0, 0);
      ctx.globalCompositeOperation = 'lighter';

      /* partículas ambientales */
      if (this.ambient) {
        while (this.pool.length < this.count) this.pool.push(this.spawnParticle(null, true));
        if (this.pool.length > this.count) this.pool.length = this.count;
        if (I > 0) {
          for (let i = 0; i < this.pool.length; i++) {
            const p = this.pool[i];
            p.age += dt;
            if (p.age >= p.dur) { this.spawnParticle(p, false); continue; }
            p.x += p.vx * dt; p.y += p.vy * dt;
            const u = p.age / p.dur;
            const env = Math.pow(Math.sin(Math.PI * u), 1.6);
            const tw = 0.7 + 0.3 * Math.sin(this.clock * p.tf + p.tp);
            const a = p.max * env * tw * Math.min(1, I);
            if (a < 0.01) continue;
            const s = p.r * 8 * (0.85 + 0.15 * tw);
            ctx.globalAlpha = a;
            ctx.drawImage(sprites(p.col).glow, p.x - s / 2, p.y - s / 2, s, s);
          }
        }
      }

      /* aparición aleatoria de destellos */
      if (I > 0 && this.clock >= this.nextSpark) {
        if (this.ambient) {
          this.spawnSpark(rand(60, W - 60), rand(40, H * 0.82));
          this.nextSpark = this.clock + rand(0.9, 4.2) / Math.max(0.2, I);
        } else if (this.hot.length) {
          const [x, y] = this.hotPoint();
          this.spawnSpark(x, y);
          this.nextSpark = this.clock + rand(0.7, 3.4) / Math.max(0.2, I);
        } else {
          this.nextSpark = this.clock + 0.5;
        }
      }

      /* destellos de cuatro puntas */
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        const u = (this.clock - s.start) / s.dur;
        if (u < 0) continue;
        if (u >= 1) { this.sparks.splice(i, 1); continue; }
        const e = Math.sin(Math.PI * u);
        const sc = s.size * (0.25 + 0.75 * e);
        ctx.globalAlpha = Math.min(1, e * 1.15 * Math.max(0.35, Math.min(1.4, I)));
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot + s.spin * u);
        ctx.drawImage(sprites(s.col).star, -sc / 2, -sc / 2, sc, sc);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  SM.Particles = { Field };
})();
