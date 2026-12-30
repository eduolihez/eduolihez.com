/**
 * postToc.ts - Indice (TOC) de un articulo: anade ids a los <h2> sin atributos
 * del cuerpo y devuelve la lista de secciones. El <ol> del indice ya numera
 * (01., 02.), asi que se quita la numeracion propia del titular ("1. MFA" ->
 * "MFA") del texto del indice; el cuerpo no cambia.
 */
import { stripTags } from './stripTags';

export interface TocItem {
  id: string;
  text: string;
}

const decode = (v: string) =>
  stripTags(v)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&') // el ultimo: evita la doble decodificacion de &amp;lt;
    .trim();

/** Texto del indice sin numeracion inicial ("1. ", "02) ", "3 - "). */
export function tocLabel(text: string): string {
  const stripped = text.replace(/^\d{1,2}\s*[.)\-:]\s+/, '');
  return stripped || text;
}

export function buildToc(html: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const out = html.replace(/<h2>(.*?)<\/h2>/gs, (_m, inner: string) => {
    const id = `seccion-${toc.length + 1}`;
    toc.push({ id, text: tocLabel(decode(inner)) });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html: out, toc };
}
