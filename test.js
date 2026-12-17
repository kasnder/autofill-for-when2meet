// TZ=Asia/Seoul node test.js
var assert = require('assert');
var freeSlots = require('./calendar.js').freeSlots;

var ics = [
  'BEGIN:VCALENDAR', 'VERSION:2.0',
  'BEGIN:VTIMEZONE', 'TZID:Asia/Seoul',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0900', 'TZOFFSETTO:+0900', 'TZNAME:KST', 'DTSTART:19700101T000000', 'END:STANDARD',
  'END:VTIMEZONE',
  // weekly Mon 10:00-11:00 KST (= 01:00-02:00 UTC), with the 2026-11-09 one moved to 12:00
  'BEGIN:VEVENT', 'UID:weekly', 'DTSTART;TZID=Asia/Seoul:20260105T100000', 'DTEND;TZID=Asia/Seoul:20260105T110000',
  'RRULE:FREQ=WEEKLY;BYDAY=MO', 'EXDATE;TZID=Asia/Seoul:20261116T100000', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:weekly', 'RECURRENCE-ID;TZID=Asia/Seoul:20261109T100000',
  'DTSTART;TZID=Asia/Seoul:20261109T120000', 'DTEND;TZID=Asia/Seoul:20261109T123000', 'END:VEVENT',
  // all-day, transparent: must not block
  'BEGIN:VEVENT', 'UID:holiday', 'DTSTART;VALUE=DATE:20261102', 'DTEND;VALUE=DATE:20261103', 'TRANSP:TRANSPARENT', 'END:VEVENT',
  // one-off UTC event
  'BEGIN:VEVENT', 'UID:once', 'DTSTART:20261102T031500Z', 'DTEND:20261102T033000Z', 'END:VEVENT',
  // one-off Tue 2026-11-03 10:00-11:00 KST: outside the date-mode slots, must be ignored in weekday mode
  'BEGIN:VEVENT', 'UID:once2', 'DTSTART;TZID=Asia/Seoul:20261103T100000', 'DTEND;TZID=Asia/Seoul:20261103T110000', 'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');

var u = function (s) { return Date.parse(s) / 1000; };
var slots = [];
// Mon 2026-11-02 and Mon 2026-11-09, 00:00-04:00 UTC, plus Mon 2026-11-16 01:00 UTC
['2026-11-02', '2026-11-09'].forEach(function (d) {
  for (var t = u(d + 'T00:00:00Z'); t < u(d + 'T04:00:00Z'); t += 900) slots.push(t);
});
slots.push(u('2026-11-16T01:00:00Z'));

var free = new Set(freeSlots([ics], slots));
var busy = slots.filter(function (t) { return !free.has(t); }).map(function (t) { return new Date(t * 1000).toISOString(); });

assert.deepStrictEqual(busy, [
  '2026-11-02T01:00:00.000Z', '2026-11-02T01:15:00.000Z', '2026-11-02T01:30:00.000Z', '2026-11-02T01:45:00.000Z',
  '2026-11-02T03:15:00.000Z',
  // 11-09: moved to 12:00-12:30 KST = 03:00-03:30 UTC
  '2026-11-09T03:00:00.000Z', '2026-11-09T03:15:00.000Z',
  // 11-16 is EXDATE'd, so 01:00 stays free
]);

// Days-of-the-week mode (run with TZ=Asia/Seoul). Placeholders hold wall-clock times as UTC, like when2meet's 1978 dates.
// Mon 10:00/10:45: weekly event (busy despite the 11-16 EXDATE). Mon 12:15: the moved 11-09 occurrence.
// Mon 11:00: free. Tue 10:00: only a one-off event, ignored -> free.
var at = function (day, hm) { return Date.parse('1978-11-' + day + 'T' + hm + ':00Z') / 1000; }; // 13 = Mon, 14 = Tue
var dow = [at(13, '10:00'), at(13, '10:45'), at(13, '11:00'), at(13, '12:15'), at(14, '10:00')];
var dowFree = freeSlots([ics], dow, { weekdays: true, weeks: 4, now: new Date('2026-11-01T12:00:00+09:00') });
assert.deepStrictEqual(dowFree, [at(13, '11:00'), at(14, '10:00')]);

const schedule = { days: [1, 2, 3, 4, 5], start: '09:00', end: '17:00' };
const local = (day, hour, minute) => new Date(2027, 0, day, hour, minute).getTime() / 1000;
const grid = [local(3, 10, 0), local(4, 8, 45), local(4, 9, 0), local(8, 16, 45), local(8, 17, 0), local(9, 12, 0)];
assert.deepStrictEqual(freeSlots([], grid, { schedule }), [grid[2], grid[3]]);
assert.deepStrictEqual(freeSlots([], grid, { schedule: { days: [6], start: '12:00', end: '12:10' } }), []);
assert.deepStrictEqual(freeSlots([], [at(12, '10:00'), at(13, '09:00'), at(13, '17:00')], {
  weekdays: true, schedule
}), [at(13, '09:00')]);

const periods = [
  'BEGIN:VCALENDAR', 'VERSION:2.0',
  'BEGIN:VFREEBUSY',
  'FREEBUSY:20261102T010500Z/PT10M,20261102T013000Z/20261102T014500Z',
  'FREEBUSY;FBTYPE=FREE:20261102T010000Z/PT4H',
  'FREEBUSY;FBTYPE=BUSY-TENTATIVE:20261102T014500Z/PT15M',
  'END:VFREEBUSY',
  'BEGIN:VFREEBUSY',
  'FREEBUSY;FBTYPE=BUSY-UNAVAILABLE:20261102T023000Z/PT1H',
  'END:VFREEBUSY', 'END:VCALENDAR'
].join('\r\n');
const hour = slots.slice(4, 8); // 01:00 to 02:00 UTC
assert.deepStrictEqual(freeSlots([periods], hour), [hour[1]]);
assert.deepStrictEqual(freeSlots([periods, ics], hour), []);
assert.deepStrictEqual(freeSlots([periods], slots.slice(9, 15)), [slots[9], slots[14]]);
assert.deepStrictEqual(freeSlots([periods], dow, {
  weekdays: true, now: new Date('2026-11-01T12:00:00+09:00')
}), [at(13, '11:00'), at(14, '10:00')]);
console.log('ok');
