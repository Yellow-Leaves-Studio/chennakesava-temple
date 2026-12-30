// Is the temple open? Always answered in India time, whatever clock the visitor has.
// The rule that matters: never say "open" unless every source agrees.
const ZONE = 'Asia/Kolkata';
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const SOON = 30;

const mins = (t) => +t.slice(0, 2) * 60 + +t.slice(3);

export function indiaNow(instant = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false,
    }).formatToParts(instant).map((x) => [x.type, x.value]),
  );
  // some browsers write midnight as 24
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: (+p.hour % 24) * 60 + +p.minute };
}

export function addDays(date, n) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const weekday = (date) => DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()];

/** The slots for one date, and the special-day entry if there is one. */
export function dayPlan(hours, date) {
  const special = hours.special.find((s) => s.date === date) || null;
  return { slots: special ? special.slots : hours.weekly[weekday(date)], special };
}

/**
 * state: open | soon (closing within 30 minutes) | unsure | closed
 * until: when it closes, or when it is next surely open (null if not within two weeks)
 * dawn: true when worship may start before the listed hour, as it does in Dhanurmasam
 * inDays: 0 when `until` is today, 1 for tomorrow, and so on
 */
export function status(hours, instant = new Date()) {
  const { date, minutes } = indiaNow(instant);
  const { slots, special } = dayPlan(hours, date);
  const now = slots.find((s) => minutes >= mins(s.open) && minutes < mins(s.close));

  if (now?.sure) {
    // two sure slots that touch are one opening
    let close = now.close;
    for (let s; (s = slots.find((x) => x.sure && x.open === close)); ) close = s.close;
    return { state: mins(close) - minutes <= SOON ? 'soon' : 'open', until: close, inDays: 0, special };
  }
  for (let i = 0; i < 15; i++) {
    const next = dayPlan(hours, addDays(date, i)).slots.find((s) => s.sure && (i > 0 || mins(s.open) > minutes));
    if (next) {
      const day = addDays(date, i);
      const dawn = !now && i < 2 && mins(next.open) < 8 * 60 && dhanurmasamOn(day) && !dayPlan(hours, day).special;
      return { state: now ? 'unsure' : 'closed', until: next.open, inDays: i, date: day, dawn, special };
    }
  }
  return { state: now ? 'unsure' : 'closed', until: null, inDays: 0, special };
}

/** none: no announced date, or it has passed. set: dates ahead. on: happening today. */
export function festivalState(upcoming, instant = new Date()) {
  if (!upcoming) return 'none';
  const { date } = indiaNow(instant);
  if (date > upcoming.end) return 'none';
  return date < upcoming.start ? 'set' : 'on';
}

/** Dhanurmasam follows the sun. Its first and last day can shift, so the edges are left out. */
export const dhanurmasamOn = (date) => date.slice(5) >= '12-17' || date.slice(5) <= '01-13';
export const isDhanurmasam = (instant = new Date()) => dhanurmasamOn(indiaNow(instant).date);

/** The dawn sunlight, on the dates every published source agrees on. */
export const sunlightOn = (date) => date.slice(5) >= '12-23' || date.slice(5) <= '01-03';
