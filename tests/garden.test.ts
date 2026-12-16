import assert from "node:assert/strict";
import test from "node:test";
import { flowerSize, gardenGrowth, gardenSeed, gardenWeekDays, parseGrove, plantStage, weeklyBed } from "../src/lib/garden";

test("the plant grows through its stages by study days", () => {
  assert.equal(plantStage(0).label, "Seed");
  assert.deepEqual(plantStage(0).next, { label: "Sprout", daysToGo: 1 });
  assert.equal(plantStage(7).label, "Leafy");
  assert.equal(plantStage(59).label, "Sapling");
  assert.equal(plantStage(60).label, "Tree");
  assert.equal(plantStage(200).next, undefined);
});

test("the flower bed counts study days per Monday week", () => {
  const at = (d: number) => +new Date(2026, 11, d, 12);
  const now = at(16); // Wednesday 16 December 2026
  const rows = [14, 15, 15, 8, 9, 10, 11, 12].map((d, i) => ({ id: String(i), kind: "focus" as const, endedAt: at(d), seconds: 300 }));
  const bed = weeklyBed(rows, now);
  assert.equal(bed.length, 8);
  assert.equal(bed[7].current, true);
  assert.equal(bed[7].days, 2);
  assert.equal(bed[6].days, 5);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(flowerSize), [0, 1, 1, 2, 2, 3]);
});

test("grove storage ignores malformed trees", () => {
  assert.deepEqual(parseGrove("nope"), []);
  assert.equal(parseGrove(JSON.stringify([{ id: "a", room: "r", name: "Group", at: 1 }, { id: 2 }])).length, 1);
});

test("choosing or switching a seed does not affect growth and unlocks stay tied to study days", () => {
  assert.equal(gardenSeed("amber", 0).id, "amber");
  assert.equal(gardenSeed("moon", 13).id, "blossom");
  assert.equal(gardenSeed("moon", 14).id, "moon");
  assert.equal(gardenSeed("gold", 35).id, "gold");
  assert.equal(gardenSeed("unrecognized", 150).id, "blossom");
  assert.equal(gardenGrowth(2).progress, 0.5);
  assert.equal(gardenGrowth(14).label, "Bud");
  assert.equal(gardenGrowth(60).progress, 1);
  assert.equal(gardenGrowth(-6).days, 0);
});

test("historical flower drill-down deduplicates, excludes future activity, and recognizes each study kind", () => {
  const at = (day: number, hour = 12) => +new Date(2026, 11, day, hour);
  const days = gardenWeekDays([
    { id: "focus", kind: "focus", endedAt: at(14), seconds: 60 },
    { id: "duplicate study day", kind: "questions", endedAt: at(14), seconds: 0, questions: 4 },
    { id: "paper", kind: "paper", endedAt: at(15), seconds: 0 },
    { id: "unmarked", kind: "questions", endedAt: at(16), seconds: 0, questions: 0 },
    { id: "future study", kind: "focus", endedAt: at(17), seconds: 20 },
  ], new Date(at(14)), at(16));
  assert.deepEqual(days.map(day => day.complete), [true, true, false, false, false, false, false]);
  assert.deepEqual(days.map(day => day.future), [false, false, false, true, true, true, true]);
});
