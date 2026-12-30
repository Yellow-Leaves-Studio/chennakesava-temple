// Turns times and states into sentences, in English and Telugu.
export const time = (t, te) => {
  const h = +t.slice(0, 2), m = t.slice(3), c = `${h % 12 || 12}:${m}`;
  if (!te) return t === '12:00' ? '12 noon' : `${c} ${h < 12 ? 'AM' : 'PM'}`;
  return `${h < 12 ? 'ఉదయం' : h < 16 ? 'మధ్యాహ్నం' : h < 19 ? 'సాయంత్రం' : 'రాత్రి'} ${c}`;
};

export const longDate = (date, te, opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Intl.DateTimeFormat(te ? 'te-IN' : 'en-IN', { ...opts, timeZone: 'UTC', numberingSystem: 'latn' })
    .format(new Date(`${date}T00:00:00Z`));

const when = (s, te) => {
  if (s.inDays === 0) return time(s.until, te);
  if (s.inDays === 1) return te ? `రేపు ${time(s.until, te)}` : `${time(s.until)} tomorrow`;
  const d = longDate(s.date, te, { weekday: 'long' });
  return te ? `${d} ${time(s.until, te)}` : `${time(s.until)} on ${d}`;
};

/** One headline and one line of detail for a status. */
export function say(s, te) {
  const t = s.until && when(s, te);
  const head = {
    open: te ? `ఇప్పుడు తెరిచి ఉంది, ${t} వరకు` : `Open now, until ${t}`,
    soon: te ? `త్వరలో మూస్తారు, ${t}కి` : `Closing soon, at ${t}`,
    unsure: !t ? (te ? 'మూసి ఉండవచ్చు' : 'May be closed') : te ? `${t} వరకు మూసి ఉండవచ్చు` : `May be closed until ${t}`,
    closed: !t ? (te ? 'మూసి ఉంది' : 'Closed') : te ? `మూసి ఉంది. ${t}కి తెరుస్తారు` : `Closed. Opens at ${t}`,
  }[s.state];
  const why = s.special ? s.special[te ? 'te' : 'en']
    : s.state === 'unsure' ? (te ? 'మధ్యాహ్నం వేళల్లో వివరాల్లో తేడా ఉంది.' : 'Sources disagree about the midday hours.') : '';
  return { head, why };
}

const span = (s, te) => te ? `${time(s.open, te)} – ${time(s.close, te)}` : `${time(s.open)} to ${time(s.close)}`;

/** What one chosen day looks like, as short lines. */
export function sayDay({ slots, special }, te, date = '') {
  const sure = slots.filter((s) => s.sure), un = slots.filter((s) => !s.sure), out = [];
  out.push(sure.length ? (te ? 'తెరిచి ఉంటుంది: ' : 'Open ') + sure.map((s) => span(s, te)).join(te ? ', ' : ', and ') + '.'
    : te ? 'ఈ రోజు మూసి ఉంటుంది.' : 'Closed all day.');
  un.forEach((s) => out.push(te ? `${span(s, te)} మూసి ఉండవచ్చు.` : `It may be closed from ${span(s)}.`));
  for (let i = 1; i < slots.length; i++) if (slots[i].open > slots[i - 1].close)
    out.push(te ? `${span({ open: slots[i - 1].close, close: slots[i].open }, te)} మూసి ఉంటుంది.` : `Closed from ${span({ open: slots[i - 1].close, close: slots[i].open })}.`);
  out.push(special ? special[te ? 'te' : 'en'] : te ? 'ఈ రోజుకు ప్రత్యేక సమయాలు లేవు. పండుగ రోజుల్లో మారవచ్చు.' : 'No special hours are listed for this day. Festival days can differ.');
  // the dates every published source agrees on
  const md = date.slice(5);
  if (md >= '12-23' || (md && md <= '01-03')) out.push(te ? 'ఈ రోజుల్లో తెల్లవారుజామున సూర్యకిరణాలు స్వామివారిని తాకుతాయని చెబుతారు.' : 'The winter sunlight is said to reach the deity at dawn on this day.');
  return out;
}
