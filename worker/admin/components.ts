/**
 * components.ts - Piezas de HTML del panel. Todo texto dinamico pasa por esc().
 * Sin style= ni colores en atributos: el aspecto vive en styles.ts.
 */
import type { Flash } from './flash';
import { madridTime } from './time';

export function esc(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}
export const fmt = (n: number) => new Intl.NumberFormat('es-ES').format(n);
/** Fecha y hora de Madrid, la de todo el panel. */
export const fmtDate = (sec: number | null | undefined) => (sec ? madridTime(sec) : '—');

/** Aviso de la cookie flash; con clave, el bloque para copiarla (se ve una sola vez). */
export function flashBlock(flash: Flash | null): string {
  if (!flash) return '';
  if (!flash.key) return `<div class="${flash.kind}" role="${flash.kind === 'ok' ? 'status' : 'alert'}">${esc(flash.msg)}</div>`;
  return `<div class="key" role="status"><h2>Clave nueva</h2><p>${esc(flash.msg)} Cópiala ahora: al salir de esta página no se vuelve a enseñar.</p><label>Clave de API<input readonly value="${esc(flash.key)}"></label><p class="muted">Envía los eventos con <code>POST /api/events</code> y la cabecera <code>X-API-Key</code>.</p></div>`;
}

/** Aviso fijo (HTML ya escapado por quien llama). */
export function notice(kind: 'ok' | 'warn' | 'error', html: string): string {
  return `<div class="${kind}" role="${kind === 'ok' ? 'status' : 'alert'}">${html}</div>`;
}

export interface Col {
  label: string;
  /** Columna numerica: alineada a la derecha, mono y tabular. */
  num?: boolean;
}
/**
 * Tabla con cabecera mono; en movil cada fila se apila como una ficha (class stack + data-l); los roles explicitos conservan la tabla al ser display:block. Las celdas llegan ya escapadas; `empty` si no hay filas.
 * `caption` describe la tabla para lectores de pantalla (oculta a la vista: el h2
 * de la seccion ya la titula). Con `rowHead`, la primera celda de cada fila es <th scope="row">.
 */
export function table(cols: Col[], rows: string[][], empty = 'Sin datos.', caption = '', rowHead = false): string {
  const head = cols.map((c) => `<th scope="col"${c.num ? ' class="num"' : ''} role="columnheader">${esc(c.label)}</th>`).join('');
  const cell = (c: string, i: number) => {
    const tag = rowHead && i === 0 ? 'th scope="row"' : 'td';
    const role = rowHead && i === 0 ? 'rowheader' : 'cell';
    // data-l: la etiqueta de la columna, que el CSS movil pone delante de cada celda (fila apilada).
    return `<${tag}${cols[i]?.num ? ' class="num"' : ''} data-l="${esc(cols[i]?.label ?? '')}" role="${role}">${c}</${tag.slice(0, 2)}>`;
  };
  const body = rows.length
    ? rows.map((r) => `<tr role="row">${r.map(cell).join('')}</tr>`).join('')
    : `<tr role="row"><td colspan="${cols.length}" class="muted" role="cell">${esc(empty)}</td></tr>`;
  const cap = caption ? `<caption class="sr-only">${esc(caption)}</caption>` : '';
  // Con titulo, la zona con scroll es una region con nombre y alcanzable con teclado.
  const region = caption ? ` role="region" aria-label="${esc(caption)}" tabindex="0"` : '';
  return `<div class="table"${region}><table class="stack" role="table">${cap}<thead><tr role="row">${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

/** Etiqueta del estado de la clave, con color de familia (ok/warn) desde el CSS. */
export function keyTag(slug: string, hasKey: number | boolean, webSlug: string): string {
  if (slug === webSlug) return '<span class="tag">interna</span>';
  return hasKey ? '<span class="tag tag-ok">activa</span>' : '<span class="tag tag-warn">sin generar</span>';
}

/**
 * Enlace que filtra la vista por el valor de la celda (`inner`, HTML ya escapado).
 * `href` ya validado por quien llama; con `current`, aria-current marca el filtro activo.
 */
export function filterLink(href: string, inner: string, current = false): string {
  return `<a class="filter" href="${esc(href)}"${current ? ' aria-current="true"' : ''}>${inner}</a>`;
}

/** Seccion con titulo h2 (texto) y ancla opcional. */
export function section(title: string, body: string, id = ''): string {
  return `<section${id ? ` id="${esc(id)}"` : ''}><h2>${esc(title)}</h2>${body}</section>`;
}

/**
 * Barras SVG: values[i] con etiqueta labels[i]; el SVG es una imagen para el lector, asi que los valores de cada barra van tambien en una tabla oculta a la vista (`caption`). La primera y la ultima etiqueta
 * van en un pie HTML (legible a cualquier ancho); el color sale del CSS (--chart).
 */
export function bars(values: number[], labels: string[], height = 80, caption = 'Valores del gráfico', foot = ''): string {
  if (!values.length) return '<p class="muted">Sin datos.</p>';
  const max = Math.max(1, ...values);
  const w = 600;
  const bw = w / values.length;
  const rects = values
    .map((v, i) => {
      const h = Math.max(v > 0 ? 2 : 0, Math.round((v / max) * (height - 4)));
      return `<rect x="${(i * bw + 1).toFixed(1)}" y="${height - h}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${h}"><title>${esc(labels[i])}: ${fmt(v)}</title></rect>`;
    })
    .join('');
  return `<figure class="chart"><svg viewBox="0 0 ${w} ${height}" preserveAspectRatio="none" role="img" aria-label="Gráfico de barras, máximo ${fmt(max)}">${rects}</svg><figcaption><span>${esc(labels[0])}</span><span>${esc(foot || `${labels[labels.length - 1]} · máx. ${fmt(max)}`)}</span></figcaption><div class="sr-only">${table([{ label: 'Día' }, { label: 'Valor', num: true }], labels.map((l, i) => [esc(l), fmt(values[i])]), 'Sin datos.', caption, true)}</div></figure>`;
}

/** Navegacion anterior/siguiente; los extremos sin enlace. `href(n)` ya conserva los filtros. */
export function pager(current: number, total: number, href: (n: number) => string, label = 'Paginación de eventos'): string {
  if (total <= 1) return '';
  const link = (n: number, rel: string, label: string) =>
    n >= 1 && n <= total ? `<a rel="${rel}" href="${esc(href(n))}">${label}</a>` : `<span class="off" aria-disabled="true">${label}</span>`;
  return `<nav class="pager" aria-label="${esc(label)}">${link(current - 1, 'prev', 'Anterior')}<span class="pos">Página ${fmt(current)} de ${fmt(total)}</span>${link(current + 1, 'next', 'Siguiente')}</nav>`;
}

export const plural = (n: number, one: string, many: string) => `${fmt(n)} ${n === 1 ? one : many}`;

/** Seccion con su titulo. `title` se escapa; `body` es HTML ya montado. */
export const block = (id: string, title: string, body: string) => `<section aria-labelledby="${id}"><h2 id="${id}">${esc(title)}</h2>${body}</section>`;

/** Cifra de una lista `<dl class="figs">`, con una comparacion debajo si la hay. */
export const figure = (label: string, value: number, small = '') =>
  `<div><dt>${esc(label)}</dt><dd>${fmt(value)}${small ? `<small>${esc(small)}</small>` : ''}</dd></div>`;
