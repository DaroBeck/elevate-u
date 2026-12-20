import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarFeedUrl, icsCalendarName, parseIcs } from "../src/lib/icsImport";

const zone = "Europe/London";
const from = Date.UTC(2026, 0, 1), to = Date.UTC(2026, 11, 31);
const cal = (body: string) => `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nX-WR-CALNAME:School\r\n${body}END:VCALENDAR\r\n`;

test("reads a UTC event in local time, through British Summer Time", () => {
  const events = parseIcs(cal("BEGIN:VEVENT\r\nUID:a\r\nSUMMARY:Football\\, training\r\nDTSTART:20260610T160000Z\r\nDTEND:20260610T173000Z\r\nEND:VEVENT\r\n"), zone, from, to);
  assert.deepEqual(events.map(e => [e.title, e.date, e.time, e.duration]), [["Football, training", "2026-06-10", "17:00", 90]]);
});

test("reads TZID and all-day events, and skips cancelled ones", () => {
  const events = parseIcs(cal([
    "BEGIN:VEVENT\r\nUID:b\r\nSUMMARY:Piano\r\nDTSTART;TZID=America/New_York:20260301T100000\r\nDTEND;TZID=America/New_York:20260301T110000\r\nEND:VEVENT\r\n",
    "BEGIN:VEVENT\r\nUID:c\r\nSUMMARY:Trip\r\nDTSTART;VALUE=DATE:20260402\r\nDTEND;VALUE=DATE:20260404\r\nEND:VEVENT\r\n",
    "BEGIN:VEVENT\r\nUID:d\r\nSTATUS:CANCELLED\r\nSUMMARY:Gone\r\nDTSTART:20260402T100000Z\r\nEND:VEVENT\r\n",
  ].join("")), zone, from, to);
  assert.deepEqual(events.map(e => [e.title, e.date, e.time, e.allDay, e.duration]), [
    ["Piano", "2026-03-01", "15:00", false, 60], ["Trip", "2026-04-02", "00:00", true, 2880],
  ]);
});

test("expands a weekly timetable rule with BYDAY, COUNT, EXDATE and a moved lesson", () => {
  const events = parseIcs(cal([
    "BEGIN:VEVENT\r\nUID:maths\r\nSUMMARY:Maths\r\nDTSTART;TZID=Europe/London:20260302T090000\r\nDTEND;TZID=Europe/London:20260302T100000\r\n",
    "RRULE:FREQ=WEEKLY;BYDAY=MO,WE;COUNT=6\r\nEXDATE;TZID=Europe/London:20260304T090000\r\nEND:VEVENT\r\n",
    "BEGIN:VEVENT\r\nUID:maths\r\nRECURRENCE-ID;TZID=Europe/London:20260309T090000\r\nSUMMARY:Maths (room change)\r\nDTSTART;TZID=Europe/London:20260309T110000\r\nDTEND;TZID=Europe/London:20260309T120000\r\nEND:VEVENT\r\n",
  ].join("")), zone, from, to);
  assert.deepEqual(events.map(e => e.date + " " + e.time + " " + e.title), [
    "2026-03-02 09:00 Maths", "2026-03-09 11:00 Maths (room change)", "2026-03-11 09:00 Maths", "2026-03-16 09:00 Maths", "2026-03-18 09:00 Maths",
  ]);
  // 30 March is after the clock change; the lesson stays at 9am.
  const weekly = parseIcs(cal("BEGIN:VEVENT\r\nUID:e\r\nSUMMARY:Club\r\nDTSTART;TZID=Europe/London:20260323T090000\r\nDURATION:PT45M\r\nRRULE:FREQ=WEEKLY;UNTIL=20260407T000000Z\r\nEND:VEVENT\r\n"), zone, from, to);
  assert.deepEqual(weekly.map(e => e.date + " " + e.time + " " + e.duration), ["2026-03-23 09:00 45", "2026-03-30 09:00 45", "2026-04-06 09:00 45"]);
});

test("names the calendar and accepts only known calendar hosts", () => {
  assert.equal(icsCalendarName(cal("")), "School");
  assert.equal(calendarFeedUrl("webcal://p42-caldav.icloud.com/published/2/abc")?.href, "https://p42-caldav.icloud.com/published/2/abc");
  assert.ok(calendarFeedUrl("https://calendar.google.com/calendar/ical/x/private-y/basic.ics"));
  assert.equal(calendarFeedUrl("https://example.com/cal.ics"), undefined);
  assert.equal(calendarFeedUrl("http://calendar.google.com/x"), undefined);
  assert.equal(calendarFeedUrl("https://calendar.google.com:8443/x"), undefined);
  assert.equal(parseIcs("not a calendar", zone, from, to).length, 0);
});
