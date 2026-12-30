// Turns the chariot with the scroll, by dragging, or with the two buttons. The 3D parts load only when it is nearly on screen; until then, and if they cannot run, the still picture shows.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export function startTurn(box, signal) {
 if (!navigator.connection?.saveData && document.createElement('canvas').getContext('webgl2')) {
  const cv = box.querySelector('canvas'), phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900; let car = null, dead = false, on = false, seen = false, awake = false, fresh = false, prev = 0, top = 0, tall = 1, hand = 0, cur = null, speed = 0, held = null, fling = 0;
  const clamp = (x) => Math.min(1, Math.max(0, x)), scroll = () => (calm.matches ? 25 : 40 - 50 * clamp(((innerHeight - top + scrollY) / (innerHeight + tall) - .12) / .76)), stop = () => { dead = true; car = null; box.classList.remove('on'); };
  function fit() { top = box.getBoundingClientRect().top + scrollY; tall = box.offsetHeight; if (car) { car.size(Math.min(phone ? 720 : 1300, box.clientWidth * Math.min(phone ? 1.75 : 2, devicePixelRatio || 1))); fresh = true; } wake(); }
  function frame(now) {
    if (!car || !on) { awake = false; return; }
    const h = Math.min(60, now - prev) / 1000; prev = now; if (!held && fling) { hand += fling * h; fling *= Math.exp(-3.2 * h); if (Math.abs(fling) < 2) fling = 0; }
    const goal = scroll() + hand; cur ??= goal;
    if (calm.matches) { fresh ||= cur !== goal; cur = goal; } else { const w = held ? 30 : 12, e = Math.exp(-w * h), d = cur - goal, q = (speed + w * d) * h; cur = goal + (d + q) * e; speed = (speed - w * q) * e; if (Math.abs(cur - goal) < .01 && Math.abs(speed) < .1) { fresh ||= cur !== goal; cur = goal; speed = 0; } }
    if (fresh || cur !== goal) { car.draw(cur); fresh = false; box.classList.add('on'); }
    if (cur !== goal || fling || held) requestAnimationFrame(frame); else awake = false;
  }
  function wake() { if (car && on && !awake) { awake = true; prev = performance.now(); requestAnimationFrame(frame); } }
  async function load() { try { const { makeCar } = await import('./car.js'); const c = await makeCar(cv, box.dataset.turn, { phone, lost: stop }); if (dead) { c.renderer.dispose(); c.renderer.forceContextLoss(); return; } car = c; fresh = true; fit(); } catch (e) { console.error(e); stop(); } }
  const eyes = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !seen) { seen = true; load(); } wake(); }, { rootMargin: '80% 0px' }); eyes.observe(box); signal.addEventListener('abort', () => { const c = car; dead = true; car = null; eyes.disconnect(); if (c) { c.renderer.dispose(); c.renderer.forceContextLoss(); } });      // leaving the page gives its graphics memory back
  // dragging: sideways turns it; up and down still scrolls the page on a phone
  const swing = () => 220 / box.clientWidth;
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; held = { x: e.clientX, t: e.timeStamp }; fling = 0; cv.setPointerCapture(e.pointerId); box.classList.add('held'); wake(); });
  cv.addEventListener('pointermove', (e) => { if (!held) return; const d = (e.clientX - held.x) * swing(), t = Math.max(1, e.timeStamp - held.t); hand += d; fling = calm.matches ? 0 : Math.max(-420, Math.min(420, fling * .6 + d / Math.max(8, t) * 1000 * .4)); held = { x: e.clientX, t: e.timeStamp }; wake(); });
  const drop = (e) => { if (!held) return; if (e.timeStamp - held.t > 80) fling = 0; held = null; box.classList.remove('held'); wake(); }; cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
  box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { fling = 0; hand += +b.value; wake(); }));
  addEventListener('scroll', wake, { passive: true, signal }); addEventListener('resize', fit, { signal }); addEventListener('load', fit, { signal }); if (location.hash === '#probe') window.chariot = { get car() { return car; }, set: (d) => { hand = d - scroll(); wake(); }, at: () => cur };
}
}
