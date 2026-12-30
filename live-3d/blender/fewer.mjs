// fewer triangles for one mesh, keeping its outline and the direction of its surfaces. Called by lighter.py
import { MeshoptSimplifier as M } from '../node_modules/three/examples/jsm/libs/meshopt_simplifier.module.js';
import { readFileSync, writeFileSync } from 'node:fs';
const [d, share, err] = process.argv.slice(2), read = (k, T) => new T(new Uint8Array(readFileSync(d + k + '.bin')).buffer), I = read('i', Uint32Array), P = read('p', Float32Array), N = read('n', Float32Array); await M.ready;
// use only the points this mesh needs
const map = new Map(), used = [], J = new Uint32Array(I.length); I.forEach((v, i) => { let k = map.get(v); if (k === undefined) { k = used.length; map.set(v, k); used.push(v); } J[i] = k; });
const p = new Float32Array(used.length * 3), n = new Float32Array(used.length * 3); used.forEach((v, i) => { for (let j = 0; j < 3; j++) { p[i * 3 + j] = P[v * 3 + j]; n[i * 3 + j] = N[v * 3 + j]; } });
const [out, e] = M.simplifyWithAttributes(J, p, 3, n, 3, [.012, .012, .012], null, Math.floor(J.length * share / 3) * 3, err, ['ErrorAbsolute', 'Prune', 'Permissive']);
writeFileSync(d + 'o.bin', Buffer.from(new Uint32Array(out.map((k) => used[k])).buffer)); console.log('FEWER', J.length / 3, '->', out.length / 3, 'off by up to', e.toFixed(4), 'm');
