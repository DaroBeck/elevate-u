import assert from "node:assert/strict";
import test from "node:test";
import { paperQuestionRef, paperQuestionTarget, readRetryDraft, writeRetryDraft } from "../src/lib/paperQuestionRetry";
import { paperQuestionComparison, paperQuestionStartPage } from "../src/lib/paperQuestionComparison";
import { exactMistakeKey } from "../src/lib/savedRevision";
import { reviewQueue } from "../src/lib/hubReviewQueue";
import { parseStudyInbox } from "../src/lib/studyInboxStorage";
import { parsePlanner } from "../src/lib/studyPlanner";
import { createNotebookNote, initialNotebookState, trashNotebookNote, updateNotebookNote } from "../src/lib/notebook";
import type { Mistake } from "../src/lib/studyWorkspace";

const course = "/gcse/biology/aqa";
const path = course+"/past-papers";
const key = "2025|June 2025|Paper 1|Paper 1 · Foundation|8461/1F|Foundation|";
const other = "2025|June 2025|Paper 1|Paper 1 · Higher|8461/1H|Higher|";
const retryHref = (paperKey:string) => path+"?"+new URLSearchParams({retryPaper:paperKey});
const source = (paperKey:string) => path+"?"+new URLSearchParams({focusPaper:paperKey});
const mistake: Mistake = {id:"exact-1",title:"Retry paper question",subject:"Biology",question:"Question 04(b)",notes:"PRIVATE HINT",href:retryHref(key),createdAt:1,dueAt:1};

test("paper retry identity uses exact course, paper and question rather than preview or PDF URL", ()=>{
  assert.equal(paperQuestionRef("Q. 4 (b)"),"4b");
  assert.equal(paperQuestionTarget(mistake)?.source,source(key));
  assert.equal(exactMistakeKey(mistake),exactMistakeKey({...mistake,question:"4 b".replace(" ",""),paperUrl:"https://aqa.org.uk/question.pdf"}));
  assert.notEqual(exactMistakeKey(mistake),exactMistakeKey({...mistake,question:"4(c)"}));
  assert.notEqual(exactMistakeKey(mistake),exactMistakeKey({...mistake,href:retryHref(other)}));
  assert.notEqual(exactMistakeKey(mistake),exactMistakeKey({...mistake,href:retryHref(key).replace("/aqa/","/ocr-a/")}));
  assert.equal(paperQuestionTarget({...mistake,href:retryHref(key)+"&retryPaper=foreign"}),undefined);
  assert.equal(paperQuestionTarget({...mistake,href:"https://example.com"+retryHref(key)}),undefined);
});

test("a correction is read from the same exact paper and same question, with linked original working", ()=>{
  const fixture = initialNotebookState();
  const {state, id} = createNotebookNote(fixture, fixture.sections[0].id, "Paper work");
  const note = updateNotebookNote(state,id,{
    paperWork:{id:"original",title:"Exact Paper",source:{title:"Exact Paper",href:source(key)},createdAt:1,
      responses:[{label:"Question 4b",answer:"Original answer",page:7,marks:[]}]},
    paperCorrections:[{id:"corr-1",question:"4b",text:"Correction",responseIndex:0}],
  });
  assert.deepEqual(paperQuestionComparison(note,mistake),{ noteId:id, correction:"Correction", original:{label:"Question 4b",answer:"Original answer",page:7,marks:[]} });
  assert.equal(paperQuestionStartPage(note,mistake),7);
  assert.equal(paperQuestionComparison(note,{...mistake,question:"4a"}),undefined);
  assert.equal(paperQuestionComparison(note,{...mistake,href:retryHref(other)}),undefined);
  const withoutCorrection = updateNotebookNote(note,id,{paperCorrections:[]});
  assert.equal(paperQuestionComparison(withoutCorrection,mistake)?.original?.answer,"Original answer");
  assert.equal(paperQuestionComparison(withoutCorrection,mistake)?.correction,undefined);
  assert.equal(paperQuestionComparison(trashNotebookNote(note,id),mistake),undefined);
});

test("daily review and Plan keep only the selected retry link, with no earlier working", ()=>{
  const exact = "/hub?view=mistakes&review=exact-1";
  const queue=reviewQueue([], [mistake,{...mistake,id:"copy",question:"4b",createdAt:0}], {today:"2026-12-20",now:2});
  assert.equal(queue.length,1);
  assert.equal(queue[0].href, exact);
  const row={id:"approved",title:"Retry one question",subjectKey:course,sourceHref:exact,date:"2026-12-20",time:"18:00",duration:10,createdAt:1};
  assert.equal(parsePlanner(JSON.stringify([row]))[0].sourceHref,exact);
  assert.equal(parseStudyInbox(JSON.stringify([{kind:"task", ...row}]))[0]?.kind,"task");
  const bad={...row,sourceHref:exact+"&notes=PRIVATE"};
  assert.equal(parsePlanner(JSON.stringify([bad]))[0].sourceHref,undefined);
  assert.equal(parseStudyInbox(JSON.stringify([{kind:"task", ...bad}])).some(task=>task.kind==="task"&&task.sourceHref),false);
});

test("retry draft persists without revealing, blocks empty completion, and is scoped to device account", ()=>{
  const map=new Map<string,string>();
  const storage={getItem:(key:string)=>map.get(key)??null,setItem:(key:string,value:string)=>{map.set(key,value);}};
  assert.equal(writeRetryDraft("student","exact-1",{answer:"",completed:true,onPaper:false},storage),false);
  assert.equal(writeRetryDraft("student","exact-1",{answer:"Written now",completed:false,onPaper:false},storage),true);
  assert.deepEqual(readRetryDraft("student","exact-1",storage),{answer:"Written now",completed:false,onPaper:false});
  assert.deepEqual(readRetryDraft("different","exact-1",storage),{answer:"",completed:false,onPaper:false});
  assert.equal(writeRetryDraft("student","exact-1",{answer:"",completed:true,onPaper:true},storage),true);
  assert.deepEqual(readRetryDraft("student","exact-1",storage),{answer:"",completed:true,onPaper:true});
});
