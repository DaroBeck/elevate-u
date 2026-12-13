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
