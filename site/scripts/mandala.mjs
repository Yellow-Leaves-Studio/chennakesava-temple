// Draws the mandala behind the tower: rings of lotus petals around a discus, with Vishnu's four emblems
// (conch, discus, mace, lotus) in the outer ring, where the tower does not cover them.
// Run: node scripts/mandala.mjs   ->  src/assets/mandala.svg
import { writeFileSync } from 'node:fs';
const G = '#f8bd12', L = '#ffe08a', O = '#e8860c', D = '#8a0d3a', M = '#5b0a2a', R = '#c3163f';
const f = (n) => +n.toFixed(1), out = [];
const ring = (r, fill, stroke = '', w = 0) => out.push(`<circle r="${r}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${w}"` : ''}/>`);
let id = 0;
const around = (n, shape, off = 0) => { const k = `m${id++}`; out.push(`<g id="${k}">${shape}</g>`); for (let i = off ? 0 : 1; i < n; i++) out.push(`<use href="#${k}" transform="rotate(${f((i + off) * 360 / n)})"/>`); if (off) out.splice(out.findIndex((x) => x.startsWith(`<g id="${k}"`)), 1, `<defs><g id="${k}">${shape}</g></defs>`); };
// a pointed lotus petal from radius a to b, half as wide as w
const petal = (a, b, w, fill, stroke, sw = 3) => { const h = b - a; return `<path d="M0 ${-a}C${f(-w * .7)} ${f(-a - h * .12)} ${-w} ${f(-a - h * .5)} ${f(-w * .5)} ${f(-a - h * .76)}Q${f(-w * .14)} ${f(-a - h * .9)} 0 ${-b}Q${f(w * .14)} ${f(-a - h * .9)} ${f(w * .5)} ${f(-a - h * .76)}C${w} ${f(-a - h * .5)} ${f(w * .7)} ${f(-a - h * .12)} 0 ${-a}Z" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`; };
const dots = (n, r, s, fill) => around(n, `<circle cy="${-r}" r="${s}" fill="${fill}"/>`);

// outermost: flames of the discus, then a petal fringe
around(48, petal(452, 498, 15, O, G, 2.5)); around(48, petal(446, 480, 13, G, D, 2), .5);
ring(456, D, G, 4); dots(96, 444, 3.4, L);
ring(433, O, G, 3);                                                         // the wide ring for the emblems
const s = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
const conch = `<path d="M-6-44C-2-50 6-50 9-44C26-38 34-20 31-2C28 17 14 30 2 45C-1 49-6 48-6 43C-6 33-16 25-24 12C-35-6-30-32-6-44Z" fill="${L}" stroke="${D}" stroke-width="3"/><path d="M8-32C20-20 20 0 5 21C4 6 10-12 8-32Z" fill="${R}" stroke="${D}" stroke-width="2"/><path d="M-22-24Q-9-34 5-28M-27-9Q-13-20 6-14M-23 6Q-10-6 6 0M-14 19Q-6 9 4 13" stroke="${D}" stroke-width="2.4" ${s}/><path d="M-5-46L-3-55L2-50L6-56L8-46" fill="${G}" stroke="${D}" stroke-width="2"/>`;
const chakra = `<circle r="37" fill="${L}" stroke="${D}" stroke-width="3"/><circle r="29" fill="${R}" stroke="${D}" stroke-width="2"/>${[...Array(8)].map((_, i) => `<g transform="rotate(${i * 45})"><path d="M0-8Q6-18 0-28Q-6-18 0-8Z" fill="${L}"/><path d="M-9-37Q-3-44 3-52Q5-43 9-37Z" fill="${G}" stroke="${D}" stroke-width="2"/></g>`).join('')}<circle r="8" fill="${G}" stroke="${D}" stroke-width="2"/>`;
const mace = `<path d="M-4-6H4L5 40Q0 46-5 40Z" fill="${G}" stroke="${D}" stroke-width="2.6"/><path d="M-9 34H9M-7 6H7" stroke="${D}" stroke-width="5" ${s}/><path d="M0-50C20-50 27-34 23-20C20-9 10-5 0-5C-10-5-20-9-23-20C-27-34-20-50 0-50Z" fill="${L}" stroke="${D}" stroke-width="3"/><path d="M0-50C-9-38-9-18 0-5C9-18 9-38 0-50M-23-26Q0-16 23-26" fill="none" stroke="${D}" stroke-width="2.4"/><path d="M-5-50Q0-62 5-50Z" fill="${G}" stroke="${D}" stroke-width="2"/>`;
const pt = (a, l, w, c) => `<path transform="rotate(${a})" d="M0 0C${-w} ${-l * .35} ${-w * .8} ${-l * .75} 0 ${-l}C${w * .8} ${-l * .75} ${w} ${-l * .35} 0 0Z" fill="${c}" stroke="${D}" stroke-width="2.4"/>`;
const lotus = `<g transform="translate(0 24)">${pt(-78, 46, 13, '#f3a0b4')}${pt(78, 46, 13, '#f3a0b4')}${pt(-52, 56, 15, '#f3a0b4')}${pt(52, 56, 15, '#f3a0b4')}${pt(-26, 64, 16, '#f9c4cf')}${pt(26, 64, 16, '#f9c4cf')}${pt(0, 70, 17, '#fde4e6')}<path d="M-34 4Q0 22 34 4Q18-4 0-4Q-18-4-34 4Z" fill="${G}" stroke="${D}" stroke-width="2.4"/></g>`;
const E = [conch, chakra, mace, lotus], n = 16;
for (let i = 0; i < 4; i++) out.push(`<defs><g id="e${i}"><circle r="60" fill="${M}" stroke="${G}" stroke-width="4"/><circle r="53" fill="none" stroke="${O}" stroke-width="2"/>${E[i]}</g></defs>`);
around(n, petal(312, 428, 24, R, G, 3), .5);
for (let i = 0; i < n; i++) out.push(`<use href="#e${i % 4}" transform="rotate(${i * 360 / n}) translate(0 -368) scale(.93)"/>`);
ring(306, D, G, 4); dots(72, 295, 3.2, L);
ring(284, G, O, 3); around(24, petal(196, 280, 26, O, D, 3)); around(24, petal(206, 262, 14, L, R, 2)); around(24, petal(222, 281, 10, R, D, 2), .5);
ring(194, M, G, 4); dots(48, 184, 3, L); ring(174, O, G, 3);
around(16, `<path d="M0-52Q15-112 0-170Q-15-112 0-52Z" fill="${L}" stroke="${D}" stroke-width="3"/>`); ring(54, D, G, 4); around(8, petal(8, 50, 14, G, D, 2)); ring(12, L, D, 2);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-500 -500 1000 1000">${out.join('')}</svg>`;
writeFileSync(new URL('../src/assets/mandala.svg', import.meta.url), svg); console.log(svg.length, 'bytes');
