import assert from "node:assert/strict";
import { test } from "node:test";
import { eligibleQuickPaper, leastRecent, quickPick } from "../src/lib/quickRevision";
import type { PastPaper } from "../src/lib/pastPapers";
import type { StudySubject } from "../src/lib/studyWorkspace";
import type { BoardExam } from "../src/lib/examRunway";
const bio:StudySubject={name:"Biology",path:"/gcse/biology/aqa",level:"GCSE",board:"AQA"};
const maths:StudySubject={name:"Mathematics",path:"/gcse/mathematics/edexcel",level:"GCSE",board:"Edexcel"};
const today="2027-05-01", now=Date.parse(today+"T12:00:00Z");
const exam:BoardExam={id:"a",session:"AM",source:"aqa",date:"2027-05-11",subjectPath:bio.path,codes:["8461/1H"],title:"Biology · Paper 1"};
const match={official:exam,exam:{id:"a",title:exam.title,date:exam.date,subjectPath:bio.path,done:[]}};
const baseline={subjects:[bio,maths],visits:[],mistakes:[],now,today,minutes:25 as const,runway:[match],confidence:{}};
test("prioritises an actually due retry, not a future or unsaved item",()=>{
  const due={id:"key-1",title:"Past paper",question:"3(b)",subject:"Biology",notes:"",createdAt:now-3000,dueAt:now-1000};
  const pick=quickPick({...baseline,mistakes:[{...due,id:"future",dueAt:now+100},due]});
  assert.equal(pick?.kind,"mistake");
  assert.equal(pick?.href,"/hub?view=mistakes&review=key-1");
});
test("uses explicit low confidence for an upcoming paper; does not assume untracked topics are weak",()=>{
  const confidence={[bio.path+":cell-biology"]:"needs-practice" as const};
  assert.equal(quickPick(baseline)?.kind,"questions");
  assert.equal(quickPick({...baseline,confidence})?.title,"Work on Cell biology");
  assert.equal(quickPick({...baseline,confidence,today:"2027-05-12"})?.kind,"questions");
});
test("least recent respects most recent visit and saved course paths",()=>{
  assert.deepEqual(leastRecent([bio,maths],[{subject:bio,href:bio.path,label:"Biology",at:20},{subject:maths,href:maths.path,label:"Maths",at:10},{subject:bio,href:bio.path,label:"Biology",at:1}]).map(x=>x.name),["Mathematics","Biology"]);
});
test("paper candidate is a full official timed paper, not section, tier or guessed time",()=>{
  const p:PastPaper={title:"Paper 1",session:"June 2025",group:"Paper 1",year:2025,durationMinutes:40,questionPaper:"https://www.aqa.org.uk/example.pdf",markScheme:"https://www.aqa.org.uk/scheme.pdf"};
  assert.equal(eligibleQuickPaper(p,45),true);
  assert.equal(eligibleQuickPaper({...p,variant:"Core"},45,"core"),true);
  for(const patch of [{durationMinutes:undefined},{durationMinutes:60},{assessmentType:"free-response"},{variant:"Higher"},{questionPaper:"https://example.com/paper.pdf"},{kind:"specimen"},{legacy:true}] as Partial<PastPaper>[])assert.equal(eligibleQuickPaper({...p,...patch},45,""),false);
});
