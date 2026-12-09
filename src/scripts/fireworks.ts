/**
 * fireworks.ts - Cohetes que suben y estallan (Sant Joan, Nochevieja, 4 de julio, Bonfire Night).
 * Canvas fijo, sin eventos de puntero, dibujado a mano (sin librerias ni recursos
 * de terceros). Mismo contrato que initSnow(): devuelve como retirarlo, y no se
 * monta con "menos movimiento". Quien decide cuando va es decor.ts.
 */

const CANVAS_ID = 'fireworks-canvas';
const FRAME_MS = 1000 / 60;
const MAX_ROCKETS = 4;
const MAX_SPARKS = 500;

interface Rocket {
  x: number;
  y: number;
  vy: number;
  targetY: number;
  color: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
}

export function initFireworks(palette: string[]): (() => void) | undefined {
  if (!palette.length) return;
  if (document.getElementById(CANVAS_ID)) return; // ya montado

  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (motion?.matches) return;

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

  const controller = new AbortController();
  const { signal } = controller;

  let width = 0;
  let height = 0;
  let rockets: Rocket[] = [];
  let sparks: Spark[] = [];
  let frame = 0;
  let last = 0;
  let nextLaunch = 0; // ms de animacion en que sale el siguiente
  let clock = 0; // ms de animacion acumulados (no avanza con la pestana oculta)
  let stopped = false;

  const pick = () => palette[Math.floor(Math.random() * palette.length)];

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const launch = () => {
    if (rockets.length >= MAX_ROCKETS) return;
    rockets.push({
      x: width * (0.12 + Math.random() * 0.76),
      y: height + 6,
      vy: -(height / 90) * (0.9 + Math.random() * 0.3), // sube en ~1,5 s
      targetY: height * (0.18 + Math.random() * 0.34),
      color: pick(),
    });
  };

  const burst = (x: number, y: number, color: string) => {
    const count = 36 + Math.floor(Math.random() * 25);
    const speed = Math.max(1.6, Math.min(width, height) / 260);
    for (let i = 0; i < count && sparks.length < MAX_SPARKS; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.2;
      const v = speed * (0.45 + Math.random() * 0.75);
      const max = 55 + Math.floor(Math.random() * 35);
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: max,
        max,
        // Algunas chispas con otro color de la paleta: estallidos menos planos.
        color: Math.random() < 0.25 ? pick() : color,
      });
    }
  };

  const draw = (time: number) => {
    const dt = last ? Math.min((time - last) / FRAME_MS, 3) : 1;
    last = time;
    clock += dt * FRAME_MS;
    ctx.clearRect(0, 0, width, height);

    if (clock >= nextLaunch) {
      launch();
      nextLaunch = clock + 650 + Math.random() * 900;
    }

    // Cohetes: suben dejando una estela corta y estallan al llegar a su altura.
    const alive: Rocket[] = [];
    for (const r of rockets) {
      r.y += r.vy * dt;
      if (r.y <= r.targetY) {
        burst(r.x, r.y, r.color);
        continue;
      }
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x, r.y + 14);
      ctx.stroke();
      alive.push(r);
    }
    rockets = alive;

    // Chispas: gravedad suave, rozamiento y se apagan.
    const live: Spark[] = [];
    for (const s of sparks) {
      s.vx *= 0.985;
      s.vy = s.vy * 0.985 + 0.04 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) continue;
      ctx.globalAlpha = Math.min(1, s.life / s.max + 0.1);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 1.1 + 1.6 * (s.life / s.max), 0, Math.PI * 2);
      ctx.fill();
      live.push(s);
    }
    sparks = live;
    ctx.globalAlpha = 1;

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
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()), {
    signal,
  });
  motion?.addEventListener?.('change', (e) => e.matches && cleanup(), { signal });
  start();
  return cleanup;
}
