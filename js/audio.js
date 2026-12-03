/* =====================================================================
   AUDIO — efectos sintetizados con Web Audio API (sin archivos)
   Desactivado por defecto. Se puede reemplazar cualquier sonido por un
   archivo local declarando SM.DATA.audioFiles = { reveal: 'assets/audio/x.mp3' }.
   Nunca reproduce música automáticamente.
   ===================================================================== */
window.SM = window.SM || {};

(function () {
  'use strict';

  let ctx = null, master = null, noiseBuf = null;
  let enabled = false, volume = 0.5;
  const fileCache = {};

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master = ctx.createGain();
    master.gain.value = volume * 0.6;
    master.connect(comp); comp.connect(ctx.destination);
    // 2 s de ruido blanco reutilizable
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function env(g, t, a, peak, dec, end) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
    if (end) g.gain.setValueAtTime(0, t + a + dec + 0.01);
  }

  function osc(type, freq, t, dur, peak, dest, detune) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (detune) o.detune.value = detune;
    env(g, t, 0.01, peak, dur);
    o.connect(g); g.connect(dest || master);
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }

  const SYNTH = {
    /* zumbido de tubo de neón que se enciende */
    neon() {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = 118;
      f.type = 'lowpass'; f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(1400, t + 0.6);
      g.gain.setValueAtTime(0.0001, t);
      [0.05, 0.12, 0.2, 0.32].forEach((k, i) => g.gain.setValueAtTime(i % 2 ? 0.02 : 0.09, t + k));
      g.gain.linearRampToValueAtTime(0.07, t + 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(f); f.connect(g); g.connect(master);
      o.start(t); o.stop(t + 1.2);
    },
    /* barrido electrónico suave */
    whoosh() {
      const t = ctx.currentTime;
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noiseBuf;
      f.type = 'bandpass'; f.Q.value = 1.4;
      f.frequency.setValueAtTime(260, t);
      f.frequency.exponentialRampToValueAtTime(2800, t + 0.45);
      f.frequency.exponentialRampToValueAtTime(500, t + 1.0);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.18, t + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(t); s.stop(t + 1.1);
    },
    /* destello sonoro */
    sparkle() {
      const t = ctx.currentTime;
      [2637, 3520, 4186].forEach((fr, i) => osc('sine', fr, t + i * 0.06, 0.35, 0.05));
    },
    /* efecto arcade */
    arcade() {
      const t = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((fr, i) => osc('square', fr, t + i * 0.075, 0.12, 0.05));
    },
    /* revelación de premiado: acorde que crece + brillo */
    reveal() {
      const t = ctx.currentTime;
      const f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.9);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      f.connect(g); g.connect(master);
      [261.63, 329.63, 392, 523.25].forEach(fr => {
        [-8, 8].forEach(dt => {
          const o = ctx.createOscillator();
          o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = dt;
          o.connect(f); o.start(t); o.stop(t + 2.5);
        });
      });
      [1568, 2093, 2637, 3136].forEach((fr, i) => osc('sine', fr, t + 0.55 + i * 0.08, 0.6, 0.035));
    }
  };

  function play(name) {
    if (!enabled) return;
    const file = SM.DATA && SM.DATA.audioFiles && SM.DATA.audioFiles[name];
    if (file) {
      // HTMLAudioElement funciona también abriendo index.html con file://
      let a = fileCache[name];
      if (!a) { a = fileCache[name] = new Audio(file); a.preload = 'auto'; }
      const c = a.cloneNode();
      c.volume = volume;
      c.play().catch(() => {});
      return;
    }
    if (!ensure() || !SYNTH[name]) return;
    if (ctx.state === 'suspended') ctx.resume();
    try { SYNTH[name](); } catch (e) { /* nunca interrumpir la presentación por audio */ }
  }

  SM.Audio = {
    play,
    setEnabled(v) {
      enabled = !!v;
      if (enabled) { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); }
    },
    setVolume(v) {
      volume = v;
      if (master) master.gain.value = v * 0.6;
    },
    isEnabled() { return enabled; },
    /* precarga de archivos opcionales */
    preload() {
      const files = (SM.DATA && SM.DATA.audioFiles) || {};
      Object.keys(files).forEach(k => {
        const a = new Audio(files[k]); a.preload = 'auto'; fileCache[k] = a;
      });
    }
  };
})();
