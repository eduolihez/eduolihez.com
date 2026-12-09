/**
 * snow.ts - Efecto de particulas que caen: copos de nieve (Navidad) o dibujos
 * propios (corazones, petalos, calabazas... de lib/art.ts) que giran al caer.
 * Canvas fijo, sin eventos de puntero.
 * Quien decide cuando va es decor.ts (con el calendario de lib/seasons.ts);
 * aqui solo se dibuja. initSnow() sin `force` solo monta en Navidad.
 */
import { paintArt } from '../lib/art';
import { activeSeason, type ArtSpec } from '../lib/seasons';

const CANVAS_ID = 'snow-canvas';
const FRAME_MS = 1000 / 60;

/** Navidad con nieve: 1-30 dic y 2-4 ene (31 dic-1 ene es Nochevieja y 5-6 ene Reyes, con sus propios efectos). */
export function isSnowSeason(date: Date = new Date()): boolean {
  return activeSeason(date)?.effect?.kind === 'snow';
}

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  phase: number;
  /** Indice del dibujo (solo con sprites). */
  g: number;
  /** Giro: angulo inicial y velocidad. */
  spin: number;
}

function makeFlake(width: number, height: number, anywhere: boolean, sprites = 1): Flake {
  const r = 1.2 + Math.random() * 2;
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -10,
    // Tamaños muy variados y profundidad: los grandes (cerca) caen mas rapido.
    r,
    speed: 0.3 + r * 0.35 + Math.random() * 0.4,
    drift: 0.3 + Math.random() * 0.7,
    phase: Math.random() * Math.PI * 2,
    g: Math.floor(Math.random() * sprites),
    spin: Math.random() * Math.PI * 2,
  };
}

const SPRITE = 32;
/** Los dibujos se pintan hasta ~30 px CSS (x2 de densidad): sprite mas grande para que no salgan borrosos. */
const ART_SIZE = 64;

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

function makeArtSprite(spec: ArtSpec): HTMLCanvasElement | null {
  const sprite = document.createElement('canvas');
  sprite.width = ART_SIZE;
  sprite.height = ART_SIZE;
  const sctx = sprite.getContext('2d');
  if (!sctx) return null;
  paintArt(sctx, spec.art, spec.color ?? '#1631e0', ART_SIZE);
  return sprite;
}

/**
 * Monta el efecto si toca (nieve; o los dibujos `sprites` si se pasan). Devuelve una funcion que la retira (idempotente),
 * o undefined si no se monto nada.
 */
export function initSnow(
  date: Date = new Date(),
  force = false,
  sprites?: ArtSpec[],
): (() => void) | undefined {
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
  const artSprites = sprites?.length ? sprites.map(makeArtSprite) : null;
  const sheets = artSprites ?? [
    makeSprite('#ffffff', 'rgba(255,255,255,0.85)'),
    makeSprite('#a9c8ee', 'rgba(60,110,190,0.9)'),
  ];
  if (!ctx || sheets.some((sp) => !sp)) {
    canvas.remove();
    return;
  }
  const ready = sheets as HTMLCanvasElement[];
  const [spriteDark, spriteLight] = ready;
  // Los dibujos se pintan mas grandes que los copos para que se reconozcan.
  const scale = artSprites ? 2.4 : 1;
  const spriteCount = artSprites ? artSprites.length : 1;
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
      const base = Math.min(120, Math.max(30, Math.round(newWidth / 12)));
      // Los dibujos son 2,4 veces mas grandes que un copo: con un tercio basta.
      const count = artSprites ? Math.round(base / 3) : base;
      flakes = Array.from({ length: count }, () =>
        makeFlake(newWidth, newHeight, true, spriteCount),
      );
    }
    width = newWidth;
    height = newHeight;
  };

  const draw = (time: number) => {
    // Velocidad por tiempo, no por fotograma (120/144 Hz); tope tras una pausa.
    const dt = last ? Math.min((time - last) / FRAME_MS, 3) : 1;
    last = time;
    ctx.clearRect(0, 0, width, height);
    const themed = isDark() ? spriteDark : spriteLight;
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.speed * dt;
      f.x += Math.sin(time / 1000 + f.phase) * f.drift * dt;
      if (f.y > height + 10) flakes[i] = makeFlake(width, height, false, spriteCount);
      const sprite = artSprites ? ready[f.g] : themed;
      const size = f.r * 4 * scale;
      ctx.globalAlpha = artSprites ? 0.95 : 0.45 + (f.r / 3.2) * 0.5; // copos: los grandes, mas opacos
      if (artSprites) {
        // Los dibujos giran suavemente al caer.
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.spin + (time / 1000) * f.drift);
        ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
        ctx.restore();
      } else {
        ctx.drawImage(sprite, f.x - size / 2, f.y - size / 2, size, size);
      }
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
