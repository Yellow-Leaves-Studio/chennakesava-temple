// Single pictures for the other pages, as shot lists for real.py.   node pages.mjs OUTDIR
import { writeFileSync, mkdirSync } from 'node:fs';
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const P = {
  night: { mode: 'night', w: 2200, h: 1000, spp: 40, exp: .5, car: [0, 1200, 0], shots: [['brahmotsavam', [-23, 4.6, 52], [0, 18, 0], 47, [.5, 0]]] },      // the lit tower without the silver chariot, which belongs to another festival
  gate: { mode: 'cut', w: 1100, h: 1300, spp: 40, exp: .35, shots: [['gate', [-17, 2.6, 62], [0, 20.4, 0], 40, [0, .02]]] },
};
for (const [k, v] of Object.entries(P)) writeFileSync(`${out}/${k}.json`, JSON.stringify(v));
