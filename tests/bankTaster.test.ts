import assert from "node:assert/strict";
import test from "node:test";
import { bankTaster, bankTasterQuestions } from "../src/lib/resourceAccess";

const rows = Array.from({ length: 25 }, (_, i) => i);

test("visitors see a taster of each filtered Question Bank list", () => {
  const { shown, locked } = bankTaster(rows, "visitor");
  assert.equal(shown.length, bankTasterQuestions);
  assert.equal(locked, 25 - bankTasterQuestions);
  assert.deepEqual(bankTaster(rows.slice(0, 4), "visitor"), { shown: [0, 1, 2, 3], locked: 0 });
});

test("signed-in students, loading pages and sites without accounts get the whole bank", () => {
  for (const status of ["signed-in", "off", "loading"] as const) assert.equal(bankTaster(rows, status).locked, 0);
});
