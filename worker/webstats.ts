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
export interface WebStats {
  days: DayStat[];
  totals: { requests: number; pageViews: number; uniques: number };
  countries: { name: string; requests: number }[];
  statuses: { name: string; requests: number }[];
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

/** Una consulta a Cloudflare. No lanza: todo fallo vuelve como `reason`. */
async function query(fetchFn: typeof fetch, token: string, variables: { zone: string; from: string; to: string }, signal: AbortSignal): Promise<WebStatsResult> {
  try {
    const res = await fetchFn('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: QUERY, variables }),
      signal,
    });
    if (!res.ok) return { ok: false, reason: `Cloudflare respondió ${res.status}.` };
    const data = (await res.json()) as {
      data?: { viewer?: { zones?: { httpRequests1dGroups?: Group[] }[] } };
      errors?: { message: string }[];
    };
    if (data.errors?.length) return { ok: false, reason: `GraphQL: ${data.errors[0].message}` };
    const groups = data.data?.viewer?.zones?.[0]?.httpRequests1dGroups;
    if (!groups) return { ok: false, reason: 'Respuesta sin datos (revisa CF_ZONE_ID y el permiso del token).' };

    const countries = new Map<string, number>();
    const statuses = new Map<string, number>();
    const totals = { requests: 0, pageViews: 0, uniques: 0 };
    const out: DayStat[] = groups.map((g) => {
      for (const c of g.sum.countryMap ?? []) countries.set(c.clientCountryName, (countries.get(c.clientCountryName) ?? 0) + c.requests);
      for (const s of g.sum.responseStatusMap ?? []) {
        const k = `${Math.floor(s.edgeResponseStatus / 100)}xx`;
        statuses.set(k, (statuses.get(k) ?? 0) + s.requests);
      }
      totals.requests += g.sum.requests;
      totals.pageViews += g.sum.pageViews;
      totals.uniques += g.uniq?.uniques ?? 0; // suma de unicos diarios (no son unicos del periodo)
      return { date: g.dimensions.date, requests: g.sum.requests, pageViews: g.sum.pageViews, uniques: g.uniq?.uniques ?? 0 };
    });
    return { ok: true, stats: { days: out, totals, countries: top(countries, 8), statuses: top(statuses, 6) } };
  } catch {
    return { ok: false, reason: 'No se ha podido consultar Cloudflare.' };
  }
}

export async function fetchWebStats(
  env: WebStatsEnv,
  fetchFn: typeof fetch = fetch,
  now: () => Date = () => new Date(),
  days = 30,
): Promise<WebStatsResult> {
  const token = env.CF_API_TOKEN?.trim();
  const zone = env.CF_ZONE_ID?.trim();
  if (!token || !zone) return { ok: false, reason: 'Faltan CF_API_TOKEN y CF_ZONE_ID.' };
  const to = now();
  const from = new Date(to.getTime() - (days - 1) * 86400_000);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const ctl = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Carrera propia ademas de la senal: el corte no depende de que fetch la respete.
  const late = new Promise<WebStatsResult>((resolve) => {
    timer = setTimeout(() => {
      resolve({ ok: false, reason: 'Cloudflare no ha respondido a tiempo.' });
      ctl.abort();
    }, TIMEOUT_MS);
  });
  try {
    return await Promise.race([query(fetchFn, token, { zone, from: iso(from), to: iso(to) }, ctl.signal), late]);
  } finally {
    clearTimeout(timer);
  }
}

/** Ultima respuesta correcta (solo totales, sin token). Vive lo que viva el proceso del Worker: si se vacia, se vuelve a pedir. */
let cache: { zone: string; at: number; result: WebStatsResult } | null = null;
export function clearWebStatsCache(): void {
  cache = null;
}

/** `fetchWebStats` con lo correcto guardado 5 minutos; los fallos no se guardan. */
export async function cachedWebStats(env: WebStatsEnv, fetchFn: typeof fetch = fetch, now: () => Date = () => new Date()): Promise<WebStatsResult> {
  const zone = env.CF_ZONE_ID?.trim() ?? '';
  const at = now().getTime();
  if (cache && env.CF_API_TOKEN?.trim() && cache.zone === zone && at - cache.at < CACHE_MS) return cache.result;
  const result = await fetchWebStats(env, fetchFn, now);
  if (result.ok) cache = { zone, at, result };
  return result;
}
