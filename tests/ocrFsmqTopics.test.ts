import assert from "node:assert/strict";
import test from "node:test";
import { getCourseOverview } from "../src/lib/courseOverview";
import { bankLeafIds, buildBankOutline, getBankPickerLabels } from "../src/lib/questionBank";
import { getBankSpecificationDetails } from "../src/lib/questionBankSpecDetails";

test("OCR FSMQ shares the seven revision sections between its overview and bank", async () => {
  const route = ["level-3", "additional-maths", "ocr"] as const;
  const overview = getCourseOverview(...route);
  assert.ok(overview);
  const [variant] = overview;
  assert.deepEqual(variant.topics?.map(t => t.title), [
    "Algebra", "Geometry", "Trigonometry", "Selections",
    "Exponentials and logarithms", "Numerical Methods", "Calculus",
  ]);
  assert.deepEqual(variant.assessments.map(a => [a.code, a.minutes, a.marks]), [["6993/01", 120, 100]]);
  assert.ok(variant.topics?.every(t => t.assessedIn.join() === "paper-1"));

  const [outline] = buildBankOutline(overview, ...route, await getBankSpecificationDetails(...route));
  assert.deepEqual(outline.groups.map(g => g.topics.map(t => t.title)), variant.topics?.map(t => t.subtopics));
  const labels = getBankPickerLabels(outline.groups);
  assert.deepEqual(labels.sections.get("1.0"), { title: "Algebra", number: "1.0" });
  const inequalities = outline.groups[1].topics[2];
  assert.deepEqual(labels.topics.get(inequalities.id), { title: "Linear inequalities", number: "2.3" });
  assert.equal(inequalities.children?.length, 3);
  assert.match(inequalities.children?.[2].title ?? "", /Linear programming/);
  assert.deepEqual(outline.groups[6].topics.map(t => t.title), ["Differentiation", "Integration"]);
  const leafIds = outline.groups.flatMap(g => g.topics.flatMap(bankLeafIds));
  assert.equal(new Set(leafIds).size, leafIds.length);
});
