/**
 * rumstats.ts - Cloudflare Web Analytics (RUM) por la API GraphQL, a nivel de cuenta.
 * ---------------------------------------------------------------------------
 * Solo lee lo que el beacon de Cloudflare ya mide: paginas, referentes,
 * dispositivo y navegador, agregados. A diferencia del trafico de zona
 * (webstats.ts), solo cuenta navegadores que ejecutan el beacon.
 *
 * Variables: CF_API_TOKEN (permiso "Account Analytics: Read") y CF_ACCOUNT_ID.
 */
import { cached, graphql, isoDay, type Period } from './webstats';

export const RUM_HOST = 'eduolihez.com';

export interface RumEnv {
  CF_API_TOKEN?: string;
  CF_ACCOUNT_ID?: string;
}
export interface RumRow {
  name: string;
  n: number;
}
export interface RumStats {
  views: number;
  visits: number;
  /** Lo mismo una semana antes, hasta la misma hora; null a 30 días o si aún no se medía. */
  prev: { views: number; visits: number } | null;
  pages: RumRow[];
  referrers: RumRow[];
  devices: RumRow[];
  browsers: RumRow[];
}
export type RumResult = { ok: true; stats: RumStats } | { ok: false; reason: string };

/** Lo que va en consulta aparte: si Cloudflare la rechaza, lo de arriba sigue saliendo. */
export interface RumDetail {
  /** Un punto por día del periodo, también los que no tuvieron visitas. */
  days: { date: string; visits: number }[];
  countries: RumRow[];
  /** De qué web a qué página. Sin lo directo, que no tiene origen que cruzar. */
  routes: { from: string; to: string; n: number }[];
}
export type RumDetailResult = { ok: true; detail: RumDetail } | { ok: false; reason: string };

const group = (alias: string, filter: string, limit: number, order: string, fields: string) =>
  `${alias}: rumPageloadEventsAdaptiveGroups(limit: ${limit}, filter: ${filter}${order ? `, orderBy: [${order}]` : ''}) { ${fields} }`;

/** Fuera Chrome sin ventana: es el de scripts/smoke.mjs, que abre 8 páginas tras cada despliegue. */
const PEOPLE = 'requestHost: $host, userAgentBrowser_neq: "ChromeHeadless"';
const NOW_FILTER = `{ ${PEOPLE}, datetime_geq: $from, datetime_leq: $to }`;
const PREV_FILTER = `{ ${PEOPLE}, datetime_geq: $prevFrom, datetime_leq: $prevTo }`;
/** La semana previa a la comparada: si tiene cargas, ya se medía durante todo el periodo anterior. */
const OLDER_FILTER = `{ ${PEOPLE}, datetime_geq: $olderFrom, datetime_lt: $prevFrom }`;

const buildQuery = (compare: boolean) => `query($account: string!, $host: string!, $from: Time!, $to: Time!${compare ? ', $prevFrom: Time!, $prevTo: Time!, $olderFrom: Time!' : ''}) {
  viewer { accounts(filter: { accountTag: $account }) {
    ${group('total', NOW_FILTER, 1, '', 'count sum { visits }')}
    ${compare ? `${group('prev', PREV_FILTER, 1, '', 'count sum { visits }')}\n    ${group('older', OLDER_FILTER, 1, '', 'count')}` : ''}
    ${group('pages', NOW_FILTER, 10, 'count_DESC', 'count dimensions { requestPath }')}
    ${group('referrers', NOW_FILTER, 10, 'sum_visits_DESC', 'sum { visits } dimensions { refererHost }')}
    ${group('devices', NOW_FILTER, 5, 'count_DESC', 'count dimensions { deviceType }')}
    ${group('browsers', NOW_FILTER, 6, 'count_DESC', 'count dimensions { userAgentBrowser }')}
  } }
}`;

/** Lo directo llega con el origen vacío y suele ir el primero: se pide de más y se recorta después. */
const ROUTES_ASKED = 100;
const ROUTES_SHOWN = 10;

const DETAIL_QUERY = `query($account: string!, $host: string!, $from: Time!, $to: Time!) {
  viewer { accounts(filter: { accountTag: $account }) {
    ${group('days', NOW_FILTER, 31, 'date_ASC', 'sum { visits } dimensions { date }')}
    ${group('countries', NOW_FILTER, 10, 'sum_visits_DESC', 'sum { visits } dimensions { countryName }')}
    ${group('routes', NOW_FILTER, ROUTES_ASKED, 'sum_visits_DESC', 'sum { visits } dimensions { refererHost requestPath }')}
  } }
}`;

const NO_VARS = 'Faltan CF_API_TOKEN y CF_ACCOUNT_ID.';
const NO_DATA = 'Respuesta sin datos (revisa CF_ACCOUNT_ID y el permiso del token).';

interface Group {
  count?: number;
  sum?: { visits?: number };
  dimensions?: Record<string, string>;
}
type DetailAccount = Partial<Record<'days' | 'countries' | 'routes', Group[]>>;
type Account = Partial<Record<'total' | 'prev' | 'older' | 'pages' | 'referrers' | 'devices' | 'browsers', Group[]>>;

const rows = (groups: Group[] | undefined, dimension: string): RumRow[] =>
  (groups ?? []).map((g) => ({ name: g.dimensions?.[dimension] ?? '', n: g.count ?? 0 }));

const totals = (groups: Group[] | undefined) => ({ views: groups?.[0]?.count ?? 0, visits: groups?.[0]?.sum?.visits ?? 0 });

const visitsOf = (g: Group) => g.sum?.visits ?? 0;

/** Desde las 00:00 UTC, para que los días cuadren con los del tráfico. */
const startOfDay = (to: Date, ago: number) => `${isoDay(to, ago)}T00:00:00Z`;

export async function fetchRumStats(
  env: RumEnv,
  fetchFn: typeof fetch = fetch,
  now: () => Date = () => new Date(),
  days: Period = 30,
): Promise<RumResult> {
  const token = env.CF_API_TOKEN?.trim();
  const account = env.CF_ACCOUNT_ID?.trim();
  if (!token || !account) return { ok: false, reason: NO_VARS };
  const to = now();
  const compare = days === 7;
  const start = (ago: number) => startOfDay(to, ago);
  const variables: Record<string, string> = { account, host: RUM_HOST, from: start(days - 1), to: to.toISOString() };
  if (compare) {
    variables.prevFrom = start(2 * days - 1);
    variables.prevTo = new Date(to.getTime() - days * 86400_000).toISOString();
    variables.olderFrom = start(3 * days - 1);
  }
  const r = await graphql<{ viewer?: { accounts?: Account[] } }>(fetchFn, token, buildQuery(compare), variables);
  if (!r.ok) return r;
  const a = r.data?.viewer?.accounts?.[0];
  if (!a?.total) return { ok: false, reason: NO_DATA };
  const referrers = (a.referrers ?? [])
    .map((g) => ({ name: g.dimensions?.refererHost ?? '', n: visitsOf(g) }))
    // Sin visitas es navegación interna: no es "de dónde llegan".
    .filter((x) => x.n > 0 && x.name !== RUM_HOST);
  return {
    ok: true,
    stats: {
      ...totals(a.total),
      prev: compare && totals(a.older).views > 0 ? totals(a.prev) : null,
      pages: rows(a.pages, 'requestPath'),
      referrers,
      devices: rows(a.devices, 'deviceType'),
      browsers: rows(a.browsers, 'userAgentBrowser'),
    },
  };
}

export async function fetchRumDetail(
  env: RumEnv,
  fetchFn: typeof fetch = fetch,
  now: () => Date = () => new Date(),
  days: Period = 30,
): Promise<RumDetailResult> {
  const token = env.CF_API_TOKEN?.trim();
  const account = env.CF_ACCOUNT_ID?.trim();
  if (!token || !account) return { ok: false, reason: NO_VARS };
  const to = now();
  const variables = { account, host: RUM_HOST, from: startOfDay(to, days - 1), to: to.toISOString() };
  const r = await graphql<{ viewer?: { accounts?: DetailAccount[] } }>(fetchFn, token, DETAIL_QUERY, variables);
  if (!r.ok) return r;
  const a = r.data?.viewer?.accounts?.[0];
  if (!a?.days) return { ok: false, reason: NO_DATA };
  const byDate = new Map(a.days.map((g) => [g.dimensions?.date, visitsOf(g)]));
  return {
    ok: true,
    detail: {
      days: Array.from({ length: days }, (_, i) => isoDay(to, days - 1 - i)).map((date) => ({ date, visits: byDate.get(date) ?? 0 })),
      countries: (a.countries ?? []).map((g) => ({ name: g.dimensions?.countryName ?? '', n: visitsOf(g) })).filter((c) => c.n > 0),
      routes: (a.routes ?? [])
        .map((g) => ({ from: g.dimensions?.refererHost ?? '', to: g.dimensions?.requestPath ?? '', n: visitsOf(g) }))
        .filter((x) => x.n > 0 && x.from !== '' && x.from !== RUM_HOST)
        .slice(0, ROUTES_SHOWN),
    },
  };
}

/** `fetchRumStats` con lo correcto guardado 5 minutos. Sin token no se sirve lo guardado. */
export async function cachedRumStats(env: RumEnv, fetchFn: typeof fetch = fetch, now: () => Date = () => new Date(), days: Period = 30): Promise<RumResult> {
  const load = () => fetchRumStats(env, fetchFn, now, days);
  if (!env.CF_API_TOKEN?.trim()) return load();
  return cached(`rum:${env.CF_ACCOUNT_ID?.trim() ?? ''}:${days}`, now().getTime(), load);
}

/** Como `cachedRumStats`, para `fetchRumDetail`. */
export async function cachedRumDetail(env: RumEnv, fetchFn: typeof fetch = fetch, now: () => Date = () => new Date(), days: Period = 30): Promise<RumDetailResult> {
  const load = () => fetchRumDetail(env, fetchFn, now, days);
  if (!env.CF_API_TOKEN?.trim()) return load();
  return cached(`rum-detalle:${env.CF_ACCOUNT_ID?.trim() ?? ''}:${days}`, now().getTime(), load);
}
