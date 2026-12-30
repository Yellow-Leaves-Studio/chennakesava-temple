import { base } from '../lib/site.js';
// Search engines only read this at the top of a domain, so it starts to count once the site has its own
export const GET = ({ site }) => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL(`${base}/sitemap.xml`, site).href}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
