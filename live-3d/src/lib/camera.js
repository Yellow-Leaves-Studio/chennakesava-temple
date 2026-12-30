// The path through the temple, the same one the picture version uses (redesign/3d/blender/shots.mjs).
// s = place in the page (1 = second chapter, and so on); each stop: camera, look-at, view angle, picture shift; p, t = what phones do instead
export const SEG = {
  cut: { from: 0, to: 2.42, exp: .35, K: [
    [0, { eye: [0, 3.2, 86], at: [0, 20.6, 0], fov: 37, sh: [0, .13] }], [.45, { eye: [10, 4, 60], at: [0, 17, 0], fov: 36, sh: [.1, 0] }],
    [1, { eye: [20, 8, 36], at: [0, 13.5, 0], fov: 40, sh: [.42, 0], t: { eye: [27, 9, 49], at: [0, 17, 0] } }], [1.5, { eye: [23, 25, 24], at: [0, 25, 0], fov: 38, sh: [.42, 0] }],
    [2, { eye: [3.4, 41.4, 14.5], at: [0, 39.7, 0], fov: 31, sh: [.42, -.05] }], [2.42, { eye: [-6, 43.6, 14], at: [0, 39.4, 0], fov: 33, sh: [.38, -.05] }]] },
  day: { from: 2.42, to: 3.42, exp: .35, K: [
    [2.42, { eye: [-36, 27, -74], at: [-1.8, 9, -48], p: [.6, 9.3, -60], fov: 44, sh: [.04, .07] }], [3, { eye: [-29, 14, -95], at: [-3, 8.5, -52], p: [1, 9, -70], fov: 44, sh: [.02, .12] }], [3.42, { eye: [-26, 12, -94], at: [-2, 8.5, -53], p: [1, 9, -69], fov: 44, sh: [.02, .12] }]] },
  hall: { from: 3.42, to: 4.42, exp: 2.2, texp: 2.8, K: [[3.42, { eye: [0, 3.1, -36.5], at: [0, 3.5, -60], fov: 46, sh: [.24, 0], t: { eye: [1.4, 3.15, -34], at: [3.4, 3, -60], fov: 43 } }], [4.42, { eye: [0, 2.95, -44], at: [0, 3.4, -60], fov: 45, sh: [.24, 0], t: { eye: [.9, 3.05, -40], at: [2.6, 3, -60], fov: 43 } }]] },
  night: { from: 4.42, to: 5.5, exp: .4, K: [[4.42, { eye: [-20, 3.6, 46], at: [0, 17, 0], fov: 52, sh: [.38, 0], t: { eye: [-25, 4.6, 57] } }], [5, { eye: [-24, 5, 52], at: [0, 18, 0], fov: 48, sh: [.4, -.02], t: { eye: [-30, 6.2, 65] } }], [5.5, { eye: [-28, 10, 56], at: [0, 17.4, -3], fov: 46, sh: [.38, 0], t: { eye: [-35, 12, 70] } }]] },
};
const mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
// One smooth line through the numbers in keys: [[place, [numbers]], ...]. It rests at the places rest() names, and never stops in between
export function glide(keys, s, rest = Number.isInteger) {
  let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= s) i++;
  const slope = (n, c) => (keys[n + 1][1][c] - keys[n][1][c]) / (keys[n + 1][0] - keys[n][0]);
  const speed = (n, c) => { const a = keys[n][0]; if (rest(a)) return 0; if (n === 0) return slope(0, c) * .6; if (n === keys.length - 1) return slope(n - 1, c) * .6; const l = slope(n - 1, c), m = slope(n, c); return l * m <= 0 ? 0 : Math.sign(l) * Math.min((Math.abs(l) + Math.abs(m)) / 2, 3 * Math.abs(l), 3 * Math.abs(m)); };
  const [a, x] = keys[i], [b, y] = keys[i + 1], d = b - a, t = Math.min(1, Math.max(0, (s - a) / d)), t2 = t * t, t3 = t2 * t;
  return x.map((_, c) => (2 * t3 - 3 * t2 + 1) * x[c] + (t3 - 2 * t2 + t) * d * speed(i, c) + (3 * t2 - 2 * t3) * y[c] + (t3 - t2) * d * speed(i + 1, c));
}
function cam(K, s, tall) {
  const v = glide(K.map(([a, k]) => { const q = tall ? { ...k, ...k.t } : k; return [a, [...q.eye, ...((tall && q.p) || q.at), q.fov, ...q.sh]]; }), s);      // t, p = what phones do instead
  let fov = v[6], sh = v.slice(7);
  if (tall) { const inside = s >= 3.42 && s < 4.42, court = s >= 2.42 && s < 3.42; sh = [0, inside ? 0 : court ? .1 : s >= 4.42 ? .28 : s < 1 ? mix(.02, .18, ease(s)) : mix(.18, -.24, ease(Math.min(1, s - 1)))]; fov = Math.min(74, fov * (inside ? 1.35 : court ? 1.12 : s < 1 ? mix(1.42, 1.6, ease(s)) : s < 2.42 ? mix(1.6, 1.5, ease(Math.min(1, s - 1))) : 1.5)); }
  return { eye: v.slice(0, 3), at: v.slice(3, 6), fov, sh };
}
// where in the picture the subject stands, for screens narrower or wider than the picture
const FOCUS = { day: [.2, .16], hall: [.62, .62], night: [.68, .69] }, CUT = [[0, .5], [.45, .54], [1, .71], [2.42, .7]];
const focus = (s) => { let i = 0; while (i < 2 && CUT[i + 1][0] <= s) i++; return mix(CUT[i][1], CUT[i + 1][1], Math.min(1, (s - CUT[i][0]) / (CUT[i + 1][0] - CUT[i][0]))); };
const part = (s) => Object.keys(SEG).find((k) => s < SEG[k].to) ?? 'night', along = (m) => [0, .25, .5, .75, .999].map((t) => SEG[m].from + (SEG[m].to - SEG[m].from) * t);
/** The Home walk: the camera at place s, and the places from which the town is judged */
export const homeView = (s, tall) => { const m = part(s), g = SEG[m]; return { m, ...cam(g.K, Math.min(s, g.to - 1e-6), tall), fx: tall ? .5 : m === 'cut' ? focus(s) : mix(...FOCUS[m], (s - g.from) / (g.to - g.from)) }; };
export const homeSees = { day: along('day'), night: along('night') };
