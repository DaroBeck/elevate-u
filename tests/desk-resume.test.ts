import assert from "node:assert/strict";
import test from "node:test";
import { parseExactResume, resumeForCourse } from "../src/lib/exactStudyResume";

test("a desk folder resumes the exact resource for its own board only", () => {
  const parsed = parseExactResume(JSON.stringify({kind:"question",href:"/gcse/biology/aqa/question-bank?item=aqa-8461-2022-H-03.3",label:"Q3.3"}));
  assert.ok(parsed);
  assert.equal(resumeForCourse(parsed,"/gcse/biology/aqa"),parsed);
  assert.equal(resumeForCourse(parsed,"/gcse/biology/ocr"),undefined);
  assert.equal(resumeForCourse(parsed,"/gcse/biology"),undefined);
});
