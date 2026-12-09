/**
 * snow.ts - Copos de nieve en Navidad.
 * Solo se activa entre el 20 de diciembre y el 6 de enero (Reyes), segun la
 * fecha local del visitante, y se apaga solo fuera de ese rango: no hay que
 * tocar nada al empezar ni al acabar. Canvas fijo, sin eventos de puntero.
 */

const CANVAS_ID = 'snow-canvas';

/** Del 20 de diciembre al 6 de enero, ambos incluidos (mes 0-indexado). */
export function isSnowSeason(date: Date = new Date()): boolean {
  const month = date.getMonth();
  const day = date.getDate();
  return (month === 11 && day >= 20) || (month === 0 && day <= 6);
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
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -10,
    r: 1 + Math.random() * 2.5,
    speed: 0.5 + Math.random() * 1.2,
    drift: 0.3 + Math.random() * 0.7,
    phase: Math.random() * Math.PI * 2,
  };
}

export function initSnow(date: Date = new Date()): void {
  if (!isSnowSeason(date)) return;
  if (document.getElementById(CANVAS_ID)) return; // ya montado (navegacion)

  // Con "menos movimiento" pedido, ni se monta: la nieve es solo decoracion.
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.id = CANVAS_ID;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40;';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  let width = 0;
  let height = 0;
  let flakes: Flake[] = [];
  let frame = 0;

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Densidad segun el ancho, con tope para no gastar bateria en movil.
    const count = Math.min(120, Math.max(30, Math.round(width / 12)));
    flakes = Array.from({ length: count }, () => makeFlake(width, height, true));
  };

  const draw = (time: number) => {
    ctx.clearRect(0, 0, width, height);
    // Blanco con un halo gris azulado para que se vea tambien en fondo claro.
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.shadowColor = 'rgba(100,130,170,0.55)';
    ctx.shadowBlur = 3;
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.speed;
      f.x += Math.sin(time / 1000 + f.phase) * f.drift;
      if (f.y > height + 10) flakes[i] = makeFlake(width, height, false);
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    frame = requestAnimationFrame(draw);
  };

  const start = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  resize();
  window.addEventListener('resize', resize);
  // Pausa con la pestana oculta.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });
  start();
}

// Carga normal y navegacion con View Transitions.
document.addEventListener('DOMContentLoaded', () => initSnow());
document.addEventListener('astro:page-load', () => initSnow());
