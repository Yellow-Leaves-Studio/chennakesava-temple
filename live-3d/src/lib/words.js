// Turns times and states into words, in English and Telugu.
import { dhanurmasamOn, sunlightOn } from './status.js';

export const time = (t, te) => {
  const h = +t.slice(0, 2), m = t.slice(3), c = `${h % 12 || 12}:${m}`;
  if (!te) return t === '12:00' ? '12 noon' : `${c} ${h < 12 ? 'AM' : 'PM'}`;
  return `${h < 12 ? 'ఉదయం' : h < 16 ? 'మధ్యాహ్నం' : h < 19 ? 'సాయంత్రం' : 'రాత్రి'} ${c}`;
};

const part = (date, te, o) => new Intl.DateTimeFormat(te ? 'te-IN' : 'en-IN', { ...o, timeZone: 'UTC', numberingSystem: 'latn' }).format(new Date(`${date}T00:00:00Z`));
export const longDate = (date, te, opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) => {
  if (!te || !opts.day) return part(date, te, opts);
  // Telugu order: year, month, day, then the weekday
  const main = [opts.year && date.slice(0, 4), part(date, te, { month: opts.month }), +date.slice(8)].filter(Boolean).join(' ');
  return opts.weekday ? `${main}, ${part(date, te, { weekday: opts.weekday })}` : main;
};

const when = (s, te) => {
  if (s.inDays === 0) return time(s.until, te);
  if (s.inDays === 1) return te ? `రేపు ${time(s.until, te)}` : `${time(s.until)} tomorrow`;
  const d = longDate(s.date, te, { weekday: 'long' });
  return te ? `${d} ${time(s.until, te)}` : `${time(s.until)} on ${d}`;
};

/** One headline and one line of detail for a status. */
export function say(s, te) {
  const t = s.until && when(s, te);
  if (s.dawn) return {
    // late evening it is surely shut; in the hours before dawn nobody has confirmed it
    head: s.inDays ? (te ? `మూసి ఉంది. సాధారణంగా ${t}కి తెరుస్తారు` : `Closed. Usually opens at ${t}`)
      : (te ? `మూసి ఉండవచ్చు. సాధారణంగా ${t}కి తెరుస్తారు` : `Probably closed. Usually opens at ${t}`),
    why: s.special ? s.special[te ? 'te' : 'en'] : te ? 'ధనుర్మాసంలో పూజలు ముందే మొదలు కావచ్చు. ధ్రువీకరించలేదు.' : 'In Dhanurmasam, worship may start before dawn. Not confirmed.',
  };
  const head = {
    open: te ? `ఇప్పుడు తెరిచి ఉంది, ${t} వరకు` : `Open now, until ${t}`,
    soon: te ? `త్వరలో మూస్తారు, ${t}కి` : `Closing soon, at ${t}`,
    unsure: !t ? (te ? 'మూసి ఉండవచ్చు' : 'May be closed') : te ? `${t} వరకు మూసి ఉండవచ్చు` : `May be closed until ${t}`,
    closed: !t ? (te ? 'మూసి ఉంది' : 'Closed') : te ? `మూసి ఉంది. ${t}కి తెరుస్తారు` : `Closed. Opens at ${t}`,
  }[s.state];
  const why = s.special ? s.special[te ? 'te' : 'en']
    : s.state === 'unsure' ? (te ? 'మధ్యాహ్నం వేళల్లో వివరాల్లో తేడా ఉంది. సాయంత్రం రావడం మంచిది.' : 'Sources disagree about midday. Plan for the evening.') : '';
  return { head, why };
}

export const span = (s, te) => (te ? `${time(s.open, te)} – ${time(s.close, te)}` : `${time(s.open)} to ${time(s.close)}`);

/** The parts of a day in order: open, maybe or closed, with the closed gaps filled in. */
export function parts({ slots }) {
  return slots.flatMap((s, i) => {
    const gap = i && slots[i - 1].close < s.open ? [{ open: slots[i - 1].close, close: s.open, kind: 'closed' }] : [];
    return [...gap, { open: s.open, close: s.close, kind: s.sure ? 'open' : 'maybe' }];
  });
}

const KIND = { open: ['Open', 'తెరిచి ఉంటుంది'], maybe: ['May be closed', 'మూసి ఉండవచ్చు'], closed: ['Closed', 'మూసి ఉంటుంది'] };
export const kind = (k, te) => KIND[k][+!!te];

/** The day in one sentence. */
export function hoursLine(plan, te) {
  const p = parts(plan), open = p.filter((x) => x.kind === 'open').map((x) => span(x, te));
  if (!open.length && p.length) return te ? 'ఈ రోజు మూసి ఉండవచ్చు.' : 'May be closed all day.';
  if (!open.length) return te ? 'ఈ రోజు మూసి ఉంటుంది.' : 'Closed all day.';
  const first = p.findIndex((x) => x.kind === 'open'), mid = p.slice(first, p.findLastIndex((x) => x.kind === 'open')).find((x) => x.kind !== 'open');
  return te ? `${open.join(', ')}.${mid ? ` మధ్యలో ${mid.kind === 'maybe' ? 'మూసి ఉండవచ్చు' : 'మూసి ఉంటుంది'}.` : ''}`
    : `${open.join(' and ')}.${mid ? ` ${mid.kind === 'maybe' ? 'May be closed' : 'Closed'} in between.` : ''}`;
}

/** Around the big festival the normal hours are a weak promise, so say so. */
export function festivalNote(festival, date, te, end = '') {
  if (festival === 'on') return te ? 'బ్రహ్మోత్సవాలు జరుగుతుంటాయి. రద్దీ, వేరే సమయాలు ఉండవచ్చు.' : 'Brahmotsavam is on. Expect crowds, and hours that may differ.';
  if (festival === 'none' && date.slice(5, 7) === '04' && !(end.slice(0, 4) === date.slice(0, 4) && date > end)) return te ? 'బ్రహ్మోత్సవాలు సాధారణంగా ఏప్రిల్‌లో జరుగుతాయి. రద్దీ, వేరే సమయాలు ఉండవచ్చు.' : 'Brahmotsavam is usually in April. Expect crowds, and hours that may differ.';
  return '';
}

/** A chosen date: rows of times, then what is worth knowing. */
export function dayCard(plan, te, date, festival = 'none', ratha = '', end = '') {
  const name = (t) => (t < '12:00' ? ['Morning', 'ఉదయం'] : t < '16:00' ? ['Midday', 'మధ్యాహ్నం'] : ['Evening', 'సాయంత్రం'])[+!!te];
  const rows = parts(plan).map((x) => [name(x.open), x.kind === 'open' ? span(x, te) : `${kind(x.kind, te)}, ${span(x, te)}`]);
  if (!rows.length) rows.push([te ? 'రోజంతా' : 'All day', kind('closed', te)]);
  const notes = [];
  if (plan.special) notes.push(plan.special[te ? 'te' : 'en']);
  if (date === ratha) notes.push(te ? 'రథసప్తమి (పంచాంగం ప్రకారం): వెండి రథం బయటకు వస్తుంది. రద్దీ, వేరే సమయాలు ఉండవచ్చు.' : 'Ratha Saptami, by the calendar: the silver chariot comes out. Expect crowds, and hours that may differ.');
  const near = festivalNote(festival, date, te, end);
  if (near) notes.push(near);
  if (dhanurmasamOn(date)) notes.push(te ? 'ధనుర్మాసం: పూజలు తెల్లవారకముందే మొదలు కావచ్చు.' : 'Dhanurmasam: worship may start before dawn.');
  if (sunlightOn(date)) notes.push(te ? 'ఈ రోజుల్లో తెల్లవారుజామున సూర్యకిరణాలు స్వామివారిని తాకుతాయని చెబుతారు.' : 'The winter sunlight is said to reach the deity at dawn on this day.');
  if (!notes.length) notes.push(te ? 'పండుగ రోజుల్లో సమయాలు మారవచ్చు.' : 'Hours can differ on festival days.');
  return { title: longDate(date, te), rows, notes };
}

/** The day drawn as a bar from 5 AM to 9 PM. Decoration: the same facts are in the table. */
const short = (t, te) => time(t, te).replace(':00', '');
const FROM = 300, LENGTH = 960;
export const along = (minutes) => ((minutes - FROM) / LENGTH) * 100;
const m = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
export const bar = (plan, te) => parts(plan).map((x) => {
  const [a, b] = [x.open, x.close].map((t) => Math.min(100, Math.max(0, along(m(t))))); if (a >= b) return '';
  return `<div class="seg ${x.kind}" style="left:${a}%;width:${b - a}%"><b>${kind(x.kind, te)}</b><span>${short(x.open, te)}</span></div>`;
}).join('') + plan.slots.slice(-1).map((x) => `<span class="end" style="left:${Math.min(100, along(m(x.close)))}%">${short(x.close, te)}</span>`).join('');
