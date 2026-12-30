// Works out how every part of each picture travels to its neighbours, from the 3D model itself, so the site can glide between pictures.
// Run after render-walk.sh:  node flow.mjs FOLDER   ->  FOLDER/flow/{wide,tall}.bin   (scripts/frames.mjs then copies them to the site)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const GRID = { wide: [25, 15], tall: [13, 27], car: [27, 31] };      // the same grid as film.js in the picture version
const CAR = [1040, 1220, 64, 40, -10];                                                                         // width, height, pictures, first and last angle: the same as in render-walk.sh
const dir = `${process.argv[2]}/flow`, only = process.argv[3]; mkdirSync(dir, { recursive: true });
const B = '/Applications/Blender.app/Contents/MacOS/Blender', PARTS = ['cut', 'day', 'hall', 'night'];       // same order as PART in walk.js
execFileSync(process.execPath, ['shots.mjs', `${process.argv[2]}/spec1`, '1'], { cwd: import.meta.dirname });
for (const size of ['wide', 'tall']) for (const p of PARTS) {
  const name = `${size}-${p}`; if ((only && only !== name) || (!only && existsSync(`${dir}/${name}.npy`))) continue;
  const spec = `${dir}/${name}.json`; writeFileSync(spec, JSON.stringify({ ...JSON.parse(readFileSync(`${process.argv[2]}/spec1/${name}.json`)), flow: GRID[size] }));
  const said = execFileSync(B, ['-b', 'temple.blend', '--python-exit-code', '1', '--python', 'real.py', '--', dir, spec], { cwd: import.meta.dirname, maxBuffer: 1e9 }).toString(); console.log(said.split('\n').filter((l) => /Error|FRAME/.test(l)).join('\n'));
}
// the turning chariot
const [cw, ch, n, from, to] = CAR; if ((!only || only === 'car') && !existsSync(`${process.argv[2]}/car/flow.npy`)) console.log(execFileSync(B, ['-b', '--factory-startup', '--python-exit-code', '1', '--python', 'car.py', '--', `${process.argv[2]}/car`, ...[cw, ch, n, from, to, 1].map(String)], { cwd: import.meta.dirname, maxBuffer: 1e9, env: { ...process.env, FLOW: GRID.car.join() } }).toString().split('\n').filter((l) => /Error|FRAME/.test(l)).join('\n'));
// one file per screen size: the largest movement of each step (32-bit), then every grid point's share of it (8-bit)
const npy = (f) => { const b = readFileSync(f), at = 10 + b.readUInt16LE(8); return new Float32Array(b.buffer.slice(b.byteOffset + at, b.byteOffset + b.length)); };
if (!only || only === 'car') for (const size of only ? ['car'] : ['wide', 'tall', 'car']) {
  const c = GRID[size][0] * GRID[size][1] * 2, all = size === 'car' ? [npy(`${process.argv[2]}/car/flow.npy`)] : PARTS.map((p) => npy(`${dir}/${size}-${p}.npy`)), n = all.reduce((a, v) => a + v.length / c, 0), top = new Float32Array(n), bits = new Int8Array(n * c); let i = 0;
  for (const v of all) for (let s = 0; s < v.length; s += c, i++) { const q = v.subarray(s, s + c); let m = 0; for (const x of q) m = Math.max(m, Math.abs(x)); top[i] = m; if (m) q.forEach((x, k) => (bits[i * c + k] = Math.round(x / m * 127))); }
  writeFileSync(`${dir}/${size}.bin`, Buffer.concat([Buffer.from(top.buffer), Buffer.from(bits.buffer)])); console.log(size, n / 2, 'pictures', ((n * 4 + n * c) / 1024).toFixed(0), 'KB');
}
