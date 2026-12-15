import type { APIRoute } from 'astro';
import { base } from '../lib/site';

// Preview pages carry noindex. Only advertise a sitemap on the canonical site.
export const GET: APIRoute = ({ site }) => {
  const sitemap = site ? 'Sitemap: ' + new URL(base + 'sitemap-index.xml', site).href + '\n' : '';
  return new Response('User-agent: *\nAllow: /\n' + sitemap, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
