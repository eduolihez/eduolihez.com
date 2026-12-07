/**
 * /en/blog/rss.xml - RSS feed of the English blog, built at build time from the
 * same posts as the static pages (src/lib/posts.ts).
 */
import type { APIRoute } from 'astro';
import { SITE } from '../../../config';
import { fetchAllPostSummaries } from '../../../lib/posts';
import { buildRss } from '../../../lib/rss';

export const prerender = true;

export const GET: APIRoute = async () => {
  const posts = await fetchAllPostSummaries('en');
  const body = buildRss(posts, {
    domain: SITE.domain,
    title: `${SITE.name} · Blog`,
    description: 'Cybersecurity, SOC, cloud and AI: working notes from an analyst.',
    lang: 'en',
  });
  return new Response(body, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
};
