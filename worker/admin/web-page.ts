/**
 * web-page.ts - Web: pestañas Trafico (GET /admin/web?dias=7|30) y Certificaciones.
 *
 * El trafico y las paginas salen de Cloudflare; los resultados (CV y mensajes) y
 * el origen (enlaces /desde/), de D1. Cada bloque falla por separado, con un
 * aviso, y el resto de la pagina sale.
 */
import { cvStats, type CvLang, type CvStats } from '../cv';
import type { D1Like } from '../db';
import { cachedRumDetail, cachedRumStats, type RumDetail, type RumDetailResult, type RumEnv, type RumRow, type RumStats } from '../rumstats';
import { sourceStats, type Source, type SourceStats } from '../source';
import { cachedWebStats, type Period, type WebStats, type WebStatsEnv } from '../webstats';
import { bars, block, esc, figure, filterLink, flashBlock, fmt, notice, table } from './components';
import { countryCell } from './flags';
import type { Flash } from './flash';
import { INBOX_SINCE, messageStats, type MessageStats } from './inbox';
import { header, page } from './layout';
import { compareText } from './queries';
import { dayShort, whenDay } from './time';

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
/** Los 5xx que da Cloudflare o el servidor de detrás. Sin explicación, sale solo el número. */
const ERROR_CODES: Record<number, string> = {
  500: 'fallo interno',
  502: 'respuesta no válida del origen',
  503: 'servicio no disponible',
  504: 'el origen no respondió a tiempo',
  520: 'respuesta desconocida del origen',
  521: 'servidor de origen caído',
  522: 'sin conexión con el origen',
  523: 'origen inaccesible',
  524: 'el origen tardó demasiado',
  525: 'fallo TLS con el origen',
  526: 'certificado del origen no válido',
  530: 'Cloudflare no encuentra el origen',
};
const MAX_ERRORS = 12;
const DEVICES: Record<string, string> = { desktop: 'Ordenador', mobile: 'Móvil', tablet: 'Tableta' };

/** Porcentaje entero; lo que no llega a 1 se dice, para no esconder errores tras un 0. */
function pct(n: number, total: number): string {
  const v = total ? (n / total) * 100 : 0;
  return v > 0 && v < 1 ? '<1 %' : `${Math.round(v)} %`;
}

/** "8 % más" entre dos periodos que ya se sabe que están completos. */
const versus = (now: number, prev: number) => compareText(now, prev, 7, -Infinity, 0);

/** Barras por día, con el máximo y su fecha al pie. */
function daily(values: number[], dates: string[], caption: string): string {
  const labels = dates.map(dayShort);
  const max = Math.max(...values);
  return bars(values, labels, 150, caption, `Máximo ${fmt(max)}, el ${labels[values.indexOf(max)]}`);
}

const CV_NAMES: Record<CvLang, string> = { es: 'Español', en: 'Inglés', ca: 'Catalán' };

function results(cv: CvStats | null, messages: MessageStats | null, days: Period, t: number): string {
  // Como en los orígenes: solo se compara si ya se contaba durante todo el periodo anterior.
  const compare = (n: number, prev: number, first: number | null) => compareText(n, prev, days, first ?? t, t);
  const sum = (rows: CvStats['rows'], key: 'n' | 'prev') => rows.reduce((total, r) => total + r[key], 0);
  const figures = [
    cv && figure('CV abiertos', sum(cv.rows, 'n'), compare(sum(cv.rows, 'n'), sum(cv.rows, 'prev'), cv.first)),
    messages && figure('Mensajes recibidos', messages.n, compare(messages.n, messages.prev, INBOX_SINCE)),
  ].filter(Boolean);
  const failed = [!cv && 'No se han podido contar las aperturas del CV.', !messages && 'No se han podido contar los mensajes.'].filter(Boolean);
  const cvRows = cv?.rows.map((r) => [CV_NAMES[r.lang], fmt(r.n), esc(compare(r.n, r.prev, cv.first))]) ?? [];
  const since = cv?.first ? `Las aperturas del CV se cuentan desde el ${esc(whenDay(cv.first, t))}` : 'Todavía no se ha apuntado ninguna apertura del CV';
  const notes = [
    cv && `${since}. Cada vez que se abre suma, aunque sea la misma persona. No cuentan los bots que se identifican.`,
    messages && `Los mensajes, desde el ${esc(whenDay(INBOX_SINCE, t))}; los que borres dejan de contar.`,
    figures.length && 'Aquí los días son de 24 horas, hasta ahora mismo; en las visitas van en UTC.',
  ].filter(Boolean);
  return `${failed.length ? notice('warn', `<p>${failed.join(' ')}</p>`) : ''}${figures.length ? `<dl class="figs">${figures.join('')}</dl>` : ''}${
    cv
      ? table([{ label: 'CV' }, { label: 'Aperturas', num: true }, { label: `Frente a los ${days} días anteriores` }], cvRows, 'Sin datos.', `Aperturas del CV por idioma, en ${days} días`, true)
      : ''
  }${notes.length ? `<p class="muted src">${notes.join(' ')}</p>` : ''}`;
}

/** Qué 5xx hubo y qué día: el total solo no dice si falla la web o un subdominio viejo. */
function errorTable(errors: WebStats['errors'], days: Period): string {
  if (!errors.length) return '';
  const rows = errors.slice(0, MAX_ERRORS).map((e) => [esc(dayShort(e.date)), esc(ERROR_CODES[e.code] ? `${e.code} · ${ERROR_CODES[e.code]}` : String(e.code)), fmt(e.requests)]);
  const cut = errors.length > MAX_ERRORS ? ` Salen las ${MAX_ERRORS} filas más recientes de ${errors.length}.` : '';
  return `<h3>Errores 5xx, por día</h3>${table([{ label: 'Día' }, { label: 'Error' }, { label: 'Peticiones', num: true }], rows, 'Sin datos.', `Errores 5xx por día, en ${days} días`, true)}
<p class="muted src">Cuentan todo el dominio, subdominios incluidos.${cut}</p>`;
}

function traffic(s: WebStats, days: Period): string {
  if (!s.days.length || s.totals.requests === 0) return `<p class="empty">Cloudflare no tiene tráfico registrado en los últimos ${days} días.</p>`;
  const visitors = Math.round(s.totals.uniques / s.days.length);
  const c = s.change;
  const errors = s.statuses.find((x) => x.name === '5xx')?.requests ?? 0;
  const list = (title: string, rows: { name: string; requests: number }[], cell: (name: string) => string) =>
    `<div><h3>${title}</h3>${table([{ label: 'Valor' }, { label: 'Peticiones', num: true }], rows.map((r) => [cell(r.name), esc(pct(r.requests, s.totals.requests))]), 'Sin datos.', `${title}, en ${days} días`, true)}</div>`;
  return `<dl class="figs">${figure('Páginas vistas', s.totals.pageViews, c ? versus(c.now.pageViews, c.prev.pageViews) : '')}${figure('Visitantes al día', visitors, c ? `media, ${versus(c.now.uniques, c.prev.uniques)}` : 'media')}${figure('Errores 5xx', errors)}</dl>
${daily(s.days.map((d) => d.pageViews), s.days.map((d) => d.date), 'Páginas vistas por día')}
<div class="cols">${list('Países, por peticiones', s.countries, countryCell)}${list('Respuestas', s.statuses, (n) => esc(STATUS[n] ?? n))}</div>
${errorTable(s.errors, days)}
<p class="muted src">Peticiones a Cloudflare, bots incluidos. Los días van en UTC y el de hoy está a medias.${c ? ' La comparación es entre los 7 últimos días completos y los 7 de antes.' : ''}</p>`;
}

/** Lo de la consulta aparte: visitas por día, países y de qué web a qué página. */
function detailParts(d: RumDetail, days: Period): { chart: string; countries: string; routes: string } {
  const countries = d.countries.map((c) => [c.name ? countryCell(c.name) : 'Sin identificar', fmt(c.n)]);
  return {
    chart: `<h3>Visitas por día</h3>${daily(d.days.map((x) => x.visits), d.days.map((x) => x.date), 'Visitas por día')}`,
    countries: `<div><h3>Países, por visitas</h3>${table([{ label: 'Valor' }, { label: 'Visitas', num: true }], countries, 'Sin datos.', `Países, por visitas, en ${days} días`, true)}</div>`,
    routes: `<h3>De qué web a qué página</h3>${table([{ label: 'Desde' }, { label: 'Página' }, { label: 'Visitas', num: true }], d.routes.map((r) => [esc(r.from), esc(r.to), fmt(r.n)]), 'Ninguna otra web ha traído visitas.', `De qué web a qué página, en ${days} días`, true)}`,
  };
}

function audience(s: RumStats, detail: RumDetailResult, days: Period, retry: string): string {
  if (s.views === 0) return `<p class="empty">Web Analytics no ha medido visitas en los últimos ${days} días.</p>`;
  const list = (title: string, column: string, rows: RumRow[], name: (v: string) => string, empty = 'Sin datos.') =>
    `<div><h3>${title}</h3>${table([{ label: 'Valor' }, { label: column, num: true }], rows.map((r) => [esc(name(r.name)), fmt(r.n)]), empty, `${title}, en ${days} días`, true)}</div>`;
  const orUnknown = (v: string) => v || 'Sin identificar';
  const more = detail.ok ? detailParts(detail.detail, days) : null;
  return `<dl class="figs">${figure('Visitas', s.visits, s.prev ? versus(s.visits, s.prev.visits) : '')}${figure('Páginas cargadas', s.views, s.prev ? versus(s.views, s.prev.views) : '')}</dl>
${more?.chart ?? ''}<div class="cols">${list('Páginas más vistas', 'Cargas', s.pages, (v) => v)}${list('Webs que traen visitas', 'Visitas', s.referrers, (v) => v || 'Directo o sin referente')}${list('Dispositivos', 'Cargas', s.devices, (v) => DEVICES[v] ?? orUnknown(v))}${list('Navegadores', 'Cargas', s.browsers, orUnknown)}${more?.countries ?? ''}</div>
${more?.routes ?? ''}${detail.ok ? '' : `${notice('warn', `<p>${esc(detail.reason)} Faltan las visitas por día, los países y el cruce entre webs y páginas.</p>`)}${retry}`}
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
  const t = Math.floor(now().getTime() / 1000);
  const [zone, rum, detail, sources, cv, messages] = await Promise.all([
    cachedWebStats(env, deps.fetchFn, now, days),
    cachedRumStats(env, deps.fetchFn, now, days),
    cachedRumDetail(env, deps.fetchFn, now, days),
    sourceStats(env.DB, now, days),
    cvStats(env.DB, now, days),
    env.DB ? messageStats(env.DB, t, days) : null,
  ]);
  const retry = `<p><a class="button-ghost" href="/admin/web?dias=${days}">Volver a intentarlo</a></p>`;
  const resultsBody = env.DB ? results(cv, messages, days, t) : '<p class="empty">Sin base de datos no hay recuento del CV ni de los mensajes.</p>';
  const trafficBody = zone.ok ? traffic(zone.stats, days) : `${notice('warn', `<p>${esc(zone.reason)} La web funciona igual, solo faltan estas cifras.</p>`)}${retry}`;
  const audienceBody = rum.ok ? audience(rum.stats, detail, days, retry) : `${notice('warn', `<p>${esc(rum.reason)} Las páginas y los referentes salen de Web Analytics.</p>`)}${retry}`;
  const body = `${periodNav(days)}${block('re-t', `Resultados, últimos ${days} días`, resultsBody)}${block('tr-t', `Visitas, últimos ${days} días`, trafficBody)}${block('au-t', 'Qué miran y desde dónde', audienceBody)}${block('or-t', `De dónde vienen, últimos ${days} días`, origins(sources, days, t))}`;
  return page('Web', `${header('Web')}${flashBlock(flash)}${webTabs('trafico')}${body}`, { active: 'web', email, inbox });
}
