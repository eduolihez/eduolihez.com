/**
 * detail.ts - GET /admin/app/:slug: cabecera, grafico de 30 dias, recuento por
 * tipo y eventos paginados (25 por pagina, maximo 200 paginas) con filtros
 * ?tipo=, ?desde=, ?hasta= que se mantienen al paginar. Una pagina fuera de
 * rango redirige (303) a la ultima valida.
 */
import { type D1Like, nowSec, WEB_SLUG } from '../db';
import { bars, esc, flashBlock, fmt, fmtDate, keyTag, notice, section, table } from './components';
import { redirect, type Flash } from './flash';
import { header, page } from './layout';
import { errorPage } from './pages';
import { eventRange, eventsQuery, MAX_PAGES, PAGE_SIZE, pageCount, parseEventFilters, TYPE_FILTER_RE } from './params';
import { appStats, countEvents, getApp, listEvents } from './queries';
import type { AdminDeps } from './router';

export const PAYLOAD_PREVIEW = 600;

/** Payload en <pre>; si pasa de 600 caracteres, recortado y con <details> para verlo entero (sin JS). */
export function payloadCell(payload: string | null): string {
  const p = payload ?? '';
  if (p.length <= PAYLOAD_PREVIEW) return `<pre>${esc(p)}</pre>`;
  return `<pre>${esc(p.slice(0, PAYLOAD_PREVIEW))}…</pre><details><summary>Ver completo (${fmt(p.length)} caracteres)</summary><pre>${esc(p)}</pre></details>`;
}

/** Navegacion anterior/siguiente; los extremos sin enlace. `href(n)` ya conserva los filtros. */
export function pager(current: number, total: number, href: (n: number) => string, label = 'Paginación de eventos'): string {
  if (total <= 1) return '';
  const link = (n: number, rel: string, label: string) =>
    n >= 1 && n <= total ? `<a rel="${rel}" href="${esc(href(n))}">${label}</a>` : `<span class="off" aria-disabled="true">${label}</span>`;
  return `<nav class="pager" aria-label="${esc(label)}">${link(current - 1, 'prev', 'Anterior')}<span class="pos">Página ${fmt(current)} de ${fmt(total)}</span>${link(current + 1, 'next', 'Siguiente')}</nav>`;
}

export async function detail(db: D1Like, slug: string, deps: AdminDeps, url: URL, flash: Flash | null = null, email = '', inbox: number | null = null): Promise<Response> {
  const app = await getApp(db, slug);
  if (!app) return errorPage(404, 'No encontrado', 'Proyecto no encontrado. <a href="/admin/apps">Volver a proyectos</a>');
  const base = `/admin/app/${app.slug}`;
  const f = parseEventFilters(url.searchParams);
  const q = { tipo: f.tipo, ...eventRange(f) };
  const total = await countEvents(db, app.id, q);
  const pages = pageCount(total);
  if (f.pagina !== null && f.pagina > pages) return redirect(url, `${base}${eventsQuery(f, pages)}#eventos`);
  const current = f.pagina ?? 1;

  const t = nowSec(deps.now);
  const [{ types, daily }, events] = await Promise.all([appStats(db, app.id, t - 30 * 86400), listEvents(db, app.id, q, PAGE_SIZE, (current - 1) * PAGE_SIZE)]);
  // Rellena los dias sin eventos para que el grafico no engane.
  const map = new Map(daily.map((r) => [r.d, r.n]));
  const labels: string[] = [];
  const values: number[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date((t - i * 86400) * 1000).toISOString().slice(0, 10);
    labels.push(d);
    values.push(map.get(d) ?? 0);
  }
  let origins: string[] = [];
  try {
    origins = JSON.parse(app.allowed_origins || '[]');
  } catch {
    origins = [];
  }
  const isWeb = app.slug === WEB_SLUG;
  const s = esc(app.slug);
  const filtered = f.tipo !== null || f.desde !== null || f.hasta !== null;

  const byType = table(
    [{ label: 'Tipo' }, { label: 'Eventos', num: true }, { label: 'Último' }],
    types.map((r) => [
      TYPE_FILTER_RE.test(r.type) ? `<a href="${esc(base + eventsQuery({ tipo: r.type, desde: null, hasta: null }))}#eventos"${r.type === f.tipo ? ' aria-current="true"' : ''}><code>${esc(r.type)}</code></a>` : `<code>${esc(r.type)}</code>`,
      fmt(r.n),
      `<span class="date">${fmtDate(r.last_at)}</span>`,
    ]),
    'Sin eventos todavía.',
    'Eventos por tipo en los últimos 30 días; el tipo filtra la lista de eventos',
    true,
  );

  const form = `<form method="get" action="${esc(base)}#eventos" class="filters" aria-label="Filtrar eventos">
<label><span>Tipo</span><input name="tipo" value="${esc(f.tipo ?? '')}" maxlength="60" autocomplete="off" placeholder="install"></label>
<label><span>Desde</span><input type="date" name="desde" value="${esc(f.desde ?? '')}"></label>
<label><span>Hasta</span><input type="date" name="hasta" value="${esc(f.hasta ?? '')}"></label>
<div class="filter-actions"><button>Filtrar</button>${filtered ? `<a class="button-ghost" href="${esc(base)}#eventos">Quitar filtros</a>` : ''}</div></form>`;
  const warn = f.warnings.map((w) => notice('warn', `<p>${esc(w)}</p>`)).join('');
  const shown = total > MAX_PAGES * PAGE_SIZE ? `<p class="muted">Solo se pueden recorrer los ${fmt(MAX_PAGES * PAGE_SIZE)} más recientes; acota con fechas para ver los anteriores.</p>` : '';
  const list = events.length
    ? table(
        [{ label: 'Fecha' }, { label: 'Tipo' }, { label: 'Datos' }],
        events.map((r) => [`<span class="date">${fmtDate(r.created_at)}</span>`, `<code>${esc(r.type)}</code>`, payloadCell(r.payload)]),
        '',
        `Eventos, página ${current} de ${pages}`,
        true,
      )
    : `<p class="empty">${filtered ? `Ningún evento coincide con los filtros. <a href="${esc(base)}#eventos">Quitar filtros</a>` : 'Este proyecto todavía no ha enviado eventos.'}</p>`;
  const summary = `<p class="muted gap">${fmt(total)} ${total === 1 ? 'evento' : 'eventos'}${filtered ? ' con los filtros actuales' : ''}${pages > 1 ? ` · página ${fmt(current)} de ${fmt(pages)}` : ''}</p>`;
  const eventsBody = `${warn}${form}${summary}${shown}${list}${pager(current, pages, (n) => base + eventsQuery(f, n) + '#eventos')}`;

  const manage = isWeb
    ? section('Clave y orígenes', '<p class="muted">La web escribe sus propios eventos desde el Worker; no tiene clave ni se puede borrar.</p>')
    : `${section(
        'Clave y orígenes',
        `<div class="panel"><p class="muted">Clave: ${app.has_key ? `activa (rotada ${fmtDate(app.key_rotated_at)})` : 'sin generar'}</p>
<form method="post" action="/admin/app/${s}/key"><button>${app.has_key ? 'Rotar clave (la anterior deja de valer)' : 'Generar clave'}</button></form></div>
<form method="post" action="/admin/app/${s}/origins" class="panel gap"><label>Orígenes permitidos <span class="hint">Separados por espacios o comas. Vacío: solo clientes sin navegador (scripts, servidores); un navegador tiene que estar en la lista.</span><textarea name="origins" rows="2">${esc(origins.join(' '))}</textarea></label><div class="actions"><button>Guardar orígenes</button></div></form>`,
      )}
${section(
  'Zona peligrosa',
  `<form method="post" action="/admin/app/${s}/delete" class="panel danger-zone"><label><span>Escribe <code>${s}</code> para borrar el proyecto y TODOS sus eventos</span><input name="confirm" autocomplete="off"></label><div class="actions"><button class="danger">Borrar proyecto</button></div></form>`,
)}`;
  return page(
    app.display_name,
    `${header(app.display_name, app.slug, '<a href="/admin/apps">Proyectos</a>')}<p class="meta">Clave ${keyTag(app.slug, app.has_key, WEB_SLUG)}${isWeb ? '' : ` · ${fmt(origins.length)} ${origins.length === 1 ? 'origen' : 'orígenes'}`}</p>${flashBlock(flash)}
${section('Eventos · últimos 30 días', bars(values, labels))}
${section('Por tipo', byType)}
${section('Eventos', eventsBody, 'eventos')}
${manage}`,
    { active: 'proyectos', email, inbox },
  );
}
