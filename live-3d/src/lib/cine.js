// The live temple behind the inner pages. The words scroll over it; the camera moves only a little as they do.
// The words never depend on it: until it is ready, and wherever it cannot run, the page shows its own still picture.
import { stage } from './stage.js';
import { hold } from './hold.js';
import { hour } from './scenes.js';
const root = document.documentElement;

export function startScene(win, signal) {
  const back = document.getElementById('cine'), box = back.querySelector('.cv'), name = win.dataset.scene, pins = [...win.querySelectorAll('.pin')].map((e) => ({ e, p: e.dataset.at.split(',').map(Number) }));
  let gone = false, vw = 0, vh = 0, cur = scrollY, speed = 0, prev = 0, awake = false, fresh = true, busy = false, end = 1, at = hour();
  const stop = () => { gone = true; root.classList.remove('cine-on'); spin?.off(); }, spin = hold(win.querySelector('[data-hold]'), () => { fresh = true; wake(); }, () => false);
  function fit() { end = Math.max(1, root.scrollHeight - innerHeight); const w = back.clientWidth, h = back.clientHeight; if (w !== vw || h !== vh) { vw = w; vh = h; stage.fit(w, h); } fresh = true; wake(); }
  function draw() { stage.draw([name, Math.min(1, Math.max(0, cur / end)), spin?.now ?? 0]); for (const { e, p } of pins) { const [x, y] = stage.live.spot(p); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; } }
  function frame(now) {
    if (gone || !stage.live) { awake = false; return; } const dt = now - prev, to = scrollY; prev = now;
    if (cur !== to) { const w = 13, h = Math.min(100, dt) / 1000, e = Math.exp(-w * h), d = cur - to, q = (speed + w * d) * h; cur = to + (d + q) * e; speed = (speed - w * q) * e; if (Math.abs(to - cur) < .15 && Math.abs(speed) < 2) { cur = to; speed = 0; } fresh = true; }
    if (spin?.step(dt) || stage.gliding) fresh = true;
    if (fresh) { if (busy && dt < 200) stage.pace.tick(dt); fresh = false; busy = true; draw(); requestAnimationFrame(frame); } else if (spin?.held) requestAnimationFrame(frame); else { busy = false; awake = false; }
  }
  function wake() { if (stage.live && !awake && !gone) { awake = true; prev = performance.now(); requestAnimationFrame(frame); } }
  if (stage.dead) return () => { gone = true; };
  stage.take(box, stop); const ready = !!stage.live; fit();
  if (ready) { draw(); root.classList.add('cine-on'); }
  addEventListener('scroll', wake, { passive: true, signal }); addEventListener('resize', fit, { signal }); document.fonts?.ready.then(() => gone || fit()); const eyes = new ResizeObserver(fit); eyes.observe(document.getElementById('main'));
  const clock = setInterval(() => { if (!gone && hour() !== at && stage.live) { at = hour(); if (name === 'arrive') { stage.glide(4000); fresh = true; wake(); } } }, 30000);      // the light on Visit follows the clock while the page stays open
  // the page itself comes first: 3D is fetched after it has loaded
  async function load() {
    try {
      const l = await stage.load(back.dataset.base, false); if (gone) return; vw = 0; fit(); await l.rest(false, [[name, 0], ['model', .5], ['lit', .5]]); if (gone || stage.dead) return;
      fresh = true; wake(); requestAnimationFrame(() => requestAnimationFrame(() => gone || root.classList.add('cine-on')));
    } catch (e) { console.error(e); stage.lost(); }
  }
  if (!ready) { const begin = () => gone || (window.requestIdleCallback || setTimeout)(load, { timeout: 1200 }); document.readyState === 'complete' ? begin() : addEventListener('load', begin, { signal }); }
  return () => { gone = true; eyes.disconnect(); clearInterval(clock); };
}
