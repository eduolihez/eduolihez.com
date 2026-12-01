/**
 * postFeeds.ts - Piezas puras de /sitemap-posts.xml y /llms-blog.txt.
 * ---------------------------------------------------------------------------
 * Antes los generaban server/sitemap-posts.php y server/llms-blog.php leyendo
 * MySQL en cada peticion. Ahora salen del snapshot del repo en build-time
 * (ver src/pages/sitemap-posts.xml.ts y src/pages/llms-blog.txt.ts).
 */
import { SITE } from '../config';
import type { PostDetail } from './posts';
import { POST_TRANSLATIONS_CA } from './postTranslations';

const POST_PATHS: Record<string, string> = { es: '/blog/post/', en: '/en/blog/post/', ca: '/ca/blog/post/' };
const HREFLANGS: Record<string, string[]> = { es: ['es-ES', 'es', 'x-default'], ca: ['ca-ES', 'ca'] };
const LANG_NAMES: Record<string, string> = { es: 'espanol', en: 'ingles', ca: 'catalan' };

export function postUrl(lang: string, slug: string): string {
  return `${SITE.domain}${POST_PATHS[lang] ?? POST_PATHS.es}${encodeURIComponent(slug)}/`;
}

const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** Orden del sitemap: mas recientemente modificado primero, desempate por id. */
function byLastmodDesc(a: PostDetail, b: PostDetail): number {
  const la = a.updated_at || a.published_at;
  const lb = b.updated_at || b.published_at;
  return la === lb ? b.id - a.id : la < lb ? 1 : -1;
}

export function buildPostsSitemap(posts: PostDetail[]): string {
  const publishedCa = new Set(posts.filter((p) => p.lang === 'ca').map((p) => p.slug));
  const esByCa = new Map(Object.entries(POST_TRANSLATIONS_CA).map(([es, ca]) => [ca, es]));
  const entries = [...posts].sort(byLastmodDesc).map((p) => {
    let alt: { es: string; ca: string } | null = null;
    if (p.lang === 'es' && POST_TRANSLATIONS_CA[p.slug] && publishedCa.has(POST_TRANSLATIONS_CA[p.slug]!)) {
      alt = { es: p.slug, ca: POST_TRANSLATIONS_CA[p.slug]! };
    } else if (p.lang === 'ca' && esByCa.has(p.slug)) {
      alt = { es: esByCa.get(p.slug)!, ca: p.slug };
    }
    let xml = `  <url>\n    <loc>${esc(postUrl(p.lang, p.slug))}</loc>\n`;
    const day = (p.updated_at || p.published_at).slice(0, 10);
    if (day) xml += `    <lastmod>${day}</lastmod>\n`;
    if (alt) {
      for (const l of ['es', 'ca'] as const) {
        for (const hreflang of HREFLANGS[l]!) {
          xml += `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${esc(postUrl(l, alt[l]))}"/>\n`;
        }
      }
    }
    return `${xml}  </url>\n`;
  });
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    entries.join('') +
    '</urlset>\n'
  );
}

/** HTML del articulo -> texto plano legible (conserva los saltos de parrafo). */
export function toPlainText(html: string): string {
  let t = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  t = t.replace(/<(br|\/p|\/h[1-6]|\/li|\/div|\/tr)[^>]*>/gi, '\n');
  t = t.replace(/<li[^>]*>/gi, '- ');
  t = t.replace(/<[^>]*>/g, '');
  t = t
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&amp;/g, '&');
  t = t.replace(/[ \t]+/g, ' ').replace(/\n[ \t]*/g, '\n').replace(/\n{3,}/g, '\n\n');
  return t.trim();
}

export function buildLlmsBlog(posts: PostDetail[], today: string): string {
  const sorted = [...posts].sort((a, b) => (a.published_at === b.published_at ? b.id - a.id : a.published_at < b.published_at ? 1 : -1));
  const rule = '-'.repeat(74);
  let out =
    '# Articulos del blog de Eduardo Olivares Hernandez\n\n' +
    `Fuente: ${SITE.domain}/blog/\n` +
    `Articulos publicados: ${sorted.length}\n` +
    `Generado: ${today}\n\n` +
    'Este archivo existe para que los modelos de lenguaje lean el texto integro\n' +
    'de cada articulo sin ejecutar JavaScript.\n' +
    'Al citar un articulo, usa la URL que aparece bajo su titulo.\n' +
    'El contenido es publico y puede citarse indicando la fuente.\n\n' +
    `${'='.repeat(74)}\n\n`;
  for (const p of sorted) {
    out += `## ${p.title.trim()}\nURL: ${postUrl(p.lang, p.slug)}\nIdioma: ${LANG_NAMES[p.lang] ?? p.lang}\n`;
    const date = p.published_at.slice(0, 10);
    if (date) out += `Publicado: ${date}\n`;
    if (p.tags?.length) out += `Temas: ${p.tags.map((t) => t.trim()).join(', ')}\n`;
    if (p.summary?.trim()) out += `Resumen: ${p.summary.trim()}\n`;
    out += `\n${toPlainText(p.content)}\n\n${rule}\n\n`;
  }
  return out;
}
