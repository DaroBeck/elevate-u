import assert from "node:assert/strict";
import { test } from "node:test";
import { advanceClock, clockLeft, examDeskHref, examDocumentHref, getExamEdition, readyClock } from "../src/lib/examDesk";
import { hasExamResponse, isExamQuestionAnswered, newExamWork, parseExamWork } from "../src/lib/examDeskWork";

const mcq=getExamEdition("cambridge-biology-0610-21-june-2024")!;
const written=getExamEdition("cambridge-biology-0610-41-june-2024")!;
test("interactive links map exact editions, not similar papers or arbitrary URLs",()=>{
  assert.equal(examDeskHref("igcse/biology/cambridge",mcq.source),"/exam-desk/"+mcq.id);
  assert.equal(examDeskHref("igcse/biology/cambridge",mcq.source.replace("520442","671225")),undefined);
  assert.equal(examDeskHref("a-level/biology/ocr",mcq.source),undefined);
  assert.equal(examDeskHref("igcse/biology/cambridge","https://example.org/0610.pdf"),undefined);
  for(const paper of [mcq,written]) {
    assert.equal(paper.questions.reduce((n,q)=>n+q.marks,0),paper.marks);
    assert.ok(paper.questions.every((q,i)=>q.number===i+1&&q.page>=2&&q.endPage>=q.page&&q.endPage<=paper.pages));
  }
  assert.equal(mcq.questions[27].page,10);
  assert.match(examDocumentHref(mcq,10,mcq.questions[27]),/#page=10&view=FitH,433$/);
  assert.notEqual(examDocumentHref(mcq,10,mcq.questions[27]),examDocumentHref(mcq,10,mcq.questions[26]));
  assert.deepEqual(written.questions[2],{number:3,page:9,endPage:11,top:62,marks:11,kind:"written"});
});
test("timer preserves elapsed time through pause, resume and finish",()=>{
  const ready=readyClock(45,25);
  assert.equal(ready.total,3375);
  const running=advanceClock(ready,"start",1000);
  assert.equal(clockLeft(running,11000),3365);
  const pause=advanceClock(running,"pause",11000);
  assert.equal(clockLeft(pause,61000),3365);
  const resume=advanceClock(pause,"start",61000);
  assert.equal(clockLeft(resume,69000),3357);
  const finish=advanceClock(resume,"finish",69000);
  assert.equal(clockLeft(finish,100000),3357);
  assert.equal(advanceClock(finish,"start",100000),finish);
  assert.equal(advanceClock(resume,"pause",9e7).status,"finished");
});
test("decimal extra time and legacy saved clocks survive re-opening the desk",()=>{
  const preferred=readyClock(45,12.5);
  assert.equal(preferred.total,3038);
  assert.equal(parseExamWork(JSON.stringify({...newExamWork(mcq),clock:preferred}),mcq).clock.extraPercent,12.5);
  const largest=readyClock(45,200);
  assert.equal(parseExamWork(JSON.stringify({...newExamWork(mcq),clock:largest}),mcq).clock.total,8100);
  const legacy=readyClock(45,25);
  delete legacy.extraPercent;
  assert.equal(parseExamWork(JSON.stringify({...newExamWork(mcq),clock:legacy}),mcq).clock.total,3375);
});

test("local work limits restores to valid questions and tracks a meaningful answer",()=>{
  const work=newExamWork(mcq);
  const parsed=parseExamWork(JSON.stringify({...work,active:999,responses:{
    "1":{answer:"B",marks:[]},
    "2":{answer:"X",marks:[{kind:"text",id:"txt",color:"#123abc",x:2,y:5,text:"working"}]},
    "3":{answer:"<script>",marks:[]},
    "900":{answer:"A",marks:[]},
  }}),mcq);
  assert.equal(parsed.active,0);
  assert.equal(parsed.responses[1].answer,"B");
  assert.equal(parsed.responses[2].answer,"");
  assert.equal(hasExamResponse(parsed.responses[2]),true);
  assert.equal(isExamQuestionAnswered(mcq.questions[1],parsed.responses[2]),false);
  assert.equal(isExamQuestionAnswered(written.questions[1],parsed.responses[2]),true);
  assert.equal(hasExamResponse(parsed.responses[3]),false);
  assert.equal(parsed.responses[900],undefined);
});
