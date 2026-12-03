/* =====================================================================
   PRESENTATION — construye las diapositivas desde data/slides.js,
   controla navegación, revelación de premiados, decorados animados
   y el guardado de estado.
   ===================================================================== */
window.SM = window.SM || {};

(function () {
  'use strict';

  const STATE_KEY = 'sm2026-state-v1';
  const BASE_DUR = 1150; // ms de transición a velocidad 1

  let D, slides, root, images = {};
  let els = [];
  let idx = -1;
  let busy = false;
  let queued = null;   // una pulsación recibida durante la transición
  let revealed = {};
  let tickers = [];          // tickers[i] = [fn(dt, t)]
  let timers = [];           // temporizadores de la diapositiva actual
  let clock = 0;
  let fields = {};           // { ambient, glints }
  const listeners = [];

  /* ---------- helpers de marcado ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function chrome(text, cls, maxw) {
    return `<div class="chrome ${cls || ''}" data-text="${esc(text)}"${maxw ? ` data-maxw="${maxw}"` : ''}><span class="chrome__face">${esc(text)}</span></div>`;
  }
  function anim(inner, cls, d, extra) {
    return `<div class="anim ${cls}${extra ? ' ' + extra : ''}" style="--d:${d}s">${inner}</div>`;
  }
  const logoImg = cls => `<img class="logo ${cls || ''}" src="${D.logo}" alt="SM" draggable="false">`;

  function cassetteSVG() {
    return `<svg viewBox="0 0 160 102" aria-hidden="true">
      <rect x="3" y="3" width="154" height="96" rx="9" fill="#170a36" stroke="var(--c2)" stroke-width="3"/>
      <rect x="14" y="12" width="132" height="30" rx="4" fill="url(#grad-cassette)"/>
      <rect x="14" y="27" width="132" height="3" fill="#170a36" opacity=".45"/>
      <rect x="38" y="50" width="84" height="30" rx="15" fill="#0b0f2b" stroke="var(--c3)" stroke-width="2"/>
      <g class="reel"><circle cx="57" cy="65" r="10" fill="none" stroke="#F4F7FF" stroke-width="5" stroke-dasharray="4 3.85"/></g>
      <g class="reel"><circle cx="103" cy="65" r="10" fill="none" stroke="#F4F7FF" stroke-width="5" stroke-dasharray="4 3.85"/></g>
      <path d="M40 99 L52 86 H108 L120 99" fill="none" stroke="var(--c2)" stroke-width="2.5"/>
    </svg>`;
  }

  function decorHTML(kind) {
    if (kind === 'boombox') {
      return `<div class="decor decor--boombox">
        ${anim(`<div class="decor__bob">
            <canvas class="shine" data-img="boombox"></canvas>
            <span class="spk spk--l"></span><span class="spk spk--r"></span>
          </div>`, 'a-left', 0.35)}
        ${anim(cassetteSVG(), 'a-pop', 1.1, 'cassette cassette--a')}
        ${anim(cassetteSVG(), 'a-pop', 1.4, 'cassette cassette--b')}
        ${anim('<svg viewBox="0 0 120 110" aria-hidden="true"><path d="M60 6 L114 104 H6 Z" fill="none" stroke="var(--c2)" stroke-width="4" stroke-linejoin="round"/></svg>', 'a-pop', 1.6, 'geo geo--tri')}
        ${anim('<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="var(--c1)" stroke-width="4"/></svg>', 'a-pop', 1.85, 'geo geo--ring')}
        ${anim('<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M8 50 H92 M50 8 V92" stroke="var(--c3)" stroke-width="5" stroke-linecap="round"/></svg>', 'a-pop', 2.05, 'geo geo--plus')}
      </div>`;
    }
    if (kind === 'car') {
      return `<div class="decor decor--car">
        ${anim(`<div class="car__underglow"></div>
          <div class="decor__bob car__bob">
            <canvas class="shine" data-img="car"></canvas>
            <span class="tail tail--l"></span><span class="tail tail--r"></span>
          </div>
          <canvas class="shine car__reflect" data-img="car" data-static="1"></canvas>`, 'a-rise', 0.35)}
      </div>`;
    }
    if (kind === 'arcade') {
      return `<div class="decor decor--arcade">
        ${anim(`<div class="arcade__aura"></div>
          <div class="decor__bob arcade__box">
            <canvas class="shine" data-img="arcade"></canvas>
            <span class="crt__glow"></span>
            <canvas class="crt" width="448" height="352"></canvas>
            <img class="arcade__joy" src="assets/images/arcade-joysticks.png" alt="" draggable="false">
            <span class="arcade__marquee"></span>
            <span class="abtn abtn--1"></span><span class="abtn abtn--2"></span>
            <span class="abtn abtn--3"></span><span class="abtn abtn--4"></span>
            <span class="abtn abtn--5"></span>
          </div>`, 'a-left', 0.35)}
      </div>`;
    }
    if (kind === 'mic') {
      return `<div class="decor decor--mic">
        ${anim(`<div class="mic__aura"></div>
          <svg class="mic__waves" viewBox="0 0 400 400" aria-hidden="true">
            <path class="wave wave--1" d="M262 70 A150 150 0 0 1 330 200" />
            <path class="wave wave--2" d="M290 30 A200 200 0 0 1 380 210" />
            <path class="wave wave--3" d="M138 70 A150 150 0 0 0 70 200" />
            <path class="wave wave--4" d="M110 30 A200 200 0 0 0 20 210" />
          </svg>
          <div class="decor__bob mic__bob">${micSVG()}</div>`, 'a-left', 0.35)}
        ${anim('<svg viewBox="0 0 60 80" aria-hidden="true"><path d="M22 62a12 10 0 1 1-2-8V8l32-6v46a12 10 0 1 1-2-8V16L22 21z" fill="var(--c2)"/></svg>', 'a-pop', 1.2, 'note note--a')}
        ${anim('<svg viewBox="0 0 40 70" aria-hidden="true"><path d="M20 54a12 10 0 1 1-2-8V2h4c2 10 14 12 14 24-4-6-8-8-14-8z" fill="var(--c1)"/></svg>', 'a-pop', 1.5, 'note note--b')}
        ${anim('<svg viewBox="0 0 40 70" aria-hidden="true"><path d="M20 54a12 10 0 1 1-2-8V2h4c2 10 14 12 14 24-4-6-8-8-14-8z" fill="var(--c3)"/></svg>', 'a-pop', 1.8, 'note note--c')}
      </div>`;
    }
    return '';
  }

  /* micrófono vocal de los 80: cabeza esférica de rejilla, mango negro, cable en espiral */
  function micSVG() {
    let grid = '';
    for (let i = -5; i <= 5; i++) {
      grid += `<line x1="${200 + i * 18 - 90}" y1="10" x2="${200 + i * 18 + 90}" y2="210"/>`;
      grid += `<line x1="${200 + i * 18 + 90}" y1="10" x2="${200 + i * 18 - 90}" y2="210"/>`;
    }
    let coil = '';
    for (let i = 0; i < 9; i++) coil += `<ellipse cx="${206 + Math.sin(i * 0.5) * 10}" cy="${560 + i * 26}" rx="26" ry="9"/>`;
    return `<svg class="mic__svg" viewBox="0 0 400 820" aria-hidden="true">
      <defs>
        <radialGradient id="mic-ball" cx=".36" cy=".3" r=".8">
          <stop offset="0" stop-color="#ffffff"/><stop offset=".28" stop-color="#d9e2f2"/>
          <stop offset=".62" stop-color="#7d88a8"/><stop offset="1" stop-color="#2a2f4a"/>
        </radialGradient>
        <linearGradient id="mic-chrome" x1="0" x2="1">
          <stop offset="0" stop-color="#5b6382"/><stop offset=".3" stop-color="#ffffff"/>
          <stop offset=".55" stop-color="#aab4cc"/><stop offset="1" stop-color="#3a405c"/>
        </linearGradient>
        <linearGradient id="mic-body" x1="0" x2="1">
          <stop offset="0" stop-color="#0b0d1c"/><stop offset=".35" stop-color="#3a3f5e"/>
          <stop offset=".5" stop-color="#1c2036"/><stop offset="1" stop-color="#05060e"/>
        </linearGradient>
        <clipPath id="mic-clip"><circle cx="200" cy="118" r="104"/></clipPath>
      </defs>
      <g class="mic__coil" fill="none" stroke="#1a1d33" stroke-width="7">${coil}</g>
      <g class="mic__coil-hi" fill="none" stroke="var(--c2)" stroke-width="2" opacity=".55">${coil}</g>
      <path d="M156 246 L176 520 Q200 548 224 520 L244 246 Z" fill="url(#mic-body)"/>
      <path d="M186 262 L196 512" stroke="rgba(255,255,255,.28)" stroke-width="5" stroke-linecap="round"/>
      <rect x="182" y="330" width="36" height="58" rx="8" fill="#10122a" stroke="var(--c1)" stroke-width="2.5"/>
      <rect x="190" y="342" width="20" height="18" rx="4" fill="var(--c1)" class="mic__led"/>
      <path d="M140 206 Q200 228 260 206 L250 256 Q200 274 150 256 Z" fill="url(#mic-chrome)"/>
      <circle cx="200" cy="118" r="104" fill="url(#mic-ball)"/>
      <g clip-path="url(#mic-clip)" stroke="#2a2f4a" stroke-width="2.2" opacity=".55">${grid}</g>
      <path d="M100 118 Q200 150 300 118" fill="none" stroke="url(#mic-chrome)" stroke-width="8"/>
      <circle cx="200" cy="118" r="104" fill="none" stroke="url(#mic-chrome)" stroke-width="6"/>
      <ellipse cx="160" cy="70" rx="34" ry="20" fill="#fff" opacity=".55" transform="rotate(-30 160 70)"/>
    </svg>`;
  }

  function awardeeHTML(a, k, s) {
    const gold = s.layout === 'gold';
    const grad = gold ? 'url(#grad-gold)' : `url(#grad-${s.theme})`;
    const idle = (4 + Math.random() * 7).toFixed(2);
    return `<figure class="awardee" data-k="${k}" style="--idle:${idle}s">
      <div class="awardee__media">
        <div class="awardee__ghost"></div>
        <div class="awardee__halo"></div>
        <div class="awardee__photo"><img src="${esc(a.photo)}" alt="${esc(a.name + ' ' + a.surname)}" style="object-position:${esc(a.focus || '50% 40%')}" draggable="false"></div>
        <svg class="awardee__ring" viewBox="0 0 200 200" aria-hidden="true">
          <circle class="ring-glow" cx="100" cy="100" r="95" pathLength="100" stroke="${grad}"/>
          <circle class="ring-line" cx="100" cy="100" r="95" pathLength="100" stroke="${grad}"/>
          ${gold ? '<circle class="ring-outer" cx="100" cy="100" r="103" pathLength="100"/>' : ''}
          <circle class="ring-glint" cx="100" cy="100" r="95" pathLength="100"/>
        </svg>
      </div>
      <figcaption class="awardee__name"><span class="n1">${esc(a.name)}</span><span class="n2">${esc(a.surname)}</span></figcaption>
    </figure>`;
  }

  function coverHTML(s) {
    return `
      <div class="cover-logo">${anim(logoImg('logo--cover'), 'a-logo', 0.15)}</div>
      <div class="cover-title">
        ${anim(chrome(s.title[0], 'chrome--cover', 1560), 'a-cinema a-ignite', 0.85)}
        ${anim(chrome(s.title[1], 'chrome--cover', 1560), 'a-cinema a-ignite', 1.25)}
      </div>
      ${s.subtitle ? `<div class="cover-sub">${anim(`<div class="script script--cover">${esc(s.subtitle)}</div>`, 'a-write', 2.15)}</div>` : ''}`;
  }

  function titleHTML(s) {
    const layout = s.layout || 'right';
    const maxw = layout === 'center' ? 1600 : 1080;
    return `
      <div class="top-logo">${anim(logoImg(), 'a-logo', 0.1)}</div>
      ${decorHTML(s.decor)}
      ${s.title ? `<div class="titleblock titleblock--${layout}">
        <div class="titleblock__kicker">${anim(`<div class="script script--kicker">${esc(s.kicker || '')}</div>`, 'a-write', 0.45)}</div>
        <div class="titleblock__main">${[].concat(s.title).map((t, n) => anim(chrome(t, 'chrome--title', maxw), 'a-cinema a-ignite', 0.8 + n * 0.35)).join('')}</div>
      </div>` : ''}`;
  }

  function awardsHTML(s) {
    const people = (s.awardees || []).map((a, k) => awardeeHTML(a, k, s)).join('');
    let html = `<div class="corner-logo">${anim(logoImg(), 'a-fade', 0.2)}</div>`;
    if (s.layout === 'gold') {
      html += `
        <div class="rays rays--gold"></div>
        <header class="head">${anim(chrome(s.title, 'chrome--head', 1100), 'a-down a-ignite', 0.15)}</header>
        <div class="goldnum">
          ${anim(chrome(String(s.years).replace(/0/g, 'O'), 'chrome--gold chrome--num'), 'a-cinema a-ignite', 0.5)}
          <div class="goldnum__sub">${anim(`<div class="script script--gold">${esc(s.subtitle)}</div>`, 'a-write', 1.3)}</div>
        </div>
        <div class="people people--gold">${people}</div>`;
    } else {
      if (s.years) html += `<div class="bignum">${anim(`<span>${esc(s.years)}</span>`, 'a-bignum', 0.1)}</div>`;
      if (s.layout === 'hero') html += `<div class="rays"></div>`;
      html += `
        <header class="head">
          ${anim(chrome(s.title, 'chrome--head', 1100), 'a-down a-ignite', 0.15)}
          <div class="head__sub">${anim(`<div class="script script--head">${esc(s.subtitle || '')}</div>`, 'a-write', 0.65)}</div>
        </header>
        <div class="people people--${s.layout || 'row'}">${people}</div>`;
    }
    return html;
  }

  /* participantes que avanzan desde el fondo al ritmo del suelo */
  function namesHTML(s) {
    return `<div class="corner-logo">${anim(logoImg(), 'a-fade', 0.2)}</div>
      <canvas class="names-cv" width="1920" height="1080"></canvas>
      <header class="head">
        ${anim(chrome(s.title, 'chrome--head', 1100), 'a-down a-ignite', 0.15)}
        <div class="head__sub">${anim(`<div class="script script--head">${esc(s.subtitle || '')}</div>`, 'a-write', 0.65)}</div>
      </header>`;
  }

  function buildSlide(s, i) {
    const t = D.themes[s.theme] || D.themes.sunset;
    const sec = document.createElement('section');
    sec.className = `slide slide--${s.type}${s.layout ? ' layout--' + s.layout : ''} theme--${s.theme}`;
    sec.dataset.id = s.id;
    sec.dataset.index = i;
    sec.style.cssText = `--c1:${t.c1};--c2:${t.c2};--c3:${t.c3};--edge:${t.edge};`;
    sec.innerHTML = s.type === 'cover' ? coverHTML(s) : s.type === 'title' ? titleHTML(s) : s.type === 'names' ? namesHTML(s) : awardsHTML(s);
    // link: al hacer clic en el objeto decorativo se abre en una pestaña nueva
    if (s.link) {
      const target = sec.querySelector('.decor .decor__bob');
      if (target) {
        target.classList.add('is-link');
        target.title = s.link;
        target.addEventListener('click', e => {
          e.stopPropagation();
          window.open(s.link, '_blank', 'noopener');
        });
      }
    }
    return sec;
  }

  /* degradados SVG para los marcos (uno por tema) */
  function buildGradients() {
    const defs = document.getElementById('ring-gradients');
    let html = '';
    Object.keys(D.themes).forEach(k => {
      const t = D.themes[k];
      html += `<linearGradient id="grad-${k}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${t.c2}"/><stop offset=".5" stop-color="${t.c1}"/><stop offset="1" stop-color="${t.c3}"/></linearGradient>`;
    });
    html += `<linearGradient id="grad-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFF6D6"/><stop offset=".35" stop-color="#FFCF5C"/><stop offset=".6" stop-color="#C98A1A"/><stop offset="1" stop-color="#FFE9A8"/></linearGradient>
      <linearGradient id="grad-cassette" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#FF5CA8"/><stop offset=".5" stop-color="#FF8736"/><stop offset="1" stop-color="#FFB86B"/></linearGradient>`;
    defs.innerHTML = html;
  }

  /* ajusta el tamaño de los títulos cromados al ancho disponible */
  function fitTitles() {
    root.querySelectorAll('.chrome[data-maxw]').forEach(el => {
      el.style.fontSize = '';
      const max = parseFloat(el.dataset.maxw);
      const w = el.scrollWidth;
      if (w > max) {
        const fs = parseFloat(getComputedStyle(el).fontSize);
        el.style.fontSize = Math.floor(fs * max / w) + 'px';
      }
    });
  }

  /* ---------- decorados con canvas ---------- */
  function shineTicker(cv, img, isStatic) {
    const ratio = img.naturalHeight / img.naturalWidth;
    const cssW = cv.offsetWidth || 500;
    const q = document.body.classList.contains('perf-low') ? 1 : 1.6;
    cv.width = Math.round(cssW * q);
    cv.height = Math.round(cssW * ratio * q);
    cv.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
    const c = cv.getContext('2d');
    const draw = (p) => {
      c.globalCompositeOperation = 'source-over';
      c.clearRect(0, 0, cv.width, cv.height);
      c.drawImage(img, 0, 0, cv.width, cv.height);
      if (p == null) return;
      c.globalCompositeOperation = 'source-atop';
      const w = cv.width, h = cv.height;
      const x = -w * 0.5 + p * w * 2;
      const g = c.createLinearGradient(x - w * 0.25, 0, x + w * 0.25, h * 0.35);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.42, 'rgba(0,240,255,.22)');
      g.addColorStop(0.5, 'rgba(255,255,255,.62)');
      g.addColorStop(0.58, 'rgba(255,92,168,.22)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    };
    draw(null);
    if (isStatic) return null;
    const period = 6.5 + Math.random() * 2, len = 1.5;
    let wasOn = false, t0 = clock;
    return () => {
      const u = ((clock - t0 + period - 2.2) % period) / len;
      if (u <= 1) { draw(u); wasOn = true; }
      else if (wasOn) { draw(null); wasOn = false; }
    };
  }

  function crtTicker(cv) {
    const c = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const stars = Array.from({ length: 40 }, () => [Math.random() * w, Math.random() * h * 0.5, Math.random() * 1.5 + 0.5]);
    let acc = 0;
    return (dt) => {
      acc += dt;
      if (acc < 1 / 30) return;   // 30 fps es suficiente para la pantalla CRT
      acc = 0;
      const t = clock;
      const bg = c.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0a0730'); bg.addColorStop(0.55, '#3a0f5c'); bg.addColorStop(0.62, '#ff5ca8'); bg.addColorStop(0.63, '#14062e'); bg.addColorStop(1, '#05020f');
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      const hz = h * 0.62;
      // estrellas
      c.fillStyle = '#fff';
      stars.forEach(s => { c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * s[2] + s[0])); c.fillRect((s[0] - t * 6 * s[2] + w) % w, s[1], 2, 2); });
      c.globalAlpha = 1;
      // mini sol
      const sg = c.createLinearGradient(0, hz - 110, 0, hz);
      sg.addColorStop(0, '#ffe27a'); sg.addColorStop(1, '#ff5ca8');
      c.save(); c.beginPath(); c.rect(0, 0, w, hz); c.clip();
      c.fillStyle = sg; c.beginPath(); c.arc(w / 2, hz, 92, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#3a0f5c';
      for (let i = 0; i < 5; i++) c.fillRect(0, hz - 46 + i * 10 + ((t * 8) % 10), w, 2 + i);
      c.restore();
      // cuadrícula
      c.strokeStyle = '#00f0ff'; c.lineWidth = 1.5; c.beginPath();
      for (let k = -12; k <= 12; k++) { c.moveTo(w / 2 + k * 4, hz); c.lineTo(w / 2 + k * 60, h); }
      const fr = (t * 0.8) % 1;
      for (let i = 0; i < 12; i++) { const z = i + 1 - fr; const y = hz + (h - hz) * 0.9 / z; if (y < h) { c.moveTo(0, y); c.lineTo(w, y); } }
      c.stroke();
      // textos
      c.textAlign = 'center';
      c.font = '62px Audiowide, sans-serif';
      c.shadowColor = '#00f0ff'; c.shadowBlur = 18;
      c.fillStyle = '#e8fdff';
      c.fillText('SM-DOS', w / 2, 92);
      c.font = '22px Audiowide, sans-serif';
      c.shadowColor = '#ff5ca8';
      c.fillStyle = '#ffd1ea';
      c.fillText('★  2026  ★', w / 2, 128);
      c.globalAlpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.2));
      c.font = '24px Audiowide, sans-serif';
      c.fillStyle = '#ffb86b'; c.shadowColor = '#ff8736';
      c.fillText('PRESS START', w / 2, h - 26);
      c.globalAlpha = 1; c.shadowBlur = 0;
      // scanlines y curvatura
      c.fillStyle = 'rgba(0,0,0,.28)';
      for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
      const vg = c.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.85);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.65)');
      c.fillStyle = vg; c.fillRect(0, 0, w, h);
    };
  }

  function namesTicker(cv, s, theme) {
    const c = cv.getContext('2d');
    const list = s.names || [];
    const N = list.length;
    const GAP = s.gap || 2;             // líneas del suelo entre un nombre y el siguiente
    // misma proyección que las líneas del suelo (background.js): y = HZ + 349.6 / z
    const HZ = SM.Background.HZ, K = (1080 - HZ) * 0.92;
    const Y_END = 848;                  // línea base a la altura del nombre del premiado
    const Z_END = K / (Y_END - HZ);
    const SIZE_END = 80;                // tamaño final (≈ nombre del premiado)
    const ZFAR = 10;                    // nacen en el horizonte
    const CYCLE = GAP * N;
    let d0 = null;
    // cada nombre se dibuja una vez en varios tamaños (mipmaps) para escalarlo suave
    const cache = {};
    const LEVELS = [24, 48, 96, 160];
    function sprites(name) {
      if (cache[name]) return cache[name];
      return (cache[name] = LEVELS.map(size => {
        const pad = Math.ceil(size * 0.45);
        const m = document.createElement('canvas').getContext('2d');
        const font = `${size}px Righteous, 'Trebuchet MS', sans-serif`;
        m.font = font;
        const w = Math.ceil(m.measureText(name).width);
        const cv = document.createElement('canvas');
        cv.width = w + pad * 2;
        cv.height = Math.ceil(size * 1.3) + pad * 2;
        const g = cv.getContext('2d');
        const by = pad + Math.ceil(size * 1.0);   // línea base dentro de la imagen
        g.font = font; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        const sc = size / SIZE_END;
        g.shadowColor = 'rgba(11,15,43,.95)'; g.shadowBlur = 16 * sc; g.shadowOffsetY = 3 * sc;
        g.fillStyle = '#F4F7FF';
        g.fillText(name, cv.width / 2, by);
        g.shadowOffsetY = 0;
        g.shadowColor = theme.c1; g.shadowBlur = 22 * sc;
        g.fillText(name, cv.width / 2, by);
        return { size, cv, cx: cv.width / 2, by };
      }));
    }
    const fn = () => {
      const d = SM.Background.travel();
      if (d0 == null) d0 = Math.ceil(d);   // entero: cada nombre viaja sobre una línea
      const u = d - d0;
      c.clearRect(0, 0, 1920, 1080);
      if (!N) return;
      const items = [];
      for (let k = 0; k < N; k++) {
        let z = ZFAR + GAP * k - u;
        if (z < Z_END) z += CYCLE * Math.ceil((Z_END - z) / CYCLE);
        if (z > ZFAR || z < Z_END) continue;
        items.push({ z, name: list[k] });
      }
      items.sort((a, b) => b.z - a.z);     // los lejanos primero
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      items.forEach(({ z, name }) => {
        const sc = Z_END / z;               // 1 al llegar
        const fadeIn = Math.min(1, (ZFAR - z) / 2.2);
        const fadeOut = Math.min(1, (z - Z_END) / 0.5);
        const a = Math.max(0, Math.min(fadeIn, fadeOut));
        if (a <= 0) return;
        const size = SIZE_END * sc;
        const y = HZ + K / z;
        // imagen ya dibujada del nombre, escalada con precisión de subpíxel
        // (sin saltos de tamaño de fuente ni ajuste a píxeles enteros)
        const lv = sprites(name);
        const sp = lv.find(l => l.size >= size) || lv[lv.length - 1];
        const k = size / sp.size;
        c.globalAlpha = a;
        c.drawImage(sp.cv, 960 - sp.cx * k, y - sp.by * k, sp.cv.width * k, sp.cv.height * k);
      });
      c.globalAlpha = 1;
    };
    fn.reset = () => { d0 = null; };
    return fn;
  }

  function setupDecor(i) {
    const list = [];
    els[i].querySelectorAll('canvas.shine').forEach(cv => {
      const img = images[cv.dataset.img];
      if (!img) return;
      const t = shineTicker(cv, img, cv.dataset.static === '1');
      if (t) list.push(t);
    });
    els[i].querySelectorAll('canvas.crt').forEach(cv => list.push(crtTicker(cv)));
    els[i].querySelectorAll('canvas.names-cv').forEach(cv =>
      list.push(namesTicker(cv, slides[i], D.themes[slides[i].theme] || D.themes.sunset)));
    tickers[i] = list;
  }

  /* ---------- puntos calientes para destellos ---------- */
  function stageRect() { return document.getElementById('stage').getBoundingClientRect(); }

  function computeHotspots() {
    if (!els[idx]) return;
    const sr = stageRect(), k = sr.width / 1920;
    const list = [];
    els[idx].querySelectorAll('.chrome__face').forEach(f => {
      const r = f.getBoundingClientRect();
      if (r.width < 4) return;
      list.push({ kind: 'text', x: (r.left - sr.left) / k, y: (r.top - sr.top) / k, w: r.width / k, h: r.height / k });
    });
    els[idx].querySelectorAll('.awardee.is-revealed .awardee__ring, .awardee.is-shown .awardee__ring').forEach(ring => {
      const r = ring.getBoundingClientRect();
      list.push({ kind: 'ring', cx: (r.left + r.width / 2 - sr.left) / k, cy: (r.top + r.height / 2 - sr.top) / k, r: r.width / 2 / k });
    });
    fields.glints.setHotspots(list);
  }

  function ringCenter(fig) {
    const sr = stageRect(), k = sr.width / 1920;
    const r = fig.querySelector('.awardee__ring').getBoundingClientRect();
    return { x: (r.left + r.width / 2 - sr.left) / k, y: (r.top + r.height / 2 - sr.top) / k, r: r.width / 2 / k };
  }

  /* ---------- temporizadores de la diapositiva ---------- */
  function later(fn, ms) { const id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  /* ---------- estado persistente ---------- */
  function save() {
    try { localStorage.setItem(STATE_KEY, JSON.stringify({ index: idx, revealed })); } catch (e) { /* noop */ }
  }
  function loadState() {
    try { return JSON.parse(localStorage.getItem(STATE_KEY)) || null; } catch (e) { return null; }
  }

  /* ---------- revelación ---------- */
  function revealMode(s) {
    const g = SM.Settings.get('revealMode');
    if (g === 'individual' || g === 'all') return g;
    return s.reveal === 'all' || s.reveal === 'auto' ? 'all' : 'individual';
  }

  function applyRevealState(i) {
    const s = slides[i], n = revealed[s.id] || 0;
    els[i].querySelectorAll('.awardee').forEach((f, k) => {
      f.classList.remove('is-revealed');
      f.classList.toggle('is-shown', k < n);
      f.style.removeProperty('--rd');
    });
    els[i].classList.toggle('revealed-any', n > 0);
  }

  function revealNext() {
    const s = slides[idx];
    const figs = els[idx].querySelectorAll('.awardee');
    const n = revealed[s.id] || 0;
    if (!figs.length || n >= figs.length) return false;
    const count = revealMode(s) === 'all' ? figs.length - n : 1;
    for (let k = 0; k < count; k++) {
      const f = figs[n + k];
      const delay = k * 0.24;
      f.style.setProperty('--rd', delay + 's');
      f.classList.remove('is-shown');
      f.classList.add('is-revealed');
      const c = ringCenter(f);
      const gold = s.layout === 'gold';
      fields.glints.burst(c.x, c.y, c.r * 1.02, { delay: 1.25 + delay, count: gold ? 12 : 8, scale: gold ? 1.25 : 1 });
    }
    revealed[s.id] = n + count;
    els[idx].classList.add('revealed-any');
    SM.Audio.play('reveal');
    SM.Background.pulse(0.9);
    later(computeHotspots, 1800 + count * 240);
    save();
    emit();
    return true;
  }

  /* ---------- navegación ---------- */
  function camFor(i) { return (i - (slides.length - 1) / 2) * 9; }

  function sameGroup(a, b) {
    return !!a && !!b && a.type === 'awards' && b.type === 'awards' &&
      a.title === b.title && (a.subtitle || '') === (b.subtitle || '') &&
      (a.years || 0) === (b.years || 0) && a.layout === b.layout && a.theme === b.theme;
  }

  /* continúa las animaciones en reposo del encabezado (brillos, rayos,
     número de fondo) desde donde iban, para que no se note el cambio */
  function syncIdle(from, to) {
    ['.head', '.corner-logo', '.bignum', '.rays'].forEach(sel => {
      const a = from.querySelector(sel), b = to.querySelector(sel);
      if (!a || !b) return;
      const ea = [a, ...a.querySelectorAll('*')], eb = [b, ...b.querySelectorAll('*')];
      const key = an => eb.indexOf(an.effect.target) + '|' + (an.effect.pseudoElement || '') + '|' + an.animationName;
      const srcMap = {};
      a.getAnimations({ subtree: true }).forEach(an => {
        srcMap[ea.indexOf(an.effect.target) + '|' + (an.effect.pseudoElement || '') + '|' + an.animationName] = an;
      });
      b.getAnimations({ subtree: true }).forEach(an => {
        const m = srcMap[key(an)];
        if (m && m.currentTime != null) an.currentTime = m.currentTime;
      });
    });
  }

  function goTo(i, dir, opts) {
    opts = opts || {};
    if (busy || i < 0 || i >= slides.length || (i === idx && !opts.force)) return false;
    const out = idx >= 0 && i !== idx ? els[idx] : null;
    const inn = els[i];
    const s = slides[i];
    const theme = D.themes[s.theme] || D.themes.sunset;
    dir = dir || (i > idx ? 1 : -1);
    const speed = SM.Settings.get('transitionSpeed') || 1;
    const dur = opts.dur != null ? opts.dur : BASE_DUR / speed;

    busy = true;
    clearTimers();
    fields.glints.setHotspots([]);
    fields.glints.setColors(theme.sparks);
    fields.ambient.setColors(theme.sparks);

    // misma categoría (p. ej. Trayectoria 10 años, persona tras persona):
    // título, año y logo quedan fijos y solo cambia la persona
    const cont = !!out && !opts.instant && sameGroup(slides[idx], s);

    // las diapositivas de revelación automática repiten siempre su animación
    const auto = s.reveal === 'auto' && SM.Settings.get('revealMode') === 'slide';
    if (auto) revealed[s.id] = 0;

    applyRevealState(i);
    (tickers[i] || []).forEach(f => f.reset && f.reset());
    inn.style.setProperty('--dir', dir);
    inn.style.setProperty('--intro', opts.intro ? '2.3s' : '0s');
    inn.classList.remove('is-active');
    inn.classList.toggle('is-continued', cont);
    void inn.offsetWidth;                // reinicia las animaciones de entrada
    inn.classList.add('is-current', 'is-active');
    if (cont) syncIdle(out, inn);

    SM.Background.setScene(theme, s.background, camFor(i), (dur / 1000) * 1.35);
    if (out && !cont) SM.Audio.play(s.type === 'title' && s.decor === 'arcade' ? 'arcade' : 'whoosh');
    if (s.type !== 'awards') later(() => SM.Audio.play('neon'), (opts.intro ? 3100 : 800));

    const prev = idx;
    idx = i;
    const type = opts.instant ? 'none' : cont ? 'swap' : (dir < 0 && prev >= 0 ? slides[prev].transition : s.transition) || 'fade';
    SM.Transitions.run(type, out, inn, dir, dur, () => {
      if (out) out.classList.remove('is-current', 'is-active');
    }).then(() => {
      busy = false;
      // si se pulsó durante la transición, se ejecuta ahora (no se pierde)
      const q = queued; queued = null;
      if (q) q();
    });

    later(computeHotspots, opts.intro ? 4200 : cont ? 700 : 1900);
    // Trayectoria (10/20/30 años) y reconocimientos con presentCategory:
    // la primera diapositiva de cada grupo presenta primero la categoría;
    // la persona aparece al avanzar (→ o Espacio).
    const presentsCategory = !!(s.years || s.presentCategory) && !cont && !sameGroup(slides[i - 1], s);
    if (auto && !presentsCategory) later(revealNext, cont ? 60 : 1400);
    save();
    emit();
    return true;
  }

  function emit() { listeners.forEach(fn => fn(P.status())); }

  const P = SM.Presentation = {
    init(rootEl, preloaded, particleFields) {
      D = SM.DATA;
      slides = D.slides;
      root = rootEl;
      images = preloaded || {};
      fields = particleFields;
      buildGradients();
      root.innerHTML = '';
      els = slides.map((s, i) => { const el = buildSlide(s, i); root.appendChild(el); return el; });
      fitTitles();
      els.forEach((_, i) => setupDecor(i));
      const st = loadState();
      if (st && st.revealed) revealed = st.revealed;
      return st;
    },

    /* arranque tras la pantalla de espera */
    start(index) {
      if (index > 0 && index < slides.length) {
        SM.Background.intro(true);
        goTo(index, 1, { instant: true });
      } else {
        SM.Background.intro(false);
        goTo(0, 1, { instant: true, intro: true, dur: 1600 });
      }
    },

    advance() {
      if (idx < 0) return;
      if (busy) { queued = P.advance; return; }
      if (!revealNext()) P.next();
    },
    next() { if (busy) { queued = P.next; return; } if (idx < slides.length - 1) goTo(idx + 1, 1); },
    prev() { if (busy) { queued = P.prev; return; } if (idx > 0) goTo(idx - 1, -1); },
    first() { goTo(0, -1); },
    last() { goTo(slides.length - 1, 1); },
    goTo(i) { goTo(i, i > idx ? 1 : -1); },

    /* R: repite las animaciones de entrada (y las de los premiados ya revelados) */
    replay() {
      if (busy || idx < 0) return;
      const el = els[idx];
      el.style.setProperty('--intro', '0s');
      el.classList.remove('is-active');
      const figs = Array.from(el.querySelectorAll('.awardee.is-shown, .awardee.is-revealed'));
      figs.forEach(f => f.classList.remove('is-shown', 'is-revealed'));
      void el.offsetWidth;
      el.classList.add('is-active');
      figs.forEach((f, k) => { f.style.setProperty('--rd', (1.1 + k * 0.24) + 's'); f.classList.add('is-revealed'); });
      fields.glints.setHotspots([]);
      clearTimers();
      setupDecor(idx);
      later(computeHotspots, 2200);
    },

    /* Mayús+R: oculta de nuevo a los premiados de la diapositiva actual */
    resetReveals() {
      if (busy || idx < 0) return;
      revealed[slides[idx].id] = 0;
      applyRevealState(idx);
      computeHotspots();
      save();
      emit();
    },

    /* borra todo el estado guardado y vuelve a la portada */
    resetAll() {
      revealed = {};
      els.forEach((_, i) => applyRevealState(i));
      if (idx > 0) goTo(0, -1);
      else if (idx === 0) P.replay();
      save();
      emit();
    },

    /* revela de una vez a todos los premiados restantes (ensayos) */
    revealAll() {
      if (idx < 0) return;
      const s = slides[idx];
      const total = (s.awardees || []).length;
      const n = revealed[s.id] || 0;
      if (n >= total) return;
      const figs = els[idx].querySelectorAll('.awardee');
      for (let k = n; k < total; k++) {
        figs[k].style.setProperty('--rd', ((k - n) * 0.2) + 's');
        figs[k].classList.add('is-revealed');
      }
      revealed[s.id] = total;
      els[idx].classList.add('revealed-any');
      later(computeHotspots, 2400);
      save();
      emit();
    },

    tick(dt) {
      clock += dt;
      const run = i => { const l = tickers[i]; if (l) for (let k = 0; k < l.length; k++) l[k](dt); };
      if (idx >= 0) run(idx);
    },

    refreshLayout() {
      if (!root) return;
      fitTitles();
      if (idx >= 0) setupDecor(idx);
      computeHotspots();
    },

    status() {
      const s = slides[idx] || {};
      const total = (s.awardees || []).length;
      return { index: idx, count: slides.length, id: s.id, revealed: revealed[s.id] || 0, total, busy };
    },
    slides() { return slides; },
    label(s) {
      if (s.type === 'cover') return 'Portada';
      if (s.type === 'title') return `${s.kicker || ''} ${[].concat(s.title || '').join(' ')}`.trim() || '(sin texto)';
      if (s.type === 'names') return `${s.title} · ${s.subtitle || 'Participantes'}`;
      return `${s.title}${s.years ? ' · ' + s.years + ' años' : s.subtitle ? ' · ' + s.subtitle : ''}`;
    },
    onChange(fn) { listeners.push(fn); },
    isBusy() { return busy; }
  };
})();
