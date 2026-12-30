/**
 * web-page.ts - Web: pestañas Trafico (GET /admin/web?dias=7|30) y Certificaciones.
 *
 * El trafico y las paginas salen de Cloudflare y el origen (enlaces /desde/) de
 * D1: cada bloque falla por separado, con un aviso, y el resto de la pagina sale.
 */
import type { D1Like } from '../db';
import { cachedRumStats, type RumEnv, type RumRow, type RumStats } from '../rumstats';
import { sourceStats, type Source, type SourceStats } from '../source';
import { cachedWebStats, type Period, type WebStats, type WebStatsEnv } from '../webstats';
import { bars, block, esc, figure, filterLink, flashBlock, fmt, notice, table } from './components';
import { countryCell } from './flags';
import type { Flash } from './flash';
import { header, page } from './layout';
import { compareText } from './queries';
import { dayShort } from './time';

const TABS = [
  ['trafico', '/admin/web', 'Tráfico'],
  ['certificaciones', '/admin/certificaciones', 'Certificaciones'],
] as const;

/** Pestañas de la seccion Web. Son enlaces: cada una es una pagina. */
export function webTabs(active: (typeof TABS)[number][0]): string {
  return `<nav class="tabs" aria-label="Secciones de Web">${TABS.map(([id, href, label]) => `<a href="${href}"${id === active ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;
}

const PERIODS: Period[] = [7, 30];
const periodNav = (days: Period) =>
  `<nav class="period" aria-label="Periodo">${PERIODS.map((d) => filterLink(`/admin/web?dias=${d}`, `${d} días`, d === days)).join('')}</nav>`;

const STATUS: Record<string, string> = { '2xx': 'Correctas (2xx)', '3xx': 'Redirecciones (3xx)', '4xx': 'No encontradas (4xx)', '5xx': 'Errores (5xx)' };
const DEVICES: Record<string, string> = { desktop: 'Ordenador', mobile: 'Móvil', tablet: 'Tableta' };

/** Porcentaje entero; lo que no llega a 1 se dice, para no esconder errores tras un 0. */
function pct(n: number, total: number): string {
  const v = total ? (n / total) * 100 : 0;
  return v > 0 && v < 1 ? '<1 %' : `${Math.round(v)} %`;
}

/** "8 % más" entre dos periodos que ya se sabe que están completos. */
const versus = (now: number, prev: number) => compareText(now, prev, 7, -Infinity, 0);

function traffic(s: WebStats, days: Period): string {
  if (!s.days.length || s.totals.requests === 0) return `<p class="empty">Cloudflare no tiene tráfico registrado en los últimos ${days} días.</p>`;
  const views = s.days.map((d) => d.pageViews);
  const labels = s.days.map((d) => dayShort(d.date));
  const max = Math.max(...views);
  const visitors = Math.round(s.totals.uniques / s.days.length);
  const c = s.change;
  const errors = s.statuses.find((x) => x.name === '5xx')?.requests ?? 0;
  const list = (title: string, rows: { name: string; requests: number }[], cell: (name: string) => string) =>
    `<div><h3>${title}</h3>${table([{ label: 'Valor' }, { label: 'Peticiones', num: true }], rows.map((r) => [cell(r.name), esc(pct(r.requests, s.totals.requests))]), 'Sin datos.', `${title}, en ${days} días`, true)}</div>`;
  return `<dl class="figs">${figure('Páginas vistas', s.totals.pageViews, c ? versus(c.now.pageViews, c.prev.pageViews) : '')}${figure('Visitantes al día', visitors, c ? `media, ${versus(c.now.uniques, c.prev.uniques)}` : 'media')}${figure('Errores 5xx', errors)}</dl>
${bars(views, labels, 150, 'Páginas vistas por día', `Máximo ${fmt(max)}, el ${labels[views.indexOf(max)]}`)}
<div class="cols">${list('Países, por peticiones', s.countries, countryCell)}${list('Respuestas', s.statuses, (n) => esc(STATUS[n] ?? n))}</div>
<p class="muted src">Peticiones a Cloudflare, bots incluidos. Los días van en UTC y el de hoy está a medias.${c ? ' La comparación es entre los 7 últimos días completos y los 7 de antes.' : ''}</p>`;
}

function audience(s: RumStats, days: Period): string {
  if (s.views === 0) return `<p class="empty">Web Analytics no ha medido visitas en los últimos ${days} días.</p>`;
  const list = (title: string, column: string, rows: RumRow[], name: (v: string) => string, empty = 'Sin datos.') =>
    `<div><h3>${title}</h3>${table([{ label: 'Valor' }, { label: column, num: true }], rows.map((r) => [esc(name(r.name)), fmt(r.n)]), empty, `${title}, en ${days} días`, true)}</div>`;
  const orUnknown = (v: string) => v || 'Sin identificar';
  return `<dl class="figs">${figure('Visitas', s.visits, s.prev ? versus(s.visits, s.prev.visits) : '')}${figure('Páginas cargadas', s.views, s.prev ? versus(s.views, s.prev.views) : '')}</dl>
<div class="cols">${list('Páginas más vistas', 'Cargas', s.pages, (v) => v)}${list('Webs que traen visitas', 'Visitas', s.referrers, (v) => v || 'Directo o sin referente')}${list('Dispositivos', 'Cargas', s.devices, (v) => DEVICES[v] ?? orUnknown(v))}${list('Navegadores', 'Cargas', s.browsers, orUnknown)}</div>
<p class="muted src">Cloudflare Web Analytics: navegadores que cargan la página, sin cookies. No cuenta Chrome sin ventana, el de nuestras pruebas. Cifras por muestreo.${s.prev ? ' Se compara con la semana anterior hasta esta misma hora.' : ''}</p>`;
}

const SOURCE_NAMES: Record<Source, string> = { linkedin: 'LinkedIn', github: 'GitHub', cv: 'CV' };

function origins(stats: SourceStats | null, days: Period, t: number): string {
  if (!stats) return '<p class="empty">Sin base de datos no hay recuento de orígenes.</p>';
  // La comparación solo vale si ya se contaba durante todo el periodo anterior.
  const since = stats.first ?? t;
  const rows = stats.rows.map((r) => [SOURCE_NAMES[r.source], `<code>/desde/${r.source}</code>`, fmt(r.n), esc(compareText(r.n, r.prev, days, since, t))]);
  return `${table([{ label: 'Canal' }, { label: 'Enlace que hay que poner' }, { label: 'Entradas', num: true }, { label: `Frente a los ${days} días anteriores` }], rows, 'Sin datos.', `Entradas por canal, en ${days} días`, true)}
<p class="muted src">Solo cuenta quien entra por estos enlaces. El resto llega sin origen.</p>`;
}

/** GET /admin/web. Siempre 200: que falte el trafico no es un fallo del panel. */
export async function web(env: WebStatsEnv & RumEnv & { DB?: D1Like }, deps: { fetchFn?: typeof fetch; now?: () => Date }, email: string, flash: Flash | null = null, inbox: number | null = null, query: URLSearchParams = new URLSearchParams()): Promise<Response> {
  const days: Period = query.get('dias') === '7' ? 7 : 30;
  const now = deps.now ?? (() => new Date());
  const [zone, rum, sources] = await Promise.all([
    cachedWebStats(env, deps.fetchFn, now, days),
    cachedRumStats(env, deps.fetchFn, now, days),
    sourceStats(env.DB, now, days),
  ]);
  const retry = `<p><a class="button-ghost" href="/admin/web?dias=${days}">Volver a intentarlo</a></p>`;
  const trafficBody = zone.ok ? traffic(zone.stats, days) : `${notice('warn', `<p>${esc(zone.reason)} La web funciona igual, solo faltan estas cifras.</p>`)}${retry}`;
  const audienceBody = rum.ok ? audience(rum.stats, days) : `${notice('warn', `<p>${esc(rum.reason)} Las páginas y los referentes salen de Web Analytics.</p>`)}${retry}`;
  const body = `${periodNav(days)}${block('tr-t', `Visitas, últimos ${days} días`, trafficBody)}${block('au-t', 'Qué miran y desde dónde', audienceBody)}${block('or-t', `De dónde vienen, últimos ${days} días`, origins(sources, days, Math.floor(now().getTime() / 1000)))}`;
  return page('Web', `${header('Web')}${flashBlock(flash)}${webTabs('trafico')}${body}`, { active: 'web', email, inbox });
}
