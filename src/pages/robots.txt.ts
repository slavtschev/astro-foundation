// robots.txt (framework-owned). Crawling stays allowed, so crawlers can read the noindex tags;
// the sitemap is listed only when the site is indexable.
import type { APIRoute } from 'astro';
import { isIndexable } from '../lib/seo';
import { site } from '../site.config';

export const GET: APIRoute = () => {
  const lines = ['User-agent: *', 'Allow: /'];
  if (isIndexable(site)) lines.push('', `Sitemap: ${new URL('/sitemap-index.xml', site.url).href}`);
  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
