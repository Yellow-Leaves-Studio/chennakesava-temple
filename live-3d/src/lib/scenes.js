// The scenes behind the other pages. Each has a mood (live.js) and camera stops from 0 (its section comes into view) to 1 (it leaves).
// eye, at = camera and what it looks at, in metres: x right, y up, z towards the street. fov = view angle. put = where on the screen that point stands, -1 to 1. t = what upright screens do instead
import { glide } from './camera.js';

/** The light outside at the temple now, by the clock in India. Sunrise and sunset at Markapuram to within about ten minutes, from the day of the year. Still.astro puts this same function in the page, so it uses nothing from outside itself */
export function hour() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, +x.value]));
  const now = p.hour * 60 + p.minute, day = (p.month - 1) * 30.4 + p.day, wave = (peak) => Math.cos((day - peak) / 58.1), rise = 371 + 29 * wave(20), set = 1093 + 38 * wave(188);
  return now < rise - 45 || now >= set + 50 ? 'eve' : now < rise + 8 ? 'dawn' : now < set - 8 ? 'street' : 'dusk';
}

export const SCENES = {
  arrive: { m: hour, K: [
    [0, { eye: [-17, 1.8, 62], at: [0, 18.5, 0], fov: 47, put: [.42, -.04], t: { eye: [-14, 1.8, 74], at: [0, 17, 0], fov: 60, put: [0, -.42] } }],
    [1, { eye: [-3.5, 1.7, 27], at: [0, 9, 0], fov: 52, put: [.36, -.02], t: { eye: [-2, 1.7, 34], at: [0, 10, 0], fov: 60, put: [0, -.1] } }]] },
  crown: { m: 'cut', K: [
    [0, { eye: [-19, 3, 44], at: [0, 21, 0], fov: 46, put: [.5, -.02], t: { eye: [-15, 3, 58], at: [0, 20, 0], fov: 62, put: [0, -.4] } }],
    [1, { eye: [-12, 7, 38], at: [0, 17, 0], fov: 46, put: [.5, 0], t: { eye: [-11, 6, 50], at: [0, 18, 0], fov: 62, put: [0, -.3] } }]] },
  // the whole temple, turning: spin = [middle, distance, height, first and last angle]
  model: { m: 'model', spin: { mid: [0, 9, -36], far: 176, up: 74, from: 24, to: 52, fov: 30, put: [.38, -.02], t: { far: 224, up: 96, fov: 36, put: [0, -.16] } } },
  climb: { m: 'cut', K: [
    [0, { eye: [15, 3, 24], at: [2, 4.5, 4], fov: 40, put: [.46, 0], t: { eye: [13, 3, 27], at: [1, 5, 4], fov: 52, put: [0, .1] } }],
    [.35, { eye: [17, 7, 23], at: [0, 9, 2], fov: 42, put: [.46, 0], t: { eye: [15, 7, 27], at: [0, 9, 2], fov: 54, put: [0, .1] } }],
    [.7, { eye: [15, 24, 25], at: [0, 23, 0], fov: 42, put: [.46, 0], t: { eye: [13, 24, 30], at: [0, 23, 0], fov: 54, put: [0, .1] } }],
    [1, { eye: [8, 41, 20], at: [0, 38, 0], fov: 40, put: [.46, 0], t: { eye: [8, 41, 24], at: [0, 37, 0], fov: 52, put: [0, .1] } }]] },
  sunlit: { m: 'hall', K: [
    [0, { eye: [0, 3.3, -34], at: [0, 3.5, -60], fov: 48, put: [.24, 0], t: { eye: [1.4, 3.15, -33], at: [2.6, 3, -60], fov: 62, put: [0, .3] } }],
    [1, { eye: [0, 2.7, -47], at: [0, 3.3, -60], fov: 46, put: [.30, 0], t: { eye: [.6, 2.9, -42], at: [1.4, 3, -60], fov: 62, put: [0, .3] } }]] },
  before: { m: 'dawn', K: [
    [0, { eye: [-36, 25, -76], at: [-1.8, 10, -44], fov: 46, put: [.2, .02], t: { eye: [-27, 25, -98], at: [0, 17, -12], fov: 58, put: [.1, 0] } }],
    [1, { eye: [-27, 13, -95], at: [-3, 9, -50], fov: 46, put: [.2, .02], t: { eye: [-17, 17, -108], at: [0, 16, -12], fov: 58, put: [.1, 0] } }]] },
  lit: { m: 'night', K: [
    [0, { eye: [-20, 3, 50], at: [0, 17.5, 0], fov: 50, put: [.42, -.02], t: { eye: [-20, 4, 66], at: [0, 17, 0], fov: 62, put: [0, -.38] } }],
    [1, { eye: [-31, 11, 55], at: [0, 18, 0], fov: 48, put: [.42, 0], t: { eye: [-30, 9, 70], at: [0, 17, 0], fov: 62, put: [0, -.3] } }]] },
  procession: { m: 'night', K: [
    [0, { eye: [-22, 4.6, 54], at: [0, 18, 0], fov: 49, put: [.42, -.02], t: { eye: [-20, 4.6, 68], at: [0, 17, 0], fov: 62, put: [0, -.38] } }],
    [.5, { eye: [-6, 2.4, 60], at: [0, 17, 0], fov: 50, put: [.42, -.02], t: { eye: [-4, 3, 74], at: [0, 17, 0], fov: 62, put: [0, -.2] } }],
    [1, { eye: [19, 2.2, 44], at: [0, 14, 0], fov: 54, put: [.42, 0], t: { eye: [18, 3, 58], at: [0, 15, 0], fov: 62, put: [0, -.1] } }]] },
};
const flat = (K, tall) => K.map(([a, k]) => { const q = tall ? { ...k, ...k.t } : k; return [a, [...q.eye, ...q.at, q.fov, ...q.put]]; }), never = () => false;

/** What live.js needs to draw the named scenes: s is [name, place from 0 to 1, extra turn in degrees] */
export function filmOf(names) {
  const mood = (n) => { const m = SCENES[n].m; return typeof m === 'function' ? m() : m; }, now = Object.fromEntries(names.map((n) => [n, mood(n)])), sees = {};
  for (const n of names) if (!['cut', 'hall', 'model'].includes(now[n])) (sees[now[n]] ??= []).push(...[0, .25, .5, .75, 1].map((p) => [n, p]));
  return {
    view([n, p, turn = 0], tall) {
      const o = SCENES[n].spin; if (o) { const q = tall ? { ...o, ...o.t } : o, a = (q.from + (q.to - q.from) * p + turn) * Math.PI / 180; return { m: now[n], eye: [q.mid[0] + Math.sin(a) * q.far, q.up, q.mid[2] + Math.cos(a) * q.far], at: q.mid, fov: q.fov, put: q.put }; }
      const v = glide(flat(SCENES[n].K, tall), p, never); return { m: now[n], eye: v.slice(0, 3), at: v.slice(3, 6), fov: v[6], put: v.slice(7) };
    },
    sees: Object.keys(sees).length ? sees : null, warm: names.map((n) => [n, .5]).filter((s, i) => i || names.length > 1), hall: names.some((n) => now[n] === 'hall'), cars: false,
    turn() { let changed = false; for (const n of names) { const m = mood(n), was = now[n]; if (m === was) continue; sees[m] = sees[was]; delete sees[was]; now[n] = m; changed = true; } return changed; },
  };
}
