import assert from "node:assert/strict";
import test from "node:test";
import { discoveryCode } from "../src/lib/discoveryCode";
import { comparisonFor, searchExactCodes } from "../src/lib/discoveryCatalogue";

test("exact slash components, whitespace and dash aliases find the right course without matching partials", () => {
  assert.equal(discoveryCode(" 8461 / 1h "), "8461/1H");
  assert.equal(discoveryCode("GCSE Biology"), undefined);
  for (const query of ["8461", "8461/1H", "8461-1h"]) {
    const best = searchExactCodes(query)[0];
    assert.equal(best.path, "/gcse/biology/aqa");
    assert.ok(best.shortcuts.some(s => s.href.endsWith("/past-papers")));
    assert.ok(best.shortcuts.some(s => s.href.endsWith("?overview=1")));
  }
  assert.deepEqual(searchExactCodes("8461/1"), []);
});
test("comparison keeps board and specification variant separate with actual assessment codes", () => {
  const biology = comparisonFor("igcse","biology");
  const edexcel = biology.find(c => c.path === "/igcse/biology/edexcel");
  assert.ok(edexcel);
  assert.ok(edexcel.variants.some(v => v.assessments.some(a => a.code === "4BI1/1B")));
  assert.ok(edexcel.variants.some(v => v.assessments.some(a => a.code === "4WBI1/1B")));
  assert.ok(edexcel.variants.every(v => !!v.summary));
  assert.deepEqual(comparisonFor("gcse","fake-course"), []);
});

test("comparisons surface real AS/A Level companions and combined science without inventing variants", () => {
  assert.ok(comparisonFor("a-level", "biology").some(course => course.path === "/as-level/biology/aqa"));
  const science = comparisonFor("gcse", "biology");
  assert.ok(science.some(course => course.path === "/gcse/combined-science/aqa"));
  assert.ok(!science.some(course => course.path.includes("/chemistry/")));
});
