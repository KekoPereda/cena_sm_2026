/* =====================================================================
   TRANSITIONS — cambios de diapositiva con Web Animations API
   Tipos: 'neon' (barrido de luz de neón), 'chrome' (reflejo cromado),
          'swap' (misma categoría: solo cambia la persona),
          'slide' (desplazamiento horizontal), 'fade' (fundido)
   El fondo animado sigue corriendo debajo: nunca hay pantallas blancas.
   ===================================================================== */
window.SM = window.SM || {};

(function () {
  'use strict';

  let sweep = null;
  const EASE = 'cubic-bezier(.65,0,.35,1)';

  function sweepAnim(kind, dir, dur) {
    sweep.className = 'sweep sweep--' + kind;
    const a = dir > 0 ? -180 : 1740, b = dir > 0 ? 1740 : -180;
    return sweep.animate(
      [
        { transform: `translateX(${a}px) skewX(-12deg)`, opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { opacity: 1, offset: 0.85 },
        { transform: `translateX(${b}px) skewX(-12deg)`, opacity: 0 }
      ],
      { duration: dur, easing: EASE, fill: 'both' }
    );
  }

  /* Ejecuta la transición. onDone se llama justo antes de limpiar las
     animaciones, para que el estado final quede en manos del CSS. */
  function run(type, outEl, inEl, dir, dur, onDone) {
    dir = dir || 1;
    const anims = [];
    const opt = (d, delay, easing) => ({ duration: d, delay: delay || 0, easing: easing || EASE, fill: 'both' });

    if (!outEl || type === 'none') {
      anims.push(inEl.animate([{ opacity: 0 }, { opacity: 1 }], opt(dur * 0.9, 0, 'ease-out')));
    } else if (type === 'swap') {
      // misma categoría: el marco y el encabezado quedan; la foto anterior
      // se aleja girando dentro del círculo (siempre a escala ≥ 1, sin bordes) y el nombre se desvanece.
      // La diapositiva nueva queda debajo/encima ya visible (encabezado idéntico).
      const d = Math.min(dur * 0.7, 800);
      outEl.querySelectorAll('.head, .corner-logo, .bignum, .rays').forEach(el =>
        anims.push(el.animate([{ opacity: 0 }, { opacity: 0 }], opt(d, 0, 'linear'))));
      outEl.querySelectorAll('.awardee__photo img').forEach(el => anims.push(el.animate(
        [{ opacity: 1, transform: 'rotate(0deg) scale(1)', filter: 'blur(0) brightness(1)' },
         { opacity: 0, transform: `rotate(${dir * 14}deg) scale(1.28)`, filter: 'blur(8px) brightness(1.6)' }],
        opt(d * 0.8, 0, 'cubic-bezier(.5,0,.75,.3)'))));
      // sin fondo oscuro detrás de la foto que sale
      outEl.querySelectorAll('.awardee__photo').forEach(el => anims.push(el.animate(
        [{ backgroundColor: 'transparent' }, { backgroundColor: 'transparent' }], opt(d, 0, 'linear'))));
      outEl.querySelectorAll('.awardee__name').forEach(el => anims.push(el.animate(
        [{ opacity: 1, transform: 'translateY(0)', filter: 'blur(0)' },
         { opacity: 0, transform: 'translateY(-18px)', filter: 'blur(6px)' }],
        opt(d * 0.55, 0, 'ease-in'))));
      outEl.querySelectorAll('.awardee__halo, .awardee__ring').forEach(el =>
        anims.push(el.animate([{ opacity: 1 }, { opacity: 0 }], opt(d, 0, 'linear'))));
      anims.push(outEl.animate([{ opacity: 1 }, { opacity: 1, offset: 0.98 }, { opacity: 0 }], opt(d, 0, 'linear')));
    } else if (type === 'fade') {
      anims.push(outEl.animate([{ opacity: 1 }, { opacity: 0 }], opt(dur * 0.55, 0, 'ease-in')));
      anims.push(inEl.animate([{ opacity: 0 }, { opacity: 1 }], opt(dur * 0.75, dur * 0.25, 'ease-out')));
    } else if (type === 'slide') {
      anims.push(outEl.animate(
        [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${-dir * 260}px)`, opacity: 0 }],
        opt(dur * 0.7, 0, 'cubic-bezier(.55,0,.75,.2)')));
      anims.push(inEl.animate(
        [{ transform: `translateX(${dir * 260}px)`, opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }],
        opt(dur * 0.8, dur * 0.2, 'cubic-bezier(.2,.8,.25,1)')));
      anims.push(sweepAnim('soft', dir, dur));
    } else {
      // neon / chrome: la nueva diapositiva se descubre detrás de la barra de luz
      const from = dir > 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)';
      const outTo = dir > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
      const inFrames = type === 'chrome'
        ? [{ clipPath: from, transform: 'scale(1.035)' }, { clipPath: 'inset(0 0 0 0)', transform: 'scale(1)' }]
        : [{ clipPath: from }, { clipPath: 'inset(0 0 0 0)' }];
      anims.push(inEl.animate(inFrames, opt(dur)));
      anims.push(outEl.animate(
        [{ clipPath: 'inset(0 0 0 0)', opacity: 1, transform: 'translateX(0)' },
         { clipPath: outTo, opacity: 0.25, transform: `translateX(${-dir * 70}px)` }],
        opt(dur)));
      anims.push(sweepAnim(type === 'chrome' ? 'chrome' : 'neon', dir, dur));
    }

    return Promise.all(anims.map(a => a.finished.catch(() => {}))).then(() => {
      if (onDone) onDone();
      anims.forEach(a => a.cancel());
    });
  }

  SM.Transitions = {
    init(sweepEl) { sweep = sweepEl; },
    run
  };
})();
