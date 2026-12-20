import test from "node:test";
import assert from "node:assert/strict";
import { changeProgressDate, progressCalendar, progressRange, trackedProgress } from "../src/lib/progressTracking";
import { parseActivities, type HubActivity } from "../src/lib/hubActivity";

test("ranges follow Monday weeks and actual calendar month lengths", () => {
  assert.deepEqual(progressRange("2026-01-01", "week"), ["2025-12-29","2025-12-30","2025-12-31","2026-01-01","2026-01-02","2026-01-03","2026-01-04"]);
  assert.equal(progressRange("2028-02-22", "month").at(-1), "2028-02-29");
  assert.equal(changeProgressDate("2026-01-31", 0, 1), "2026-02-28");
  assert.equal(progressCalendar("2026-01-01")[0], "2025-12-29");
  assert.equal(progressCalendar("2026-01-01").length, 42);
});
const time = (day: number, hour = 9) => +new Date(2026, 11, day, hour);
const subject = { subject: "Biology", subjectKey: "/gcse/biology/aqa", activity: "Past paper" };
const rows: HubActivity[] = [
  { id: "paper", endedAt: time(15), kind: "paper", seconds: 1200, paperDetails: subject },
  { id: "focus", endedAt: time(16, 11), kind: "focus", seconds: 1200, details: { ...subject, activity: "Homework" } },
  { id: "focus", endedAt: time(16, 11), kind: "focus", seconds: 1200 },
  { id: "no subject", endedAt: time(15, 13), kind: "focus", seconds: 600 },
  { id: "question tally", endedAt: time(16), kind: "questions", seconds: 30, questions: 2 },
  { id: "old focus", endedAt: time(2), kind: "focus", seconds: 240 },
  { id: "future today", endedAt: time(16, 20), kind: "focus", seconds: 900 },
  { id: "future tomorrow", endedAt: time(17), kind: "focus", seconds: 600 },
  { id: "empty attempt", endedAt: time(15), kind: "paper", seconds: 0 },
];
test("time by subject and days uses positive, deduplicated elapsed activity only", () => {
  const result = trackedProgress(parseActivities(JSON.stringify(rows)), time(16, 13), "2026-12-16", "week");
  assert.equal(result.total, 3000);
  assert.equal(result.sessions, 3);
  assert.equal(result.studiedDays, 2);
  assert.equal(result.average, 1000);
  assert.equal(result.days.at(-1)?.future, true);
  assert.deepEqual(result.subjects.map(({ label, seconds }) => [label, seconds]), [["Biology", 2400], ["No subject", 600]]);
  assert.equal(result.totals.get("2026-12-02"), 240);
});

test("day hour buckets and month figures agree with selected ranges", () => {
  const now = time(16, 13);
  const day = trackedProgress(rows, now, "2026-12-15", "day");
  assert.equal(day.hours[9], 1200);
  assert.equal(day.hours[13], 600);
  assert.equal(day.total, 1800);
  assert.equal(trackedProgress(rows, now, "2026-12-16", "month").total, 3240);
  assert.equal(trackedProgress(rows, now, "2026-11-30", "month").total, 0);
});
