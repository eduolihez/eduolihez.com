/**
 * /og/soc/<lang>.png — tarjeta Open Graph de la pagina "Analista SOC en
 * Barcelona y Badalona", una por idioma, en build-time.
 * ---------------------------------------------------------------------------
 * Misma plantilla que la de la portada (/og/<lang>.png, ver ../[lang].png.ts),
 * pero con el titular de la propia pagina y las herramientas del triaje, para
 * que al compartir el enlace se lea de que va sin abrirlo.
 */
import type { APIRoute } from 'astro';
import { Resvg } from '@resvg/resvg-js';
import { SITE } from '../../../config';
import { ui, type Lang } from '../../../i18n/ui';
import { buildProfileCoverSvg } from '../../../lib/cover';
import { OG_FONT } from '../../../lib/ogFonts';

export const prerender = true;

const ROLE: Record<Lang, string> = {
  es: 'Analista SOC en Barcelona y Badalona',
  en: 'SOC Analyst in Barcelona & Badalona',
  ca: 'Analista SOC a Barcelona i Badalona',
};

const LOCATION: Record<Lang, string> = {
  es: 'Barcelona, España',
  en: 'Barcelona, Spain',
  ca: 'Barcelona, Espanya',
};

// Nombres de producto: no se traducen.
const TAGS = ['TrendAI Vision One', 'Microsoft Defender', 'Entra ID', 'Python'];

export function getStaticPaths() {
  return (Object.keys(ui) as Lang[]).map((lang) => ({ params: { lang } }));
}

export const GET: APIRoute = ({ params }) => {
  const lang = params.lang as Lang;

  const svg = buildProfileCoverSvg({
    name: SITE.name,
    role: ROLE[lang],
    location: LOCATION[lang],
    tags: TAGS,
  });

  const png = new Resvg(svg, {
    font: OG_FONT,
    fitTo: { mode: 'width', value: 1200 },
  })
    .render()
    .asPng();

  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
