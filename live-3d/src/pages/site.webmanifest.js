import { base } from '../lib/site.js';
// Used when someone adds the site to their phone's home screen. It still opens in the browser.
const icon = (file, size, purpose = 'any') => ({ src: `${base}/${file}`, sizes: `${size}x${size}`, type: 'image/png', purpose });
export const GET = () => new Response(JSON.stringify({ name: 'Chennakesava Swamy Temple, Markapuram', short_name: 'Chennakesava', start_url: `${base}/`, scope: `${base}/`, display: 'browser', lang: 'en', background_color: '#2a0313', theme_color: '#f8bd12', icons: [icon('icon-192.png', 192), icon('icon-512.png', 512), icon('icon-512-maskable.png', 512, 'maskable')] }), { headers: { 'Content-Type': 'application/manifest+json' } });
