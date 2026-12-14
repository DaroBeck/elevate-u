import assert from "node:assert/strict";
import { test } from "node:test";
import { getRolloutQuestionRefs } from "../src/lib/questionBankRollout";
import { getQuestionBankPilot } from "../src/lib/questionBankPilot";
import { officialPaperLink } from "../src/lib/studyWorkspace";
import data from "../src/lib/questionBankData/verified-question-references.json";

test("reviewed source index contains multiple courses, with official links and bounded marks", () => {
  assert.ok(Object.keys(data).length > 10);
  const ids = new Set<string>();
  for (const route of Object.keys(data)) {
    const [level,subject,board] = route.split("/");
    const rows = getRolloutQuestionRefs(level,subject,board);
    assert.ok(rows.length,route);
    for (const q of rows) {
      assert.ok(officialPaperLink(q.questionPdf) && officialPaperLink(q.schemePdf),q.id);
      assert.ok(q.questionPage >= q.contextPage && q.contextPage >= 2 && q.schemePage >= 2,q.id);
      assert.ok(Number.isInteger(q.marks) && q.marks > 0 && q.marks <= 50,q.id);
      assert.ok(q.indexingStage && !ids.has(q.id),q.id); ids.add(q.id);
      if (q.objective) assert.equal(q.objective.answers.length,q.marks,q.id);
    }
  }
  assert.equal(getRolloutQuestionRefs("gcse","not-a-course","aqa").length,0);
});

test("AQA Cell biology pilot remains independent from new subject indices", () => {
  assert.equal(getQuestionBankPilot("gcse","biology","aqa").length,34);
  assert.ok(getRolloutQuestionRefs("gcse","mathematics","edexcel").some(q=>q.paperLabel?.startsWith("Paper ")));
  assert.ok(getRolloutQuestionRefs("a-level","chemistry","aqa").every(q=>q.qualLevel==="a-level"));
});
