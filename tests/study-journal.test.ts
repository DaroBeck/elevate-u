import test from "node:test";
import assert from "node:assert/strict";
import { journalSessionOptions,journalPlanOptions,journalSearch,saveJournalEntry,parseStudyJournal,journalStorageKey,type JournalDraft } from "../src/lib/studyJournal";
import type {HubActivity} from "../src/lib/hubActivity";
import type {PlannerEntry} from "../src/lib/studyPlanner";
const now=Date.UTC(2026,11,15,12,0),subjectPath="/gcse/biology/aqa";
const rows:HubActivity[]=[
 {id:"recorded-focus",kind:"focus",seconds:1200,endedAt:now-1000,details:{subject:"Biology",activity:"Revision notes",subjectKey:subjectPath}},
 {id:"no-time",kind:"focus",seconds:0,endedAt:now-1000},{id:"future",kind:"paper",seconds:900,endedAt:now+1000},{id:"bank",kind:"questions",seconds:0,endedAt:now-500,questions:3},
];
const plans:PlannerEntry[]=[{id:"planned",title:"Cell structure",date:"2026-12-14",time:"18:00",duration:20,subjectKey:subjectPath,resourceKind:"topic",sourceHref:subjectPath+"/learning-checklist?topic="+encodeURIComponent(JSON.stringify(["Cell biology","Cells","Cell structure"]))},
{id:"unsafe",title:"Unsafe link",date:"2026-12-14",time:"18:00",duration:20,subjectKey:subjectPath,resourceKind:"topic",sourceHref:"https://outside.invalid"}];
const context={activities:journalSessionOptions(rows,now),plans:journalPlanOptions(plans),assignments:[{id:"assignment1",title:"Cell practical report",subjectPath}]};
const draft:JournalDraft={accomplishment:"I labelled an animal cell",difficulty:"I mixed up membrane and wall",nextStep:"Review membrane vocabulary",activityId:"recorded-focus",planId:"planned",assignmentId:"assignment1"};
test("only actual elapsed focus or paper sessions may be linked",()=>{
 assert.deepEqual(context.activities.map(row=>row.id),["recorded-focus"]);
 assert.equal(context.plans[0].sourceHref?.startsWith(subjectPath+"/learning-checklist"),true);
 assert.equal(context.plans[1].sourceHref,undefined);
 assert.equal(saveJournalEntry([],{...draft,activityId:"fictional"},context,"journal",now),undefined);
 assert.equal(saveJournalEntry([],{...draft,assignmentId:"another-account"},context,"journal",now),undefined);
});
test("one reflection per session, edit preserves validated historical references",()=>{
 const saved=saveJournalEntry([],draft,context,"journal",now)!;
 assert.equal(saved[0].activity?.id,draft.activityId);
 assert.equal(saved[0].subjectPath,subjectPath);
 assert.equal(saveJournalEntry(saved,draft,context,"second",now+10),undefined);
 const historical=saveJournalEntry(saved,{...draft,difficulty:"Still needs review"},{activities:[],plans:[],assignments:[]},"journal",now+20)!;
 assert.equal(historical[0].activity?.id,draft.activityId);
 assert.equal(historical[0].createdAt,now);assert.equal(historical[0].updatedAt,now+20);
 assert.deepEqual(parseStudyJournal(JSON.stringify(historical)),historical);
});
test("search finds text, planned topic, assignment or subject and separates personal entries",()=>{
 const saved=saveJournalEntry([],draft,context,"journal",now)!;
 const more=saveJournalEntry(saved,{accomplishment:"Prepared a timetable",difficulty:"",nextStep:""},context,"general",now+10)!;
 assert.equal(journalSearch(more,"membrane cell",subjectPath).length,1);
 assert.equal(journalSearch(more,"practical report","").length,1);
 assert.equal(journalSearch(more,"", "none").length,1);
 assert.notEqual(journalStorageKey("profileA"),journalStorageKey("profileB"));
});
test("independently selected links never silently change the linked subject",()=>{
 const foreignPlan={...context.plans[0],id:"maths",subjectPath:"/gcse/mathematics/aqa"};
 assert.equal(saveJournalEntry([],{...draft,planId:"maths"},{...context,plans:[foreignPlan]},"journal",now),undefined);
});
