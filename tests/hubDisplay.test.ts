import assert from "node:assert/strict";
import test from "node:test";
import { bestRecordedStudyDay, parseHubDisplay } from "../src/lib/hubDisplay";

test("streaks and points can be independently hidden without importing malformed flags", () => {
  assert.deepEqual(parseHubDisplay('{"hideStreak":true,"hidePoints":false}'), { hideStreak:true, hidePoints:false });
  assert.deepEqual(parseHubDisplay('{"hideStreak":"true","hidePoints":true}'), { hideStreak:false, hidePoints:true });
  assert.deepEqual(parseHubDisplay(null), { hideStreak:false, hidePoints:false });
});

test("a personal best sums sessions actually recorded on the same day and ignores future sessions", () => {
  const now = +new Date(2026, 11, 16, 20);
  const row = (id:string, day:number, seconds:number) => ({ id, kind:"focus" as const, endedAt:+new Date(2026, 11, day, 13), seconds });
  assert.equal(bestRecordedStudyDay([row("1", 14, 900), row("2", 14, 1200), row("3", 16, 600), row("4", 17, 3600)], now), 2100);
  assert.equal(bestRecordedStudyDay([], now), 0);
});
