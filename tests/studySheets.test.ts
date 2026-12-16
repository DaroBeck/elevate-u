import assert from "node:assert/strict";
import test from "node:test";
import { commandWordsFor, formulaSheetFor } from "../src/lib/studySheets/data";

test("formula sheets exist only where we have checked content", () => {
  assert.ok(formulaSheetFor("gcse", "physics"));
  assert.ok(formulaSheetFor("gcse", "combined-science"));
  assert.ok(formulaSheetFor("a-level", "mathematics"));
  assert.equal(formulaSheetFor("gcse", "history"), undefined);
  assert.equal(formulaSheetFor("a-level", "physics"), undefined);
});

test("AS sheets leave out A level only formulas", () => {
  const rows = (level: string) => formulaSheetFor(level, "chemistry")!.sections.flatMap(s => s.rows);
  assert.ok(rows("a-level").some(r => r.eq.startsWith("pH")));
  assert.ok(!rows("as-level").some(r => r.aLevelOnly));
  assert.ok(rows("as-level").some(r => r.eq === "pV = nRT"));
});

test("command words pick the subject area", () => {
  assert.equal(commandWordsFor("physics").area, "Science");
  assert.equal(commandWordsFor("further-mathematics").area, "Maths");
  assert.equal(commandWordsFor("english-literature").area, "English");
  assert.equal(commandWordsFor("history").area, "Humanities and social sciences");
  assert.equal(commandWordsFor("french").area, "All subjects");
});
