import { defineConfig } from 'astro/config';

// Served from https://yellow-leaves-studio.github.io/chennakesava-temple/
// On a domain of its own: change `site`, set `base` to '/', and add public/CNAME.
const base = '/chennakesava-temple';
export default defineConfig({
  site: 'https://yellow-leaves-studio.github.io',
  base,
  trailingSlash: 'ignore',
  // addresses from the first version of the site, so old links still land somewhere useful
  redirects: { '/darshan': `${base}/visit/`, '/sun-phenomenon': `${base}/history/#sunlight` },
});
