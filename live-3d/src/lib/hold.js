// Turning by hand: drag sideways on the box, or press the buttons beside it. now = the extra turn in degrees, eased towards where the hand has taken it
export function hold(box, wake, calm) {
  if (!box) return null; let goal = 0, cur = 0, speed = 0, fling = 0, held = null, off = false; const buttons = [...box.parentElement.querySelectorAll('.spin button')];
  box.addEventListener('pointerdown', (e) => { if (e.button || off) return; held = { x: e.clientX, t: e.timeStamp }; fling = 0; box.setPointerCapture(e.pointerId); box.classList.add('held'); wake(); });
  box.addEventListener('pointermove', (e) => { if (!held) return; const d = (held.x - e.clientX) * 200 / Math.min(1100, box.clientWidth), t = Math.max(8, e.timeStamp - held.t); goal += d; fling = calm() ? 0 : Math.max(-300, Math.min(300, fling * .6 + d / t * 400)); held = { x: e.clientX, t: e.timeStamp }; wake(); });
  const drop = (e) => { if (!held) return; if (e.timeStamp - held.t > 80) fling = 0; held = null; box.classList.remove('held'); wake(); }; box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
  buttons.forEach((b) => b.addEventListener('click', () => { fling = 0; goal += +b.value; wake(); }));
  return {
    get now() { return cur; }, get held() { return !!held; }, off() { off = true; box.classList.remove('held'); },
    step(dt) {
      const h = Math.min(60, dt) / 1000; if (!held && fling) { goal += fling * h; fling *= Math.exp(-3.2 * h); if (Math.abs(fling) < 2) fling = 0; } if (cur === goal && !fling) return false;
      const w = held ? 30 : 10, e = Math.exp(-w * h), d = cur - goal, q = (speed + w * d) * h; cur = goal + (d + q) * e; speed = (speed - w * q) * e; if (Math.abs(cur - goal) < .01 && Math.abs(speed) < .1) { cur = goal; speed = 0; } return true;
    },
  };
}
