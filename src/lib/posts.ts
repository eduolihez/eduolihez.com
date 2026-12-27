/**
 * posts.ts - Articulos del blog desde un SNAPSHOT versionado en el repo.
 * ---------------------------------------------------------------------------
 * Hasta la migracion fuera de CDMON los articulos vivian en MySQL y el build
 * los pedia a /api/posts.php. Ahora la fuente de verdad es el repositorio:
 *   - src/data/snapshot/posts.<lang>.json         metadatos (lista)
 *   - src/data/snapshot/content/<lang>/<slug>.html cuerpo HTML del articulo
 *   - src/data/snapshot/updated_at.json           fecha de modificacion
 * Para publicar o editar un articulo se toca el repo (ver docs/CONTENIDO.md);
 * ya no hay panel de administracion ni base de datos.
 *
 * Las funciones mantienen la firma async de la version con API para no tocar
 * los llamadores (paginas, RSS, portadas generadas).
 */
import type { Lang } from '../i18n/ui';
import { tidySummary } from './postLead';

export interface PostSummary {
  id: number;
  title: string;
  slug: string;
  summary: string;
  cover_url: string | null;
  tags: string[];
  category: string | null;
  lang: string;
  published_at: string;
  /** Solo lo trae la API (lista y detalle); opcional en el tipo de resumen. */
  read_minutes?: number;
}

export interface PostDetail extends PostSummary {
  content: string;
  updated_at: string;
  read_minutes: number;
}

const lists = import.meta.glob<PostSummary[]>('../data/snapshot/posts.*.json', {
  eager: true,
  import: 'default',
});
const bodies = import.meta.glob<string>('../data/snapshot/content/*/*.html', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const updatedAt = (
  import.meta.glob<Record<string, string>>('../data/snapshot/updated_at.json', { eager: true, import: 'default' })[
    '../data/snapshot/updated_at.json'
  ]
) ?? {};

function listFor(lang: Lang): PostSummary[] {
  return (lists[`../data/snapshot/posts.${lang}.json`] ?? []).map((p) => ({ ...p, summary: tidySummary(p.summary) }));
}

/**
 * Todos los articulos publicados de un idioma, con su contenido completo.
 * Vacio (no error) si ese idioma todavia no tiene articulos -- EN y CA no
 * tienen ninguno a fecha de escribir esto, y eso es un estado valido.
 */
export async function fetchAllPostDetails(lang: Lang): Promise<PostDetail[]> {
  return listFor(lang).map((item) => {
    const content = bodies[`../data/snapshot/content/${lang}/${item.slug}.html`];
    if (content === undefined) {
      throw new Error(`[src/lib/posts.ts] Falta el cuerpo del articulo: src/data/snapshot/content/${lang}/${item.slug}.html`);
    }
    return {
      ...item,
      content,
      updated_at: updatedAt[`${lang}/${item.slug}`] ?? item.published_at,
      read_minutes: item.read_minutes ?? 1,
    };
  });
}

/**
 * Los N articulos mas recientes de un idioma, SOLO con los campos del
 * resumen (sin contenido), para vistas previas.
 */
export async function fetchLatestPostSummaries(lang: Lang, limit: number): Promise<PostSummary[]> {
  const all = await fetchAllPostSummaries(lang);
  return all.slice(0, limit);
}

/**
 * Todos los resumenes de un idioma, mas recientes primero.
 */
export async function fetchAllPostSummaries(lang: Lang): Promise<PostSummary[]> {
  return [...listFor(lang)].sort((a, b) => (a.published_at < b.published_at ? 1 : -1));
}

/** Zona horaria en la que se escribieron las fechas del snapshot ("YYYY-MM-DD HH:MM:SS"). */
const SNAPSHOT_TZ = 'Europe/Madrid';

/** Desfase (ms) de SNAPSHOT_TZ respecto a UTC en el instante dado. */
function tzOffsetMs(at: number): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: SNAPSHOT_TZ,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(at));
  const v = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return Date.UTC(v('year'), v('month') - 1, v('day'), v('hour'), v('minute'), v('second')) - Math.floor(at / 1000) * 1000;
}

/**
 * Fecha en ISO 8601 para datePublished/dateModified. La fecha cruda es hora de
 * pared de Europe/Madrid; se interpreta asi siempre, sin depender de la zona
 * horaria de la maquina que compila (el builder de Cloudflare va en UTC).
 */
export function isoDate(raw: string): string {
  if (!raw) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(raw.trim());
  if (!m) {
    const d = new Date(raw.replace(' ', 'T'));
    return Number.isNaN(d.getTime()) ? '' : d.toISOString();
  }
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0));
  let utc = wall - tzOffsetMs(wall);
  utc = wall - tzOffsetMs(utc);
  return new Date(utc).toISOString();
}
