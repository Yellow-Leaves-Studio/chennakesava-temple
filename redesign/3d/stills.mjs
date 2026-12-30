// The still pictures behind Visit, Festivals, Brahmotsavam, History and About, taken from the live scenes themselves so the two match.
// Run "npm run build" and "npm run preview" in live-3d first, then: node stills.mjs [http://localhost:4332/chennakesava-temple/]
// Do this again whenever the model, the light or a camera path in live-3d/src/lib/scenes.js changes.
import { start } from './cdp.mjs'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { mkdirSync } from 'node:fs';
const site = process.argv[2] || 'http://localhost:4332/chennakesava-temple/', live = fileURLToPath(new URL('../../live-3d/', import.meta.url)), out = live + 'public/cine/', sharp = createRequire(live + 'package.json')('sharp'); mkdirSync(out, { recursive: true });
const visit = (h, t) => ['visit/', { arrive: [0, `arrive-${h}`] }, t], jobs = [visit('dawn', [6, 20]), visit('street', [10, 0]), visit('dusk', [18, 5]), visit('eve', [21, 30]), ['history/', { crown: [0, 'crown'], climb: [.3, 'climb'], sunlit: [.3, 'sunlit'] }], ['festivals/', { before: [.4, 'before'], lit: [.5, 'lit'] }], ['festivals/brahmotsavam/', { procession: [0, 'procession'] }], ['about/', { model: [0, 'model'] }]].flatMap((j) => [[...j, 'wide'], [...j, 'tall']]).map((j) => (j.length === 3 ? [j[0], j[1], null, j[2]] : j));
async function shoot([page, scenes, t, shape]) {
  const [w, h] = shape === 'wide' ? [1600, 900] : [800, 1700], c = await start({ w, h });
  try {
    if (t) await c.send('Page.addScriptToEvaluateOnNewDocument', { source: `{const D=Date,off=D.UTC(2026,11,30,${t[0]},${t[1]})-19800000-D.now();Date=class extends D{constructor(...x){x.length?super(...x):super(D.now()+off)}static now(){return D.now()+off}}}` });
    await c.go(site + page + '#probe', 300); await c.ev(`scrollTo(0,document.querySelector('[data-scene]').offsetTop)`); for (let i = 0; i < 150 && !await c.ev(`document.documentElement.classList.contains('cine-on')`); i++) await c.sleep(150);
    await c.ev(`document.head.insertAdjacentHTML('beforeend','<style>.site>*:not(main),main>*:not(.cine){visibility:hidden!important}.grab,.spin{visibility:hidden!important}html{scrollbar-width:none}</style>')`); await c.sleep(900);
    for (const [name, [p, file]] of Object.entries(scenes)) { await c.ev(`cine.live.clear();cine.live.part([${JSON.stringify(name)},${p}],0,innerHeight);document.querySelector('.cine').dataset.view=${JSON.stringify(name)}`); await c.sleep(800); await sharp(await c.png()).webp({ quality: 78, effort: 6 }).toFile(`${out}${file}-${shape}.webp`); }
  } catch (e) { console.error(page, shape, e); process.exitCode = 1; } finally { await c.stop(); }
}
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) await shoot(jobs.shift()); })); console.log('done');
