import test from "node:test";
import assert from "node:assert/strict";
import {cleanRoutine,EMPTY_STUDY_ROUTINES,markRoutineSelf,parseStudyRoutines,routineDrafts,routineIsRest,routineOccurs,routineOccurrence,routinePlanKey,routineStorageKey,routineWeekDates,type StudyRoutinesState} from "../src/lib/studyRoutines";
import type {PlannerEntry} from "../src/lib/studyPlanner";

const routine=cleanRoutine({id:"words",title:"French vocabulary",minutes:15,time:"18:00",startDate:"2026-12-14",pattern:{kind:"weekly",interval:2,weekdays:[0,2,4]},paused:false,subjectPath:"/gcse/french/aqa"})!;
const now=+new Date("2026-12-14T12:00:00"),today="2026-12-14";
function state(patch:Partial<StudyRoutinesState>={}):StudyRoutinesState{return{...EMPTY_STUDY_ROUTINES,routines:[routine],...patch};}
test("flexible recurrence, local weeks, valid dates",()=>{
 assert.equal(routineOccurs(routine,"2026-12-14"),true);assert.equal(routineOccurs(routine,"2026-12-16"),true);
 assert.equal(routineOccurs(routine,"2026-12-21"),false);assert.equal(routineOccurs(routine,"2026-12-28"),true);
 assert.equal(routineOccurs(routine,"2026-12-13"),false);assert.equal(routineOccurs(routine,"2026-12-15"),false);
 const interval=cleanRoutine({...routine,pattern:{kind:"every-days",interval:3}})!;
 assert.equal(routineOccurs(interval,"2026-12-17"),true);assert.equal(routineOccurs(interval,"2026-12-18"),false);
 assert.equal(cleanRoutine({...routine,startDate:"2026-02-31"}),undefined);
 assert.equal(cleanRoutine({...routine,pattern:{kind:"weekly",interval:1,weekdays:[]}}),undefined);
 assert.equal(routineWeekDates("2026-12-16")[0],today);
});
test("weekly and one-off rest preferences do not create missed debt",()=>{
 const s=state({weeklyRest:[0],restDates:["2026-12-16"]});
 assert.equal(routineIsRest(s,today),true);
 assert.equal(routineOccurrence(s,routine,today,today,[]).state,"rest");
 assert.deepEqual(routineDrafts(s,routine,routineWeekDates(today),[],now).map(x=>x.date),["2026-12-18"]);
 assert.equal(markRoutineSelf(s,routine.id,today,now,[]),undefined);
});
test("scheduling uses exact routine occurrence identity, no duplicates/past or secondary review",()=>{
 const dates=routineWeekDates(today),drafts=routineDrafts(state(),routine,dates,[],now);
 assert.deepEqual(drafts.map(x=>x.date),["2026-12-14","2026-12-16","2026-12-18"]);
 assert.ok(drafts.every(x=>x.noReview&&x.planKey===routinePlanKey(routine.id,x.date)&&x.subjectKey===routine.subjectPath));
 const first={...drafts[0],id:"calendar-1"} as PlannerEntry;
 assert.equal(routineDrafts(state(),routine,dates,[first],now).length,2);
 assert.equal(routineDrafts(state(),routine,dates,[],+new Date("2026-12-14T19:00:00")).length,2);
});
test("only exact completed planner blocks count as documented evidence, personal marks stay distinct",()=>{
 const planned={...routineDrafts(state(),routine,[today],[],now)[0],id:"entry"} as PlannerEntry;
 assert.equal(routineOccurrence(state(),routine,today,today,[planned]).state,"scheduled");
 assert.equal(routineOccurrence(state(),routine,today,today,[{...planned,status:"done"}]).state,"due");
 assert.equal(routineOccurrence(state(),routine,today,today,[{...planned,status:"done",completedOn:today,planKey:"wrong"}]).state,"due");
 assert.equal(routineOccurrence(state(),routine,today,today,[{...planned,status:"done",completedOn:today}]).state,"done");
 const marked=markRoutineSelf(state(),routine.id,today,now,[planned])!;
 assert.equal(routineOccurrence(marked,routine,today,today,[planned]).state,"self-reported");
 assert.equal(markRoutineSelf(marked,routine.id,today,now,[planned]),undefined);
 assert.equal(markRoutineSelf(state(),routine.id,"2026-12-16",now,[]),undefined);
});
test("state parsing, scoped storage key, pause preserves personal check-ins",()=>{
 const marked=markRoutineSelf(state(),routine.id,today,now,[])!;
 const restored=parseStudyRoutines(JSON.stringify({...marked,routines:[{...routine,paused:true}]}));
 assert.equal(restored.completions.length,1);
 assert.equal(routineOccurrence(restored,restored.routines[0],today,today,[]).state,"self-reported");
 assert.notEqual(routineStorageKey("profileA"),routineStorageKey("profileB"));
 assert.deepEqual(parseStudyRoutines("not json"),EMPTY_STUDY_ROUTINES);
});
test("known exam days are excluded from routine scheduling",()=>{
 assert.deepEqual(routineDrafts(state(),routine,routineWeekDates(today),[],now,["2026-12-16"]).map(x=>x.date),["2026-12-14","2026-12-18"]);
});
