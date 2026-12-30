// The one live temple. It is made once and stays while people move from page to page: each page only borrows the canvas and says what it wants to see.
import { pacer } from './pace.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (x) => Math.min(1, Math.max(0, x));
export const ease = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900;
let loading = null, from = null, began = 0, lasts = 1, w = 0, h = 0, drop = () => {};
const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');

export const stage = {
  room: null, live: null, dead: calm.matches || !!navigator.connection?.saveData || !document.createElement('canvas').getContext('webgl2'), phone, canvas,
  pace: pacer(phone, () => stage.fit()),
  get gliding() { return !!from; },
  /** a page takes the canvas: where to put it, and what to do if the 3D stops */
  take(box, stop) { drop = stop; if (canvas.parentElement !== box) box.append(canvas); },
  lost() { if (stage.dead) return; stage.dead = true; stage.live = null; from = null; drop(); },
  load(base, home, got, step) { return (loading ??= import('./live.js').then(async ({ makeLive }) => { const { FILM } = await import('./scenes.js'), l = await makeLive(canvas, base, { phone, home, got, step, film: FILM, lost: stage.lost }); if (!stage.dead) stage.live = l; return l; })); },
  fit(a = w, b = h) { w = a; h = b; if (stage.live && w) { stage.live.room(stage.room); stage.live.size(w, h, stage.pace.ratio, w / h <= .8); } },
  /** start moving from what is on screen now to whatever is drawn next */
  glide(ms) { from = stage.live?.hold() ?? null; began = performance.now(); lasts = ms; },
  cut() { from = null; },
  draw(s) { if (!stage.live) return; if (!from) return stage.live.draw(s); const t = clamp((performance.now() - began) / lasts), f = from; if (t >= 1) from = null; stage.live.draw(s, f, ease(t)); },
};
calm.addEventListener('change', (e) => { if (e.matches) stage.lost(); });
