import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { status, festivalState, isDhanurmasam, dayPlan, indiaNow } from './status.js';
import { say, dayCard, hoursLine, bar, longDate, festivalNote } from './words.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const hours = { ...read('hours'), special: [] };
const at = (s) => new Date(`${s}:00+05:30`);
const line = (s, te, h = hours) => say(status(h, at(s)), te).head;
// 2027-01-30 is a Saturday, 2027-02-01 a Monday

test('weekday, start to end', () => {
  for (const [t, want] of [
    ['00:00', 'Closed. Opens at 6:00 AM'], ['05:59', 'Closed. Opens at 6:00 AM'],
    ['06:00', 'Open now, until 12 noon'], ['11:29', 'Open now, until 12 noon'],
    ['11:30', 'Closing soon, at 12 noon'], ['11:59', 'Closing soon, at 12 noon'],
    ['12:00', 'May be closed until 5:00 PM'], ['16:59', 'May be closed until 5:00 PM'],
    ['17:00', 'Open now, until 8:30 PM'], ['20:00', 'Closing soon, at 8:30 PM'],
    ['20:30', 'Closed. Opens at 6:00 AM tomorrow'], ['23:59', 'Closed. Opens at 6:00 AM tomorrow'],
  ]) assert.equal(line(`2027-02-01T${t}`), want, t);
});

test('Saturday afternoon is closed, not a maybe', () => {
  assert.equal(line('2027-01-30T12:00'), 'Closed. Opens at 5:00 PM');
  assert.equal(line('2027-01-30T14:00', true), 'మూసి ఉంది. సాయంత్రం 5:00కి తెరుస్తారు');
});

test('never says open outside hours every source agrees on, for a whole week', () => {
  for (let m = 0; m < 7 * 1440; m++) {
    const t = new Date(at('2027-01-31T00:00').getTime() + m * 60000);
    const { minutes: n } = indiaNow(t);
    const sure = (n >= 360 && n < 720) || (n >= 1020 && n < 1230);
    assert.equal(['open', 'soon'].includes(status(hours, t).state), sure, t.toISOString());
  }
});

test('uses India time wherever the visitor is', () => {
  // 7:30 PM on Sunday in New York is 6:00 AM on Monday in India
  assert.equal(say(status(hours, new Date('2027-01-31T19:29:00-05:00'))).head, 'Closed. Opens at 6:00 AM');
  assert.equal(say(status(hours, new Date('2027-01-31T19:30:00-05:00'))).head, 'Open now, until 12 noon');
});

test('special days replace the normal hours', () => {
  const h = { ...hours, special: [
    { date: '2027-02-01', slots: [{ open: '04:00', close: '23:00', sure: true }], en: 'Festival.', te: 'పండుగ.' },
    { date: '2027-02-02', slots: [], en: 'Closed for repairs.', te: 'మరమ్మతులు.' }] };
  assert.equal(line('2027-02-01T14:00', false, h), 'Open now, until 11:00 PM');
  assert.equal(say(status(h, at('2027-02-01T14:00'))).why, 'Festival.');
  assert.equal(line('2027-02-01T23:30', false, h), 'Closed. Opens at 6:00 AM on Wednesday');
  assert.equal(line('2027-01-31T21:00', false, h), 'Closed. Opens at 4:00 AM tomorrow');
  assert.equal(hoursLine(dayPlan(h, '2027-02-02')), 'Closed all day.');
  assert.deepEqual(dayCard(dayPlan(h, '2027-02-02'), false, '2027-02-02').rows, [['All day', 'Closed']]);
  assert.equal(bar(dayPlan(h, '2027-02-02')), '');
});

test('the day in one sentence matches the day', () => {
  assert.equal(hoursLine(dayPlan(hours, '2027-01-30')), '6:00 AM to 12 noon and 5:00 PM to 8:30 PM. Closed in between.');
  assert.equal(hoursLine(dayPlan(hours, '2027-02-01')), '6:00 AM to 12 noon and 5:00 PM to 8:30 PM. May be closed in between.');
});

test('a chosen day', () => {
  const card = (d, f) => dayCard(dayPlan(hours, d), false, d, f);
  assert.deepEqual(card('2027-01-30').rows, [['Morning', '6:00 AM to 12 noon'], ['Midday', 'Closed, 12 noon to 5:00 PM'], ['Evening', '5:00 PM to 8:30 PM']]);
  assert.equal(card('2027-02-01').rows[1][1], 'May be closed, 12 noon to 5:00 PM');
  assert.match(card('2027-04-10').notes[0], /usually in April/);
  assert.match(card('2027-04-10', 'on').notes[0], /is on/);
  assert.match(card('2027-04-10', 'set').notes[0], /can differ/);
});

test('before dawn in Dhanurmasam it does not flatly say closed', () => {
  assert.equal(line('2027-01-04T05:30'), 'Probably closed. Usually opens at 6:00 AM');
  assert.equal(line('2027-01-03T21:00'), 'Closed. Usually opens at 6:00 AM tomorrow');
  assert.equal(line('2027-01-02T14:00'), 'Closed. Opens at 5:00 PM');
  assert.match(say(status(hours, at('2027-01-04T05:30'))).why, /Not confirmed/);
});

test('a past festival is never shown as next', () => {
  const f = { start: '2027-04-19', end: '2027-05-01', rathotsavam: '2027-04-29' };
  assert.equal(festivalState(null), 'none');
  assert.equal(festivalState(f, at('2027-04-18T23:59')), 'set');
  assert.equal(festivalState(f, at('2027-04-19T00:00')), 'on');
  assert.equal(festivalState(f, at('2027-05-01T23:59')), 'on');
  assert.equal(festivalState(f, at('2027-05-02T00:00')), 'none');
});

test('Dhanurmasam', () => {
  for (const [d, want] of [['2026-12-30', true], ['2027-01-10', true], ['2027-02-01', false], ['2026-12-10', false]])
    assert.equal(isDhanurmasam(at(`${d}T10:00`)), want, d);
});

test('the data files are well formed', () => {
  const real = read('hours'), t = /^([01]\d|2[0-3]):[0-5]\d$/, d = /^\d{4}-\d\d-\d\d$/;
  const check = (slots, where) => slots.forEach((s, i) => {
    assert.match(s.open, t, where); assert.match(s.close, t, where);
    assert.ok(s.open < s.close, `${where}: closes before it opens`);
    assert.equal(typeof s.sure, 'boolean', where);
    if (i) assert.ok(s.open >= slots[i - 1].close, `${where}: overlapping times`);
  });
  assert.equal(Object.keys(real.weekly).length, 7);
  Object.entries(real.weekly).forEach(([k, v]) => check(v, k));
  real.special.forEach((s) => { assert.match(s.date, d); assert.ok(s.en && s.te, `${s.date} needs both languages`); check(s.slots, s.date); });
  const u = read('festivals').brahmotsavam.upcoming;
  if (u) { [u.start, u.end, u.rathotsavam].forEach((x) => assert.match(x, d)); assert.ok(u.start <= u.rathotsavam && u.rathotsavam <= u.end); }
});

test('the winter sunlight is mentioned from 23 December to 3 January only', () => {
  const has = (d) => dayCard(dayPlan(hours, d), false, d).notes.some((t) => t.includes('sunlight'));
  assert.deepEqual(['2026-12-22', '2026-12-23', '2027-01-03', '2027-01-04'].map(has), [false, true, true, false]);
});

test('Telugu dates read month first', () => {
  assert.equal(longDate('2026-04-11', true, { day: 'numeric', month: 'long' }), 'ఏప్రిల్ 11');
  assert.equal(longDate('2027-01-02', true), '2027 జనవరి 2, శనివారం');
});

test('April carries a festival warning until dates are set', () => {
  assert.match(festivalNote('none', '2027-04-10'), /April/);
  assert.match(festivalNote('on', '2027-04-29'), /is on/);
  assert.equal(festivalNote('set', '2027-04-10') + festivalNote('none', '2027-05-10'), '');
});
