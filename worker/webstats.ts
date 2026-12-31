/**
 * webstats.ts - Trafico de la web desde la API GraphQL de Cloudflare (zona).
 * ---------------------------------------------------------------------------
 * No se mide nada propio en el navegador (la politica de privacidad dice que la
 * analitica es Cloudflare Web Analytics sin cookies): aqui solo se LEEN los
 * agregados diarios que Cloudflare ya tiene de la zona (httpRequests1dGroups,
 * disponible en el plan gratuito, ~30 dias de historico).
 *
 * Variables: CF_API_TOKEN (secreto, permiso "Analytics: Read") y CF_ZONE_ID.
 * Sin ellas el panel muestra un aviso en vez de la seccion de trafico.
 * Si Cloudflare tarda mas de 4 s se corta; lo correcto se guarda 5 min en memoria.
 */
export interface WebStatsEnv {
  CF_API_TOKEN?: string;
  CF_ZONE_ID?: string;
}
export interface DayStat {
  date: string;
  requests: number;
  pageViews: number;
  uniques: number;
}
export type Period = 7 | 30;
interface DayTotals {
  pageViews: number;
  uniques: number;
}
export interface WebStats {
  days: DayStat[];
  totals: { requests: number; pageViews: number; uniques: number };
  countries: { name: string; requests: number }[];
  statuses: { name: string; requests: number }[];
  /** Los 5xx con su código, por día: lo más reciente primero. De toda la zona, subdominios incluidos. */
  errors: { date: string; code: number; requests: number }[];
  /** Los 7 últimos días cerrados y los 7 de antes: hoy, a medias, falsearía la comparación. Null a 30 días o si falta algún día. */
  change: { now: DayTotals; prev: DayTotals } | null;
}
export type WebStatsResult = { ok: true; stats: WebStats } | { ok: false; reason: string };

/** Lo que se espera a Cloudflare, cuerpo de la respuesta incluido. */
const TIMEOUT_MS = 4000;
const CACHE_MS = 5 * 60_000;

const QUERY = `query($zone: string!, $from: Date!, $to: Date!) {
  viewer { zones(filter: { zoneTag: $zone }) {
    httpRequests1dGroups(limit: 40, orderBy: [date_ASC], filter: { date_geq: $from, date_leq: $to }) {
      dimensions { date }
      sum { requests pageViews countryMap { clientCountryName requests } responseStatusMap { edgeResponseStatus requests } }
      uniq { uniques }
    }
  } }
}`;

interface Group {
  dimensions: { date: string };
  sum: {
    requests: number;
    pageViews: number;
    countryMap?: { clientCountryName: string; requests: number }[];
    responseStatusMap?: { edgeResponseStatus: number; requests: number }[];
  };
  uniq: { uniques: number };
}

function top(map: Map<string, number>, n: number): { name: string; requests: number }[] {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([name, requests]) => ({ name, requests }));
}

export type GraphqlResult<T> = { ok: true; data: T } | { ok: false; reason: string };

async function post<T>(fetchFn: typeof fetch, token: string, body: string, signal: AbortSignal): Promise<GraphqlResult<T>> {
  try {
    const res = await fetchFn('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body,
      signal,
    });
    if (!res.ok) return { ok: false, reason: `Cloudflare respondió ${res.status}.` };
    const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
    if (json.errors?.length) return { ok: false, reason: `GraphQL: ${json.errors[0].message}` };
    return { ok: true, data: json.data as T };
  } catch {
    return { ok: false, reason: 'No se ha podido consultar Cloudflare.' };
  }
}

/** Una consulta a la API GraphQL, cortada a los 4 s. No lanza: todo fallo vuelve como `reason`. */
export async function graphql<T>(fetchFn: typeof fetch, token: string, query: string, variables: Record<string, string>): Promise<GraphqlResult<T>> {
  const ctl = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Carrera propia ademas de la senal: el corte no depende de que fetch la respete.
  const late = new Promise<GraphqlResult<T>>((resolve) => {
    timer = setTimeout(() => {
      resolve({ ok: false, reason: 'Cloudflare no ha respondido a tiempo.' });
      ctl.abort();
    }, TIMEOUT_MS);
  });
  try {
    return await Promise.race([post<T>(fetchFn, token, JSON.stringify({ query, variables }), ctl.signal), late]);
  } finally {
    clearTimeout(timer);
  }
}

/** `YYYY-MM-DD` (UTC) de hace `ago` días. */
export const isoDay = (now: Date, ago = 0) => new Date(now.getTime() - ago * 86400_000).toISOString().slice(0, 10);

type ZoneData = { viewer?: { zones?: { httpRequests1dGroups?: Group[] }[] } };

/** Compara los 7 días anteriores a hoy con los 7 previos; null si Cloudflare no tiene los 14. */
function weekChange(groups: Group[], to: Date): WebStats['change'] {
  const week = (first: number, last: number) => {
    const g = groups.filter((x) => x.dimensions.date >= isoDay(to, first) && x.dimensions.date <= isoDay(to, last));
    if (g.length < 7) return null;
    return { pageViews: g.reduce((n, x) => n + x.sum.pageViews, 0), uniques: g.reduce((n, x) => n + (x.uniq?.uniques ?? 0), 0) };
  };
  const now = week(7, 1);
  const prev = week(14, 8);
  return now && prev ? { now, prev } : null;
}

/** Suma los grupos diarios desde `from`. */
function summarize(groups: Group[], from: string): Omit<WebStats, 'change'> {
  const countries = new Map<string, number>();
  const statuses = new Map<string, number>();
  const totals = { requests: 0, pageViews: 0, uniques: 0 };
  const days: DayStat[] = [];
  const errors: WebStats['errors'] = [];
  for (const g of groups) {
    if (g.dimensions.date < from) continue;
    const uniques = g.uniq?.uniques ?? 0;
    for (const c of g.sum.countryMap ?? []) countries.set(c.clientCountryName, (countries.get(c.clientCountryName) ?? 0) + c.requests);
    for (const s of g.sum.responseStatusMap ?? []) {
      const k = `${Math.floor(s.edgeResponseStatus / 100)}xx`;
      statuses.set(k, (statuses.get(k) ?? 0) + s.requests);
      if (k === '5xx') errors.push({ date: g.dimensions.date, code: s.edgeResponseStatus, requests: s.requests });
    }
    totals.requests += g.sum.requests;
    totals.pageViews += g.sum.pageViews;
    totals.uniques += uniques; // suma de unicos diarios (no son unicos del periodo)
    days.push({ date: g.dimensions.date, requests: g.sum.requests, pageViews: g.sum.pageViews, uniques });
  }
  errors.sort((a, b) => b.date.localeCompare(a.date) || b.requests - a.requests);
  return { days, totals, countries: top(countries, 8), statuses: top(statuses, 6), errors };
}

export async function fetchWebStats(
  env: WebStatsEnv,
  fetchFn: typeof fetch = fetch,
  now: () => Date = () => new Date(),
  days: Period = 30,
): Promise<WebStatsResult> {
  const token = env.CF_API_TOKEN?.trim();
  const zone = env.CF_ZONE_ID?.trim();
  if (!token || !zone) return { ok: false, reason: 'Faltan CF_API_TOKEN y CF_ZONE_ID.' };
  const to = now();
  const compare = days === 7;
  const r = await graphql<ZoneData>(fetchFn, token, QUERY, { zone, from: isoDay(to, compare ? 2 * days : days - 1), to: isoDay(to) });
  if (!r.ok) return r;
  const groups = r.data?.viewer?.zones?.[0]?.httpRequests1dGroups;
  if (!groups) return { ok: false, reason: 'Respuesta sin datos (revisa CF_ZONE_ID y el permiso del token).' };
  return { ok: true, stats: { ...summarize(groups, isoDay(to, days - 1)), change: compare ? weekChange(groups, to) : null } };
}

/** Ultimas respuestas correctas (solo totales, sin token). Viven lo que viva el proceso del Worker: si se vacian, se vuelven a pedir. */
const cache = new Map<string, { at: number; result: unknown }>();
export function clearWebStatsCache(): void {
  cache.clear();
}

/** `load` con lo correcto guardado 5 minutos; los fallos no se guardan. */
export async function cached<R extends { ok: boolean }>(key: string, at: number, load: () => Promise<R>): Promise<R> {
  const hit = cache.get(key);
  if (hit && at - hit.at < CACHE_MS) return hit.result as R;
  const result = await load();
  if (result.ok) cache.set(key, { at, result });
  return result;
}

/** `fetchWebStats` con cache. Sin token no se sirve lo guardado. */
export async function cachedWebStats(env: WebStatsEnv, fetchFn: typeof fetch = fetch, now: () => Date = () => new Date(), days: Period = 30): Promise<WebStatsResult> {
  const load = () => fetchWebStats(env, fetchFn, now, days);
  if (!env.CF_API_TOKEN?.trim()) return load();
  return cached(`zona:${env.CF_ZONE_ID?.trim() ?? ''}:${days}`, now().getTime(), load);
}
