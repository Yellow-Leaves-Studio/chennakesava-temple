// The moving walk on Home, drawn live from the 3D model. Scrolling moves the camera; nothing is drawn while the page is still.
import { SEG } from './camera.js';
const part = (s) => Object.keys(SEG).find((k) => s < SEG[k].to) ?? 'night';
const root = document.documentElement, walk = document.getElementById('walk'), body = document.body;
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (t) => t * t * (3 - 2 * t);
// colours of the drawn sky and place of the mandala: chapter, three colours, [x in vw, y in vh, size]
const SKY = [
  [0, [0x6d0930, 0xb81249, 0xf0a13a], [0, 0, 1]], [.45, [0x7d0b36, 0xc4154c, 0xf08a2b], [6, 2, 1.05]], [.9, [0xe59a06, 0xf8bd12, 0xffdf85], [22, 0, 1]], [1.5, [0xe59a06, 0xf8bd12, 0xffdf85], [22, 6, 1.1]],
  [1.95, [0x5c0828, 0x9d0f40, 0xc9452f], [19, 4, .95]], [2.5, [0x5c0828, 0x9d0f40, 0xc9452f], [17, 4, 1]]];

// The loading screen: real progress. Four fifths is what has arrived from the network, one fifth is getting the scenes ready to draw. It leaves when every scene can be drawn, when loading fails, or when someone chooses not to wait.
function open(lift) {
  const box = document.getElementById('load'), none = { got() {}, step() {}, done() {} }; clearTimeout(window.lampOut); if (!box || !root.classList.contains('opening')) return none;
  const all = JSON.parse(box.dataset.sizes), have = {}, bar = box.querySelector('[role=progressbar]'), num = box.querySelector('.pc'), enter = box.querySelector('.enter'), began = performance.now(), least = window.lampFirst ? 1800 : 0; let made = 0, shown = 0, full = false, gone = false, prev = began, said = -1, heard = 0, at = began;
  const rest = [...document.querySelectorAll('body > .skip, .site > header, .site > footer, #main > *, #walk > *')].filter((e) => e !== box && !e.contains(box)); rest.forEach((e) => (e.inert = true));
  const goal = () => { if (full) return 1; const names = Object.keys(have), lite = names.some((n) => n.endsWith('-phone')) ? '-phone' : '', want = ['temple' + lite, 'chariot' + lite, 'town'], sum = want.reduce((q, n) => q + all[n], 0); return .02 + .78 * want.reduce((q, n) => q + Math.min(all[n], have[n] || 0), 0) / sum + .19 * made; };
  function leave() { if (gone) return; gone = true; removeEventListener('pageshow', back); rest.forEach((e) => (e.inert = false)); document.body.tabIndex = -1; document.body.focus({ preventScroll: true }); document.body.addEventListener('blur', () => document.body.removeAttribute('tabindex'), { once: true }); root.classList.add('ready', 'entering');      // keyboard and screen readers begin at the top of the page
    measureLater(); lift(); setTimeout(() => root.classList.remove('opening', 'ready'), 950); setTimeout(() => root.classList.remove('entering'), 3000); }
  const measureLater = () => requestAnimationFrame(() => dispatchEvent(new Event('resize'))), back = (e) => { if (e.persisted) leave(); }; addEventListener('pageshow', back);
  (function tick() {
    if (gone) return; const now = performance.now(), h = Math.min(100, now - prev) / 1000; prev = now; shown = Math.min(goal(), shown + Math.max(.12, (goal() - shown) * 5) * h * (full ? 2.5 : 1)); if (full && document.hidden) shown = 1;
    const n = Math.floor(shown * 100); box.style.setProperty('--open', `${(shown * 108).toFixed(1)}%`); if (n !== said) { said = n; num.textContent = n; bar.setAttribute('aria-valuenow', n); }
    if (enter.hidden && now - began > 6000) enter.hidden = false;
    if (goal() !== heard) { heard = goal(); at = now; } if (now - at > 20000) return leave();      // nothing has arrived for 20 seconds: let people in
    if (full && shown >= 1 && now - began > least) return leave(); let ran = false; const next = () => { if (!ran) { ran = true; tick(); } }; requestAnimationFrame(next); setTimeout(next, 250);      // a tab that gets no frames still finishes
  })();
  enter.addEventListener('click', leave);
  return { got: (n, b) => { have[n] = Math.max(have[n] || 0, b); }, step: (q) => { made = Math.max(made, q); }, done: () => { full = true; } };
}

async function run() {
  const $ = (q) => walk.querySelector(q), film = $('.film'), chapters = [...walk.querySelectorAll('.ch')], rail = $('.rail'), num = $('.num'), come = document.getElementById('visit'), sky = $('.sky'), mandala = $('.mandala'), word = $('.word'), veil = $('.veil'), shade = $('.shade'), poster = $('.poster');
  const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900; let live = null, whole = false, dead = false, fell = 0, speed = 0, vw, vh, tall, marks, end, cur, dirty = true, visible = true, top = 0;

  // sharpness: start modestly, go one step up only while the screen's own pace is kept, and never retry a step that failed
  const most = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2), STEPS = [1, 1.25, 1.5, 1.75, 2].filter((q) => q < most).concat(most); let step = STEPS.findIndex((q) => q >= Math.min(most, phone ? 1 : 1.5)), roof = STEPS.length - 1, times = [], pace = 1e9, skip = 20;
  function govern(dt) {
    if (skip-- > 0) return; times.push(dt); if (times.length < 45) return; const p = times.sort((a, b) => a - b)[33]; times = [];
    if (fell) { const no = p > fell * .92; fell = 0; if (no) { pace = p; roof = STEPS.length - 1; step++; skip = 30; fit(); return; } }      // fewer dots did not help: the screen itself is slower now, so accept its pace
    pace = Math.min(pace, p);
    if (p > Math.max(pace * 1.15, 9) && step) { fell = p; roof = --step; skip = 30; fit(); } else if (step < roof) { step++; skip = 30; fit(); }
  }
  const fit = () => { live?.size(vw, vh, STEPS[step], tall); dirty = true; };
  const reach = (s) => { const i = Math.min(5, Math.floor(s)); return top + marks[i] + (marks[i + 1] - marks[i]) * (s - i) / (i === 5 ? .5 : 1); };
  let spot = null, floor = 0;
  // words taller than the space under the header would never be seen whole: strong zoom, very short windows. Those get the plain page
  let started = false; const cramped = () => started && !dead && chapters.slice(1).some((c) => c.querySelector('.txt').offsetHeight + document.querySelector('header').offsetHeight + 16 > innerHeight);
  function measure() {
    const was = spot, old = floor;
    top = walk.offsetTop; const w = walk.clientWidth, h = $('.stage').clientHeight; if (w !== vw || h !== vh) { vw = w; vh = h; tall = vw / vh <= .8; fit(); }
    marks = chapters.map((c, i) => (i ? c.offsetTop + innerHeight * .6 : 0)); marks.push(chapters.at(-1).offsetTop + chapters.at(-1).offsetHeight - innerHeight); end = walk.offsetTop + walk.offsetHeight - 60; dirty = true; floor = chapters.at(-1).offsetTop;
    if (cramped()) { fallBack(); return; }
    if (was && old && Math.abs(floor - old) > 2 && !dead) { scrollTo({ top: was.past > 0 ? end + was.past : reach(was.s), behavior: 'instant' }); cur = Math.min(was.s, 5.5 - 1e-4); speed = 0; }      // the window changed shape: stay at the same place in the story
  }
  const place = () => { const y = scrollY - top; for (let i = 1; i < marks.length; i++) if (y < marks[i]) return i - 1 + ((y - marks[i - 1]) / (marks[i] - marks[i - 1])) * (i === marks.length - 1 ? .5 : 1); return 5.5; };
  const keyed = (rows, s, f) => { let i = 0; while (i < rows.length - 2 && rows[i + 1][0] <= s) i++; const a = rows[i], b = rows[i + 1]; return f(a, b, clamp((s - a[0]) / (b[0] - a[0]))); };
  const hex = (a, b, t) => `rgb(${[16, 8, 0].map((q) => Math.round(mix(a >> q & 255, b >> q & 255, t)))})`;

  // the opening move: once, as the loading screen lifts, the camera eases in to the tower
  const DRIFT = 2900; let start = 0; const drifting = (now) => { if (!start) return false; const t = clamp((now - start) / DRIFT), e = 1 - (1 - t) ** 3; live?.back(.2 * (1 - e) * clamp(1 - cur * 1.4)); if (t >= 1) start = 0; return true; };
  let before = {}, held = -1;
  const put = (key, v, f) => { if (before[key] !== v) { before[key] = v; f(v); } };                                 // touch the page only when something changed
  function draw(s) {
    if (dead) return;
    const p = part(s);
    if (live && (whole || p === 'cut')) { live.draw(s); if (held !== -2) { held = -2; film.style.visibility = ''; poster.style.visibility = 'hidden'; } }
    else { const i = clamp(Math.round(s), 0, 5); if (held !== i) { held = i; film.style.visibility = 'hidden'; poster.style.visibility = ''; poster.firstElementChild.srcset = `${walk.dataset.src}tall/still-${i}.webp`; poster.lastElementChild.src = `${walk.dataset.src}wide/still-${i}.webp`; poster.classList.toggle('fill', i > 2); } }      // until that scene is ready: its still picture
    dirty = false;
    const [c, m] = keyed(SKY, s, (a, b, t) => { t = smooth(t); return [a[1].map((q, j) => hex(q, b[1][j], t)), a[2].map((q, j) => mix(q, b[2][j], t))]; });
    put('sky', `linear-gradient(${c[0]},${c[1]} 52%,${c[2]} 90%)`, (v) => (sky.style.background = v));
    mandala.style.transform = `translate(${tall ? 0 : m[0]}vw,${m[1]}vh) rotate(${(s * 42).toFixed(2)}deg) scale(${m[2]})`; mandala.style.visibility = p === 'cut' ? '' : 'hidden';
    word.style.opacity = clamp(1 - s * 3.2); word.style.transform = `translateY(${-s * vh * .4}px)`;
    const g = ['#b81249', '#f8bd12', '#8a0d3a', '#1c0a10', '#14060c', '#14060c'][clamp(Math.round(s), 0, 5)], on = clamp(1.5 - Math.abs(s - Math.round(s)) * 4) * (Math.round(s) > 0);
    put('shade', tall ? `linear-gradient(transparent 40%,${g} 76%)` : p === 'cut' ? (vw / vh < 1.6 || vh <= 520 ? `linear-gradient(90deg,${g}f2,${g}b3 36%,transparent 62%)` : 'none') : p === 'day' && !(vh <= 520 && vw <= 960) ? 'linear-gradient(transparent 38%,#1c0a10e0 96%)' : `linear-gradient(90deg,${g}e6,${g}8c 32%,transparent 62%)`, (v) => (shade.style.background = v)); shade.style.opacity = on;
    const v = [2.42, 3.42, 4.42].map((q) => (s - q) / .13).find((q) => Math.abs(q) < 1); veil.style.translate = v === undefined ? '0 130%' : `0 ${-v * 118}%`;
    chapters.forEach((e, j) => { const o = j ? clamp(1.7 - Math.abs(s - j) * 5) : clamp(1 - s * 4), h = e.querySelector('.hold'); if (j === 5 && s > 5) { return; } h.style.opacity = o; h.style.pointerEvents = o > .3 ? '' : 'none'; });
    put('num', clamp(Math.round(1 + (s - .55) / .4 * 8), 1, 9), (v) => (num.textContent = v));
    const past = scrollY > end, near = past ? 6 : clamp(Math.round(s), 0, 5);
    put('head', `${past || (s > .68 && s < 1.72) || (s > 2.51 && s < 3.405 && !(vh <= 520 && vw <= 960))}${past}${near}`, () => {
      body.classList.toggle('ink', past || (s > .68 && s < 1.72) || (s > 2.51 && s < 3.405 && !(vh <= 520 && vw <= 960))); body.classList.toggle('past', past); rail.hidden = past;
      [...rail.children].forEach((e, j) => (j === near ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current')));
    });
  }
  measure(); 
  const toHash = () => { const i = chapters.findIndex((c) => c.id && `#${c.id}` === location.hash); if (i > 0 && !dead) scrollTo({ top: reach(i), behavior: 'instant' }); }; toHash(); if (document.readyState !== 'complete') addEventListener('load', () => setTimeout(toHash)); addEventListener('hashchange', toHash);      // an address that names a chapter opens where its words show
  cur = Math.min(place(), 5.5 - 1e-4); addEventListener('resize', measure); document.fonts?.ready.then(measure);
  new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: '200px' }).observe(walk);
  walk.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; e.preventDefault(); const i = chapters.findIndex((c) => `#${c.id}` === a.getAttribute('href')); scrollTo({ top: walk.offsetTop + (i < 0 ? come.offsetTop : dead ? chapters[i].offsetTop : marks[i]), behavior: calmNow() ? 'auto' : 'smooth' }); const to = i < 0 ? come : chapters[i]; to.tabIndex = -1; to.focus({ preventScroll: true }); });
  // keyboard: when focus lands on a link inside a hidden chapter, bring that chapter up
  walk.addEventListener('focusin', (e) => { if (dead || !e.target.matches(':focus-visible')) return; const i = chapters.indexOf(e.target.parentElement.closest('.ch')); if (i >= 0 && Math.abs(place() - i) > .1) scrollTo({ top: walk.offsetTop + marks[i], behavior: 'auto' }); });
  // the 3D stopped or never came: back to the plain page, every chapter with its own picture and its words showing, at the same place in the story
  function fallBack() {
    if (dead) return; const at = clamp(Math.round(place()), 0, 5), past = scrollY > end; dead = true; live = null; start = 0; root.classList.remove('live'); body.classList.remove('ink', 'past'); rail.hidden = false;
    [film, poster, sky, mandala, word, veil, shade, ...chapters.map((c) => c.querySelector('.hold'))].forEach((e) => e.removeAttribute('style')); poster.classList.remove('fill'); poster.firstElementChild.srcset = `${walk.dataset.src}tall/still-0.webp`; poster.lastElementChild.src = `${walk.dataset.src}wide/still-0.webp`;
    if (!past && at) scrollTo({ top: walk.offsetTop + chapters[at].offsetTop, behavior: 'instant' }); opening.done();
  }
  const opening = open(() => { if (cur < .6 && live) { live.back(.2); draw(cur); start = performance.now(); } });
  started = true; if (cramped()) fallBack(); matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => { if (e.matches) fallBack(); });
  let prev = 0, busy = false;
  function loop(now = 0) {
    const dt = now - prev; prev = now; if (dead) return; spot = { s: place(), past: scrollY - end };
    if (visible) {
      const to = Math.min(place(), 5.5 - 1e-4), moved = drifting(now) || to !== cur || dirty || scrollY > end !== (before.past ?? false);
      if (to !== cur) {                                                       // a soft spring: the speed itself changes smoothly, so wheel clicks and slow scrolling both come out as one glide
        const w = 13, h = Math.min(100, dt) / 1000, e = Math.exp(-w * h), d = cur - to, q = (speed + w * d) * h; cur = to + (d + q) * e; speed = (speed - w * q) * e;
        if (Math.abs(to - cur) < .00008 && Math.abs(speed) < .001) { cur = to; speed = 0; }
      }
      if (moved) { if (busy && live && dt < 200) govern(dt); before.past = scrollY > end; draw(cur); } busy = moved;
      if (cur > 5) { const o = clamp(1 - (scrollY - top - marks[6]) / (vh * .28)); put('bye', o, () => { const h = chapters[5].querySelector('.hold'); h.style.opacity = o; h.style.pointerEvents = o > .3 ? '' : 'none'; }); } else before.bye = null;   // the last words fade before they slide under the header
    }
    requestAnimationFrame(loop);
  }
  loop();
  // the loading screen is up; fetch three.js and the models side by side
  if (dead) return;
  try {
    const { makeLive } = await import('./live.js'), l = await makeLive(film, walk.dataset.base, { phone, got: opening.got, step: opening.step, lost: fallBack }); if (import.meta.env.DEV || location.hash === '#probe') window.temple = l;
    if (dead) return; l.size(vw, vh, STEPS[step], tall); live = l; dirty = true; await l.rest(); if (dead) return; whole = true; dirty = true; root.dataset.live = 'ready'; draw(cur); await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); setTimeout(r, 300); }); opening.done();
  } catch (e) { console.error(e); fallBack(); }                                        // the still pictures take over
}
const calmNow = () => matchMedia('(prefers-reduced-motion: reduce)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
if (walk && !calm && document.createElement('canvas').getContext('webgl2')) { root.classList.add('live'); run(); }
