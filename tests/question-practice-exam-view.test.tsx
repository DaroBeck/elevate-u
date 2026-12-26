import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { QuestionBankMarking } from "../src/components/topical/QuestionBankMarking";
import { getQuestionBankPilot } from "../src/lib/questionBankPilot";

const rows=getQuestionBankPilot("gcse","biology","aqa");
const choice=rows.find(q=>q.objective)!;
const written=rows.find(q=>!q.objective)!;

test("exam-mode fallback choices never render checks, earned marks or answer keys, even when a previous score exists",()=>{
  const html=renderToStaticMarkup(<QuestionBankMarking question={{...choice, boxes:undefined}} examMode current={{awarded:0,max:choice.marks,method:"checked"}} answerOpen={true} answerScope="try-exam" />);
  assert.match(html,/aria-label="Answer options"/);
  assert.doesNotMatch(html,/Check answer|Correct:|Auto-checked|Change your mark|Save self-mark/);
});
test("written-question marking does not mount in an active exam",()=>{
  const html=renderToStaticMarkup(<QuestionBankMarking question={written} examMode current={{awarded:1,max:written.marks,method:"self"}} answerOpen={true} answerScope="try-exam" />);
  assert.equal(html,"");
});
test("submitted exam review exposes self-marking against the scheme without a retry/edit button",()=>{
  const html=renderToStaticMarkup(<QuestionBankMarking question={written} reviewed answerOpen answerScope="try-exam" onAttemptScore={()=>{}} />);
  assert.match(html,/How many marks did you get|Marks for Q/);
  assert.doesNotMatch(html,/Try again|Check answer/);
});
