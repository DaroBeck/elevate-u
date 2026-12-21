import { strict as assert } from "node:assert";
import { test } from "node:test";
import { weeklyPaperComparison, type WeeklyAttempt } from "../src/lib/weeklyPaperComparison";

const date = (day: number, hour = 12) => new Date(2026, 11, day, hour).getTime();
const attempt = (day: number, value: string, overrides: Partial<WeeklyAttempt> = {}): WeeklyAttempt => ({
  archive: "gcse/biology/aqa", key: "2025|June|Current|Paper 1|8461/1H|Higher|",
  label: "Paper 1", max: 100, mode: "timed", at: date(day), value, ...overrides,
});

test("a drop explains counts and uses only the latest attempt of each exact paper and mode", () => {
  const score = weeklyPaperComparison([attempt(14, "70"), attempt(21, "64", { at: date(21, 11) }), attempt(21, "62")], date(21, 14));
  assert.equal(score.change, -8);
  assert.equal(score.comparable, 1);
  assert.equal(score.current.attempts, 2);
  assert.equal(score.current.timed, 2);
});

test("a different tier, mode or archive isn't compared and previous late attempts are excluded", () => {
  const score = weeklyPaperComparison([
    attempt(14, "70"), attempt(14, "90", { at: date(14, 16) }),
    attempt(21, "40", { key: "2025|June|Current|Paper 1|8461/1F|Foundation|" }),
    attempt(21, "55", { mode: "open-book" }), attempt(21, "50", { archive: "gcse/biology/ocr" }),
  ], date(21, 14));
  assert.equal(score.change, undefined);
  assert.equal(score.differentTiers, true);
  assert.equal(score.prior.attempts, 1);
  assert.equal(score.current.timed, 2);
});
