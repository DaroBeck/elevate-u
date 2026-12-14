import assert from "node:assert/strict";
import { test } from "node:test";
import { exportExamCalendar, timetableStart, type TimetableEntry } from "../src/lib/examTimetable";

const biology: TimetableEntry = {
  exam: { id: "bio-1", date: "2027-05-11", title: "Biology, Paper 1; Higher", done: [] },
  official: {
    id: "bio-1", date: "2027-05-11", title: "Biology Paper 1",
    session: "AM", subjectPath: "/gcse/biology/aqa", codes: ["8461/1H"], source: "aqa",
  },
};
const manual: TimetableEntry = {
  exam: { id: "personal", date: "2027-01-14", title: "Mock", time: "13:30", done: [] },
  official: undefined,
};
const untimed: TimetableEntry = {
  exam: { id: "untimed", date: "2027-05-15", title: "Oral — " + "中文".repeat(50) + "\r\nTime TBC", done: [] },
  official: undefined,
};

test("exports UK official and local starts with actual seasonal UTC offsets", () => {
  const ics = exportExamCalendar([biology, manual], "America/New_York", new Date("2026-12-14T11:00:00Z"));
  assert.match(ics, /DTSTAMP:20261214T110000Z/);
  assert.match(ics, /DTSTART:20270511T080000Z/);
  assert.match(ics, /DTSTART:20270114T183000Z/);
  assert.match(ics, /SUMMARY:Biology\\, Paper 1\\; Higher/);
  assert.match(ics, /UID:bio-1@elevate-u-one.vercel.app/);
  assert.ok(!ics.includes("DTEND"), "does not make up a duration");
});

test("preserves UTF-8 and escaped text within the calendar format", () => {
  const ics = exportExamCalendar([untimed], "Europe/London");
  assert.match(ics, /DTSTART;VALUE=DATE:20270515/);
  assert.ok(ics.split("\r\n").every(line => new TextEncoder().encode(line).length <= 75));
  assert.ok(ics.replace(/\r\n /g, "").includes("中文".repeat(50) + "\\nTime TBC"));
});

test("date overrides never inherit an official start for a different date", () => {
  const moved = { ...biology, exam: { ...biology.exam, date: "2027-05-17" } };
  assert.deepEqual(timetableStart(moved), { published: false, time: undefined });
  assert.match(exportExamCalendar([moved], "Europe/London"), /DTSTART;VALUE=DATE:20270517/);
  const timed = { ...moved, exam: { ...moved.exam, time: "09:15" } };
  assert.match(exportExamCalendar([timed], "Europe/London"), /DTSTART:20270517T081500Z/);
});

test("fall-back chooses first occurrence; spring-forward never silently shifts", () => {
  const changed = (date: string) => ({ ...manual, exam: { ...manual.exam, date, time: "01:30" } });
  const ics = exportExamCalendar([changed("2027-10-31"), changed("2027-03-28")], "Europe/London");
  assert.match(ics, /DTSTART:20271031T003000Z/);
  assert.match(ics, /DTSTART;VALUE=DATE:20270328/);
});
