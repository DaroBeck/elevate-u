import assert from "node:assert/strict";
import { test } from "node:test";
import { activityOverview, dayKey, examActiveSeconds, formatStudyTime, parseActivities, type HubActivity } from "../src/lib/hubActivity";

const ms = (day: number) => +new Date(2026, 11, day, 12);
const item = (day: number, kind: HubActivity["kind"] = "focus", questions?: number): HubActivity =>
  ({ id: String(day), endedAt: ms(day), seconds: 1200, kind, questions });

test("hub tallies only recorded sessions, with Monday weeks and a streak active through yesterday", () => {
  const s = activityOverview([item(5), item(7), item(8, "paper", 6), item(11)], ms(9));
  assert.equal(s.streak, 2);
  assert.equal(s.todaySeconds, 0);
  assert.equal(s.weekSeconds, 2400);
  assert.equal(s.weekPapers, 1);
  assert.equal(s.studiedDays, 3);
  assert.equal(s.days[0].key, dayKey(ms(7)));
  assert.equal(activityOverview([item(9, "paper", 6)], ms(9)).todayQuestions, 6);
});

test("hub rejects malformed history and doesn't fabricate study time", () => {
  assert.deepEqual(parseActivities(JSON.stringify([null, { ...item(8), seconds: -1 }, item(8)])), [{ id: "8", endedAt: ms(8), seconds: 1200, kind: "focus" }]);
  assert.equal(examActiveSeconds(1000, 750), 250);
  assert.equal(examActiveSeconds(500, 650), 0);
  assert.equal(formatStudyTime(45), "<1 min");
});

test("weekly goal stats: best streak, study days and questions this week", () => {
  const at = (y: number, m: number, d: number, h = 12) => +new Date(y, m - 1, d, h);
  const now = at(2026, 12, 16, 18); // a Wednesday
  const rows = [
    // An older five-day run across a month end.
    ...[28, 29, 30].map(d => ({ id: "n" + d, kind: "focus" as const, endedAt: at(2026, 11, d), seconds: 600 })),
    ...[1, 2].map(d => ({ id: "d" + d, kind: "focus" as const, endedAt: at(2026, 12, d), seconds: 600 })),
    { id: "mon", kind: "questions" as const, endedAt: at(2026, 12, 14), seconds: 0, questions: 12 },
    { id: "tue", kind: "paper" as const, endedAt: at(2026, 12, 15), seconds: 3600 },
    { id: "last-week", kind: "questions" as const, endedAt: at(2026, 12, 12), seconds: 0, questions: 40 },
  ];
  const stats = activityOverview(rows, now);
  assert.equal(stats.bestStreak, 5);
  assert.equal(stats.streak, 2);
  assert.equal(stats.studiedToday, false);
  assert.equal(stats.weekDays, 2);
  assert.equal(stats.weekQuestions, 12);
  assert.equal(stats.weekPapers, 1);
});
