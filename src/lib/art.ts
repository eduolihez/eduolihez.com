/**
 * art.ts - Ilustraciones propias de las decoraciones (sin emojis ni recursos de terceros).
 * ---------------------------------------------------------------------------
 * Cada dibujo se define una sola vez, con formas vectoriales sobre una
 * cuadricula de 24 x 24; paintArt() lo pinta en un canvas (particulas).
 * Todo el contenido sale de este fichero: nunca de la URL ni de datos externos.
 */

export type Prim =
  | { t: 'path'; d: string; fill?: string; stroke?: string; sw?: number; op?: number; rot?: number }
  | { t: 'circle'; cx: number; cy: number; r: number; fill?: string; stroke?: string; sw?: number; op?: number }
  | { t: 'rect'; x: number; y: number; w: number; h: number; rx?: number; fill?: string; op?: number; rot?: number };

type Extra = { stroke?: string; sw?: number; op?: number; rot?: number };
const P = (d: string, fill?: string, e: Extra = {}): Prim => ({ t: 'path', d, fill, ...e });
const C = (cx: number, cy: number, r: number, fill?: string, e: Omit<Extra, 'rot'> = {}): Prim => ({
  t: 'circle',
  cx,
  cy,
  r,
  fill,
  ...e,
});
const R = (x: number, y: number, w: number, h: number, fill: string, e: { rx?: number; op?: number; rot?: number } = {}): Prim => ({
  t: 'rect',
  x,
  y,
  w,
  h,
  fill,
  ...e,
});
const S = (d: string, stroke: string, sw = 2, e: Omit<Extra, 'stroke' | 'sw'> = {}): Prim => ({
  t: 'path',
  d,
  stroke,
  sw,
  ...e,
});

/** Un tipo de dibujo: recibe el color principal y devuelve sus formas. */
type Drawing = (c: string) => Prim[];

const LEAF_TOP =
  'M12 12 C7 8.5 8 3 10.5 3.5 C11.3 3.7 11.8 4.3 12 5 C12.2 4.3 12.7 3.7 13.5 3.5 C16 3 17 8.5 12 12Z';

export const ART = {
  heart: (c) => [
    P('M12 21 C5 15.5 2.5 12 2.5 8.5 C2.5 5.5 4.8 3.5 7.5 3.5 C9.4 3.5 11 4.5 12 6.2 C13 4.5 14.6 3.5 16.5 3.5 C19.2 3.5 21.5 5.5 21.5 8.5 C21.5 12 19 15.5 12 21Z', c),
  ],
  star: (c) => [P('M12 2.5 14.6 9 21.5 9.4 16.2 13.8 18 20.5 12 16.8 6 20.5 7.8 13.8 2.5 9.4 9.4 9Z', c)],
  leaf: (c) => [P('M12 2 C18 6 20 13 12 22 C4 13 6 6 12 2Z', c), S('M12 6V20', '#000', 1, { op: 0.25 })],
  maple: (c) => [
    P('M12 2 L14 7 L18 5.5 L16.5 10.5 L21 10.5 L17 14 L18 16 L13 15.5 L13 21.5 H11 V15.5 L6 16 L7 14 L3 10.5 L7.5 10.5 L6 5.5 L10 7Z', c),
  ],
  petal: (c) => [P('M12 3 C20 3 22 14 12 21 C2 14 4 3 12 3Z', c), S('M12 7 C12 11 12 15 12 18', '#fff', 1, { op: 0.35 })],
  bat: (c) => [
    P('M12 8 C11 8 10.5 9 10.5 10 L8 8.5 C6 7 3 7 1.5 9 C3.5 9 4.5 10 5 12 C6 11 7.5 11.2 8.5 12.5 C9.5 11.7 11 12 12 14 C13 12 14.5 11.7 15.5 12.5 C16.5 11.2 18 11 19 12 C19.5 10 20.5 9 22.5 9 C21 7 18 7 16 8.5 L13.5 10 C13.5 9 13 8 12 8Z', c),
    P('M10.6 8.6 L10.2 6.2 L11.9 7.8Z M13.4 8.6 L13.8 6.2 L12.1 7.8Z', c),
  ],
  pumpkin: (c) => [
    C(8.5, 14, 6, c),
    C(15.5, 14, 6, c),
    C(12, 14, 6.4, c),
    R(11, 4, 2, 4.2, '#3d7a2a', { rx: 0.6 }),
    P('M8 12.5 L10.2 15.5 H5.8Z M16 12.5 L18.2 15.5 H13.8Z M8.5 18.2 C10.5 19.6 13.5 19.6 15.5 18.2 C13.5 17.4 10.5 17.4 8.5 18.2Z', '#3b1d00'),
  ],
  confetti: (c) => [R(8, 4, 8, 16, c, { rx: 1.2 })],
  ribbon: (c) => [S('M4 3 C11 5.5 4 9.5 10 12 C16 14.5 10 18.5 17 21', c, 3)],
  shamrock: (c) => [
    P(LEAF_TOP, c),
    P(LEAF_TOP, c, { rot: 120 }),
    P(LEAF_TOP, c, { rot: 240 }),
    S('M12 12 C12 16.5 13.5 19.5 16 21.5', '#1e6b34', 1.8),
  ],
  egg: (c) => [
    P('M12 2.5 C17 2.5 19.5 10 19.5 14 C19.5 18.5 16.5 21.5 12 21.5 C7.5 21.5 4.5 18.5 4.5 14 C4.5 10 7 2.5 12 2.5Z', c),
    S('M5 13.5 L8 11 L11 13.5 L14 11 L17 13.5 L19.5 11.5', '#fff', 1.6, { op: 0.9 }),
  ],
  bit0: (c) => [S('M12 3 C17 3 17.5 8 17.5 12 C17.5 16 17 21 12 21 C7 21 6.5 16 6.5 12 C6.5 8 7 3 12 3Z', c, 3)],
  bit1: (c) => [S('M8.5 7 L13 3.5 V21', c, 3)],
  asterisk: (c) => [S('M12 3V21 M4.2 7.5 19.8 16.5 M4.2 16.5 19.8 7.5', c, 3)],
  pi: (c) => [S('M4 7 H20 M9 7 V19 M15 7 C15 14 14.5 17 17 19', c, 2.6)],
  padlock: (c) => [
    S('M8 10.5 V7.5 C8 4.5 16 4.5 16 7.5 V10.5', c, 2.4),
    R(5, 10.5, 14, 11, c, { rx: 2 }),
    C(12, 15, 1.6, '#fff'),
    R(11.2, 15.5, 1.6, 3.5, '#fff'),
  ],
  shield: (c) => [
    P('M12 2.5 L20 5.5 V12 C20 17 16.5 20.5 12 22 C7.5 20.5 4 17 4 12 V5.5Z', c),
    S('M8.2 12.2 L11 15 L16 9.5', '#fff', 2.2),
  ],
  disk: (c) => [
    R(3, 3, 18, 18, c, { rx: 2.2 }),
    R(7, 3, 10, 6.5, '#fff', { rx: 0.8, op: 0.92 }),
    R(6.5, 13.5, 11, 7.5, '#fff', { rx: 1, op: 0.92 }),
  ],
  wifi: (c) => [
    S('M3 9 C8 4.5 16 4.5 21 9 M6 12.5 C9.5 9.5 14.5 9.5 18 12.5 M9 16 C11 14.3 13 14.3 15 16', c, 2.2),
    C(12, 19.3, 1.6, c),
  ],
  flower: (c) => [
    C(12, 6.5, 3.6, c),
    C(17.2, 10.3, 3.6, c),
    C(15.2, 16.4, 3.6, c),
    C(8.8, 16.4, 3.6, c),
    C(6.8, 10.3, 3.6, c),
    C(12, 12, 2.8, '#ffd84a'),
  ],
  tie: (c) => [P('M9.5 2.5 H14.5 L13.5 6.5 H10.5Z', c), P('M10.5 6.5 H13.5 L16 19 L12 22.5 L8 19Z', c), S('M12 8 V18', '#fff', 1, { op: 0.3 })],
  globe: (c) => [
    C(12, 12, 9, undefined, { stroke: c, sw: 1.8 }),
    S('M12 3 C8 7 8 17 12 21 C16 17 16 7 12 3Z', c, 1.6),
    S('M3 12H21 M4.5 7.5H19.5 M4.5 16.5H19.5', c, 1.6),
  ],
  earth: () => [
    C(12, 12, 9.5, '#2a7bd8'),
    P('M7 6 C9 5 11 6 11 8 C11 10 9 10.5 8.5 12 C7.5 11 5.5 9 7 6Z M14 11 C16 10 18.5 11.5 18 14 C17.5 16.5 15.5 18.5 14 17 C13 15 12.5 12.5 14 11Z', '#3da35d'),
  ],
  prompt: (c) => [S('M5 7 L11 12 L5 17 M13 17 H20', c, 2.4)],
} satisfies Record<string, Drawing>;

export type ArtId = keyof typeof ART;

// ---------------------------------------------------------------------------
// Canvas (sprites de las particulas)
// ---------------------------------------------------------------------------

export function rectPath(x: number, y: number, w: number, h: number, rx = 0): string {
  const r = Math.min(rx, w / 2, h / 2);
  if (!r) return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
  return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
}

/**
 * Pinta el dibujo en un canvas de `size` px. Con `outline` le pone un contorno
 * fino y oscuro a lo que tiene relleno, para que se vea tambien sobre fondo
 * claro. Sin Path2D (navegador muy viejo) no pinta nada, sin fallar.
 */
export function paintArt(
  ctx: CanvasRenderingContext2D,
  id: ArtId,
  color: string,
  size: number,
  outline = true,
): void {
  if (typeof Path2D === 'undefined') return;
  const draw: Drawing = ART[id];
  ctx.save();
  ctx.scale(size / 24, size / 24);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const p of draw(color)) {
    ctx.save();
    ctx.globalAlpha = (p.op ?? 1) * ctx.globalAlpha;
    if ('rot' in p && p.rot) {
      ctx.translate(12, 12);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.translate(-12, -12);
    }
    const path = new Path2D(
      p.t === 'path'
        ? p.d
        : p.t === 'rect'
          ? rectPath(p.x, p.y, p.w, p.h, p.rx)
          : `M${p.cx + p.r} ${p.cy}A${p.r} ${p.r} 0 1 0 ${p.cx - p.r} ${p.cy}A${p.r} ${p.r} 0 1 0 ${p.cx + p.r} ${p.cy}Z`,
    );
    if (p.fill) {
      ctx.fillStyle = p.fill;
      ctx.fill(path);
      if (outline) {
        ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 0.9;
        ctx.stroke(path);
      }
    }
    if ('stroke' in p && p.stroke) {
      ctx.strokeStyle = p.stroke;
      ctx.lineWidth = p.sw ?? 2;
      ctx.stroke(path);
    }
    ctx.restore();
  }
  ctx.restore();
}
