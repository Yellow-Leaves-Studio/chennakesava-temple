// Moving between pages without losing the temple. The next page is fetched, its words replace the old ones, and the camera glides to its view.
// Only while the live temple is running. Otherwise, and whenever anything is unusual, links do what links always do.
import { stage } from './stage.js';
const root = document.documentElement, wait = (ms) => new Promise((r) => setTimeout(r, ms)), LEAVE = 220, GLIDE = 1700, READ = 620;
let start, off, trip = 0; const kept = new Map();
const page = (href) => { const u = new URL(href, location.href), base = document.getElementById('cine')?.dataset.base; return u.origin === location.origin && base && (u.pathname === base || u.pathname.startsWith(base + '/')) && !/\.\w+$/.test(u.pathname) ? u : null; };
const fetched = (u) => { const k = u.pathname; if (!kept.has(k)) kept.set(k, fetch(k).then(async (r) => { if (!r.ok || !/html/.test(r.headers.get('content-type'))) throw new Error(r.status); const d = new DOMParser().parseFromString(await r.text(), 'text/html'); if (!d.getElementById('main') || !d.getElementById('cine')) throw new Error('not a page of this site'); d.querySelectorAll('noscript').forEach((e) => e.remove()); return d; }).catch((e) => { kept.delete(k); throw e; })); return kept.get(k); };
const keep = () => history.replaceState({ ...history.state, y: scrollY }, '');

async function go(u, { back = false, y = 0 } = {}) {
  const mine = ++trip; let doc; if (!back) keep();
  // the words leave, and the temple behind them comes forward
  const home = !!document.getElementById('walk'), cine = document.getElementById('cine'), sky = document.querySelector('.stage .sky'), inside = ['day', 'hall'].includes(stage.live.scene()) || (y > 0 && !!back);
  if (home) { off(); off = () => {}; cine.querySelector('.wash').style.background = sky.style.background || getComputedStyle(sky).background; cine.classList.add('fromhome'); cine.querySelector('.cv').append(stage.canvas); root.classList.add('cine-on'); }
  root.classList.remove('arriving', 'arrived'); root.classList.add('leaving'); if (inside) root.classList.add('dip');
  try { [doc] = await Promise.all([fetched(u), wait(LEAVE)]); } catch { location.href = u.href; return; }
  if (mine !== trip) return; if (stage.dead) { location.href = u.href; return; }
  // swap everything but the temple
  off(); if (!back) { history.pushState({ y: 0 }, '', u.href); }
  document.title = doc.title; root.lang = doc.documentElement.lang; document.body.className = doc.body.className; for (const q of ['meta[name=description]', 'link[rel=canonical]']) { const a = document.head.querySelector(q), b = doc.head.querySelector(q); if (a && b) a.replaceWith(b.cloneNode()); }
  for (const q of ['.skip', '.site > header', '#main', '.site > footer']) document.querySelector(q).replaceWith(document.importNode(doc.querySelector(q), true));
  root.classList.remove('leaving'); root.classList.add('arriving'); if (inside) stage.cut(); else stage.glide(GLIDE);
  const spot = u.hash && document.getElementById(decodeURIComponent(u.hash.slice(1))); scrollTo({ top: 0, behavior: 'instant' }); off = start(); if (y) scrollTo({ top: y, behavior: 'instant' }); else if (spot && !document.getElementById('walk')) spot.scrollIntoView({ behavior: 'instant' });
  document.body.tabIndex = -1; document.body.focus({ preventScroll: true }); document.body.addEventListener('blur', () => document.body.removeAttribute('tabindex'), { once: true }); document.getElementById('told').textContent = doc.title;      // keyboard and screen readers begin at the top of the new page
  requestAnimationFrame(() => { cine.classList.remove('fromhome'); root.classList.remove('dip'); });
  await wait(inside ? 150 : READ); if (mine !== trip) return; root.classList.replace('arriving', 'arrived'); await wait(900); if (mine === trip) root.classList.remove('arrived');
}

/** run = starts the page that is showing and gives back the way to stop it */
export function router(run) {
  start = run; off = start(); let here = location.pathname; const on = () => stage.live && !stage.dead && !root.classList.contains('opening');
  if (history.scrollRestoration === 'manual' && history.state?.y) scrollTo({ top: history.state.y, behavior: 'instant' });
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download') || !on()) return;
    const u = page(a.href); if (!u || (u.pathname === location.pathname && u.hash)) return; e.preventDefault(); if (u.pathname === location.pathname) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
    history.scrollRestoration = 'manual'; go(u).then(() => (here = location.pathname)); here = u.pathname;
  });
  addEventListener('popstate', (e) => { const u = page(location.href), y = e.state?.y ?? 0; if (location.pathname === here) { if (history.scrollRestoration === 'manual') { const t = location.hash && document.getElementById(location.hash.slice(1)); if (t && !y) t.scrollIntoView(); else scrollTo({ top: y, behavior: 'instant' }); } return; } here = location.pathname; if (!on() || !u) { location.reload(); return; } go(u, { back: true, y }); });
  let later; addEventListener('scroll', () => { if (history.scrollRestoration !== 'manual' || root.classList.contains('leaving')) return; clearTimeout(later); const p = location.href; later = setTimeout(() => { if (p === location.href && !root.classList.contains('leaving')) keep(); }, 200); }, { passive: true });
  // fetch the page as soon as someone reaches for its link
  for (const t of ['pointerover', 'focusin', 'touchstart']) document.addEventListener(t, (e) => { const a = on() && e.target.closest?.('a[href]'), u = a && page(a.href); if (u && u.pathname !== location.pathname) fetched(u).catch(() => {}); }, { passive: true });
}
