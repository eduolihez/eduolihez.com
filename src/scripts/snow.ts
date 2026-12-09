/**
 * snow.ts - Copos de nieve en Navidad.
 * Solo se activa entre el 1 de diciembre y el 6 de enero (Reyes), segun la
 * fecha local del visitante, y se apaga solo fuera de ese rango: no hay que
 * tocar nada al empezar ni al acabar. Canvas fijo, sin eventos de puntero.
 * Con ?nieve en la URL se fuerza fuera de temporada (para previsualizar).
 */

const CANVAS_ID = 'snow-canvas';
const FRAME_MS = 1000 / 60;

/** Del 1 de diciembre al 6 de enero, ambos incluidos (mes 0-indexado). */
export function isSnowSeason(date: Date = new Date()): boolean {
  const month = date.getMonth();
  const day = date.getDate();
  return month === 11 || (month === 0 && day <= 6);
}

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  phase: number;
}

function makeFlake(width: number, height: number, anywhere: boolean): Flake {
  const r = 1.2 + Math.random() * 2;
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -10,
    // Tamaños muy variados y profundidad: los grandes (cerca) caen mas rapido.
    r,
    speed: 0.3 + r * 0.35 + Math.random() * 0.4,
    drift: 0.3 + Math.random() * 0.7,
    phase: Math.random() * Math.PI * 2,
  };
}

const SPRITE = 32;

function makeSprite(fill: string, halo: string): HTMLCanvasElement | null {
  const sprite = document.createElement('canvas');
  sprite.width = SPRITE;
  sprite.height = SPRITE;
  const sctx = sprite.getContext('2d');
  if (!sctx) return null;
  sctx.fillStyle = fill;
  sctx.shadowColor = halo;
  sctx.shadowBlur = 4;
  sctx.beginPath();
  sctx.arc(SPRITE / 2, SPRITE / 2, 8, 0, Math.PI * 2);
  sctx.fill();
  return sprite;
}

/**
 * Monta la nieve si toca. Devuelve una funcion que la retira (idempotente),
 * o undefined si no se monto nada.
 */
export function initSnow(date: Date = new Date(), force = false): (() => void) | undefined {
  if (!force && !isSnowSeason(date)) return;
  if (document.getElementById(CANVAS_ID)) return; // ya montado

  // Con "menos movimiento" pedido, ni se monta: la nieve es solo decoracion.
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (motion?.matches) return;

  const canvas = document.createElement('canvas');
  canvas.id = CANVAS_ID;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40;';
  document.body.appendChild(canvas);

  // El copo (con su halo) se pinta una sola vez en un sprite por tema: el halo
  // con shadowBlur en cada copo y fotograma era caro en moviles. Blanco sobre
  // fondo oscuro; azul claro sobre fondo claro, donde el blanco no se veria.
  const ctx = canvas.getContext('2d');
  const sprites = [
    makeSprite('#ffffff', 'rgba(255,255,255,0.85)'),
    makeSprite('#a9c8ee', 'rgba(60,110,190,0.9)'),
  ];
  if (!ctx || !sprites[0] || !sprites[1]) {
    canvas.remove();
    return;
  }
  const [spriteDark, spriteLight] = sprites as [HTMLCanvasElement, HTMLCanvasElement];
  const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)');
  const isDark = () => {
    const theme = document.documentElement.getAttribute('data-theme');
    return theme ? theme === 'dark' : !!systemDark?.matches;
  };

  const controller = new AbortController();
  const { signal } = controller;

  let width = 0;
  let height = 0;
  let flakes: Flake[] = [];
  let frame = 0;
  let last = 0;
  let stopped = false;

  const resize = () => {
    // Tope de 2: en pantallas de densidad 3 el canvas seria enorme.
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const newWidth = window.innerWidth;
    const newHeight = window.innerHeight;
    canvas.width = newWidth * dpr;
    canvas.height = newHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Los copos se regeneran solo si cambia el ancho: en movil, la barra de
    // direcciones cambia el alto al hacer scroll y la nieve saltaba.
    if (newWidth !== width) {
      const count = Math.min(120, Math.max(30, Math.round(newWidth / 12)));
      flakes = Array.from({ length: count }, () => makeFlake(newWidth, newHeight, true));
    }
    width = newWidth;
    height = newHeight;
  };

  const draw = (time: number) => {
    // Velocidad por tiempo, no por fotograma (120/144 Hz); tope tras una pausa.
    const dt = last ? Math.min((time - last) / FRAME_MS, 3) : 1;
    last = time;
    ctx.clearRect(0, 0, width, height);
    const sprite = isDark() ? spriteDark : spriteLight;
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.speed * dt;
      f.x += Math.sin(time / 1000 + f.phase) * f.drift * dt;
      if (f.y > height + 10) flakes[i] = makeFlake(width, height, false);
      const size = f.r * 4;
      ctx.globalAlpha = 0.45 + (f.r / 3.2) * 0.5; // los grandes, mas opacos
      ctx.drawImage(sprite, f.x - size / 2, f.y - size / 2, size, size);
    }
    frame = requestAnimationFrame(draw);
  };

  const start = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  };

  const cleanup = () => {
    if (stopped) return;
    stopped = true;
    stop();
    controller.abort();
    canvas.remove();
  };

  resize();
  window.addEventListener('resize', resize, { signal });
  // Pausa con la pestana oculta.
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()), {
    signal,
  });
  // Si piden "menos movimiento" con la pagina abierta, se retira.
  motion?.addEventListener?.('change', (e) => e.matches && cleanup(), { signal });
  start();
  return cleanup;
}

/**
 * Marca <html> con la clase "xmas" en temporada (o con force): la usa el CSS
 * para el arbolito de la cabecera. Es solo decoracion estatica, asi que va
 * aunque el visitante pida "menos movimiento". Devuelve si esta activa.
 */
export function applyXmas(date: Date = new Date(), force = false): boolean {
  const on = force || isSnowSeason(date);
  document.documentElement.classList.toggle('xmas', on);
  return on;
}

let active: (() => void) | undefined;

const mount = () => {
  const preview = new URLSearchParams(window.location.search).has('nieve');
  applyXmas(new Date(), preview);
  active = initSnow(new Date(), preview) ?? active;
};

// Carga normal y navegacion con View Transitions (limpia antes del cambio).
document.addEventListener('DOMContentLoaded', mount);
document.addEventListener('astro:page-load', mount);
document.addEventListener('astro:before-swap', () => {
  active?.();
  active = undefined;
});
