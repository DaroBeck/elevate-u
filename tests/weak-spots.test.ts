import assert from "node:assert/strict";
import test from "node:test";
import { selectWeakSpots, weakSpotMinutes, type WeakSpot } from "../src/lib/weakSpots";

const q = (id: string, subject: string, dueAt: number, minutes: number, key = id): WeakSpot => ({ id, key, subject, dueAt, minutes });
test("selects due questions across subjects and never fills the clock with a duplicate or an early review", () => {
  const result = selectWeakSpots([q("1", "biology", 1, 5), q("2", "biology", 2, 5), q("dup", "biology", 3, 4, "1"),
    q("3", "maths", 4, 5), q("future", "chemistry", 11, 1)], 10);
  assert.deepEqual(result.items.map(item => item.id), ["1", "3", "2"]);
  assert.equal(result.minutes, 15);
});
test("a mix takes priority when an older long question would consume the whole session", () => {
  const result = selectWeakSpots([q("long", "chemistry", 1, 14), q("a", "biology", 2, 7), q("b", "maths", 3, 7)], 10);
  assert.deepEqual(result.items.map(item => item.id), ["a", "b"]);
  assert.equal(result.minutes, 14);
});
test("uses only what fits; no question is necessary if none fits", () => {
  assert.equal(selectWeakSpots([q("long", "english", 1, 22)], 10).items.length, 0);
  const result = selectWeakSpots([q("only", "physics", 1, 9), q("no-fit", "physics", 2, 8)], 10);
  assert.deepEqual(result.items.map(item => item.id), ["only"]);
  assert.equal(result.minutes, 9);
});
test("allows a student with one subject to get a small session and budgets marks cautiously", () => {
  assert.equal(selectWeakSpots([q("a", "maths", 2, 7), q("b", "maths", 3, 7)], 10).items.length, 2);
  assert.deepEqual([weakSpotMinutes(1), weakSpotMinutes(6), weakSpotMinutes(undefined), weakSpotMinutes(12)], [3, 10, 7, 19]);
});
