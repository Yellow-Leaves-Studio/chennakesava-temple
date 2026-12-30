// The camera path of the walk, written as frame lists for real.py.   node shots.mjs OUTDIR [step]   (step 8 = every 8th frame, for a quick look)
import { writeFileSync, mkdirSync } from 'node:fs';
const out = process.argv[2], step = +(process.argv[3] || 1); mkdirSync(out, { recursive: true });
// s = place in the page (1 = second chapter, and so on), camera, look-at, view angle, picture shift; p = where phones look instead
const SEG = {
  cut: { n: 112, from: 0, to: 2.42, exp: .35, spp: 14, K: [
    [0, { eye: [0, 3.2, 86], at: [0, 20.6, 0], fov: 37, sh: [0, .13] }], [.45, { eye: [10, 4, 60], at: [0, 17, 0], fov: 36, sh: [.1, 0] }],
    [1, { eye: [20, 8, 36], at: [0, 13.5, 0], fov: 40, sh: [.42, 0] }], [1.5, { eye: [23, 25, 24], at: [0, 25, 0], fov: 38, sh: [.42, 0] }],
    [2, { eye: [3.4, 41.4, 14.5], at: [0, 39.7, 0], fov: 31, sh: [.42, -.05] }], [2.42, { eye: [-6, 43.6, 14], at: [0, 39.4, 0], fov: 33, sh: [.38, -.05] }]] },
  day: { n: 64, from: 2.42, to: 3.42, exp: .35, spp: 14, K: [
    [2.42, { eye: [-36, 27, -74], at: [-1.8, 9, -48], p: [.6, 9.3, -60], fov: 44, sh: [.04, .07] }], [3, { eye: [-29, 14, -95], at: [-3, 8.5, -52], p: [1, 9, -70], fov: 44, sh: [.02, .12] }], [3.42, { eye: [-26, 12, -94], at: [-2, 8.5, -53], p: [1, 9, -69], fov: 44, sh: [.02, .12] }]] },
  hall: { n: 72, from: 3.42, to: 4.42, exp: 2.2, texp: 2.8, spp: 18, K: [[3.42, { eye: [0, 3.1, -36.5], at: [0, 3.5, -60], fov: 46, sh: [.24, 0], t: { eye: [1.4, 3.15, -34], at: [3.4, 3, -60], fov: 43 } }], [4.42, { eye: [0, 2.95, -44], at: [0, 3.4, -60], fov: 45, sh: [.24, 0], t: { eye: [.9, 3.05, -40], at: [2.6, 3, -60], fov: 43 } }]] },
  night: { n: 40, from: 4.42, to: 5.5, exp: .4, spp: 20, K: [[4.42, { eye: [-20, 3.6, 46], at: [0, 17, 0], fov: 52, sh: [.38, 0], t: { eye: [-25, 4.6, 57] } }], [5, { eye: [-24, 5, 52], at: [0, 18, 0], fov: 48, sh: [.4, -.02], t: { eye: [-30, 6.2, 65] } }], [5.5, { eye: [-28, 10, 56], at: [0, 17.4, -3], fov: 46, sh: [.38, 0], t: { eye: [-35, 12, 70] } }]] },
};
const mix = (a, b, t) => a + (b - a) * t, r3 = (v) => v.map((x) => +x.toFixed(4));
// One glide through the waypoints: it rests only where a chapter's words are read (whole numbers), and never stops in between
function cam(K, s, tall) {
  const keys = K.map(([a, k]) => { const q = tall ? { ...k, ...k.t } : k; return [a, [...q.eye, ...((tall && q.p) || q.at), q.fov, ...q.sh]]; });      // t, p = what phones do instead
  let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= s) i++;
  const slope = (n, c) => (keys[n + 1][1][c] - keys[n][1][c]) / (keys[n + 1][0] - keys[n][0]);
  const speed = (n, c) => { const a = keys[n][0]; if (Number.isInteger(a)) return 0; if (n === 0) return slope(0, c) * .6; if (n === keys.length - 1) return slope(n - 1, c) * .6; const l = slope(n - 1, c), m = slope(n, c); return l * m <= 0 ? 0 : Math.sign(l) * Math.min((Math.abs(l) + Math.abs(m)) / 2, 3 * Math.abs(l), 3 * Math.abs(m)); };
  const [a, x] = keys[i], [b, y] = keys[i + 1], d = b - a, t = Math.min(1, Math.max(0, (s - a) / d)), t2 = t * t, t3 = t2 * t;
  const v = x.map((_, c) => (2 * t3 - 3 * t2 + 1) * x[c] + (t3 - 2 * t2 + t) * d * speed(i, c) + (3 * t2 - 2 * t3) * y[c] + (t3 - t2) * d * speed(i + 1, c));
  let eye = v.slice(0, 3), at = v.slice(3, 6), fov = v[6], sh = v.slice(7);
  if (tall) { const inside = s >= 3.42 && s < 4.42, court = s >= 2.42 && s < 3.42; sh = [0, inside ? 0 : court ? .1 : s >= 4.42 ? .28 : mix(.02, -.24, Math.min(1, s / .6))]; fov = Math.min(74, fov * (inside ? 1.35 : court ? 1.12 : s < .5 ? 1.42 : 1.5)); }
  return [r3(eye), r3(at), +fov.toFixed(3), r3(sh)];
}
// How each picture has to slide, turn and stretch to land on the next one, worked out from where solid points of the temple fall in both.
// The site uses this to move smoothly between pictures instead of needing hundreds more of them.
const box = (xs, ys, zs) => xs.flatMap((x) => ys.flatMap((y) => zs.map((z) => [x, y, z]))), tower = [0, 6, 12, 18, 24, 30, 36, 40].flatMap((y) => { const k = 1 - y / 40 * .45; return box([-10 * k, -5 * k, 0, 5 * k, 10 * k], [y], [7 * k, 0]); });
export const POINTS = { cut: tower, night: tower, day: [...box([-9, -4, 1, 6], [0, 5, 10, 16], [-76, -66, -56]), ...box([-8, 0, 8], [0, 5, 8], [-46, -34]), ...box([-9, 0, 9], [10, 20, 30], [0])], hall: [...box([-6, -3, 3, 6], [0, 2, 4, 6], [-60, -56, -52]), ...box([-3, 0, 3], [0, 3, 6], [-61])] };
export function project([eye, at, fov, sh], p, aspect) {
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => a.map((v) => v / Math.hypot(...a));
  const f = unit(sub(at, eye)), rt = unit(cross(f, [0, 1, 0])), up = cross(rt, f), d = sub(p, eye), z = dot(d, f), k = .5 / Math.tan(fov * Math.PI / 360);
  return z < 1 ? null : [k * dot(d, rt) / z + sh[0] / 2 * aspect, -k * dot(d, up) / z - sh[1] / 2];                 // from the middle of the picture, in picture heights, down is positive
}
export function warp(a, b, pts, aspect) {
  const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [[0, 0], [0, 0], [0, 0]]; let n = 0;
  for (const p of pts) { const q = project(a, p, aspect), w = project(b, p, aspect); if (!q || !w || Math.abs(q[0]) > aspect * .55 || Math.abs(q[1]) > .55) continue; n++; const u = [q[0], q[1], 1]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) m[i][j] += u[i] * u[j]; for (let j = 0; j < 2; j++) v[i][j] += u[i] * w[j]; } }
  if (n < 5) return [1, 0, 0, 0, 1, 0];
  for (let i = 0; i < 3; i++) m[i][i] += 1e-6;
  const det = (c) => c[0][0] * (c[1][1] * c[2][2] - c[1][2] * c[2][1]) - c[0][1] * (c[1][0] * c[2][2] - c[1][2] * c[2][0]) + c[0][2] * (c[1][0] * c[2][1] - c[1][1] * c[2][0]), D = det(m);
  return [0, 1].flatMap((j) => [0, 1, 2].map((c) => +(det(m.map((row, i) => row.map((x, k) => (k === c ? v[i][j] : x)))) / D).toFixed(5)));
}
// Space the pictures by how far things move on screen, not by scroll, so no step is a jump. Both screen sizes share the spacing.
const far = (m, asp) => { let q = 0; for (const [u, v] of [[-.5, -.4], [.5, -.4], [0, 0], [-.5, .4], [.5, .4]]) q += Math.hypot(m[0] * u * asp + m[1] * v + m[2] - u * asp, m[3] * u * asp + m[4] * v + m[5] - v); return q / 5; };
const places = Object.fromEntries(Object.entries(SEG).map(([mode, g]) => {
  const M = 600, len = [0], S = (i) => (i >= M ? g.to - 1e-6 : g.from + (g.to - g.from) * i / M);
  for (let i = 1; i <= M; i++) len.push(len[i - 1] + 2e-4 + Math.max(...[[false, 1920 / 1080], [true, 900 / 1900]].map(([t, asp]) => far(warp(cam(g.K, S(i - 1), t), cam(g.K, S(i), t), POINTS[mode], asp), asp) * (t ? .8 : 1))));
  let k = 0; return [mode, [...Array(g.n)].map((_, n) => { const want = len[M] * n / (g.n - 1); while (k < M && len[k + 1] < want) k++; return +(k >= M ? g.to : S(k + (want - len[k]) / (len[k + 1] - len[k]))).toFixed(4); })];
}));
const moves = { places };
for (const [size, w, h] of [['wide', 1920, 1080], ['tall', 900, 1900]]) for (const [mode, g] of Object.entries(SEG)) {
  const shots = []; for (let i = 0; i < g.n; i += step) { let s = places[mode][i]; if (i === g.n - 1) s -= 1e-6; shots.push([`${size}-${mode}-${String(i).padStart(3, '0')}`, ...cam(g.K, s, size === 'tall')]); }
  if (step === 1) moves[`${size}/${mode}`] = shots.slice(1).map((b, i) => warp(shots[i].slice(1), b.slice(1), POINTS[mode], w / h));
  writeFileSync(`${out}/${size}-${mode}.json`, JSON.stringify({ mode, w, h, spp: g.spp, exp: (size === 'tall' && g.texp) || g.exp, rest: +(process.env.REST ?? .5), shots }));
}
if (step === 1) writeFileSync(`${out}/../moves.json`, JSON.stringify(moves));
