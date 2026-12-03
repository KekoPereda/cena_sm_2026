/* =====================================================================
   SETTINGS — preferencias configurables, guardadas en LocalStorage
   ===================================================================== */
window.SM = window.SM || {};

(function () {
  'use strict';

  const KEY = 'sm2026-settings-v1';

  const DEFAULTS = {
    effects: true,          // interruptor general de efectos de pantalla
    performance: 'high',    // 'high' | 'low'
    sparkle: 1,             // intensidad de brillos y destellos
    particles: 90,          // cantidad de partículas
    gridSpeed: 1,           // velocidad de la cuadrícula
    neon: 1,                // intensidad de neón
    scanlines: 0.08,        // opacidad de scanlines
    grain: 0.06,            // intensidad del grano analógico
    vignette: 0.55,         // viñeta
    aberration: true,       // aberración cromática sutil en títulos
    sun: true,
    palms: true,
    city: true,
    transitionSpeed: 1,     // 0.5 = lento, 2 = rápido
    sound: false,           // desactivado por defecto
    volume: 0.5,
    revealMode: 'slide',    // 'slide' (lo que diga cada diapositiva) | 'individual' | 'all'
    autoAdvance: 0,         // segundos, 0 = desactivado
    restoreState: true,     // recuperar diapositiva y premiados tras un cierre
    showFps: false
  };

  const SCHEMA = [
    { group: 'Escenario' },
    { key: 'effects', label: 'Efectos de pantalla (scanlines, grano, viñeta)', type: 'toggle' },
    { key: 'sun', label: 'Sol retro', type: 'toggle' },
    { key: 'palms', label: 'Palmeras', type: 'toggle' },
    { key: 'city', label: 'Skyline de Miami', type: 'toggle' },
    { key: 'gridSpeed', label: 'Velocidad de la cuadrícula', type: 'range', min: 0, max: 3, step: 0.05 },
    { group: 'Brillos y neón' },
    { key: 'sparkle', label: 'Intensidad de brillos', type: 'range', min: 0, max: 2, step: 0.05 },
    { key: 'particles', label: 'Cantidad de partículas', type: 'range', min: 0, max: 250, step: 5 },
    { key: 'neon', label: 'Intensidad de neón', type: 'range', min: 0, max: 2, step: 0.05 },
    { group: 'Pantalla retro' },
    { key: 'scanlines', label: 'Opacidad de scanlines', type: 'range', min: 0, max: 0.35, step: 0.01 },
    { key: 'grain', label: 'Grano analógico', type: 'range', min: 0, max: 0.3, step: 0.01 },
    { key: 'vignette', label: 'Viñeta', type: 'range', min: 0, max: 1, step: 0.05 },
    { key: 'aberration', label: 'Aberración cromática en títulos', type: 'toggle' },
    { group: 'Presentación' },
    { key: 'transitionSpeed', label: 'Velocidad de transiciones', type: 'range', min: 0.5, max: 2, step: 0.05 },
    { key: 'revealMode', label: 'Revelación de premiados', type: 'select',
      options: [['slide', 'Según cada diapositiva'], ['individual', 'Siempre de a uno'], ['all', 'Siempre todos juntos']] },
    { key: 'autoAdvance', label: 'Avance automático (seg, 0 = no)', type: 'range', min: 0, max: 60, step: 1 },
    { key: 'restoreState', label: 'Recuperar estado tras cierre', type: 'toggle' },
    { group: 'Sonido' },
    { key: 'sound', label: 'Efectos de sonido', type: 'toggle' },
    { key: 'volume', label: 'Volumen', type: 'range', min: 0, max: 1, step: 0.05 },
    { group: 'Rendimiento' },
    { key: 'performance', label: 'Modo de rendimiento', type: 'select',
      options: [['high', 'Alta calidad'], ['low', 'Reducido (equipos modestos)']] },
    { key: 'showFps', label: 'Mostrar FPS', type: 'toggle' }
  ];

  const listeners = [];
  let values = Object.assign({}, DEFAULTS);

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) values = Object.assign({}, DEFAULTS, JSON.parse(raw));
    } catch (e) { values = Object.assign({}, DEFAULTS); }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(values)); } catch (e) { /* almacenamiento no disponible */ }
  }

  /* Traduce preferencias a variables CSS y clases del <body>. */
  function applyCss() {
    const r = document.documentElement.style;
    const fx = values.effects;
    r.setProperty('--neon', values.neon);
    r.setProperty('--scan', fx ? values.scanlines : 0);
    r.setProperty('--grain', fx ? values.grain : 0);
    r.setProperty('--vignette', fx ? values.vignette : 0);
    r.setProperty('--aberr', values.aberration ? 1 : 0);
    r.setProperty('--tx-speed', values.transitionSpeed);
    document.body.classList.toggle('perf-low', values.performance === 'low');
    document.body.classList.toggle('fx-off', !fx);
    const fps = document.getElementById('fps');
    if (fps) fps.hidden = !values.showFps;
  }

  function set(key, val) {
    if (!(key in DEFAULTS)) return;
    values[key] = val;
    save();
    applyCss();
    listeners.forEach(fn => fn(key, val, values));
  }

  function reset() {
    values = Object.assign({}, DEFAULTS);
    save();
    applyCss();
    listeners.forEach(fn => fn('*', null, values));
  }

  /* Construye el panel de configuración dentro de `container`. */
  function buildPanel(container) {
    const frag = document.createDocumentFragment();
    SCHEMA.forEach(item => {
      if (item.group) {
        const h = document.createElement('h3');
        h.textContent = item.group;
        frag.appendChild(h);
        return;
      }
      const row = document.createElement('label');
      row.className = 'cfg-row cfg-' + item.type;
      const name = document.createElement('span');
      name.className = 'cfg-label';
      name.textContent = item.label;
      row.appendChild(name);
      let input;
      if (item.type === 'toggle') {
        input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = !!values[item.key];
        input.addEventListener('change', () => set(item.key, input.checked));
      } else if (item.type === 'range') {
        input = document.createElement('input');
        input.type = 'range';
        input.min = item.min; input.max = item.max; input.step = item.step;
        input.value = values[item.key];
        const out = document.createElement('output');
        out.textContent = fmt(values[item.key]);
        input.addEventListener('input', () => {
          const v = parseFloat(input.value);
          out.textContent = fmt(v);
          set(item.key, v);
        });
        row.appendChild(input);
        row.appendChild(out);
        input.dataset.key = item.key;
        frag.appendChild(row);
        return;
      } else if (item.type === 'select') {
        input = document.createElement('select');
        item.options.forEach(([v, l]) => {
          const o = document.createElement('option');
          o.value = v; o.textContent = l;
          if (values[item.key] === v) o.selected = true;
          input.appendChild(o);
        });
        input.addEventListener('change', () => set(item.key, input.value));
      }
      input.dataset.key = item.key;
      row.appendChild(input);
      frag.appendChild(row);
    });
    container.innerHTML = '';
    container.appendChild(frag);
  }

  function fmt(v) { return Number.isInteger(v) ? String(v) : v.toFixed(2); }

  SM.Settings = {
    DEFAULTS,
    init() { load(); applyCss(); },
    get(k) { return values[k]; },
    all() { return values; },
    set, reset, buildPanel,
    onChange(fn) { listeners.push(fn); }
  };
})();
