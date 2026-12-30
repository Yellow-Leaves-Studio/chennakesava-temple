// Turns the chariot with the scroll. Pictures load only when it is nearly on screen, a rough set first.
import { makeFilm, GRID } from './film.js';
const N = 64, box = document.querySelector('[data-turn]'), net = navigator.connection;
if (box && !matchMedia('(prefers-reduced-motion: reduce)').matches && !net?.saveData && window.createImageBitmap) {
  const cv = box.querySelector('canvas'), stop = () => { dead = true; box.classList.remove('on'); }, pics = new Map(); let dead = false, ink, flow, cur = null, speed = 0, rest = 0, seen = false, prev = 0, on = false, awake = false, fresh = false, top = 0, tall = 1;
  const clamp = (x) => Math.min(1, Math.max(0, x)), soft = (t) => t * t * (3 - 2 * t), order = [...Array(N).keys()].sort((a, b) => (a % 8 ? 1 : 0) - (b % 8 ? 1 : 0) || a - b);
  const want = () => clamp(((innerHeight - top + scrollY) / (innerHeight + tall) - .12) / .76) * (N - 1);
  const measure = () => { top = box.getBoundingClientRect().top + scrollY; tall = box.offsetHeight; wake(); };
  // every picture is on the graphics chip before the chariot is reached, at the size shown, so nothing has to be unpacked while it turns
  function near() { let lo = Math.floor(cur), hi = Math.ceil(cur); while (lo >= 0 && !pics.has(lo)) lo--; while (hi < N && !pics.has(hi)) hi++; return [lo, hi]; }
  const mover = (j) => { const d = cur - j; if (!flow || !d || Math.abs(d) > 1) return (x, y) => [x, y]; const c = GRID.car[0] * GRID.car[1] * 2, k = j * 2 + (d < 0 ? 1 : 0), q = new Int8Array(flow, N * 8 + k * c, c), m = Math.abs(d) * new Float32Array(flow, 0, N * 2)[k] / 127; return (x, y, i) => [x + q[2 * i] * m, y + q[2 * i + 1] * m]; };
  function draw(now) {
    if (dead || !on) { awake = false; return; }
    const goal = want(), h = Math.min(60, now - prev) / 1000; prev = now; cur ??= goal;
    const w = 12, e = Math.exp(-w * h), d = cur - goal, q = (speed + w * d) * h; cur = goal + (d + q) * e; speed = (speed - w * q) * e; if (Math.abs(goal - cur) < .004 && Math.abs(speed) < .05) { cur = goal; speed = 0; }
    const still = cur === goal, was = rest; rest = clamp(rest + h / (still ? .26 : -.12));                          // standing still, the nearer picture fades in alone. The chariot itself never jumps
    const [lo, hi] = near();
    if ((lo >= 0 || hi < N) && (!still || rest !== was || fresh)) {
      fresh = false; const pair = lo >= 0 && hi < N && hi > lo && hi - lo <= 2, u = pair ? (cur - lo) / (hi - lo) : 0, t = u + (rest ? soft(rest) * ((u < .5 ? 0 : 1) - u) : 0), lay = (j, a) => ink.lay('car', pics.get(j), 0, 0, cv.width, cv.height, a, mover(j), true);
      ink.clear(); if (!pair || t < .004 || t > .996) lay(lo < 0 ? hi : hi >= N ? lo : cur - lo <= hi - cur ? lo : hi, 1); else { lay(lo, 1 - t); lay(hi, t); }
      box.classList.add('on');
    }
    if (!still || rest < 1 || fresh) requestAnimationFrame(draw); else awake = false;
  }
  function wake() { if (on && !awake && !dead && ink) { awake = true; prev = performance.now(); requestAnimationFrame(draw); } }
  async function load() {
    cv.width = Math.min(matchMedia('(pointer: coarse)').matches ? 600 : 780, Math.round(box.clientWidth * Math.min(2, devicePixelRatio))); cv.height = Math.round(cv.width * 1220 / 1040); ink = makeFilm(cv, stop); if (!ink) return; measure();
    const get = (f) => fetch(box.dataset.turn + f).then((r) => (r.ok ? r : Promise.reject(r.status))); get('flow.bin').then((r) => r.arrayBuffer()).then((b) => { flow = b; }).catch(() => {});
    await Promise.all([0, 1, 2, 3].map(async () => { while (order.length) { const i = order.shift(); try { const b = await createImageBitmap(await (await get(`car-${String(i).padStart(3, '0')}.avif`)).blob(), { resizeWidth: cv.width, resizeHeight: cv.height, resizeQuality: 'high', premultiplyAlpha: 'premultiply' }); if (dead) return; pics.set(i, ink.picture(b)); fresh = true; wake(); } catch { /* the still picture stays */ } } }));
  }
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !seen) { seen = true; load(); } wake(); }, { rootMargin: '120% 0px' }).observe(box);
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', measure); addEventListener('load', measure);
}
