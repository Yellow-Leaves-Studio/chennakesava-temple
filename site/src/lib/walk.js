// The moving walk on Home. Blender drew every frame beforehand; scrolling chooses which one to show.
import { makeFilm, GRID } from './film.js';
import WALK from '../data/walk.json';                                      // made with the pictures: where each one sits in the walk, and how it slides into the next
const PLACE = WALK.places, N = Object.fromEntries(Object.entries(PLACE).map(([k, v]) => [k, v.length]));
const PART = [['cut', 0, 2.42], ['day', 2.42, 3.42], ['hall', 3.42, 4.42], ['night', 4.42, 5.5]];
const root = document.documentElement, walk = document.getElementById('walk'), body = document.body;
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (t) => t * t * (3 - 2 * t);
// colours of the drawn sky and place of the mandala: chapter, three colours, [x in vw, y in vh, size]
const SKY = [
  [0, [0x6d0930, 0xb81249, 0xf0a13a], [0, 0, 1]], [.45, [0x7d0b36, 0xc4154c, 0xf08a2b], [6, 2, 1.05]], [.9, [0xe59a06, 0xf8bd12, 0xffdf85], [22, 0, 1]], [1.5, [0xe59a06, 0xf8bd12, 0xffdf85], [22, 6, 1.1]],
  [1.95, [0x5c0828, 0x9d0f40, 0xc9452f], [19, 4, .95]], [2.5, [0x5c0828, 0x9d0f40, 0xc9452f], [17, 4, 1]]];
const FOCUS = [[0, .5], [.45, .54], [1, .71], [2.41, .7], [2.42, .2], [3.419, .16], [3.42, .62], [4.419, .62], [4.42, .68], [5.5, .69]];   // which part of the picture must stay in view on narrower screens

function run() {
  const $ = (q) => walk.querySelector(q), film = $('.film'), ink = makeFilm(film, () => root.classList.remove('live')); if (!ink) { root.classList.remove('live'); return; }   // no graphics chip to draw with: the still pictures stay
  const chapters = [...walk.querySelectorAll('.ch')], rail = $('.rail'), num = $('.num'), come = document.getElementById('visit'), sky = $('.sky'), mandala = $('.mandala'), word = $('.word'), veil = $('.veil'), shade = $('.shade'), poster = $('.poster');
  let vw, vh, tall, size, marks, end, cur, dirty = true, visible = true;
  const store = new Map(), bitmaps = new Map(), busy = new Set(); let queue = [], loading = 0, decoding = 0;

  let top = 0;
  function measure() {
    top = walk.offsetTop;
    vw = walk.clientWidth; vh = $('.stage').clientHeight; const t = vw / vh <= .8; dirty = true;
    if (t !== tall) { tall = t; size = t ? 'tall' : 'wide'; bitmaps.forEach((b) => b.drop()); bitmaps.clear(); queue = []; plan(true); }
    const d = Math.min(devicePixelRatio || 1, Math.max(1, (t ? 1900 : 1080) / vh)); film.width = Math.round(vw * d); film.height = Math.round(vh * d);   // no larger than the pictures themselves
    marks = chapters.map((c, i) => (i ? c.offsetTop + innerHeight * .6 : 0)); marks.push(chapters.at(-1).offsetTop + chapters.at(-1).offsetHeight - innerHeight); end = walk.offsetTop + walk.offsetHeight - 60;
  }
  const place = () => { const y = scrollY - top; for (let i = 1; i < marks.length; i++) if (y < marks[i]) return i - 1 + ((y - marks[i - 1]) / (marks[i] - marks[i - 1])) * (i === marks.length - 1 ? .5 : 1); return 5.5; };
  const part = (s) => PART.find(([, , e]) => s < e) || PART[3];
  const at = (s) => { const [p] = part(s), l = PLACE[p]; let i = 0; while (i < l.length - 2 && l[i + 1] <= s) i++; return [p, i + clamp((s - l[i]) / (l[i + 1] - l[i]))]; };   // which part, and how far through its pictures (3.4 = between the 4th and 5th)

  // fetch: the part on screen first, every eighth frame, then the gaps; the next part's outline after that
  function plan(force) {
    const [p] = at(cur ?? 0), key = size + p; if (!force && key === plan.key) return; plan.key = key; queue = [];
    const n = PART.findIndex((x) => x[0] === p), add = (q, steps) => { for (const st of steps) for (let i = 0; i < N[q]; i += st) { const k = `${size}/${q}-${String(i).padStart(3, '0')}`; if (!store.has(k) && !queue.includes(k)) queue.push(k); } };
    add(p, [8]); if (PART[n + 1]) add(PART[n + 1][0], [8]); add(p, [4, 2, 1]); if (PART[n + 1]) add(PART[n + 1][0], [4, 2, 1]); if (PART[n - 1]) add(PART[n - 1][0], [4, 2, 1]); pump();     // the next scene is complete before anyone reaches it
  }
  function pump() {
    while (loading < 6 && queue.length) {
      const k = queue.shift(); if (store.has(k)) continue; store.set(k, null); loading++;
      fetch(`${walk.dataset.src}${k}.avif`).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => { store.set(k, b); dirty = true; }).catch(() => store.delete(k)).finally(() => { loading--; pump(); });
    }
  }
  // keep a few decoded pictures around the current one, more of them in the direction of travel
  const name = (p, j) => `${size}/${p}-${String(j).padStart(3, '0')}`;
  function pick(p, f, dir) {
    const i = Math.round(f), near = tall ? 9 : 12, want = []; let lo = -1, hi = -1;
    for (let d = 0; d < 14; d++) for (const j of d ? (d % 3 ? [i + d * dir] : [i + d * dir, i - d * dir / 3]) : [i]) if (j >= 0 && j < N[p] && want.length < near && store.get(name(p, j)) && !want.includes(name(p, j))) want.push(name(p, j));
    const n = PART.findIndex((q) => q[0] === p), door = (q, js) => js.forEach((j) => { const k = name(q, j); if (store.get(k)) want.push(k); });      // close to a change of scene: have the first pictures beyond it ready, or the walk stops for a moment at the door
    if (f > N[p] - 12 && PART[n + 1]) door(PART[n + 1][0], [0, 1, 2, 3]); if (f < 11 && n) { const l = N[PART[n - 1][0]]; door(PART[n - 1][0], [l - 1, l - 2, l - 3, l - 4]); }
    for (let j = Math.floor(f); j >= 0 && lo < 0; j--) if (bitmaps.has(name(p, j))) lo = j;
    for (let j = Math.ceil(f); j < N[p] && hi < 0; j++) if (bitmaps.has(name(p, j))) hi = j;
    for (const k of want) if (!bitmaps.has(k) && !busy.has(k) && decoding < 3) {
      busy.add(k); decoding++; createImageBitmap(store.get(k), { premultiplyAlpha: 'premultiply' }).then((b) => { if (k.startsWith(size)) { bitmaps.set(k, ink.picture(b)); dirty = true; } else b.close(); }).catch(() => root.classList.remove('live')).finally(() => { busy.delete(k); decoding--; });
    }
    if (bitmaps.size > near + 12) for (const [k, b] of bitmaps) if (!want.includes(k) && k !== name(p, lo) && k !== name(p, hi) && bitmaps.size > near + 10) { b.drop(); bitmaps.delete(k); }
    return [lo, hi];
  }
  const keyed = (rows, s, f) => { let i = 0; while (i < rows.length - 2 && rows[i + 1][0] <= s) i++; const a = rows[i], b = rows[i + 1]; return f(a, b, clamp((s - a[0]) / (b[0] - a[0]))); };
  const hex = (a, b, t) => `rgb(${[16, 8, 0].map((q) => Math.round(mix(a >> q & 255, b >> q & 255, t)))})`;

  // slide picture j to where the camera is at f, following the camera's real path. [a, b, c, d, e, f]: x = ax + by + c, y = dx + ey + f, from the middle, in picture heights
  const ID = [1, 0, 0, 0, 1, 0], some = (m, t) => m.map((v, i) => ID[i] + (v - ID[i]) * t);
  const then = (m, q) => [m[0] * q[0] + m[1] * q[3], m[0] * q[1] + m[1] * q[4], m[0] * q[2] + m[1] * q[5] + m[2], m[3] * q[0] + m[4] * q[3], m[3] * q[1] + m[4] * q[4], m[3] * q[2] + m[4] * q[5] + m[5]];
  const undo = ([a, b, c, d, e, f]) => { const q = a * e - b * d; return [e / q, -b / q, (b * f - c * e) / q, -d / q, a / q, (c * d - a * f) / q]; };
  function slide(p, j, f) {
    const steps = WALK[`${size}/${p}`]; let m = ID;
    if (f >= j) { const n = Math.floor(f); for (let k = j; k < n; k++) m = then(steps[k], m); return f > n ? then(some(steps[n], f - n), m) : m; }
    const n = Math.ceil(f); for (let k = j - 1; k >= n; k--) m = then(undo(steps[k]), m); return n > f ? then(some(undo(steps[n - 1]), n - f), m) : m;
  }
  // how far each grid point travels to the next picture and to the one before, worked out from the 3D model (made by flow.mjs). Until it has loaded, slide() does the job
  const flows = {};
  function flow(p, j, back) {
    const g = flows[size]; if (g === undefined) { flows[size] = null; const z = size; fetch(`${walk.dataset.src}${z}/flow.bin`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((b) => { flows[z] = b; dirty = true; }).catch(() => {}); }
    if (!g) return null;
    let n = 0, all = 0; for (const [q] of PART) { if (q === p) n = all; all += N[q]; }
    const k = (n + j) * 2 + back, c = GRID[size][0] * GRID[size][1] * 2; return [new Float32Array(g, 0, all * 2)[k], new Int8Array(g, all * 8 + k * c, c)];
  }
  function mover(p, j, f) {
    const d = f - j, g = d && Math.abs(d) <= 1 ? flow(p, j, d < 0 ? 1 : 0) : null;
    if (g) { const k = Math.abs(d) * g[0] / 127, q = g[1]; return (x, y, i) => [x + q[2 * i] * k, y + q[2 * i + 1] * k]; }
    const m = d ? slide(p, j, f) : ID; return (x, y) => [m[0] * x + m[1] * y + m[2], m[3] * x + m[4] * y + m[5]];
  }
  let drawn = '', before = {}, rest = 0;                                                                           // rest: 0 while moving, 1 when standing still
  const put = (key, v, f) => { if (before[key] !== v) { before[key] = v; f(v); } };                                 // touch the page only when something changed
  function draw(s, dir) {
    const [p, f] = at(s), [lo, hi] = pick(p, f, dir), fx = keyed(FOCUS, s, (a, b, t) => mix(a[1], b[1], t)), mark = `${size}${p}${lo},${hi},${f.toFixed(3)},${rest.toFixed(2)}`;
    if ((lo >= 0 || hi >= 0) && (mark !== drawn || dirty)) {
      const W = film.width, H = film.height, cut = p === 'cut';
      const lay = (j, a, still, add) => {
        const b = bitmaps.get(name(p, j)), z = (cut && !tall ? H / b.height : Math.max(W / b.width, H / b.height)), w = b.width * z, h = b.height * z;
        ink.lay(size, b, (W - w) * (tall ? .5 : fx), (H - h) / 2, w, h, a, still ? (x, y) => [x, y] : mover(p, j, f), add);
      };
      ink.clear();
      const close = hi - lo <= 4 && lo >= 0 && hi > lo, u = close ? (f - lo) / (hi - lo) : 0, t = mix(smooth(u), u < .5 ? 0 : 1, smooth(rest)), one = lo < 0 ? hi : hi < 0 || f - lo <= hi - f ? lo : hi;
      if (!close || t < .004 || t > .996) { const j = close ? (t < .5 ? lo : hi) : one; if (!cut) lay(j, 1, true); lay(j, 1); }
      else if (cut) { lay(lo, 1 - t, false, true); lay(hi, t, false, true); }                                       // see-through pictures: a true mix of the two
      else { lay(lo, 1, true); lay(lo, 1); lay(hi, t); }
      drawn = mark; poster.style.visibility = 'hidden';
    }
    dirty = false;
    const [c, m] = keyed(SKY, s, (a, b, t) => { t = smooth(t); return [a[1].map((q, j) => hex(q, b[1][j], t)), a[2].map((q, j) => mix(q, b[2][j], t))]; });
    put('sky', `linear-gradient(${c[0]},${c[1]} 52%,${c[2]} 90%)`, (v) => (sky.style.background = v));
    mandala.style.transform = `translate(${tall ? 0 : m[0]}vw,${m[1]}vh) rotate(${(s * 42).toFixed(2)}deg) scale(${m[2]})`; mandala.style.visibility = p === 'cut' ? '' : 'hidden';
    word.style.opacity = clamp(1 - s * 3.2); word.style.transform = `translateY(${-s * vh * .4}px)`;
    const g = ['#b81249', '#f8bd12', '#8a0d3a', '#1c0a10', '#14060c', '#14060c'][clamp(Math.round(s), 0, 5)], on = clamp(1.5 - Math.abs(s - Math.round(s)) * 4) * (Math.round(s) > 0);
    put('shade', tall ? `linear-gradient(transparent 40%,${g} 76%)` : p === 'cut' ? 'none' : p === 'day' ? 'linear-gradient(transparent 38%,#1c0a10e0 96%)' : `linear-gradient(90deg,${g}e6,${g}8c 32%,transparent 62%)`, (v) => (shade.style.background = v)); shade.style.opacity = on;
    const v = [2.42, 3.42, 4.42].map((q) => (s - q) / .13).find((q) => Math.abs(q) < 1); veil.style.translate = v === undefined ? '0 130%' : `0 ${-v * 118}%`;
    chapters.forEach((e, j) => { const o = j ? clamp(1.7 - Math.abs(s - j) * 5) : clamp(1 - s * 4), h = e.querySelector('.hold'); if (j === 5 && s > 5) { return; } h.style.opacity = o; h.style.pointerEvents = o > .3 ? '' : 'none'; });
    put('num', clamp(Math.round(1 + (s - .8) / .5 * 8), 1, 9), (v) => (num.textContent = v));
    const past = scrollY > end, near = past ? 6 : clamp(Math.round(s), 0, 5);
    put('head', `${past || (s > .68 && s < 1.72) || (s > 2.42 && s < 3.42)}${past}${near}`, () => {
      body.classList.toggle('ink', past || (s > .68 && s < 1.72) || (s > 2.42 && s < 3.42)); body.classList.toggle('past', past); rail.hidden = past;
      [...rail.children].forEach((e, j) => (j === near ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current')));
    });
  }
  measure(); cur = Math.min(place(), 5.5 - 1e-4); addEventListener('resize', measure); document.fonts?.ready.then(measure);
  new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: '200px' }).observe(walk);
  walk.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const i = chapters.findIndex((c) => `#${c.id}` === a.getAttribute('href')); scrollTo({ top: i < 0 ? come.offsetTop + walk.offsetTop : walk.offsetTop + marks[i], behavior: 'smooth' }); if (i < 0) { come.tabIndex = -1; come.focus({ preventScroll: true }); } });
  // keyboard: when focus lands on a link inside a hidden chapter, bring that chapter up
  walk.addEventListener('focusin', (e) => { const i = chapters.indexOf(e.target.closest('.ch')); if (i > 0 && Math.abs(place() - i) > .25) scrollTo({ top: walk.offsetTop + marks[i], behavior: 'auto' }); });
  // the opening lamp: leave once the first stretch is loaded and the mandala is open, or at once if someone scrolls, taps or types
  if (root.classList.contains('opening')) {
    const from = performance.now(), go = () => { clearInterval(tick); root.classList.add('ready'); setTimeout(() => root.classList.remove('opening', 'ready'), 850); ['wheel', 'touchstart', 'keydown', 'pointerdown', 'scroll'].forEach((e) => removeEventListener(e, go)); };
    const tick = setInterval(() => { const t = performance.now() - from; if (t > 3400 || (t > 2300 && [0, 8, 16, 24].every((j) => store.get(name('cut', j))))) go(); }, 100);
    ['wheel', 'touchstart', 'keydown', 'pointerdown', 'scroll'].forEach((e) => addEventListener(e, go, { passive: true }));
  }
  let prev = 0, goal = -1, since = 0, speed = 0;
  (function loop(now = 0) {
    const dt = Math.min(100, now - prev); prev = now;
    if (!root.classList.contains('live')) { body.classList.remove('ink', 'past'); return; }
    if (visible) {
      const raw = place(); if (raw !== goal) { goal = raw; since = now; }
      const to = Math.min(raw, 5.5 - 1e-4), dir = to < cur ? -1 : 1, still = now - since > 160 && to === cur, was = rest; rest = clamp(rest + dt / (still ? 260 : -120));      // standing still, the nearer picture fades in alone, so it is crisp. The view itself never jumps
      const moved = to !== cur || rest !== was || dirty || scrollY > end !== (before.past ?? false);
      if (to !== cur) {                                                       // a soft spring: the speed itself changes smoothly, so wheel clicks and slow scrolling both come out as one glide
        const w = 13, h = dt / 1000, e = Math.exp(-w * h), d = cur - to, q = (speed + w * d) * h; cur = to + (d + q) * e; speed = (speed - w * q) * e;
        if (Math.abs(to - cur) < .0003 && Math.abs(speed) < .004) { cur = to; speed = 0; }
      }
      if (moved || decoding) { before.past = scrollY > end; plan(); draw(cur, dir); }
      if (cur > 5) { const o = clamp(1 - (scrollY - top - marks[6]) / (vh * .28)); put('bye', o, () => { const h = chapters[5].querySelector('.hold'); h.style.opacity = o; h.style.pointerEvents = o > .3 ? '' : 'none'; }); } else before.bye = null;   // the last words fade before they slide under the header
    }
    requestAnimationFrame(loop);
  })();
}
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData || !window.createImageBitmap;
if (walk && !calm) {                                                        // old browsers without AVIF keep the still pictures
  const probe = new Image(); probe.onload = () => { root.classList.add('live'); run(); }; probe.onerror = () => {};
  probe.src = `${walk.dataset.src}${innerWidth / innerHeight <= .8 ? 'tall' : 'wide'}/cut-000.avif`;
}
