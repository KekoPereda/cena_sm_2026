/* =====================================================================
   MAIN — arranque, precarga, bucle de animación único, escalado,
   teclado, controles discretos, selector y panel de configuración.
   ===================================================================== */
(function () {
  'use strict';

  const SM = window.SM;
  const $ = s => document.querySelector(s);

  const stage = $('#stage');
  const ui = {
    loader: $('#loader'), bar: $('#loader .bar i'), hint: $('#loader .hint'), status: $('#loader .status'),
    controls: $('#controls'), counter: $('#controls .counter'), reveal: $('#controls .reveal-info'),
    toast: $('#toast'), help: $('#help'), selector: $('#selector'), selGrid: $('#selector .sel-grid'),
    settings: $('#settings'), cfgBody: $('#settings .cfg-body'), blackout: $('#blackout'), fps: $('#fps')
  };

  const state = {
    started: false, paused: false, blackout: false, pinned: false,
    selector: false, settings: false, selIndex: 0, scale: 1
  };

  let ambient, glints;
  let saved = null;

  /* ---------- escalado 1920×1080 ---------- */
  function layout() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const k = Math.min(vw / 1920, vh / 1080);
    state.scale = k;
    stage.style.transform = `translate(${(vw - 1920 * k) / 2}px, ${(vh - 1080 * k) / 2}px) scale(${k})`;
    const low = SM.Settings.get('performance') === 'low';
    const res = Math.max(0.4, Math.min(2, k * (window.devicePixelRatio || 1)) * (low ? 0.6 : 1));
    SM.Background.resize(res);
    ambient.resize(res);
    glints.resize(res);
  }

  /* ---------- precarga ---------- */
  function preload() {
    const D = SM.DATA;
    const imgs = { logo: D.logo, boombox: 'assets/images/boombox.png', car: 'assets/images/car.png', arcade: 'assets/images/arcade.png' };
    D.slides.forEach(s => (s.awardees || []).forEach((a, i) => { imgs[`${s.id}-${i}`] = a.photo; }));
    const fonts = ['900 100px Orbitron', '100px "Mr Dafoe"', '100px Righteous', '100px Monoton', '100px Audiowide'];
    const keys = Object.keys(imgs);
    const total = keys.length + fonts.length;
    let done = 0;
    const loaded = {};
    const tick = () => { done++; ui.bar.style.width = (done / total * 100).toFixed(1) + '%'; };
    const jobs = keys.map(k => new Promise(res => {
      const im = new Image();
      im.onload = () => { (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => { loaded[k] = im; tick(); res(); }); };
      im.onerror = () => { console.warn('No se pudo cargar', imgs[k]); tick(); res(); };
      im.src = imgs[k];
    }));
    fonts.forEach(f => jobs.push(document.fonts.load(f).catch(() => {}).then(tick)));
    const timeout = new Promise(res => setTimeout(res, 12000)); // nunca bloquear el evento
    return Promise.race([Promise.all(jobs), timeout]).then(() => document.fonts.ready).then(() => loaded);
  }

  /* ---------- bucle único ---------- */
  let last = performance.now(), lastRender = 0, fpsAcc = 0, fpsN = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const low = SM.Settings.get('performance') === 'low';
    if (low && now - lastRender < 31) return;           // ~30 fps en modo reducido
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; lastRender = now;
    if (state.paused || state.blackout) return;
    SM.Background.render(dt);
    ambient.render(dt);
    glints.render(dt);
    SM.Presentation.tick(dt);
    if (!ui.fps.hidden) {
      fpsAcc += dt; fpsN++;
      if (fpsAcc > 0.5) { ui.fps.textContent = Math.round(fpsN / fpsAcc) + ' fps'; fpsAcc = 0; fpsN = 0; }
    }
  }

  /* ---------- aplicar ajustes ---------- */
  function applySettings() {
    const v = SM.Settings.all();
    const low = v.performance === 'low';
    SM.Background.setOptions({ gridSpeed: v.gridSpeed, sun: v.sun, palms: v.palms, city: v.city, low });
    ambient.setCount(v.particles * (low ? 0.5 : 1));
    ambient.setIntensity(v.sparkle);
    glints.setIntensity(v.sparkle);
    SM.Audio.setEnabled(v.sound);
    SM.Audio.setVolume(v.volume);
  }

  /* ---------- avisos discretos ---------- */
  let toastTimer = null;
  function toast(msg) {
    ui.toast.textContent = msg;
    ui.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.remove('show'), 1400);
  }

  /* ---------- controles que se ocultan solos ---------- */
  let idleTimer = null;
  function wake() {
    document.body.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (state.pinned || state.settings || state.selector) return;
      if (ui.controls.matches(':hover')) return wake();
      document.body.classList.add('idle');
    }, 2500);
  }

  function updateHud(st) {
    st = st || SM.Presentation.status();
    ui.counter.textContent = `${st.index + 1} / ${st.count}`;
    ui.reveal.textContent = st.total ? `Premiados ${st.revealed}/${st.total}` : '';
    if (state.selector) markSelector();
  }

  /* ---------- pantalla negra / pausa / pantalla completa ---------- */
  function toggleBlackout(force) {
    state.blackout = force != null ? force : !state.blackout;
    ui.blackout.classList.toggle('on', state.blackout);
    document.body.classList.toggle('is-blackout', state.blackout);
    if (!state.blackout) last = performance.now();
  }
  function togglePause() {
    state.paused = !state.paused;
    document.body.classList.toggle('is-paused', state.paused);
    if (!state.paused) last = performance.now();
    toast(state.paused ? 'Animaciones en pausa' : 'Animaciones reanudadas');
  }
  function toggleFullscreen() {
    const el = document.documentElement;
    try {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
        if (p && p.catch) p.catch(() => {});
      } else {
        const p = (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        if (p && p.catch) p.catch(() => {});
      }
    } catch (e) { /* navegador sin soporte */ }
  }
  function toggleSound() {
    const v = !SM.Settings.get('sound');
    SM.Settings.set('sound', v);
    syncPanel();
    toast(v ? 'Sonido activado' : 'Sonido desactivado');
  }
  function togglePinned() {
    state.pinned = !state.pinned;
    document.body.classList.toggle('pinned', state.pinned);
    ui.help.classList.toggle('open', state.pinned);
    if (!state.pinned) wake();
  }

  /* ---------- selector de diapositivas ---------- */
  function buildSelector() {
    const slides = SM.Presentation.slides();
    ui.selGrid.innerHTML = slides.map((s, i) => `
      <button class="sel-item" data-i="${i}">
        <span class="sel-num">${String(i + 1).padStart(2, '0')}</span>
        <span class="sel-label">${SM.Presentation.label(s).replace(/</g, '&lt;')}</span>
        <span class="sel-meta">${(s.awardees && s.awardees.length === 1 ? s.awardees[0].name + ' ' + s.awardees[0].surname : s.awardees ? s.awardees.length + ' premiados' : s.type === 'cover' ? 'portada' : 'categoría').replace(/</g, '&lt;')}</span>
      </button>`).join('');
    ui.selGrid.addEventListener('click', e => {
      const b = e.target.closest('.sel-item');
      if (!b) return;
      closeSelector();
      SM.Presentation.goTo(+b.dataset.i);
    });
  }
  function markSelector() {
    const cur = SM.Presentation.status().index;
    ui.selGrid.querySelectorAll('.sel-item').forEach((b, i) => {
      b.classList.toggle('current', i === cur);
      b.classList.toggle('focus', i === state.selIndex);
    });
  }
  function openSelector() {
    closeSettings();
    state.selector = true;
    state.selIndex = Math.max(0, SM.Presentation.status().index);
    ui.selector.classList.add('open');
    markSelector();
    wake();
  }
  function closeSelector() { state.selector = false; ui.selector.classList.remove('open'); wake(); }

  /* ---------- panel de configuración ---------- */
  function syncPanel() { SM.Settings.buildPanel(ui.cfgBody); }
  function openSettings() { closeSelector(); syncPanel(); state.settings = true; ui.settings.classList.add('open'); wake(); }
  function closeSettings() { state.settings = false; ui.settings.classList.remove('open'); wake(); }

  /* ---------- avance automático opcional ---------- */
  let autoTimer = null;
  function armAuto() {
    clearTimeout(autoTimer);
    const s = SM.Settings.get('autoAdvance');
    if (!s || !state.started) return;
    autoTimer = setTimeout(() => {
      if (!state.paused && !state.blackout && !state.selector && !state.settings) SM.Presentation.advance();
      armAuto();
    }, s * 1000);
  }

  /* ---------- inicio ---------- */
  function begin() {
    if (state.started) return;
    state.started = true;
    ui.loader.classList.add('gone');
    setTimeout(() => { ui.loader.hidden = true; }, 1200);
    const restore = SM.Settings.get('restoreState') && saved && saved.index > 0 ? saved.index : 0;
    SM.Presentation.start(restore);
    if (restore) toast(`Presentación recuperada en la diapositiva ${restore + 1}`);
    wake();
    armAuto();
  }

  /* ---------- teclado ---------- */
  function onKey(e) {
    const key = e.key;
    const tag = (e.target && e.target.tagName) || '';
    const inForm = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';

    if (!state.started) {
      if (key === 'f' || key === 'F') { toggleFullscreen(); return; }
      if (key === ' ' || key === 'Enter' || key === 'ArrowRight' || key === 'PageDown') { e.preventDefault(); begin(); }
      return;
    }

    if (state.settings) {
      if (key === 'Escape' || ((key === 'c' || key === 'C') && !inForm)) { e.preventDefault(); closeSettings(); }
      return;
    }

    if (state.selector) {
      e.preventDefault();
      const n = SM.Presentation.slides().length, cols = 5;
      if (key === 'Escape' || key === 'g' || key === 'G') closeSelector();
      else if (key === 'ArrowRight') state.selIndex = Math.min(n - 1, state.selIndex + 1);
      else if (key === 'ArrowLeft') state.selIndex = Math.max(0, state.selIndex - 1);
      else if (key === 'ArrowDown') state.selIndex = Math.min(n - 1, state.selIndex + cols);
      else if (key === 'ArrowUp') state.selIndex = Math.max(0, state.selIndex - cols);
      else if (key === 'Enter' || key === ' ') { closeSelector(); SM.Presentation.goTo(state.selIndex); }
      else if (/^[0-9]$/.test(key)) { const i = key === '0' ? 9 : +key - 1; if (i < n) { closeSelector(); SM.Presentation.goTo(i); } }
      markSelector();
      return;
    }

    if (state.blackout) {
      if (key === 'b' || key === 'B' || key === '.' || key === 'Escape') { e.preventDefault(); toggleBlackout(false); }
      return;
    }

    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const nav = ['ArrowRight', 'ArrowLeft', ' ', 'PageDown', 'PageUp', 'Enter', 'Home', 'End'];
    if (nav.includes(key)) {
      e.preventDefault();
      if (e.repeat) return;                  // evita saltos por tecla mantenida
    }

    switch (key) {
      case 'ArrowRight': SM.Presentation.advance(); break;   // revela si hay alguien pendiente; si no, avanza
      case 'ArrowLeft': case 'PageUp': SM.Presentation.prev(); break;
      case ' ': case 'PageDown': case 'Enter': SM.Presentation.advance(); break;
      case 'Home': SM.Presentation.first(); break;
      case 'End': SM.Presentation.last(); break;
      case 'f': case 'F': toggleFullscreen(); break;
      case 'b': case 'B': case '.': toggleBlackout(true); break;
      case 'r': SM.Presentation.replay(); break;
      case 'R': SM.Presentation.resetReveals(); toast('Premiados de esta diapositiva ocultos'); break;
      case 'p': case 'P': togglePause(); break;
      case 'm': case 'M': toggleSound(); break;
      case 'h': case 'H': togglePinned(); break;
      case 'g': case 'G': openSelector(); break;
      case 'c': case 'C': case ',': openSettings(); break;
      case 'Escape': if (state.pinned) togglePinned(); break;
      default: return;
    }
    armAuto();
  }

  /* ---------- botones de la barra de control ---------- */
  function bindControls() {
    ui.controls.addEventListener('click', e => {
      const b = e.target.closest('button[data-act]');
      if (!b) return;
      const act = b.dataset.act;
      if (!state.started) { begin(); return; }
      ({
        prev: () => SM.Presentation.prev(),
        next: () => SM.Presentation.advance(),
        advance: () => SM.Presentation.advance(),
        grid: () => openSelector(),
        settings: () => openSettings(),
        fullscreen: () => toggleFullscreen(),
        sound: () => toggleSound(),
        blackout: () => toggleBlackout(true),
        help: () => togglePinned()
      })[act]();
      b.blur();
      armAuto();
    });
    $('#settings .cfg-close').addEventListener('click', closeSettings);
    $('#settings .cfg-reset').addEventListener('click', () => { SM.Settings.reset(); syncPanel(); toast('Configuración restablecida'); });
    $('#settings .cfg-restart').addEventListener('click', () => { closeSettings(); SM.Presentation.resetAll(); toast('Presentación reiniciada'); });
    $('#selector .sel-close').addEventListener('click', closeSelector);
    ui.blackout.addEventListener('click', () => toggleBlackout(false));
    ui.loader.addEventListener('click', () => { if (!ui.hint.hidden) begin(); });
  }

  /* ---------- grano analógico pre-generado ---------- */
  function buildGrain() {
    const c = document.createElement('canvas');
    c.width = c.height = 220;
    const x = c.getContext('2d');
    const id = x.createImageData(220, 220);
    for (let i = 0; i < id.data.length; i += 4) {
      const v = Math.random() * 255;
      id.data[i] = id.data[i + 1] = id.data[i + 2] = v;
      id.data[i + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    document.querySelector('#screenfx .grain').style.backgroundImage = `url(${c.toDataURL()})`;
  }

  /* ---------- arranque ---------- */
  function boot() {
    SM.Settings.init();
    SM.Background.init($('#bg'));
    SM.Background.standby();
    ambient = new SM.Particles.Field($('#ambient'), { ambient: true, count: 90 });
    glints = new SM.Particles.Field($('#glints'), { ambient: false });
    SM.Transitions.init($('#sweep'));
    SM.Audio.preload();
    buildGrain();
    applySettings();
    layout();
    requestAnimationFrame(frame);

    SM.Settings.onChange((key) => {
      applySettings();
      if (key === 'performance' || key === '*') { layout(); SM.Presentation.refreshLayout(); }
      if (key === 'autoAdvance' || key === '*') armAuto();
    });

    window.addEventListener('resize', () => { layout(); SM.Presentation.refreshLayout(); });
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousemove', wake, { passive: true });
    document.addEventListener('contextmenu', e => { if (state.started) e.preventDefault(); });
    bindControls();

    preload().then(loaded => {
      saved = SM.Presentation.init($('#slides'), loaded, { ambient, glints });
      SM.Presentation.onChange(updateHud);
      buildSelector();
      updateHud();
      ui.status.textContent = 'Listo';
      const q = new URLSearchParams(location.search);
      if (q.has('reset')) {
        SM.Presentation.resetAll();
        saved = null;
        history.replaceState(null, '', location.pathname);   // que una recarga posterior sí recupere
      }
      const restoring = SM.Settings.get('restoreState') && saved && saved.index > 0;
      ui.hint.innerHTML = restoring
        ? `Presiona <kbd>ESPACIO</kbd> para continuar en la diapositiva ${saved.index + 1} &nbsp;·&nbsp; <kbd>F</kbd> pantalla completa`
        : 'Presiona <kbd>ESPACIO</kbd> para comenzar &nbsp;·&nbsp; <kbd>F</kbd> pantalla completa';
      ui.hint.hidden = false;
      ui.loader.classList.add('ready');


      /* parámetros de ensayo: index.html?autostart=1&slide=4&reveal=1&reset=1 */
      if (q.has('autostart') || q.has('slide')) {
        const idx = q.has('slide') ? Math.max(0, parseInt(q.get('slide'), 10) - 1) : (saved && SM.Settings.get('restoreState') ? saved.index : 0);
        state.started = true;
        ui.loader.classList.add('gone');
        ui.loader.hidden = true;
        SM.Presentation.start(idx);
        wake();
        armAuto();
        if (q.has('reveal')) setTimeout(() => SM.Presentation.revealAll(), 1500);
      }
    });
  }

  boot();
})();
