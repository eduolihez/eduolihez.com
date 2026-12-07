/**
 * /ca/blog/rss.xml - Feed RSS del blog en catala, generat en build-time amb els
 * mateixos articles que les pagines estatiques (src/lib/posts.ts).
 */
import type { APIRoute } from 'astro';
import { SITE } from '../../../config';
import { fetchAllPostSummaries } from '../../../lib/posts';
import { buildRss } from '../../../lib/rss';

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = await fetchAllPostSummaries('ca');
  const body = buildRss(posts, {
    domain: SITE.domain,
    title: `Blog d'${SITE.name}`,
    description: 'Ciberseguretat, SOC, cloud i IA: notes de feina d’un analista.',
    lang: 'ca',
  });
  return new Response(body, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
};
