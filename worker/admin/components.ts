/**
 * components.ts - Piezas de HTML del panel. Todo texto dinamico pasa por esc().
 */
import type { Flash } from './flash';

export function esc(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}
export const fmt = (n: number) => new Intl.NumberFormat('es-ES').format(n);
export const fmtDate = (sec: number | null | undefined) =>
  sec ? new Date(sec * 1000).toISOString().replace('T', ' ').slice(0, 16) + ' UTC' : '—';
export const fmtBytes = (b: number) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} kB`);

/** Aviso de la cookie flash; con clave, el bloque para copiarla (se ve una sola vez). */
export function flashBlock(flash: Flash | null): string {
  if (!flash) return '';
  const msg = `<div class="${flash.kind === 'ok' ? 'ok' : 'warn'}" role="${flash.kind === 'ok' ? 'status' : 'alert'}">${esc(flash.msg)}</div>`;
  if (!flash.key) return msg;
  return `${msg}<div class="key"><b>Clave de API (se muestra una sola vez, cópiala ahora)</b><br><input readonly value="${esc(flash.key)}" aria-label="Clave de API"><p class="muted">Envía los eventos con <code>POST /api/events</code> y la cabecera <code>X-API-Key</code>.</p></div>`;
}

/** Barras SVG: values[i] con etiqueta labels[i] (se muestra primera y ultima). */
export function bars(values: number[], labels: string[], height = 80): string {
  if (!values.length) return '<p class="muted">Sin datos.</p>';
  const max = Math.max(1, ...values);
  const w = 600;
  const bw = w / values.length;
  const rects = values
    .map((v, i) => {
      const h = Math.max(v > 0 ? 2 : 0, Math.round((v / max) * (height - 4)));
      return `<rect x="${(i * bw + 1).toFixed(1)}" y="${height - h}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${h}" rx="2" fill="#b4566c"><title>${esc(labels[i])}: ${fmt(v)}</title></rect>`;
    })
    .join('');
  return `<svg viewBox="0 0 ${w} ${height + 16}" role="img" aria-label="Grafico de barras">${rects}<text x="0" y="${height + 13}" fill="#8b8f9c" font-size="11">${esc(labels[0])}</text><text x="${w}" y="${height + 13}" fill="#8b8f9c" font-size="11" text-anchor="end">${esc(labels[labels.length - 1])} · max ${fmt(max)}</text></svg>`;
}
