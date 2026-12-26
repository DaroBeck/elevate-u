import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PracticeSessionAnalysis, QuestionConfidencePicker } from "../src/components/topical/PracticeSessionAnalysis";
import type { PracticeSession } from "../src/lib/questionPracticeSessions";
import type { BankQuestionRef } from "../src/lib/questionBankIndex";

const session: PracticeSession = {
  ids:["q1","q2","q3"],maxMarks:{q1:2,q2:2,q3:1},at:2,
  mode:"exam",attemptId:"try-insight",startedAt:0,savedAt:60000,elapsedMs:60000,submittedAt:60000,
  deadline:60000,visited:["q1","q2","q3"],prior:{},marks:{q1:{awarded:2,max:2,method:"checked"},q2:{awarded:1,max:2,method:"self"}},
  questionTiming:{byId:{q1:20000,q2:30000},partial:true},confidence:{q1:"guessed",q2:"confident",q3:"unsure"}
};
function row(id:string,paperId:string,ref:string): BankQuestionRef {
  return { id,paperId,paperCode:"TEST",year:2023,sitting:"June 2023",title:"Example",preview:"",ref,marks:2,format:"multiple-choice",codes:[],skills:[],questionPage:1,contextPage:1,schemePage:1,questionPdf:"https://example.com/paper.pdf",schemePdf:"https://example.com/mark.pdf",componentDurationMinutes:10,componentMaxMarks:100 };
}
test("scorecard renders honest timing coverage and distinguishes lucky guesses from confidence gaps",()=>{
  const output=renderToStaticMarkup(<PracticeSessionAnalysis session={session} rows={new Map([["q1",row("q1","a","1")],["q2",row("q2","b","2")]])} review={()=>{}}/>);
  assert.match(output,/50s/);
  assert.match(output,/3\.6/);
  assert.match(output,/2 of 3 questions/);
  assert.match(output,/Some earlier or unobserved time was not captured/);
  assert.match(output,/correct guess may be luck/);
  assert.match(output,/confident answers where marks were lost/);
  assert.match(output,/Time by source paper/);
  assert.match(output,/above paper pace/);
});
test("locked picker never exposes editable confidence choices",()=>{
  const output=renderToStaticMarkup(<QuestionConfidencePicker value="guessed" locked onChange={()=>{}}/>);
  assert.equal((output.match(/ disabled=""/g) ?? []).length,3);
  assert.match(output,/aria-pressed="true"[^>]*>Guessed/);
});
