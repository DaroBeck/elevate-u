import assert from "node:assert/strict";
import test from "node:test";
import { cellBiologyPilotPath, cellBiologyQuestions, cellBiologyTopics, type CellBiologyQuestion } from "../src/lib/cellBiologyPilot";
import { studyLink } from "../src/lib/studyWorkspace";

test("the original pilot is navigable, has marking points and covers all three areas", () => {
  assert.equal(cellBiologyQuestions.length, 12);
  assert.deepEqual(new Set(cellBiologyQuestions.map(q => q.topic)), new Set(Object.keys(cellBiologyTopics)));
  let multipleChoice = 0;
  for (const [i, question] of cellBiologyQuestions.entries()) {
    const q: CellBiologyQuestion = question;
    assert.equal(q.id, `q${i + 1}`);
    assert.ok(q.title.trim() && q.prompt.trim() && q.answer.trim());
    assert.ok(q.marks.length && q.marks.every(point => point.trim()));
    const href = `${cellBiologyPilotPath}?item=${q.id}`;
    assert.equal(studyLink(href), href);
    if (q.options) {
      assert.ok(typeof q.correctIndex === "number" && q.options[q.correctIndex]);
      assert.equal(q.marks.length, 1);
      multipleChoice += 1;
    }
  }
  assert.equal(multipleChoice, 3);
});
