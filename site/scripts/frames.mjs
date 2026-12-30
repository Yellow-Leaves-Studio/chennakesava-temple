// Turns the Blender frames into the pictures the walk uses.
// Run: node scripts/frames.mjs FOLDER_OF_PNGS   ->  public/walk/{wide,tall}/
import { readdirSync, readFileSync, writeFileSync, mkdirSync, statSync, existsSync, copyFileSync } from 'node:fs';
import sharp from 'sharp';
const src = process.argv[2], out = new URL('../public/walk/', import.meta.url).pathname.replaceAll('%20', ' ');
const moves = JSON.parse(readFileSync(`${src}/../moves.json`)), place = moves.places;                              // where each picture sits in the walk, and how it slides into the next
writeFileSync(new URL('../src/data/walk.json', import.meta.url), JSON.stringify(moves));
const near = (p, s) => { let b = 0; place[p].forEach((v, i) => { if (Math.abs(v - s) < Math.abs(place[p][b] - s)) b = i; }); return `${p}-${String(b).padStart(3, '0')}`; };
const STILL = { 'cut-000': 0, [near('cut', 1)]: 1, [near('cut', 2)]: 2, [near('day', 3)]: 3, [near('hall', 4)]: 4, [near('night', 5)]: 5 };      // one picture for each chapter, for people who do not get the moving walk
// the chariot on its own, turning, for the Festivals page
const car = `${src}/../car/`; mkdirSync(`${out}car/`, { recursive: true });
for (const f of existsSync(car) ? readdirSync(car).filter((x) => x.endsWith('.png')) : []) {
  const to = `${out}car/${f.replace('.png', '.avif')}`; if (!existsSync(to) || statSync(to).mtimeMs < statSync(car + f).mtimeMs) await sharp(car + f).avif({ quality: 47, effort: 5 }).toFile(to);
}
const all = readdirSync(src).filter((f) => f.endsWith('.png')).sort(); let bytes = { wide: 0, tall: 0 }, i = 0;
await Promise.all([...Array(4)].map(async () => { while (i < all.length) {
  const f = all[i++], [, size, name] = f.match(/^(wide|tall)-(.+)\.png$/), dir = `${out}${size}/`, to = `${dir}${name}.avif`; mkdirSync(dir, { recursive: true });
  if (!existsSync(to) || statSync(to).mtimeMs < statSync(`${src}/${f}`).mtimeMs) await sharp(`${src}/${f}`).avif({ quality: 50, effort: 5 }).toFile(to);
  bytes[size] += statSync(to).size;
  if (name in STILL) await sharp(`${src}/${f}`).webp({ quality: 74, alphaQuality: 85 }).toFile(`${dir}still-${STILL[name]}.webp`);
} }));
for (const z of ['wide', 'tall', 'car']) copyFileSync(`${src}/../flow/${z}.bin`, `${out}${z}/flow.bin`);                           // how the pictures glide into each other: redesign/3d/blender/flow.mjs
console.log(all.length, 'frames', Object.entries(bytes).map(([k, v]) => `${k} ${(v / 1e6).toFixed(1)} MB`).join(', '));
