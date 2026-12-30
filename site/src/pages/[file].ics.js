// The calendar file exists only while there is an announced date.
import festivals from '../data/festivals.json';
import { addDays } from '../lib/status.js';
const up = festivals.brahmotsavam.upcoming;
export const getStaticPaths = () => (up ? [{ params: { file: 'rathotsavam' } }] : []);
export function GET() {
  const d = (x) => x.replaceAll('-', '');
  return new Response(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Chennakesava temple devotees//EN', 'BEGIN:VEVENT', `UID:rathotsavam-${up.rathotsavam}@chennakesava-temple`, `DTSTAMP:${d(up.rathotsavam)}T000000Z`, `DTSTART;VALUE=DATE:${d(up.rathotsavam)}`, `DTEND;VALUE=DATE:${d(addDays(up.rathotsavam, 1))}`, 'SUMMARY:Rathotsavam\\, Chennakesava Swamy Temple\\, Markapuram', 'LOCATION:Clock Tower Circle\\, Markapuram\\, Andhra Pradesh', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n'), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
}
