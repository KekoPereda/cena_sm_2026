# Cena Fin de Año SM Chile 2026 — Presentación retro 80s

Presentación interactiva en HTML5, CSS3 y JavaScript nativo (sin dependencias ni CDN), pensada para proyectarse en pantalla grande durante la ceremonia. Funciona **100 % sin conexión a Internet**.

---

## 1. Cómo ejecutarla

**Opción A, la más simple:** abrir `index.html` con doble clic en **Google Chrome** o **Microsoft Edge**.

**Opción B, servidor local** (recomendable si el navegador bloquea algo al abrir con `file://`):

```bash
cd presetacion_cena_2026
python3 -m http.server 8000
# abrir http://localhost:8000
```

### Antes del evento

1. Abrir la presentación en el computador que se conectará al proyector o a la pantalla LED.
2. Pulsar **F** para activar la pantalla completa.
3. Con el escenario en espera, pulsar **ESPACIO** para iniciar. Se enciende el horizonte y entra la portada.
4. La portada queda animada indefinidamente hasta que el operador avance.

> Se recomienda Chrome o Edge actualizados. Safari y Firefox funcionan, pero no se probaron en pantalla grande.

---

## 2. Controles

| Tecla | Acción |
|---|---|
| **Espacio** / Enter / AvPág | Revelar al siguiente premiado. Si ya están todos, avanza |
| **→** | Igual que Espacio: revela a la persona pendiente y, si no hay nadie pendiente, pasa a la siguiente diapositiva |
| **←** / RePág | Diapositiva anterior |
| **Inicio** / **Fin** | Portada / última diapositiva |
| **F** | Pantalla completa |
| **B** (o `.`) | Pantalla negra. Se sale con **B** y se vuelve exactamente al mismo estado |
| **R** | Repetir las animaciones de la diapositiva actual |
| **Mayús + R** | Volver a ocultar a los premiados de la diapositiva actual |
| **P** | Pausar o reanudar animaciones |
| **M** | Activar o desactivar el sonido |
| **H** | Fijar o ocultar los controles y la ayuda de atajos |
| **G** | Selector de diapositivas (flechas + Enter, o teclas 1–9 y 0) |
| **C** | Panel de configuración |
| **Esc** | Cerrar paneles |

- **Presentadores inalámbricos (clickers):** la mayoría envía AvPág/RePág, que revelan y avanzan igual que Espacio, y retroceden.
- Si se mantiene una tecla apretada, no se saltan diapositivas: solo cuenta la primera pulsación.
- Durante la pantalla negra se ignoran las demás teclas, para evitar cambios accidentales.
- La barra de controles inferior y el cursor se ocultan solos después de 2,5 s sin mover el mouse.
- Las diapositivas **nunca avanzan solas** salvo que se active el avance automático en la configuración.

### Revelación de premiados

Al entrar en una diapositiva de premiados se ven solo la categoría y unos círculos fantasma muy tenues. Cada pulsación de **Espacio** produce esta secuencia:

1. Se dibuja el marco de neón.
2. Aparece la fotografía.
3. Entra el nombre.
4. Un destello recorre el marco y saltan chispas a su alrededor.
5. La persona queda visible.

Si se vuelve a una diapositiva ya revelada, los premiados aparecen tal como estaban.

---

## 3. Panel de configuración (tecla C)

Las preferencias se guardan en el navegador (LocalStorage):

- Efectos de pantalla (interruptor general), sol, palmeras y skyline.
- Velocidad de la cuadrícula, intensidad de brillos, cantidad de partículas e intensidad del neón.
- Scanlines, grano analógico, viñeta y aberración cromática en los títulos.
- Velocidad de las transiciones.
- **Revelación de premiados:** "Según cada diapositiva", "Siempre de a uno" o "Siempre todos juntos".
- Avance automático (0 = desactivado).
- Recuperar el estado tras un cierre accidental.
- Sonido (desactivado por defecto) y volumen.
- **Modo de rendimiento reducido**, para equipos modestos: menos resolución en el canvas, 30 fps, menos partículas y sin desenfoques.
- Mostrar FPS.

Botones del panel:
- **Restablecer ajustes:** vuelve a los valores por defecto.
- **Reiniciar presentación:** oculta a todos los premiados y vuelve a la portada. Úsenlo **después del ensayo**.

### Recuperación ante un cierre accidental

La diapositiva actual y los premiados ya revelados se guardan automáticamente. Al reabrir, la pantalla de espera indica "continuar en la diapositiva N" y basta pulsar Espacio.

---

## 4. Modificar el contenido

**Todo el contenido está en `data/slides.js`.** No hace falta tocar la lógica.

### Cambiar un nombre o una foto

```js
{ name: 'Kevin', surname: 'González', photo: 'assets/photos/kevin-gonzalez.png' }
```

`focus` ajusta el encuadre de la foto dentro del círculo (CSS `object-position`: horizontal y vertical). Por ejemplo, `'50% 25%'` sube el encuadre.

### Agregar, quitar o reordenar diapositivas

Cada diapositiva es un objeto dentro de `slides: [ ... ]`. Basta con copiar, borrar o mover bloques. Tipos disponibles:

| `type` | Uso | Propiedades clave |
|---|---|---|
| `cover` | Portada | `title` (array de líneas), `subtitle` |
| `title` | Portada de categoría | `kicker`, `title`, `decor` (`boombox` / `car` / `arcade` / `null`), `layout` (`right` / `center`) |
| `awards` | Premiados | `layout` (`row`, `grid`, `hero`, `gold`), `title`, `subtitle`, `years`, `reveal`, `awardees` |

Propiedades comunes:
- `id` debe ser único, porque se usa para guardar el estado.
- `theme` toma un tema de `themes` (`sunset`, `violet`, `gold`, `compromiso`, `unidad`, `valentia`, `arcade`) o uno nuevo que ustedes definan.
- `transition` acepta `neon`, `chrome`, `slide` o `fade`.
- `reveal` acepta `individual` (una persona por pulsación), `all` (todas juntas) o `auto` (se revelan solas al entrar).
- `background` ajusta el escenario de esa diapositiva: `sun: { x, y, r, opacity }` (el horizonte está en y = 700), `grid: { alpha }`, `palms` y `city` (0–1).

Layouts de premiados:
- `row` admite hasta 4 personas en fila.
- `grid` admite hasta 6, en 3 × 2.
- `hero` es para una persona.
- `gold` es para una persona con tratamiento especial dorado y número cromado.

### Crear un tema de color

Copien un tema existente dentro de `themes` y cambien sus colores:
- `c1`, `c2`, `c3`: acentos de neón.
- `sky`: tres tonos del cielo.
- `horizon`, `grid`, `grid2`, `glow`: luz del horizonte y de la cuadrícula.
- `sun`: los cuatro tonos del sol.
- `sparks`: colores de los destellos.

### Sonidos

Los sonidos se sintetizan con Web Audio API y están **desactivados por defecto**; se activan con **M**. Nunca se reproduce música. Para usar archivos propios, cópienlos en `assets/audio/` y decláralos en `data/slides.js`:

```js
audioFiles: { reveal: 'assets/audio/revelacion.mp3', whoosh: 'assets/audio/transicion.mp3' }
```

Claves posibles: `neon`, `whoosh`, `sparkle`, `arcade` y `reveal`.

---

## 5. Parámetros de ensayo (URL)

| Parámetro | Efecto |
|---|---|
| `?reset=1` | Borra el estado guardado (premiados revelados y diapositiva) |
| `?autostart=1` | Arranca sin la pantalla de espera |
| `?slide=5` | Arranca directamente en la diapositiva 5 |
| `?slide=4&reveal=1` | Va a la diapositiva 4 y revela a todos |

Ejemplo: `index.html?slide=3&reveal=1`

---

## 6. Estructura del proyecto

```
index.html            estructura de capas (canvas, diapositivas, controles)
css/styles.css        composición, marcos, decorados e interfaz del operador
css/animations.css    entradas, revelación, movimientos en reposo, pausa
css/typography.css    fuentes locales, título cromado, manuscrita de neón
js/main.js            arranque, precarga, bucle único, teclado, paneles
js/background.js      escenario Canvas: cielo, sol, skyline, cuadrícula, palmeras
js/particles.js       partículas y destellos de cuatro puntas
js/transitions.js     transiciones neón / cromo / desplazamiento / fundido
js/presentation.js    construcción de diapositivas, revelación, estado
js/audio.js           efectos de sonido (Web Audio API)
js/settings.js        preferencias y panel de configuración
data/slides.js        CONTENIDO EDITABLE
assets/photos/        retratos en uso (copias de assets/images con nombres simples;
                      las extraídas del PDF quedan en photos/pdf-original/)
assets/logos/         logotipo SM (extraído del PDF, sin modificar)
assets/images/        boombox, auto y máquina arcade (del PDF)
assets/fonts/         fuentes locales (SIL Open Font License)
assets/audio/         archivos de sonido opcionales
```

### Notas técnicas

- **Lienzo base:** 1920 × 1080, escalado proporcionalmente con bandas negras si la proporción no es 16:9. No hay barras de desplazamiento.
- **Bucle de animación:** un único `requestAnimationFrame` mueve el fondo, las partículas y los decorados. El fondo nunca se reinicia al cambiar de diapositiva: solo interpola colores y posiciones.
- **Sin acumulación:** las partículas usan sprites pre-renderizados y un *pool* fijo, sin crear nodos HTML. Los temporizadores de cada diapositiva se limpian al cambiar, así que la presentación puede quedar abierta varias horas.
- **Precarga:** imágenes y fuentes se cargan antes de iniciar. Hay un tope de 12 s para no bloquear nunca el evento.

---

## 7. Solución de problemas

| Problema | Solución |
|---|---|
| Animaciones lentas o entrecortadas | Panel **C** → Modo de rendimiento "Reducido", o bajar la cantidad de partículas |
| Se ve borroso en el proyector | Usar la resolución nativa del proyector en el sistema operativo y abrir en pantalla completa (F) |
| Aparece en una diapositiva intermedia al abrir | Es la recuperación automática. Para empezar de cero: panel C → "Reiniciar presentación", o abrir con `?reset=1` |
| Las fuentes no cargan con doble clic | Usar la opción B (servidor local) |
| No se escucha nada | El sonido viene apagado: pulsar **M** |

---

## 8. Créditos y observaciones

- **Fotografías, logotipo e ilustraciones** (boombox, auto, arcade): extraídos sin modificaciones del PDF original *CENA_FIN_DE_AÑO_SM_CHILE.pdf*. Se recortan solo en círculo mediante CSS, y los efectos de luz se aplican al marco, nunca al rostro.
- **Fuentes** (SIL Open Font License 1.1): Orbitron, Mr Dafoe, Righteous, Monoton y Audiowide (Google Fonts).
- **Escenario, partículas, palmeras, sol, skyline y efectos:** generados por código, sin imágenes externas.

### Pendientes a revisar antes del evento

- La ilustración de la boombox del PDF muestra la marca "SHARP". Si prefieren evitar marcas visibles, reemplacen `assets/images/boombox.png`.
- El PDF decía "COMPRISO" y "RECONOCIMIENTO 26". Siguiendo el brief, se usó **COMPROMISO** y **Reconocimiento 2026**.
# cena_sm_2026
