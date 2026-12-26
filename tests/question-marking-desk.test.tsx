import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { MarkCreditTally, QuestionBankMarking } from "../src/components/topical/QuestionBankMarking";
import { QuestionBankMarkingDesk } from "../src/components/topical/QuestionBankMarkingDesk";
import { getQuestionBankPilot } from "../src/lib/questionBankPilot";

const written = getQuestionBankPilot("gcse","biology","aqa").find(q=>!q.objective && q.marks>1)!;

test("marking desk shows separate original answer and official scheme sections without an editable answer",()=>{
  const html=renderToStaticMarkup(<QuestionBankMarkingDesk parts={[written]} answerScope="try-marking"><p>Official scheme preview</p></QuestionBankMarkingDesk>);
  assert.match(html,/Your original answer/);
  assert.match(html,/Official mark scheme/);
  assert.match(html,/Official scheme preview/);
  assert.match(html,/No typed answer or choice saved/);
  assert.doesNotMatch(html,/textarea|contenteditable/);
});
test("individual mark tallies reflect a previously saved total and require explicit saving",()=>{
  const html=renderToStaticMarkup(<MarkCreditTally max={4} initial={2} onSave={()=>{}}/>);
  assert.equal((html.match(/checked=""/g)??[]).length,2);
  assert.equal((html.match(/type="checkbox"/g)??[]).length,4);
  assert.match(html,/2\/4/);
  assert.match(html,/Save tally/);
});
test("tally is present for a short written part only once the scheme is revealed, not an active exam or level marked response",()=>{
  const q={...written,marks:3,format:"short-answer"};
  const render=(question:typeof q, answerOpen:boolean, examMode=false)=>renderToStaticMarkup(<QuestionBankMarking question={question} answerOpen={answerOpen} examMode={examMode}/>);
  assert.match(render(q,true), /Count individual marks/);
  assert.doesNotMatch(render(q,false), /Count individual marks/);
  assert.doesNotMatch(render(q,true,true), /Count individual marks/);
  assert.doesNotMatch(render({...q,format:"extended-response"},true), /Count individual marks/);
});
