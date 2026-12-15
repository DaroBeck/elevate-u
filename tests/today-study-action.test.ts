import { test } from "node:test";
import assert from "node:assert/strict";
import { todayStudyAction } from "../src/lib/todayStudyAction";
import { emptyRunway, mergeRunway, type BoardExam } from "../src/lib/examRunway";
import type { Mistake, StudySubject } from "../src/lib/studyWorkspace";
import timetable from "../src/lib/examRunway2027.json";

const bio:StudySubject={name:"Biology",path:"/gcse/biology/aqa",level:"GCSE",board:"AQA"};
const chem:StudySubject={name:"Chemistry",path:"/gcse/chemistry/aqa",level:"GCSE",board:"AQA"};
const exam=(path:string,date:string)=>({exam:{id:"exam",title:"Paper 1",subjectPath:path,date,done:[]},official:undefined});
const official=(path:string)=>timetable.exams.find(row=>row.subjectPath===path) as BoardExam;
const runway=(s:StudySubject)=>mergeRunway(emptyRunway,[official(s.path)],[s.path]);
const now=Date.parse("2027-05-11T12:00:00Z");
const mistake=(id:string,subject:string,offset:number,href?:string):Mistake=>(
  {id,title:"Mark scheme review",subject,question:"3b",notes:"",createdAt:now-10000,dueAt:now+offset,href}
);
const base={subjects:[bio,chem], visits:[], mistakes:[], now, today:"2027-05-11", runway:[], confidence:{}};

test("an exam today gets a logistics prompt instead of a long revision task",()=>{
  const action=todayStudyAction({...base,runway:[exam(chem.path,base.today)],mistakes:[mistake("due","Chemistry",-10)]});
  assert.equal(action?.kind,"exam-day");
  assert.equal(action?.minutes,undefined);
  assert.match(action!.reason,/your timetable/);
});

test("a due retry from the next exam course leads over unrelated, older retries",()=>{
  const action=todayStudyAction({...base,runway:runway(chem),mistakes:[
    mistake("older","Biology",-10000,bio.path+"/past-papers"),mistake("match","Unknown",-10,chem.path+"/past-papers?q=3"),
    mistake("future","Chemistry",10),
  ]});
  assert.equal(action?.href,"/hub?view=mistakes&review=match");
  assert.match(action!.reason,/published timetable/);
});

test("paper-specific verified confidence links to the correct archive",()=>{
  const action=todayStudyAction({...base,today:"2027-05-07",runway:runway(bio),confidence:{
    [bio.path+":organisation"]:"needs-practice",[bio.path+":ecology"]:"needs-practice",
  }});
  assert.equal(action?.title,"Practise Organisation");
  assert.equal(action?.href,bio.path+"/past-papers");
  assert.match(action!.reason,/Needs practice/);
});

test("a label shared by distinct qualifications does not guess the course",()=>{
  const secondChem={...chem,path:"/a-level/chemistry/ocr"};
  const action=todayStudyAction({...base,subjects:[bio,chem,secondChem],runway:[exam(chem.path,"2027-05-12")],mistakes:[mistake("ambiguous","Chemistry",-30)]});
  assert.equal(action?.kind,"exam-practice");
  assert.equal(action?.href,chem.path+"/past-papers");
});

test("missing or past exam records never turn into invented deadlines",()=>{
  const action=todayStudyAction({...base,runway:[exam(chem.path,"2027-05-10")]});
  assert.equal(action?.kind,"practice");
  assert.doesNotMatch(action!.reason,/is in|tomorrow|published timetable/);
  assert.equal(todayStudyAction({...base,subjects:[]}),undefined);
});

test("invalid retry IDs are ignored and the oldest due valid retry deep-links",()=>{
  const action=todayStudyAction({...base,mistakes:[mistake("../bad","",-50),mistake("past-1","",-10),mistake("past-2","",-20)]});
  assert.equal(action?.href,"/hub?view=mistakes&review=past-2");
});
