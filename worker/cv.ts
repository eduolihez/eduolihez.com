/**
 * cv.ts - Entrega los CV de /cv/ y apunta cada apertura por idioma.
 *
 * El PDF sale siempre de los assets; el recuento va aparte y nunca lo retrasa
 * ni lo rompe. De la apertura solo quedan el idioma y la fecha (ni IP ni
 * navegador).
 */
import type { D1Like } from './db';
import { countByName, countVisit, isPerson, type SourceEnv, type WaitUntil } from './source';

export const CV_LANGS = ['es', 'en', 'ca'] as const;
export type CvLang = (typeof CV_LANGS)[number];

const CV_RE = /^\/cv\/eduardo-olivares-cv-(es|en|ca)\.pdf$/;

export interface CvEnv extends SourceEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

export async function handleCv(
  request: Request,
  env: CvEnv,
  now: () => Date = () => new Date(),
  ctx?: WaitUntil,
): Promise<Response> {
  const res = await env.ASSETS.fetch(request);
  const lang = CV_RE.exec(new URL(request.url).pathname)?.[1];
  // 304: lo ha vuelto a abrir y el navegador ya tenía el PDF.
  if (lang && (res.ok || res.status === 304) && isPerson(request) && isOpening(request)) {
    await countVisit(request, env, `cv:${lang}`, now, ctx);
  }
  return res;
}

/** Los visores piden el PDF por trozos: solo el que empieza en 0 es una apertura. Las precargas no lo son. */
function isOpening(request: Request): boolean {
  const range = request.headers.get('Range');
  return !request.headers.get('Sec-Purpose')?.includes('prefetch') && (!range || range.startsWith('bytes=0-'));
}

export interface CvStats {
  rows: { lang: CvLang; n: number; prev: number }[];
  /** Primera apertura apuntada (segundos); null si no hay ninguna. */
  first: number | null;
}

/** Aperturas del CV por idioma en los ultimos `days` dias y en los `days` anteriores; null si no hay base de datos. */
export async function cvStats(db: D1Like | undefined, now: () => Date, days: number): Promise<CvStats | null> {
  const stats = await countByName(db, 'cv', CV_LANGS, now, days);
  return stats && { rows: stats.rows.map(({ name, n, prev }) => ({ lang: name, n, prev })), first: stats.first };
}
