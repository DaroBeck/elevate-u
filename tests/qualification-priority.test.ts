import assert from "node:assert/strict";
import test from "node:test";
import { prioritiseQualificationSuggestions } from "../src/lib/qualificationPriority";
import { isExcludedQualification, parseQualificationSuggestion, qualificationSuggestionMessage } from "../src/lib/qualificationSuggestion";

function row(id: string, day:number, qualification: string, reason: string) {
  return { id, name: null, email: null, message: `Qualification suggestion: ${qualification}\n\nReason: ${reason}`,
    createdAt: new Date(Date.UTC(2026,11,day)) };
}

test("rank real request text rather than repeat submissions; keep exam boards separate",()=>{
  const rows = [
    row("3",3,"SQA · Higher Mathematics","For our January prelim."),
    row("1",1,"SQA / HIGHER MATHEMATICS","No revision archive."),
    row("4",4,"SQA Higher Mathematics","FOR OUR JANUARY PRELIM!"),
    row("q1",2,"Cambridge A Level Mathematics","Additional practice would help."),
    row("q2",6,"Edexcel A Level Mathematics","Additional practice would help."),
  ];
  assert.deepEqual(prioritiseQualificationSuggestions(rows).map(x=>[x.distinctReasons,x.exampleId,x.lastRequested.getUTCDate()]),[[2,"3",3],[1,"q2",6],[1,"q1",2]]);
  assert.deepEqual(prioritiseQualificationSuggestions(rows),prioritiseQualificationSuggestions([...rows].reverse()));
});

test("ignore generic notes, malformed records, contact-bearing feedback and BTECs",()=>{
  const rows = [
    row("bad",5,"Pearson BTEC Sport","Reason text"),
    row("bad2",5,"B.T.E.C. Digital Media","Reason text"),
    {...row("bad3",5,"SQA Higher Chemistry","Reason text"),message:"General feedback"},
    {...row("bad4",5,"SQA Higher Chemistry","Reason text"),name:"General commenter"},
    {...row("bad5",5,"SQA Higher Chemistry","Reason text"),email:"fixture@example.invalid"},
    {...row("bad6",5,"SQA Higher Chemistry","Reason text"),createdAt:new Date(NaN)},
    row("ok",5,"SQA Higher Chemistry","Reason text"),
  ];
  const [result,...rest]=prioritiseQualificationSuggestions(rows);
  assert.equal(result.exampleId,"ok");
  assert.equal(result.distinctReasons,1);
  assert.equal(rest.length,0);
  assert.doesNotMatch(JSON.stringify(result),/example\.invalid|Reason text/);
});

test("BTECs are out of scope before a suggestion is written",()=>{
  const form=new FormData();
  form.set("qualification","Pearson BTEC Science");
  form.set("rationale","It would be useful.");
  assert.equal(qualificationSuggestionMessage(form),undefined);
  assert.ok(isExcludedQualification("Business and Technology Education Council Sports"));
  form.set("qualification","WJEC Level 3 Criminology");
  assert.deepEqual(parseQualificationSuggestion(qualificationSuggestionMessage(form)!),{qualification:"WJEC Level 3 Criminology",rationale:"It would be useful."});
});
