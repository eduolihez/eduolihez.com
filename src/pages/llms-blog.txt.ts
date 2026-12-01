/**
 * /llms-blog.txt - articulos del blog en texto plano para modelos de IA
 * (complementa /llms.txt, que describe QUIEN es Eduardo). Generado en build-time.
 */
import type { APIRoute } from 'astro';
import { buildLlmsBlog } from '../lib/postFeeds';
import { fetchAllPostDetails } from '../lib/posts';

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = (await Promise.all((['es', 'en', 'ca'] as const).map((l) => fetchAllPostDetails(l)))).flat();
  const today = new Date().toISOString().slice(0, 10);
  return new Response(buildLlmsBlog(posts, today), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
