/**
 * gen-icons.mjs — Genera los iconos PNG del sitio SIN dependencias externas.
 * Monograma «EO» con la estetica de la web (DESIGN.md): tinta #0d0d0d, papel, un filete
 * azul de acento, radio 0. Web = cuadrado de tinta; panel = version invertida en papel.
 * Se define UNA vez como SVG aqui, se escribe en public/ y se rasteriza con
 * @resvg/resvg-js (ya es dependencia) para los PNG, el .ico y la portada OG.
 *
 * Uso:  node scripts/gen-icons.mjs   (o  npm run icons)
 * Salida: public/favicon.svg, favicon-admin.svg, favicon.ico, favicon-32.png,
 *         public/img/{apple-touch-icon,icon-192,icon-512,og-cover}.png
 *
 * Nota: og-cover.png es un PLACEHOLDER de marca (sin texto). Sustituyelo por
 * una imagen 1200x630 con tu foto/nombre cuando la tengas (ver public/img/LEEME.txt).
 */
import { deflateSync } from 'node:zlib';
import { Resvg } from '@resvg/resvg-js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

// --- Colores (RGBA) ---
const BG = [255, 255, 255, 255]; // papel #ffffff
const GRID = [242, 242, 242, 255]; // bg-soft #f2f2f2

/** Lienzo RGBA sencillo. */
function canvas(w, h, fill) {
  const buf = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    buf[i * 4] = fill[0];
    buf[i * 4 + 1] = fill[1];
    buf[i * 4 + 2] = fill[2];
    buf[i * 4 + 3] = fill[3];
  }
  return { w, h, buf };
}

function setPx(c, x, y, col) {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || y < 0 || x >= c.w || y >= c.h) return;
  const i = (y * c.w + x) * 4;
  c.buf[i] = col[0];
  c.buf[i + 1] = col[1];
  c.buf[i + 2] = col[2];
  c.buf[i + 3] = col[3];
}

/** Pincel cuadrado de radio r. */
function stamp(c, x, y, r, col) {
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      setPx(c, x + dx, y + dy, col);
    }
  }
}

/** Linea gruesa (Bresenham + pincel). */
function line(c, x0, y0, x1, y1, r, col) {
  x0 = Math.round(x0); y0 = Math.round(y0);
  x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  for (;;) {
    stamp(c, x0, y0, r, col);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
  }
}

function rect(c, x0, y0, x1, y1, col) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) setPx(c, x, y, col);
}

/**
 * Logo como SVG (viewBox 64). Letras dibujadas como trazos rectos (sin fuente: resvg no
 * lee woff2), condensadas como Archivo en titulares. `paper` = variante del panel.
 */
function logoSvg({ paper = false } = {}) {
  const bg = paper ? '#ffffff' : '#0d0d0d';
  const ink = paper ? '#0d0d0d' : '#ffffff';
  const accent = paper ? '#1631e0' : '#8fa2ff'; // azul sobre papel / azul sobre tinta
  const edge = paper ? '\n  <rect x="1" y="1" width="62" height="62" fill="none" stroke="#d4d4d4" stroke-width="2"/>' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="${bg}"/>${edge}
  <path d="M13 12h16v7h-9v4.5h7v7h-7V35h9v7H13z" fill="${ink}"/>
  <path fill-rule="evenodd" d="M42 12a9 9 0 0 1 9 9v12a9 9 0 0 1-18 0V21a9 9 0 0 1 9-9zm0 6a3 3 0 0 0-3 3v12a3 3 0 0 0 6 0V21a3 3 0 0 0-3-3z" fill="${ink}"/>
  <rect x="13" y="47" width="38" height="4" fill="${accent}"/>
</svg>
`;
}

/** Rasteriza un SVG a PNG (Buffer) de `size` px. */
const toPng = (svg, size) => new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();

/** .ico con PNGs incrustados (16, 32, 48). */
function ico(svg) {
  const sizes = [16, 32, 48];
  const pngs = sizes.map((n) => toPng(svg, n));
  const head = Buffer.alloc(6);
  head.writeUInt16LE(1, 2); // tipo: icono
  head.writeUInt16LE(sizes.length, 4);
  let offset = 6 + 16 * sizes.length;
  const dir = sizes.map((n, i) => {
    const e = Buffer.alloc(16);
    e[0] = n; e[1] = n; // ancho, alto
    e.writeUInt16LE(1, 4); // planos
    e.writeUInt16LE(32, 6); // bits por pixel
    e.writeUInt32LE(pngs[i].length, 8);
    e.writeUInt32LE(offset, 12);
    offset += pngs[i].length;
    return e;
  });
  return Buffer.concat([head, ...dir, ...pngs]);
}

/** Portada Open Graph 1200x630 (placeholder de marca, sin texto): papel, rejilla gris muy clara y el logo (el azul ya va en su filete). */
function ogCover() {
  const W = 1200, H = 630;
  const c = canvas(W, H, BG);
  for (let x = 0; x < W; x += 48) rect(c, x, 0, x, H - 1, GRID);
  for (let y = 0; y < H; y += 48) rect(c, 0, y, W - 1, y, GRID);
  // logo a 320 px, mezclado sobre la rejilla (con alfa, por si el logo lleva transparencia)
  const size = 320, ox = 120, oy = 150;
  const img = new Resvg(logoSvg(), { fitTo: { mode: 'width', value: size } }).render();
  const px = img.pixels;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      const i = (y * img.width + x) * 4, al = px[i + 3] / 255;
      if (!al) continue;
      const j = ((oy + y) * W + ox + x) * 4;
      for (let k = 0; k < 3; k++) c.buf[j + k] = Math.round(px[i + k] * al + c.buf[j + k] * (1 - al));
    }
  }
  return c;
}

// ---- Codificador PNG (RGBA, sin dependencias) ----
function crc32(buf) {
  let crc = ~0;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (~crc) >>> 0;
}
function chunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function encodePNG(c) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(c.w, 0);
  ihdr.writeUInt32BE(c.h, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // color type RGBA
  // Scanlines con filtro 0
  const raw = Buffer.alloc(c.h * (c.w * 4 + 1));
  for (let y = 0; y < c.h; y++) {
    raw[y * (c.w * 4 + 1)] = 0;
    c.buf.copy(raw, y * (c.w * 4 + 1) + 1, y * c.w * 4, (y + 1) * c.w * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// ---- Generar ----
mkdirSync(join(root, 'public', 'img'), { recursive: true });
const logo = logoSvg(); // radio 0 como la web: a sangre, iOS le pone su propia mascara
const files = [
  ['public/favicon.svg', logo],
  ['public/favicon-admin.svg', logoSvg({ paper: true })],
  ['public/favicon.ico', ico(logo)],
  ['public/favicon-32.png', toPng(logo, 32)],
  ['public/img/icon-192.png', toPng(logo, 192)],
  ['public/img/icon-512.png', toPng(logo, 512)],
  ['public/img/apple-touch-icon.png', toPng(logo, 180)],
  ['public/img/og-cover.png', encodePNG(ogCover())],
];
for (const [rel, data] of files) {
  writeFileSync(join(root, rel), data);
  console.log('  ✓', rel, `(${data.length} B)`);
}
console.log('Iconos generados.');
