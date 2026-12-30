// Where each page looks at the temple from. It is one temple and one canvas on every page; a page only has its own view and light (live.js).
// Two camera stops: 0 at the top of the page, 1 at the end. Close together, so the picture stays calm while people read.
// eye, at = camera and what it looks at, in metres: x right, y up, z towards the street. fov = view angle. put = where on the screen that point stands, -1 to 1. t = what upright screens do instead
import { glide, homeView, homeSees } from './camera.js';

/** The light outside at the temple now, by the clock in India. Sunrise and sunset at Markapuram to within about ten minutes, from the day of the year. Still.astro puts this same function in the page, so it uses nothing from outside itself */
export function hour() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, +x.value]));
  const now = p.hour * 60 + p.minute, day = (p.month - 1) * 30.4 + p.day, wave = (peak) => Math.cos((day - peak) / 58.1), rise = 371 + 29 * wave(20), set = 1093 + 38 * wave(188);
  return now < rise - 45 || now >= set + 50 ? 'eve' : now < rise + 8 ? 'dawn' : now < set - 8 ? 'street' : 'dusk';
}

export const SCENES = {
  // Visit: standing in the street in front of the gate, in the light of this hour
  arrive: { m: hour, K: [
    [0, { eye: [-17, 1.8, 62], at: [0, 18.5, 0], fov: 47, put: [.44, -.04], t: { eye: [-14, 1.8, 74], at: [0, 17, 0], fov: 60, put: [0, -.42] } }],
    [1, { eye: [-9, 1.8, 54], at: [0, 17.5, 0], fov: 49, put: [.44, -.04], t: { eye: [-8, 1.8, 68], at: [0, 16.5, 0], fov: 60, put: [0, -.3] } }]] },
  // History: close to the old stone, looking up at the carving, always by day
  carving: { m: 'street', K: [
    [0, { eye: [17, 2.6, 29], at: [0, 14.5, 1], fov: 54, put: [.46, -.04], t: { eye: [15, 2.6, 36], at: [0, 14.5, 1], fov: 66, put: [0, -.3] } }],
    [1, { eye: [20, 6, 27], at: [0, 16.5, 1], fov: 54, put: [.46, -.04], t: { eye: [18, 6, 34], at: [0, 16.5, 1], fov: 66, put: [0, -.2] } }]] },
  // Festivals and Brahmotsavam: the same street on a festival night
  lit: { m: 'night', K: [
    [0, { eye: [-20, 3, 50], at: [0, 17.5, 0], fov: 50, put: [.44, -.02], t: { eye: [-20, 4, 66], at: [0, 17, 0], fov: 62, put: [0, -.38] } }],
    [1, { eye: [-25, 7, 52], at: [0, 17.8, 0], fov: 49, put: [.44, 0], t: { eye: [-24, 7, 67], at: [0, 17, 0], fov: 62, put: [0, -.3] } }]] },
  procession: { m: 'night', K: [
    [0, { eye: [3, 2.2, 58], at: [0, 17, 0], fov: 50, put: [.44, -.02], t: { eye: [3, 3, 73], at: [0, 17, 0], fov: 62, put: [0, -.38] } }],
    [1, { eye: [14, 2.2, 52], at: [0, 16.5, 0], fov: 50, put: [.44, -.02], t: { eye: [13, 3, 68], at: [0, 16.5, 0], fov: 62, put: [0, -.25] } }]] },
  // About: the whole temple, turning. spin = [middle, distance, height, first and last angle]
  model: { m: 'model', spin: { mid: [0, 9, -36], far: 176, up: 74, from: 24, to: 42, fov: 30, put: [.40, -.02], t: { far: 224, up: 96, fov: 36, put: [0, -.16] } } },
};
const flat = (K, tall) => K.map(([a, k]) => { const q = tall ? { ...k, ...k.t } : k; return [a, [...q.eye, ...q.at, q.fov, ...q.put]]; }), never = () => false;

/** What live.js needs: s is a place on the Home walk, or [scene, place from 0 to 1, extra turn in degrees] */
export const FILM = {
  view(s, tall) {
    if (typeof s === 'number') return homeView(s, tall); const [n, p, turn = 0] = s, m = typeof SCENES[n].m === 'function' ? SCENES[n].m() : SCENES[n].m;
    const o = SCENES[n].spin; if (o) { const q = tall ? { ...o, ...o.t } : o, a = (q.from + (q.to - q.from) * p + turn) * Math.PI / 180; return { m, eye: [q.mid[0] + Math.sin(a) * q.far, q.up, q.mid[2] + Math.cos(a) * q.far], at: q.mid, fov: q.fov, put: q.put }; }
    const v = glide(flat(SCENES[n].K, tall), p, never); return { m, eye: v.slice(0, 3), at: v.slice(3, 6), fov: v[6], put: v.slice(7) };
  },
  // the street views, and points on the way between them
  sees() { const n = ['arrive', 'carving', 'lit', 'procession'], at = [...n, 'model'].map((k) => [k, 0]).concat([0]), ways = at.flatMap((a, i) => at.slice(i + 1).flatMap((b) => [.25, .5, .75].map((t) => ({ between: [a, b], t })))); return { day: homeSees.day, out: [...homeSees.night, ...n.flatMap((k) => [0, .5, 1].map((p) => [k, p])), ...ways] }; },
};
