// Moving between pages without losing the temple. The next page is fetched, its words replace the old ones, and the camera glides to its view.
// Only while the live temple is running. Otherwise, and whenever anything is unusual, links do what links always do.
import { stage, ease } from './stage.js';
const root = document.documentElement, wait = (ms) => new Promise((r) => setTimeout(r, ms)), LEAVE = 220, GLIDE = 1700, READ = 620;
let start, off, trip = 0; const kept = new Map();
const page = (href) => { const u = new URL(href, location.href), base = document.getElementById('cine')?.dataset.base; return u.origin === location.origin && base !== undefined && (u.pathname === base || u.pathname.startsWith(base + '/')) && !/\.\w+$/.test(u.pathname) ? u : null; };
const fetched = (u) => { const k = u.pathname; if (!kept.has(k)) kept.set(k, fetch(k).then(async (r) => { if (!r.ok || !/html/.test(r.headers.get('content-type'))) throw new Error(r.status); const d = new DOMParser().parseFromString(await r.text(), 'text/html'); if (!d.getElementById('main') || !d.getElementById('cine')) throw new Error('not a page of this site'); d.querySelectorAll('noscript').forEach((e) => e.remove()); return d; }).catch((e) => { kept.delete(k); throw e; })); return kept.get(k); };
const keep = () => history.replaceState({ ...history.state, y: scrollY }, '');

// the mandala travels with the temple: where it stood on the last page, and from there to its place on the next
const place = (e) => { const s = getComputedStyle(e), m = new DOMMatrix(s.transform), b = e.getBoundingClientRect(); return b.width && s.visibility !== 'hidden' ? { x: b.x + b.width / 2, y: b.y + b.height / 2, size: e.offsetWidth * Math.hypot(m.a, m.b), turn: Math.atan2(m.b, m.a), e: m.e, f: m.f } : null; };
let carried = () => {};
function carry(a, e) {
  carried(); const b = a && place(e); if (!b) return; const k = a.size / b.size, dx = a.x - b.x - (k - 1) * b.e, dy = a.y - b.y - (k - 1) * b.f, spin = a.turn - b.turn, began = performance.now(); let on = true;
  const end = carried = () => { on = false; e.style.translate = e.style.scale = e.style.rotate = ''; }, step = () => { if (!on) return; const t = Math.min(1, (performance.now() - began) / GLIDE), r = 1 - ease(t); if (t >= 1) return end(); e.style.translate = `calc(-50% + ${dx * r}px) calc(-50% + ${dy * r}px)`; e.style.scale = 1 + (k - 1) * r; e.style.rotate = `${spin * r}rad`; requestAnimationFrame(step); }; step();
}

async function go(u, { back = false, y = 0 } = {}) {
  const mine = ++trip; let doc; if (!back) keep();
  // the words leave, and the temple stays exactly as it is until the next page is in place. Home's walk keeps running until then
  const cine = document.getElementById('cine'), base = cine.dataset.base, home = !!document.getElementById('walk'), toHome = [base, `${base}/te`].includes(u.pathname.replace(/\/$/, '')), inside = ['day', 'hall'].includes(stage.live.scene()) || (toHome && y > 0);
  root.classList.remove('arriving', 'arrived', 'fromwalk'); root.classList.add('leaving'); root.classList.toggle('dip', inside);
  try { [doc] = await Promise.all([fetched(u), wait(LEAVE)]); } catch { location.href = u.href; return; }
  if (mine !== trip) return; if (stage.dead) { location.href = u.href; return; }
  // swap everything but the temple
  const ring = place(home ? document.querySelector('.stage .mandala') : cine.querySelector('.ring'));
  if (home) { const look = (q) => getComputedStyle(document.querySelector(q)), sky = look('.stage .sky'), shade = look('.stage .shade'), wash = cine.querySelector('.wash'), over = cine.querySelector('.over'); wash.style.background = inside ? '#2a0313' : sky.background; wash.style.transitionDelay = inside ? '.6s' : ''; over.style.background = inside ? 'none' : shade.background; cine.style.setProperty('--over', shade.opacity); cine.classList.add('fromhome'); if (!toHome) root.classList.add('cine-on', 'fromwalk'); }
  const win = !home && toHome && !inside && document.querySelector('.win'), dark = win && (innerWidth / innerHeight > .8 || scrollY < 40) ? getComputedStyle(win, '::before').backgroundImage : '';
  off(); if (!back) { history.pushState({ y: 0 }, '', u.href); }
  document.title = doc.title; root.lang = doc.documentElement.lang; document.body.className = doc.body.className; for (const q of ['meta[name=description]', 'link[rel=canonical]']) { const a = document.head.querySelector(q), b = doc.head.querySelector(q); if (a && b) a.replaceWith(b.cloneNode()); }
  // the header stays too: only the marked page and the language link change
  const top = (d) => d.querySelector('.site > header'), was = top(document), next = top(doc), same = was.querySelector('.id').textContent === next.querySelector('.id').textContent;
  if (same) { [...was.querySelectorAll('nav a')].forEach((a, i) => { const v = next.querySelectorAll('nav a')[i].getAttribute('aria-current'); v ? a.setAttribute('aria-current', v) : a.removeAttribute('aria-current'); }); was.querySelector('.lang').setAttribute('href', next.querySelector('.lang').getAttribute('href')); } else was.replaceChildren(...document.importNode(next, true).childNodes);
  for (const q of ['.skip', '#main', '.site > footer']) document.querySelector(q).replaceWith(document.importNode(doc.querySelector(q), true));
  root.classList.remove('leaving'); root.classList.add('arriving'); if (inside) stage.cut(); else stage.glide(GLIDE);
  const spot = u.hash && document.getElementById(decodeURIComponent(u.hash.slice(1))); scrollTo({ top: 0, behavior: 'instant' }); off = start(); if (y) scrollTo({ top: y, behavior: 'instant' }); else if (spot && !document.getElementById('walk')) spot.scrollIntoView({ behavior: 'instant' });
  document.body.tabIndex = -1; document.body.focus({ preventScroll: true }); document.body.addEventListener('blur', () => document.body.removeAttribute('tabindex'), { once: true }); document.getElementById('told').textContent = doc.title;      // keyboard and screen readers begin at the top of the new page
  if (dark) { const e = document.createElement('div'); e.className = 'shade'; e.style.background = dark; document.querySelector('.stage').append(e); e.animate({ opacity: [1, 0] }, { duration: 900, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => e.remove(); }      // the shade behind the words of the last page lifts, instead of vanishing
  requestAnimationFrame(() => { if (!inside) carry(ring, toHome ? document.querySelector('.stage .mandala') : cine.querySelector('.ring')); getComputedStyle(cine.querySelector('.wash')).opacity; getComputedStyle(cine.querySelector('.over')).opacity; cine.classList.remove('fromhome'); root.classList.remove('dip'); });
  await wait(inside ? 150 : READ); if (mine !== trip) return; root.classList.replace('arriving', 'arrived'); await wait(900); if (mine === trip && toHome) root.classList.remove('arrived', 'fromwalk');      // on the other pages they stay until the next change: taking them off makes the browser repaint the whole page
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
