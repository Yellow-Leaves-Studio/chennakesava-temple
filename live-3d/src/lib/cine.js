// The live temple behind the inner pages. One canvas stays fixed behind the page; sections marked data-scene are windows onto it, everything else covers it.
// The words never depend on it: until it is ready, and wherever it cannot run, each window shows its own still picture.
import { pacer } from './pace.js';
import { hold } from './hold.js';
const back = document.querySelector('.cine'), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
const wins = [...document.querySelectorAll('[data-scene]')].map((e) => ({ e, name: e.dataset.scene, top: 0, tall: 0 }));

async function run() {
  const cv = back.querySelector('canvas'), phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900; let live = null, dead = false, vw = 0, vh = 0, cur = scrollY, speed = 0, prev = 0, awake = false, fresh = true, busy = false, asked = false;
  const spin = hold(document.querySelector('[data-hold]'), () => { fresh = true; wake(); }, () => calm.matches), pins = [...back.querySelectorAll('.pin')].map((e) => ({ e, p: e.dataset.at.split(',').map(Number) }));
  const pace = pacer(phone, () => fit(true)), stop = () => { dead = true; live = null; root.classList.remove('cine-on'); spin?.off(); cv.style.visibility = ''; };
  function fit(force) {
    for (const w of wins) { const r = w.e.getBoundingClientRect(); w.top = r.top + scrollY; w.tall = r.height; }
    const w = back.clientWidth, h = back.clientHeight; if (live && (force === true || w !== vw || h !== vh)) live.size(w, h, pace.ratio, w / h <= .8); vw = w; vh = h; fresh = true; wake();
  }
  const near = (y, gap = 0) => wins.filter((w) => w.top < y + vh + gap && w.top + w.tall > y - gap);
  const at = (w, y) => { const from = Math.max(0, w.top - vh), to = Math.min(w.top + w.tall, root.scrollHeight - innerHeight); return Math.min(1, Math.max(0, (y - from) / Math.max(1, to - from))); };
  function draw() {
    const on = near(scrollY); if (!on.length) return; live.clear();
    on.sort((a, b) => a.top - b.top).forEach((w, i) => live.part([w.name, at(w, cur), spin?.now ?? 0], i ? w.top - scrollY : 0, i < on.length - 1 ? on[i + 1].top - scrollY : vh));
    const main = on.reduce((a, b) => { const seen = (w) => Math.min(vh, w.top + w.tall - scrollY) - Math.max(0, w.top - scrollY); return seen(b) > seen(a) ? b : a; }); if (back.dataset.view !== main.name) back.dataset.view = main.name;
    for (const { e, p } of pins) { const [x, y] = live.spot(p); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  }
  function frame(now) {
    const dt = now - prev; prev = now; if (dead || !live) { awake = false; return; } const to = scrollY;
    if (cur !== to) { if (!near(scrollY, vh).length || Math.abs(to - cur) > vh * 4) { cur = to; speed = 0; } else { const w = 13, h = Math.min(100, dt) / 1000, e = Math.exp(-w * h), d = cur - to, q = (speed + w * d) * h; cur = to + (d + q) * e; speed = (speed - w * q) * e; if (Math.abs(to - cur) < .15 && Math.abs(speed) < 2) { cur = to; speed = 0; } } fresh = true; }
    if (spin?.step(dt)) fresh = true;
    if (fresh) { if (busy && dt < 200) pace.tick(dt); fresh = false; busy = true; draw(); requestAnimationFrame(frame); } else if (spin?.held) requestAnimationFrame(frame); else { busy = false; awake = false; }
  }
  function wake() { if (live && !awake && !dead) { awake = true; prev = performance.now(); requestAnimationFrame(frame); } }
  async function load() {
    asked = true;
    try {
      const [{ makeLive }, { filmOf }] = await Promise.all([import('./live.js'), import('./scenes.js')]), film = filmOf([...new Set(wins.map((w) => w.name))]), l = await makeLive(cv, back.dataset.base, { phone, lost: stop, film }); if (dead) return;
      l.size(vw, vh, pace.ratio, vw / vh <= .8); await l.rest(); if (dead) return; live = l; cur = scrollY; fresh = true; wake(); requestAnimationFrame(() => requestAnimationFrame(() => dead || root.classList.add('cine-on')));
      if (import.meta.env.DEV || location.hash === '#probe') window.cine = { live, film, wins, redraw: () => { fresh = true; wake(); }, at: () => cur };
      setInterval(() => { if (!dead && film.turn()) { l.look(); fresh = true; wake(); } }, 30000);      // the light on Visit follows the clock while the page stays open
    } catch (e) { console.error(e); stop(); }
  }
  addEventListener('scroll', () => { if (near(scrollY).length || cur !== scrollY) wake(); }, { passive: true }); addEventListener('resize', fit); document.fonts?.ready.then(fit); new ResizeObserver(fit).observe(document.getElementById('main')); fit();
  calm.addEventListener('change', (e) => { if (e.matches) stop(); });
  // the page itself comes first: 3D is fetched after it has loaded, and only when a window is within two screens
  const begin = () => { if (!asked && !dead && near(scrollY, vh * 2).length) load(); }; const ready = () => { (window.requestIdleCallback || setTimeout)(begin, { timeout: 1200 }); addEventListener('scroll', begin, { passive: true }); };
  document.readyState === 'complete' ? ready() : addEventListener('load', ready);
}
if (back && wins.length && !calm.matches && !navigator.connection?.saveData && document.createElement('canvas').getContext('webgl2')) run();
