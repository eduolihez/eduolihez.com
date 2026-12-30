/**
 * web-page.ts - Web: pestañas Trafico (GET /admin/web) y Certificaciones.
 *
 * El trafico sale de Cloudflare y el origen (enlaces /desde/) de D1: si falta
 * una de las dos cosas sale un aviso con el resto de la pagina.
 */
import type { D1Like } from '../db';
import { sourceStats, type Source } from '../source';
import { cachedWebStats, type WebStats, type WebStatsEnv } from '../webstats';
import { bars, esc, flashBlock, fmt, notice, table } from './components';
import { countryCell } from './flags';
import type { Flash } from './flash';
import { header, page } from './layout';
import { dayShort } from './time';

const TABS = [
  ['trafico', '/admin/web', 'Tráfico'],
  ['certificaciones', '/admin/certificaciones', 'Certificaciones'],
] as const;

/** Pestañas de la seccion Web. Son enlaces: cada una es una pagina. */
export function webTabs(active: (typeof TABS)[number][0]): string {
  return `<nav class="tabs" aria-label="Secciones de Web">${TABS.map(([id, href, label]) => `<a href="${href}"${id === active ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;
}

const STATUS: Record<string, string> = { '2xx': 'Correctas (2xx)', '3xx': 'Redirecciones (3xx)', '4xx': 'No encontradas (4xx)', '5xx': 'Errores (5xx)' };

/** Porcentaje entero; lo que no llega a 1 se dice, para no esconder errores tras un 0. */
function pct(n: number, total: number): string {
  const v = total ? (n / total) * 100 : 0;
  return v > 0 && v < 1 ? '<1 %' : `${Math.round(v)} %`;
}

function traffic(s: WebStats): string {
  if (!s.days.length || s.totals.requests === 0) return '<p class="empty">Cloudflare no tiene tráfico registrado en los últimos 30 días.</p>';
  const views = s.days.map((d) => d.pageViews);
  const labels = s.days.map((d) => dayShort(d.date));
  const max = Math.max(...views);
  const visitors = Math.round(s.days.reduce((a, d) => a + d.uniques, 0) / s.days.length);
  const errors = s.statuses.find((x) => x.name === '5xx')?.requests ?? 0;
  const fig = (label: string, value: number, small = '') => `<div><dt>${label}</dt><dd>${fmt(value)}${small ? `<small>${small}</small>` : ''}</dd></div>`;
  const list = (title: string, rows: { name: string; requests: number }[], cell: (name: string) => string) =>
    `<div><h3>${title}</h3>${table([{ label: 'Valor' }, { label: 'Peticiones', num: true }], rows.map((r) => [cell(r.name), esc(pct(r.requests, s.totals.requests))]), 'Sin datos.', `${title}, en 30 días`, true)}</div>`;
  return `<dl class="figs">${fig('Páginas vistas', s.totals.pageViews)}${fig('Visitantes al día', visitors, 'media')}${fig('Errores 5xx', errors)}</dl>
${bars(views, labels, 150, 'Páginas vistas por día', `Máximo ${fmt(max)}, el ${labels[views.indexOf(max)]}`)}
<div class="cols">${list('Países, por peticiones', s.countries, countryCell)}${list('Respuestas', s.statuses, (n) => esc(STATUS[n] ?? n))}</div>
<p class="muted src">Datos de Cloudflare. Los días van en UTC.</p>`;
}

const SOURCE_NAMES: Record<Source, string> = { linkedin: 'LinkedIn', github: 'GitHub', cv: 'CV' };

function origins(rows: Awaited<ReturnType<typeof sourceStats>>): string {
  if (!rows) return '<p class="empty">Sin base de datos no hay recuento de orígenes.</p>';
  return `${table([{ label: 'Canal' }, { label: 'Enlace que hay que poner' }, { label: 'Entradas', num: true }], rows.map((r) => [SOURCE_NAMES[r.source], `<code>/desde/${r.source}</code>`, fmt(r.n)]), 'Sin datos.', 'Entradas por canal, en 30 días', true)}
<p class="muted src">Solo cuenta quien entra por estos enlaces. El resto llega sin origen.</p>`;
}

/** GET /admin/web. Siempre 200: que falte el trafico no es un fallo del panel. */
export async function web(env: WebStatsEnv & { DB?: D1Like }, deps: { fetchFn?: typeof fetch; now?: () => Date }, email: string, flash: Flash | null = null, inbox: number | null = null): Promise<Response> {
  const r = await cachedWebStats(env, deps.fetchFn, deps.now);
  const body = r.ok
    ? traffic(r.stats)
    : `${notice('warn', `<p>${esc(r.reason)} La web funciona igual, solo faltan estas cifras.</p>`)}<p><a class="button-ghost" href="/admin/web">Volver a intentarlo</a></p>`;
  return page('Web', `${header('Web')}${flashBlock(flash)}${webTabs('trafico')}<section aria-labelledby="tr-t"><h2 id="tr-t">Visitas, últimos 30 días</h2>${body}</section><section aria-labelledby="or-t"><h2 id="or-t">De dónde vienen, últimos 30 días</h2>${origins(await sourceStats(env.DB, deps.now))}</section>`, { active: 'web', email, inbox });
}
