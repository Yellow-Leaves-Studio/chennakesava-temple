import { defineConfig } from 'astro/config';

// Served from https://markapuramchennakesava.com/ (GitHub Pages; the domain itself is set in the repository's Settings > Pages).
// Without the domain it would live at https://yellow-leaves-studio.github.io/chennakesava-temple/ and need base: '/chennakesava-temple'.
export default defineConfig({
  site: 'https://markapuramchennakesava.com',
  trailingSlash: 'ignore',
  // addresses from the first version of the site, so old links still land somewhere useful
  redirects: { '/darshan': '/visit/', '/sun-phenomenon': '/history/#sunlight' },
});
