import { PAGES, ENGLISH_ONLY, link } from '../lib/site.js';
export function GET({ site }) {
  const urls = PAGES.flatMap((p) => (ENGLISH_ONLY.includes(p) ? [link(p)] : [link(p), link(p, true)]));
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${new URL(u, site).href}</loc></url>`).join('\n')}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
