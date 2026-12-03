/* =====================================================================
   CENA FIN DE AÑO SM 2026 — CONTENIDO DE LA PRESENTACIÓN
   ---------------------------------------------------------------------
   Este es el ÚNICO archivo que hay que tocar para cambiar textos,
   personas, fotos, colores u orden de las diapositivas.

   Tipos de diapositiva (type):
     'cover'  → portada
     'title'  → portada de categoría (PREMIO ...), con objeto decorativo
     'awards' → diapositiva con premiados
     'names'  → lista de nombres que avanzan desde el fondo al ritmo
                de las líneas del suelo (names: [...], gap: líneas entre nombres)

   Propiedades comunes:
     id          identificador único (se usa para guardar el estado)
     theme       nombre de un tema definido en THEMES (colores + ambiente)
     transition  'neon' | 'fade' | 'slide' | 'chrome'
     background  ajustes del escenario para esa diapositiva:
                   sun:  { x, y, r, opacity }   (y = centro; horizonte en y=700)
                   grid: { alpha }              (0–1)
                   palms: 0–1                   (visibilidad de palmeras)
                   city:  0–1                   (skyline de Miami)

   Diapositivas 'title':
     kicker   texto manuscrito superior (p.ej. 'Premio')
     title    título cromado
     decor    'boombox' | 'car' | 'arcade' | 'mic' | null
     title    texto o lista de líneas: ['SI SE LA SABE', 'CANTE']
     layout   'right' (título a la derecha, objeto a la izquierda) | 'center'
     link     (opcional) URL que se abre en una pestaña nueva al hacer clic en el objeto

   Diapositivas 'awards':
     layout   'row' (hasta 4 en fila) | 'grid' (3 x 2) | 'hero' (1 persona)
              | 'gold' (1 persona, tratamiento especial dorado)
     title, subtitle
     years    número decorativo de fondo (opcional)
     reveal   'individual' (una persona por pulsación)
              'all'        (todas juntas con una pulsación)
              'auto'       (se revelan solas al entrar)
     presentCategory  true = primero se muestra solo la categoría y la persona
              aparece al avanzar (→ o Espacio). Las de Trayectoria con
              'years' lo hacen siempre en la primera persona de cada grupo.
     awardees [{ name, surname, photo, focus }]
              focus = encuadre de la foto dentro del círculo (CSS object-position)
   ===================================================================== */

window.SM = window.SM || {};

SM.DATA = {
  logo: 'assets/logos/sm-logo.png',

  /* Sonidos opcionales en archivo. Si se deja vacío se usan sonidos
     sintetizados. Ejemplo: { reveal: 'assets/audio/reveal.mp3' }
     Claves posibles: neon, whoosh, sparkle, arcade, reveal */
  audioFiles: {},

  themes: {
    sunset: {
      c1: '#FF5CA8', c2: '#00F0FF', c3: '#BC6CFF', edge: '#FF5CA8',
      sky: ['#060820', '#1d0c4a', '#6d1a6c'], horizon: '#FF5CA8',
      grid: '#FF5CA8', grid2: '#BC6CFF', glow: '#FF8736',
      sun: ['#FFE27A', '#FF8736', '#FF5CA8', '#8B3CE0'],
      sparks: ['#F4F7FF', '#00F0FF', '#FF5CA8', '#BC6CFF', '#FFB86B']
    },
    violet: {
      c1: '#BC6CFF', c2: '#00F0FF', c3: '#FF5CA8', edge: '#BC6CFF',
      sky: ['#05071d', '#170b44', '#4a1670'], horizon: '#BC6CFF',
      grid: '#BC6CFF', grid2: '#00F0FF', glow: '#FF5CA8',
      sun: ['#FFD9A0', '#FF8FB8', '#C46CFF', '#5B33C8'],
      sparks: ['#F4F7FF', '#00F0FF', '#BC6CFF', '#FF5CA8']
    },
    gold: {
      c1: '#FFCF5C', c2: '#FFF3C4', c3: '#FF8736', edge: '#FFB86B',
      sky: ['#0b0820', '#2c1440', '#7a3640'], horizon: '#FFB86B',
      grid: '#FFB86B', grid2: '#FF8736', glow: '#FFCF5C',
      sun: ['#FFF6C9', '#FFD36B', '#FF9A3C', '#C2457A'],
      sparks: ['#FFFFFF', '#FFF3C4', '#FFCF5C', '#FFB86B']
    },
    compromiso: {
      c1: '#FF5CA8', c2: '#FF8736', c3: '#FFB86B', edge: '#FF5CA8',
      sky: ['#0b0720', '#380e44', '#8a2450'], horizon: '#FF8736',
      grid: '#FF5CA8', grid2: '#FF8736', glow: '#FF8736',
      sun: ['#FFE08A', '#FF8736', '#FF5CA8', '#B0307A'],
      sparks: ['#F4F7FF', '#FF5CA8', '#FF8736', '#FFB86B']
    },
    unidad: {
      c1: '#FFD84D', c2: '#FFB86B', c3: '#FF8736', edge: '#FFC44D',
      sky: ['#0b0a20', '#2a1a40', '#6e4a2c'], horizon: '#FFD84D',
      grid: '#FFB86B', grid2: '#FFD84D', glow: '#FFD84D',
      sun: ['#FFFBD1', '#FFE066', '#FFB347', '#E0704A'],
      sparks: ['#FFFFFF', '#FFF3C4', '#FFD84D', '#FFB86B']
    },
    valentia: {
      c1: '#00F0FF', c2: '#2E7BFF', c3: '#BC6CFF', edge: '#00D2FF',
      sky: ['#02051a', '#0a1856', '#163a8c'], horizon: '#00F0FF',
      grid: '#00F0FF', grid2: '#2E7BFF', glow: '#2E7BFF',
      sun: ['#E9FDFF', '#7FF6FF', '#2E7BFF', '#5A2AD0'],
      sparks: ['#F4F7FF', '#00F0FF', '#7FB6FF', '#BC6CFF']
    },
    lazaro: {
      c1: '#00F0FF', c2: '#FF5CA8', c3: '#BC6CFF', edge: '#00F0FF',
      sky: ['#03061c', '#0f1450', '#3c1a6e'], horizon: '#00F0FF',
      grid: '#00F0FF', grid2: '#FF5CA8', glow: '#FF5CA8',
      sun: ['#FFF1B0', '#FFB86B', '#FF5CA8', '#6A33D0'],
      sparks: ['#F4F7FF', '#00F0FF', '#FF5CA8', '#BC6CFF']
    },
    ocaso: {
      c1: '#FF8736', c2: '#FF5CA8', c3: '#BC6CFF', edge: '#FF8736',
      sky: ['#04041a', '#2a0c46', '#9a2a5a'], horizon: '#FF8736',
      grid: '#FF5CA8', grid2: '#FF8736', glow: '#FF8736',
      sun: ['#FFD27A', '#FF8736', '#FF4F8E', '#7A2CC8'],
      sparks: ['#FFFFFF', '#FFB86B', '#FF5CA8', '#BC6CFF', '#00F0FF']
    },
    arcade: {
      c1: '#BC6CFF', c2: '#00F0FF', c3: '#FF5CA8', edge: '#00F0FF',
      sky: ['#04061c', '#160c48', '#521872'], horizon: '#00F0FF',
      grid: '#00F0FF', grid2: '#BC6CFF', glow: '#FF5CA8',
      sun: ['#FFE27A', '#FF8736', '#FF5CA8', '#8B3CE0'],
      sparks: ['#F4F7FF', '#00F0FF', '#FF5CA8', '#BC6CFF', '#FFB86B']
    }
  },

  slides: [
    /* 1 ─ PORTADA */
    {
      id: 'portada',
      type: 'cover',
      title: ['CENA FIN', 'DE AÑO'],
      subtitle: 'SM 2026',
      theme: 'sunset',
      transition: 'fade',
      background: { sun: { x: 960, y: 640, r: 380, opacity: 1 }, grid: { alpha: 1 }, palms: 1, city: 1 }
    },

    /* 2 ─ PREMIO TRAYECTORIA */
    {
      id: 'premio-trayectoria',
      type: 'title',
      kicker: 'Premio',
      title: 'TRAYECTORIA',
      decor: 'boombox',
      layout: 'right',
      theme: 'sunset',
      transition: 'neon',
      background: { sun: { x: 1210, y: 700, r: 300, opacity: 0.9 }, grid: { alpha: 1 }, palms: 1, city: 1 }
    },

    /* 3–5 ─ TRAYECTORIA 10 AÑOS (una persona por diapositiva) */
    {
      id: 't10-kevin-gonzalez', type: 'awards', layout: 'hero',
      title: 'TRAYECTORIA', subtitle: '10 años', years: 10,
      reveal: 'auto', theme: 'violet', transition: 'neon',
      background: { sun: { x: 960, y: 740, r: 260, opacity: 0.45 }, grid: { alpha: 0.6 }, palms: 0.8, city: 0.6 },
      awardees: [{ name: 'Kevin', surname: 'González', photo: 'assets/photos/kevin-gonzalez.png' }]
    },
    {
      id: 't10-claudia-capstick', type: 'awards', layout: 'hero',
      title: 'TRAYECTORIA', subtitle: '10 años', years: 10,
      reveal: 'auto', theme: 'violet', transition: 'slide',
      background: { sun: { x: 960, y: 740, r: 260, opacity: 0.45 }, grid: { alpha: 0.6 }, palms: 0.8, city: 0.6 },
      awardees: [{ name: 'Claudia', surname: 'Capstick', photo: 'assets/photos/claudia-capstick.png' }]
    },
    {
      id: 't10-tamara-figueroa', type: 'awards', layout: 'hero',
      title: 'TRAYECTORIA', subtitle: '10 años', years: 10,
      reveal: 'auto', theme: 'violet', transition: 'slide',
      background: { sun: { x: 960, y: 740, r: 260, opacity: 0.45 }, grid: { alpha: 0.6 }, palms: 0.8, city: 0.6 },
      awardees: [{ name: 'Tamara', surname: 'Figueroa', photo: 'assets/photos/tamara-figueroa.png' }]
    },

    /* 6–11 ─ TRAYECTORIA 20 AÑOS (una persona por diapositiva) */
    {
      id: 't20-mario-castillo', type: 'awards', layout: 'hero',
      title: 'TRAYECTORIA', subtitle: '20 años', years: 20,
      reveal: 'auto', theme: 'violet', transition: 'neon',
      background: { sun: { x: 960, y: 740, r: 240, opacity: 0.4 }, grid: { alpha: 0.55 }, palms: 0.7, city: 0.6 },
      awardees: [{ name: 'Mario', surname: 'Castillo', photo: 'assets/photos/mario-castillo.png' }]
    },
    {
      id: 't20-sergio-tanhnuz', type: 'awards', layout: 'hero',
      title: 'TRAYECTORIA', subtitle: '20 años', years: 20,
      reveal: 'auto', theme: 'violet', transition: 'slide',
      background: { sun: { x: 960, y: 740, r: 240, opacity: 0.4 }, grid: { alpha: 0.55 }, palms: 0.7, city: 0.6 },
      awardees: [{ name: 'Sergio', surname: 'Tanhnuz', photo: 'assets/photos/sergio-tanhnuz.png' }]
    },
    {
      id: 't20-ana-maria-collao', type: 'awards', layout: 'hero',
      title: 'TRAYECTORIA', subtitle: '20 años', years: 20,
      reveal: 'auto', theme: 'violet', transition: 'slide',
      background: { sun: { x: 960, y: 740, r: 240, opacity: 0.4 }, grid: { alpha: 0.55 }, palms: 0.7, city: 0.6 },
      awardees: [{ name: 'Ana María', surname: 'Collao', photo: 'assets/photos/ana-maria-collao.png' }]
    },
    {
      id: 't20-monica-arroyo', type: 'awards', layout: 'hero',
      title: 'TRAYECTORIA', subtitle: '20 años', years: 20,
      reveal: 'auto', theme: 'violet', transition: 'slide',
      background: { sun: { x: 960, y: 740, r: 240, opacity: 0.4 }, grid: { alpha: 0.55 }, palms: 0.7, city: 0.6 },
      awardees: [{ name: 'Mónica', surname: 'Arroyo', photo: 'assets/photos/monica-arroyo.png' }]
    },
    {
      id: 't20-maria-jose-martinez', type: 'awards', layout: 'hero',
      title: 'TRAYECTORIA', subtitle: '20 años', years: 20,
      reveal: 'auto', theme: 'violet', transition: 'slide',
      background: { sun: { x: 960, y: 740, r: 240, opacity: 0.4 }, grid: { alpha: 0.55 }, palms: 0.7, city: 0.6 },
      awardees: [{ name: 'María José', surname: 'Martínez', photo: 'assets/photos/maria-jose-martinez.png' }]
    },
    {
      id: 't20-francisco-tepper', type: 'awards', layout: 'hero',
      title: 'TRAYECTORIA', subtitle: '20 años', years: 20,
      reveal: 'auto', theme: 'violet', transition: 'slide',
      background: { sun: { x: 960, y: 740, r: 240, opacity: 0.4 }, grid: { alpha: 0.55 }, palms: 0.7, city: 0.6 },
      awardees: [{ name: 'Francisco', surname: 'Tepper', photo: 'assets/photos/francisco-tepper.png' }]
    },

    /* 12 ─ TRAYECTORIA 30 AÑOS (tratamiento especial) */
    {
      id: 'trayectoria-30',
      type: 'awards',
      layout: 'gold',
      title: 'TRAYECTORIA',
      subtitle: 'años',
      years: 30,
      reveal: 'auto',
      theme: 'gold',
      transition: 'chrome',
      background: { sun: { x: 960, y: 720, r: 330, opacity: 0.6 }, grid: { alpha: 0.6 }, palms: 0.7, city: 0.6 },
      awardees: [
        { name: 'Mercedes', surname: 'Pizarro', photo: 'assets/photos/mercedes-pizarro.png' }
      ]
    },

    /* 13 ─ RECONOCIMIENTO: solo el auto (sin texto) */
    {
      id: 'reconocimiento-auto',
      type: 'title',
      decor: 'car',
      layout: 'center',
      theme: 'sunset',
      transition: 'neon',
      background: { sun: { x: 960, y: 700, r: 340, opacity: 0.95 }, grid: { alpha: 1 }, palms: 1, city: 1 }
    },

    /* 14 ─ PREMIO RECONOCIMIENTO (auto + texto) */
    {
      id: 'premio-reconocimiento',
      type: 'title',
      kicker: 'Premio',
      title: 'RECONOCIMIENTO',
      decor: 'car',
      layout: 'center',
      theme: 'sunset',
      transition: 'neon',
      background: { sun: { x: 960, y: 700, r: 340, opacity: 0.95 }, grid: { alpha: 1 }, palms: 1, city: 1 }
    },

    /* 15 ─ COMPROMISO */
    {
      id: 'compromiso',
      type: 'awards',
      layout: 'hero',
      title: 'COMPROMISO',
      subtitle: 'Reconocimiento 2026',
      reveal: 'auto',
      presentCategory: true,   // primero la categoría; la persona al avanzar
      theme: 'compromiso',
      transition: 'neon',
      background: { sun: { x: 960, y: 740, r: 280, opacity: 0.5 }, grid: { alpha: 0.65 }, palms: 0.8, city: 0.6 },
      awardees: [
        { name: 'Paula', surname: 'Reinoso', photo: 'assets/photos/paula-reinoso.png' }
      ]
    },

    /* 16 ─ UNIDAD */
    {
      id: 'unidad',
      type: 'awards',
      layout: 'hero',
      title: 'UNIDAD',
      subtitle: 'Reconocimiento 2026',
      reveal: 'auto',
      presentCategory: true,   // primero la categoría; la persona al avanzar
      theme: 'unidad',
      transition: 'slide',
      background: { sun: { x: 960, y: 740, r: 280, opacity: 0.55 }, grid: { alpha: 0.65 }, palms: 0.8, city: 0.6 },
      awardees: [
        { name: 'Natalia', surname: 'Piedra', photo: 'assets/photos/natalia-piedra.png' }
      ]
    },

    /* 17 ─ VALENTÍA */
    {
      id: 'valentia',
      type: 'awards',
      layout: 'hero',
      title: 'VALENTÍA',
      subtitle: 'Reconocimiento 2026',
      reveal: 'auto',
      presentCategory: true,   // primero la categoría; la persona al avanzar
      theme: 'valentia',
      transition: 'chrome',
      background: { sun: { x: 960, y: 740, r: 280, opacity: 0.5 }, grid: { alpha: 0.7 }, palms: 0.8, city: 0.6 },
      awardees: [
        { name: 'Jennifer', surname: 'Contreras', photo: 'assets/photos/jennifer-contreras.png' }
      ]
    },

    /* 18 ─ PREMIO SM-DOS */
    {
      id: 'premio-sm-dos',
      type: 'title',
      kicker: 'Ganadores',
      title: 'SM-DOS',
      decor: 'arcade',
      link: 'https://smdos.smconecta.cl/',   // clic en la máquina → pestaña nueva
      layout: 'right',
      theme: 'arcade',
      transition: 'neon',
      background: { sun: { x: 1230, y: 700, r: 310, opacity: 0.9 }, grid: { alpha: 1 }, palms: 1, city: 1 }
    },

    /* 19 ─ PLAN LÁZARO: solo escenario (sin texto) */
    {
      id: 'plan-lazaro-intro',
      type: 'title',
      decor: null,
      layout: 'center',
      theme: 'lazaro',
      transition: 'neon',
      background: { sun: { x: 960, y: 700, r: 340, opacity: 0.95 }, grid: { alpha: 1 }, palms: 1, city: 1 }
    },

    /* 20 ─ PREMIO PLAN LÁZARO (con texto) */
    {
      id: 'premio-plan-lazaro',
      type: 'title',
      kicker: 'Premio',
      title: 'PLAN LÁZARO',
      decor: null,
      layout: 'center',
      theme: 'lazaro',
      transition: 'neon',
      background: { sun: { x: 960, y: 700, r: 340, opacity: 0.95 }, grid: { alpha: 1 }, palms: 1, city: 1 }
    },

    /* 21 ─ PLAN LÁZARO: participantes (avanzan al ritmo del suelo) */
    {
      id: 'plan-lazaro-participantes',
      type: 'names',
      title: 'PLAN LÁZARO',
      subtitle: 'Participantes',
      gap: 2,   // líneas del suelo entre un nombre y el siguiente
      theme: 'lazaro',
      transition: 'neon',
      background: { sun: { x: 960, y: 740, r: 280, opacity: 0.5 }, grid: { alpha: 1 }, palms: 0.8, city: 0.6 },
      names: [
        'Marco Cádiz', 'María José Martínez', 'Leyna Del Pozo', 'Mauricio Vergara',
        'Gabriela Pinto', 'Juan Carlos Faundez', 'Andrea Pacheco', 'Cristian Ortega',
        'Rodrigo Díaz', 'Erik Pereda', 'Claudia Capstick', 'Daniela Vargas'
      ]
    },

    /* 22 ─ PLAN LÁZARO: premiada */
    {
      id: 'plan-lazaro',
      type: 'awards',
      layout: 'hero',
      title: 'PLAN LÁZARO',
      subtitle: 'Premio 2026',
      reveal: 'auto',
      theme: 'lazaro',
      transition: 'chrome',
      background: { sun: { x: 960, y: 740, r: 280, opacity: 0.5 }, grid: { alpha: 0.7 }, palms: 0.8, city: 0.6 },
      awardees: [
        { name: 'Natalia', surname: 'Piedra', photo: 'assets/photos/natalia-piedra.png' }
      ]
    },

    /* 23 ─ PANTALLA NEUTRA (solo escenario) */
    {
      id: 'neutra-concurso',
      type: 'title',
      decor: null,
      layout: 'center',
      theme: 'sunset',
      transition: 'fade',
      background: { sun: { x: 960, y: 700, r: 340, opacity: 0.95 }, grid: { alpha: 1 }, palms: 1, city: 1 }
    },

    /* 24 ─ CONCURSO: SI SE LA SABE CANTE (micrófono 80s) */
    {
      id: 'concurso-si-se-la-sabe-cante',
      type: 'title',
      kicker: 'Concurso',
      title: ['SI SE LA SABE', 'CANTE'],
      decor: 'mic',
      layout: 'right',
      theme: 'sunset',
      transition: 'neon',
      background: { sun: { x: 1230, y: 700, r: 310, opacity: 0.9 }, grid: { alpha: 1 }, palms: 1, city: 1 }
    },

    /* 25 ─ CIERRE: la portada al ocaso (sol hundiéndose, cielo más profundo) */
    {
      id: 'cierre',
      type: 'cover',
      title: ['CENA FIN', 'DE AÑO'],
      theme: 'ocaso',
      transition: 'fade',
      background: { sun: { x: 960, y: 790, r: 400, opacity: 1 }, grid: { alpha: 0.85 }, palms: 1, city: 1 }
    }
  ]
};
