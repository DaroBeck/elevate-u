import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  accrueStudyRewards,currentQuests,EMPTY_REWARDS,parseStudyRewards,rewardInventory,rewardWeek,seasonKey,
  REWARD_ITEMS,type RewardEvidence,
} from "../src/lib/studyRewards";
import type { HubActivity } from "../src/lib/hubActivity";
import type { Mistake } from "../src/lib/studyWorkspace";
import type { PlannerEntry } from "../src/lib/studyPlanner";
const time=(day:string)=>+new Date(day+"T12:00:00");
const base=time("2026-12-23");
const focus=(id:string,day:string,seconds=600):HubActivity=>({id,kind:"focus",endedAt:time(day),seconds});
const paper=(id:string,day:string):HubActivity=>({id,kind:"paper",endedAt:time(day),seconds:1800});
const marks=(day:string,questions:number):HubActivity=>({id:"marks:"+day,kind:"questions",endedAt:time(day),seconds:0,questions});
const plan=(id:string,date:string,completedOn?:string):PlannerEntry=>({id,title:"My plan",date,time:"10:00",duration:25,status:completedOn?"done":"planned",completedOn});
const mistake=(id:string,reviewedAt:number):Mistake=>({id,title:"Retry",subject:"Biology",question:"1",notes:"",createdAt:base-86400000,dueAt:base,reviewedAt});
const evidence=(patch:Partial<RewardEvidence>={}):RewardEvidence=>({now:base,rows:[],entries:[],mistakes:[],...patch});
test("one actual ten-minute session earns only once, and reload preserves inventory",()=>{
  const ev=evidence({rows:[focus("f","2026-12-23"),focus("f","2026-12-23")]});
  const ledger=accrueStudyRewards(EMPTY_REWARDS,ev);
  assert.equal(ledger.grants.length,1);
  assert.equal(ledger.grants[0].id,"daily:2026-12-23:focus");
  assert.equal(ledger.records.studiedDays,1);
  assert.equal(Object.values(rewardInventory(ledger)).reduce((s,n)=>s+n,0),1);
  const parsed=parseStudyRewards(JSON.stringify(ledger));
  assert.deepEqual(parsed,ledger);
  assert.equal(accrueStudyRewards(parsed,ev),parsed);
});
test("ignores future rows, planned but unfinished tasks, and duplicates",()=>{
  const ledger=accrueStudyRewards(EMPTY_REWARDS,evidence({rows:[focus("future","2026-12-24"), marks("2026-12-24",30)],entries:[plan("future","2026-12-24"),plan("fake","2026-12-24","2026-12-24")],mistakes:[mistake("x",time("2026-12-24"))]}));
  assert.equal(ledger.grants.length,0);
  assert.equal(ledger.records.studiedDays,0);
});
test("planning quest uses completion date rather than scheduled date and avoids logging a planned paper twice",()=>{
  const ev=evidence({entries:[plan("a","2026-12-22","2026-12-23"),plan("a","2026-12-22","2026-12-23")],rows:[paper("plan:a","2026-12-23")]});
  const ledger=accrueStudyRewards(EMPTY_REWARDS,ev);
  assert.equal(ledger.grants.some(r=>r.id.endsWith(":follow-through")),true);
  assert.equal(ledger.grants.some(r=>r.id.endsWith(":weekly-plan")),false);
  assert.equal(ledger.records.papers,1);
  assert.equal(ledger.records.completedPlans,1);
});
test("alternatives for recall and weekly multiple distinct mistakes",()=>{
  const a=mistake("a",base), b=mistake("b",base);
  const ev=evidence({mistakes:[a,a,b]});
  const ledger=accrueStudyRewards(EMPTY_REWARDS,ev);
  assert.equal(ledger.records.reviews,2);
  assert.equal(ledger.grants.some(r=>r.id.endsWith(":recall")),true);
  assert.equal(ledger.grants.some(r=>r.id.endsWith(":weekly-review")),true);
  const fromMarks=accrueStudyRewards(EMPTY_REWARDS,evidence({rows:[marks("2026-12-23",6)]}));
  assert.equal(fromMarks.grants.some(r=>r.id.endsWith(":weekly-review")),true);
});
test("rest day and deletion never withdraw a permanent reward",()=>{
  const previous=accrueStudyRewards(EMPTY_REWARDS,evidence({rows:[focus("f","2026-12-23")]}));
  const tomorrow=evidence({now:time("2026-12-24")});
  const ledger=accrueStudyRewards(previous,tomorrow);
  assert.equal(ledger,previous);
  const quests=currentQuests(ledger,tomorrow);
  assert.equal(quests.filter(q=>q.window==="daily"&&q.earned).length,0);
  assert.equal(ledger.records.studiedDays,1);
  assert.equal(ledger.grants.length,1);
});
test("collects a missed day's reward when user returns after midnight",()=>{
  const earlier=accrueStudyRewards(EMPTY_REWARDS,evidence());
  const next=accrueStudyRewards(earlier,evidence({now:time("2026-12-24"),rows:[focus("f","2026-12-23")]}));
  assert.equal(next.grants[0].id,"daily:2026-12-23:focus");
  assert.equal(currentQuests(next,evidence({now:time("2026-12-24")})).filter(q=>q.earned).length,0);
});
test("no backdating daily quests before adoption; genuine historic milestones still count",()=>{
  const rows=["2026-12-20","2026-12-21","2026-12-22"].map((d,i)=>focus(String(i),d));
  const ledger=accrueStudyRewards(EMPTY_REWARDS,evidence({rows}));
  assert.equal(ledger.grants.filter(r=>r.id.startsWith("daily")).length,0);
  assert.equal(ledger.records.studiedDays,3);
  assert.ok(ledger.medals["first-session"]);
  assert.ok(ledger.seasons["2027-winter"]);
});
test("calendar week and season follow local calendar, including winter crossing years",()=>{
  assert.equal(rewardWeek("2026-12-27"),"2026-12-21");
  assert.equal(rewardWeek("2026-12-28"),"2026-12-28");
  assert.equal(seasonKey("2026-12-01"),seasonKey("2027-01-30"));
  assert.equal(seasonKey("2027-03-01"),"2027-spring");
});
test("corrupt or forged grant identifiers/items cannot create duplicate rewards",()=>{
  const valid=accrueStudyRewards(EMPTY_REWARDS,evidence({rows:[focus("f","2026-12-23")]}));
  const grant=valid.grants[0];
  const tampered={...valid,grants:[grant,grant,{...grant,id:"weekly:2026-12-23:steady-days"},{...grant,id:"other"},{...grant,id:"daily:2026-02-30:focus"},{...grant,item:"spurious"}],records:{papers:-3,questions:1e200}};
  const parsed=parseStudyRewards(JSON.stringify(tampered));
  assert.deepEqual(parsed.grants,[grant]);
  assert.equal(parsed.records.papers,0);
  assert.equal(parsed.records.questions,0);
  assert.ok(Object.keys(REWARD_ITEMS).includes(grant.item));
});

test("target achievement requires whole-qualification practice evidence and uses exact official order only",async()=>{
  const {reachedStudyTarget,awardTargetMedal}=await import("../src/lib/studyRewards");
  assert.equal(reachedStudyTarget("A",{grade:"A",kind:"component"}),false);
  assert.equal(reachedStudyTarget("A",undefined),false);
  assert.equal(reachedStudyTarget("A",{grade:"A",kind:"qualification"}),true);
  assert.equal(reachedStudyTarget("A",{grade:"A*",kind:"qualification"}),false);
  assert.equal(reachedStudyTarget("A",{grade:"A*",kind:"qualification"},["A*","A","B"]),true);
  assert.equal(reachedStudyTarget("A",{grade:"B",kind:"qualification"},["A*","A","B"]),false);
  const ledger=awardTargetMedal(EMPTY_REWARDS,base);
  assert.equal(ledger.medals["target-grade"],base);
  assert.equal(awardTargetMedal(ledger,base+100),ledger);
  const restored=parseStudyRewards(JSON.stringify(ledger));
  assert.equal(accrueStudyRewards(restored,evidence()).medals["target-grade"],base);
});

test("personal records remain cumulative when oldest rows roll out of bounded activity feed",()=>{
  const before=accrueStudyRewards(EMPTY_REWARDS,evidence({rows:[
    paper("p1","2026-12-23"), marks("2026-12-23",3)
  ],entries:[plan("one","2026-12-23","2026-12-23")],mistakes:[mistake("one",base)]}));
  const restored=parseStudyRewards(JSON.stringify(before));
  const after=accrueStudyRewards(restored,evidence({now:time("2026-12-24"),rows:[
    paper("p2","2026-12-24"), marks("2026-12-24",4)
  ],entries:[plan("two","2026-12-24","2026-12-24")],mistakes:[mistake("two",time("2026-12-24"))]}));
  assert.deepEqual(after.records,{studiedDays:2,papers:2,questions:7,reviews:2,daysInWeek:2,completedPlans:2,subjects:0});
  const sameDay=accrueStudyRewards(after,evidence({now:time("2026-12-24"),rows:[marks("2026-12-24",5)]}));
  assert.equal(sameDay.records.questions,8);
  assert.equal(sameDay.records.papers,2);
});
