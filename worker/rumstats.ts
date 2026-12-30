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

interface Group {
  count?: number;
  sum?: { visits?: number };
  dimensions?: Record<string, string>;
}
type Account = Partial<Record<'total' | 'prev' | 'older' | 'pages' | 'referrers' | 'devices' | 'browsers', Group[]>>;

const rows = (groups: Group[] | undefined, dimension: string): RumRow[] =>
  (groups ?? []).map((g) => ({ name: g.dimensions?.[dimension] ?? '', n: g.count ?? 0 }));

const totals = (groups: Group[] | undefined) => ({ views: groups?.[0]?.count ?? 0, visits: groups?.[0]?.sum?.visits ?? 0 });

export async function fetchRumStats(
  env: RumEnv,
  fetchFn: typeof fetch = fetch,
  now: () => Date = () => new Date(),
  days: Period = 30,
): Promise<RumResult> {
  const token = env.CF_API_TOKEN?.trim();
  const account = env.CF_ACCOUNT_ID?.trim();
  if (!token || !account) return { ok: false, reason: 'Faltan CF_API_TOKEN y CF_ACCOUNT_ID.' };
  const to = now();
  const compare = days === 7;
  // Desde las 00:00 UTC, para que los días cuadren con los del tráfico.
  const start = (ago: number) => `${isoDay(to, ago)}T00:00:00Z`;
  const variables: Record<string, string> = { account, host: RUM_HOST, from: start(days - 1), to: to.toISOString() };
  if (compare) {
    variables.prevFrom = start(2 * days - 1);
    variables.prevTo = new Date(to.getTime() - days * 86400_000).toISOString();
    variables.olderFrom = start(3 * days - 1);
  }
  const r = await graphql<{ viewer?: { accounts?: Account[] } }>(fetchFn, token, buildQuery(compare), variables);
  if (!r.ok) return r;
  const a = r.data?.viewer?.accounts?.[0];
  if (!a?.total) return { ok: false, reason: 'Respuesta sin datos (revisa CF_ACCOUNT_ID y el permiso del token).' };
  const referrers = (a.referrers ?? [])
    .map((g) => ({ name: g.dimensions?.refererHost ?? '', n: g.sum?.visits ?? 0 }))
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

/** `fetchRumStats` con lo correcto guardado 5 minutos. Sin token no se sirve lo guardado. */
export async function cachedRumStats(env: RumEnv, fetchFn: typeof fetch = fetch, now: () => Date = () => new Date(), days: Period = 30): Promise<RumResult> {
  const load = () => fetchRumStats(env, fetchFn, now, days);
  if (!env.CF_API_TOKEN?.trim()) return load();
  return cached(`rum:${env.CF_ACCOUNT_ID?.trim() ?? ''}:${days}`, now().getTime(), load);
}
