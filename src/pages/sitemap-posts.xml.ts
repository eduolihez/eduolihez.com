/**
 * /sitemap-posts.xml - mapa de los articulos del blog (es/en/ca), generado en
 * build-time desde el snapshot (ver src/lib/postFeeds.ts). robots.txt lo anuncia.
 */
import type { APIRoute } from 'astro';
import { buildPostsSitemap } from '../lib/postFeeds';
import { fetchAllPostDetails } from '../lib/posts';

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = (await Promise.all((['es', 'en', 'ca'] as const).map((l) => fetchAllPostDetails(l)))).flat();
  return new Response(buildPostsSitemap(posts), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
