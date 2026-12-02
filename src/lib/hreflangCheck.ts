/**
 * Chequeo de reciprocidad hreflang sobre el HTML construido (dist/).
 * Si A declara a B como alterno, B debe declarar a A (y cada pagina debe
 * listarse a si misma): un hreflang no recíproco lo ignora Google.
 */
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export type HreflangMap = Map<string, Map<string, string>>; // page URL -> (hreflang -> URL)

const LINK_RE = /<link\b[^>]*>/gi;
const attr = (tag: string, name: string): string | undefined =>
  new RegExp(String.raw`\b${name}=("([^"]*)"|'([^']*)'|([^\s>]+))`, 'i').exec(tag)?.slice(2).find((v) => v !== undefined);

/** Extrae los <link rel="alternate" hreflang> de un HTML. */
export function extractHreflang(html: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const tag of html.match(LINK_RE) ?? []) {
    if (attr(tag, 'rel')?.toLowerCase() !== 'alternate') continue;
    const lang = attr(tag, 'hreflang');
    const href = attr(tag, 'href');
    if (lang && href) out.set(lang, href);
  }
  return out;
}

/** Devuelve la lista de problemas (vacia = todo recíproco). */
export function checkReciprocity(pages: HreflangMap): string[] {
  const problems: string[] = [];
  for (const [page, links] of pages) {
    const urls = [...links.entries()].filter(([l]) => l !== 'x-default');
    if (!urls.some(([, u]) => u === page)) problems.push(`${page}: no se lista a si misma`);
    const seen = new Map<string, string>();
    for (const [lang, url] of urls) {
      if (seen.has(url)) problems.push(`${page}: ${url} duplicado (${seen.get(url)} y ${lang})`);
      seen.set(url, lang);
      if (url === page) continue;
      const target = pages.get(url);
      if (!target) problems.push(`${page}: apunta a ${url} (${lang}) que no declara hreflang o no existe`);
      else if (![...target.values()].includes(page)) problems.push(`${page}: apunta a ${url} pero este no apunta de vuelta`);
    }
  }
  return problems;
}

/** Lee todos los .html de dist/ y devuelve los que llevan hreflang. */
export function loadDist(dist: string, domain: string): HreflangMap {
  const pages: HreflangMap = new Map();
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.html')) {
        const links = extractHreflang(readFileSync(full, 'utf8'));
        if (links.size === 0) continue;
        let rel = relative(dist, full).split(sep).join('/');
        rel = rel.replace(/index\.html$/, '');
        pages.set(new URL(`/${rel}`, domain).href, links);
      }
    }
  };
  if (existsSync(dist)) walk(dist);
  return pages;
}
