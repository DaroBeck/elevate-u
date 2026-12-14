import assert from "node:assert/strict";
import { test } from "node:test";
import { draftRevisionWeek, revisionPicks, slotsOverlap } from "../src/lib/revisionGuide";
const a={path:"/gcse/biology/aqa",name:"Biology",level:"GCSE",board:"AQA"};
const b={path:"/gcse/chemistry/aqa",name:"Chemistry",level:"GCSE",board:"AQA"};
const subjects=[{key:a.path,label:"Biology"},{key:b.path,label:"Chemistry"}];
const now=+new Date(2026,11,14,12);
const existing=[{id:"test",date:"2026-12-14",time:"17:10",duration:25,title:"Biology",subjectKey:a.path}];
test("guide prioritises due questions, planned work, and the least recently opened subject",()=>{
  const picks=revisionPicks({subjects:[a,b],visits:[{subject:a,at:100,href:a.path,label:"Biology"}],due:2,entries:existing,now});
  assert.deepEqual(picks.map(p=>p.kind),["review","plan","paper"]);
  assert.equal(picks[2].href,b.path+"/past-papers");
  assert.deepEqual(revisionPicks({subjects:[],visits:[],due:0,entries:[],now}),[]);
});
test("revision week skips overlaps and balances against existing subject sessions",()=>{
  const draft=draftRevisionWeek({subjects,existing,now,time:"17:00",duration:25,limit:3});
  assert.deepEqual(draft.map(d=>d.date),["2026-12-15","2026-12-16","2026-12-17"]);
  assert.deepEqual(draft.map(d=>d.subjectKey),[b.path,a.path,b.path]);
  assert.ok(draft.every(d=>!existing.some(e=>slotsOverlap(d,e))));
});
test("planner skips past start times and checks overlap across midnight",()=>{
  const draft=draftRevisionWeek({subjects,existing:[],now,time:"10:00",duration:15,limit:2});
  assert.equal(draft[0].date,"2026-12-15");
  assert.ok(slotsOverlap({date:"2026-12-14",time:"23:30",duration:60,title:"a"},{date:"2026-12-15",time:"00:10",duration:25,title:"b"}));
  assert.deepEqual(draftRevisionWeek({subjects,existing:[],now,time:"24:00",duration:15,limit:2}),[]);
});
