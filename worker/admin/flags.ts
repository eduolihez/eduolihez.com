/**
 * flags.ts - Banderas del panel como SVG en linea (no emoji): la CSP solo deja img-src data:,
 * asi que se dibujan aqui, sin ficheros ni dependencias. Formato 3:2 (viewBox 30x20).
 * Cloudflare da el codigo ISO de 2 letras; lo desconocido (XX, T1 de Tor...) sale como casilla gris.
 */
import { esc } from './components';

const W = 30;
const H = 20;
const r = (x: number, y: number, w: number, h: number, f: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
/** Tres franjas horizontales. */
const h3 = (a: string, b: string, c: string) => r(0, 0, W, 7, a) + r(0, 7, W, 6, b) + r(0, 13, W, 7, c);
/** Tres franjas verticales. */
const v3 = (a: string, b: string, c: string) => r(0, 0, 10, H, a) + r(10, 0, 10, H, b) + r(20, 0, 10, H, c);
const h2 = (a: string, b: string) => r(0, 0, W, 10, a) + r(0, 10, W, 10, b);
const dot = (cx: number, cy: number, rad: number, f: string) => `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${f}"/>`;
/** Cruz nordica: fondo, cruz exterior y (opcional) cruz interior. */
const nordic = (bg: string, cross: string, inner?: string) =>
  r(0, 0, W, H, bg) + r(8, 0, 5, H, cross) + r(0, 7.5, W, 5, cross) + (inner ? r(9.5, 0, 2, H, inner) + r(0, 9, W, 2, inner) : '');

const UNION_JACK =
  r(0, 0, W, H, '#012169') +
  '<path d="M0 0 30 20M30 0 0 20" stroke="#fff" stroke-width="4"/><path d="M0 0 30 20M30 0 0 20" stroke="#c8102e" stroke-width="1.6"/>' +
  r(12, 0, 6, H, '#fff') + r(0, 7, W, 6, '#fff') + r(13, 0, 4, H, '#c8102e') + r(0, 8, W, 4, '#c8102e');

const US =
  r(0, 0, W, H, '#fff') +
  Array.from({ length: 7 }, (_, i) => r(0, (i * 2 * H) / 13, W, H / 13, '#b22234')).join('') +
  r(0, 0, 13, (7 * H) / 13, '#3c3b6e');

const BODY: Record<string, string> = {
  ES: r(0, 0, W, H, '#aa151b') + r(0, 5, W, 10, '#f1bf00'),
  US,
  GB: UNION_JACK,
  FR: v3('#0055a4', '#fff', '#ef4135'),
  DE: h3('#000', '#dd0000', '#ffce00'),
  IT: v3('#009246', '#fff', '#ce2b37'),
  PT: r(0, 0, 12, H, '#006600') + r(12, 0, 18, H, '#ff0000') + dot(12, 10, 4, '#ffe000'),
  NL: h3('#ae1c28', '#fff', '#21468b'),
  BE: v3('#000', '#fae042', '#ed2939'),
  IE: v3('#169b62', '#fff', '#ff883e'),
  LU: h3('#ed2939', '#fff', '#00a1de'),
  AT: h3('#ed2939', '#fff', '#ed2939'),
  CH: r(0, 0, W, H, '#da291c') + r(12.5, 4, 5, 12, '#fff') + r(9, 7.5, 12, 5, '#fff'),
  SE: nordic('#006aa7', '#fecc00'),
  NO: nordic('#ba0c2f', '#fff', '#00205b'),
  DK: nordic('#c8102e', '#fff'),
  FI: nordic('#fff', '#003580'),
  IS: nordic('#02529c', '#fff', '#dc1e35'),
  PL: h2('#fff', '#dc143c'),
  UA: h2('#0057b7', '#ffd700'),
  RU: h3('#fff', '#0039a6', '#d52b1e'),
  RO: v3('#002b7f', '#fcd116', '#ce1126'),
  BG: h3('#fff', '#00966e', '#d62612'),
  HU: h3('#cd2a3e', '#fff', '#436f4d'),
  CZ: h2('#fff', '#d7141a') + '<path d="M0 0 14 10 0 20Z" fill="#11457e"/>',
  GR:
    r(0, 0, W, H, '#fff') +
    [0, 4.4, 8.8, 13.2, 17.6].map((y) => r(0, y, W, 2.2, '#0d5eaf')).join('') +
    r(0, 0, 11, 11, '#0d5eaf') + r(4.5, 0, 2, 11, '#fff') + r(0, 4.5, 11, 2, '#fff'),
  TR: r(0, 0, W, H, '#e30a17') + dot(11, 10, 5, '#fff') + dot(12.4, 10, 4, '#e30a17') + dot(17, 10, 1.6, '#fff'),
  CA: r(0, 0, W, H, '#fff') + r(0, 0, 7.5, H, '#d52b1e') + r(22.5, 0, 7.5, H, '#d52b1e') + '<path d="M15 4l1.8 3.6 3-1-1.2 5 2.4-.4-4 3.8.2 2.2h-4.4l.2-2.2-4-3.8 2.4.4-1.2-5 3 1z" fill="#d52b1e"/>',
  MX: v3('#006847', '#fff', '#ce1126') + dot(15, 10, 2.2, '#8c5a2b'),
  BR: r(0, 0, W, H, '#009c3b') + '<path d="M15 2 28 10 15 18 2 10Z" fill="#ffdf00"/>' + dot(15, 10, 4.2, '#002776'),
  AR: h3('#74acdf', '#fff', '#74acdf') + dot(15, 10, 1.8, '#f6b40e'),
  CL: r(0, 0, W, 10, '#fff') + r(0, 10, W, 10, '#d52b1e') + r(0, 0, 10, 10, '#0039a6'),
  CO: r(0, 0, W, 10, '#fcd116') + r(0, 10, W, 5, '#003893') + r(0, 15, W, 5, '#ce1126'),
  PE: v3('#d91023', '#fff', '#d91023'),
  VE: h3('#fcd116', '#00247d', '#cf142b'),
  JP: r(0, 0, W, H, '#fff') + dot(15, 10, 6, '#bc002d'),
  CN: r(0, 0, W, H, '#de2910') + dot(6, 6, 3, '#ffde00'),
  KR: r(0, 0, W, H, '#fff') + dot(15, 10, 5, '#cd2e3a') + '<path d="M10 10a5 5 0 0 0 10 0 2.5 2.5 0 0 0-5 0 2.5 2.5 0 0 1-5 0z" fill="#0047a0"/>',
  IN: h3('#ff9933', '#fff', '#138808') + dot(15, 10, 2.4, '#000080'),
  ID: h2('#ce1126', '#fff'),
  SG: h2('#ef3340', '#fff') + dot(6, 5, 3, '#fff') + dot(7.2, 5, 2.6, '#ef3340'),
  AU: r(0, 0, W, H, '#00247d') + r(0, 0, 15, 10, '#012169') + '<path d="M0 0 15 10M15 0 0 10" stroke="#fff" stroke-width="2"/>' + r(6.5, 0, 2, 10, '#fff') + r(0, 4, 15, 2, '#fff') + r(7, 0, 1, 10, '#c8102e') + r(0, 4.5, 15, 1, '#c8102e'),
  ZA: r(0, 0, W, 10, '#de3831') + r(0, 10, W, 10, '#002395') + '<path d="M0 0 12 10 0 20Z" fill="#000"/>',
  MA: r(0, 0, W, H, '#c1272d') + dot(15, 10, 4.5, '#006233') + dot(15, 10, 3.2, '#c1272d'),
  DZ: r(0, 0, 15, H, '#006233') + r(15, 0, 15, H, '#fff') + dot(15, 10, 4.5, '#d21034') + dot(16.4, 10, 3.6, '#fff'),
  EG: h3('#ce1126', '#fff', '#000'),
  SA: r(0, 0, W, H, '#006c35') + r(7, 11, 16, 1.6, '#fff'),
  IL: r(0, 0, W, H, '#fff') + r(0, 2.5, W, 2.5, '#0038b8') + r(0, 15, W, 2.5, '#0038b8') + dot(15, 10, 3, '#0038b8') + dot(15, 10, 2, '#fff'),
};

/** Casilla gris para codigos sin bandera (XX, T1, paises no incluidos). */
const UNKNOWN = r(0, 0, W, H, '#8a8f98') + '<path d="M9 10h12" stroke="#fff" stroke-width="2"/>';

/** Codigo ISO de 2 letras en mayusculas, o null (nombres largos u otros valores). */
const code = (name: string): string | null => (/^[A-Za-z]{2}$/.test(name.trim()) ? name.trim().toUpperCase() : null);

/**
 * Bandera como <svg> decorativo (aria-hidden: el codigo va al lado en texto) que se
 * pinta con la clase .flag del CSS. Sin <img>, sin style= y sin emoji.
 */
export function flag(name: string): string {
  const c = code(name);
  const body = (c && BODY[c]) || UNKNOWN;
  return `<svg class="flag" viewBox="0 0 ${W} ${H}" width="18" height="12" aria-hidden="true" focusable="false">${body}</svg>`;
}

/** Celda de pais: bandera + codigo ya escapado. */
export function countryCell(name: string): string {
  return `${flag(name)}<span class="mono">${esc(name)}</span>`;
}
