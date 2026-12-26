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

test("XP derives from validated quest and milestone receipts, never from duration itself",async()=>{
  const {studyXP,studyXPReceipts}=await import("../src/lib/studyRewards");
  const ledger=accrueStudyRewards(EMPTY_REWARDS,evidence({rows:[focus("f","2026-12-23",600)]}));
  const xp=studyXP(ledger,base);
  assert.equal(xp.questXP,10);
  assert.equal(xp.milestoneXP,25);
  assert.equal(xp.lifetime,35);
  assert.equal(xp.monthly,35);
  assert.equal(xp.monthlyQuestXP,10);
  const duplicate={...ledger,grants:[ledger.grants[0],ledger.grants[0]]};
  assert.deepEqual(studyXP(duplicate,base),xp);
  assert.equal(studyXPReceipts(duplicate,base).length,2);
  const repeated=accrueStudyRewards(ledger,evidence({rows:[focus("f","2026-12-23"),focus("long","2026-12-23",60000)]}));
  assert.ok(studyXP(repeated,base).questXP<=25,"more time can complete one spotlight, never linear XP per hour");
  assert.equal(accrueStudyRewards(repeated,evidence({rows:[focus("f","2026-12-23"),focus("long","2026-12-23",60000)]})),repeated);
});

test("preserves pre-expansion receipts and does not award newly introduced daily goals for earlier study",async()=>{
  const {studyXP}=await import("../src/lib/studyRewards");
  const original=accrueStudyRewards(EMPTY_REWARDS,evidence({rows:[focus("f","2026-12-23")]}));
  const oldRecord={...original};delete oldRecord.expandedAt;delete oldRecord.questStyle;
  const old=parseStudyRewards(JSON.stringify(oldRecord));
  const tomorrow=time("2026-12-24");
  const expanded=accrueStudyRewards(old,evidence({now:tomorrow,rows:[focus("f","2026-12-23"),paper("p","2026-12-23")]}));
  assert.ok(expanded.grants.some(row=>row.id===original.grants[0].id&&row.item===original.grants[0].item));
  assert.ok(!expanded.grants.some(row=>row.id==="daily:2026-12-23:paper-day"));
  assert.ok(studyXP(expanded,tomorrow).lifetime>=studyXP(original,base).lifetime);
});

test("spotlight choice can change before earning; earned route remains stable with one receipt per window",async()=>{
  const {chooseQuestStyle,studyXP}=await import("../src/lib/studyRewards");
  const empty=accrueStudyRewards(EMPTY_REWARDS,evidence());
  const planStyle=chooseQuestStyle(empty,"planner");
  const ev=evidence({entries:[plan("one","2026-12-23","2026-12-23")],rows:[paper("first","2026-12-23"),marks("2026-12-23",8)]});
  const earned=accrueStudyRewards(planStyle,ev);
  const daily=earned.grants.filter(row=>row.id==="daily:2026-12-23:spotlight");
  assert.equal(daily.length,1);
  assert.equal(daily[0].style,"planner");
  const switched=accrueStudyRewards(chooseQuestStyle(earned,"papers"),ev);
  assert.equal(switched.grants.filter(row=>row.id==="daily:2026-12-23:spotlight").length,1);
  const progress=currentQuests(switched,ev).find(q=>q.grantId===daily[0].id);
  assert.equal(progress?.style,"planner");
  assert.equal(progress?.earned,true);
  assert.equal(studyXP(earned,base).lifetime,studyXP(switched,base).lifetime);
  const parsed=parseStudyRewards(JSON.stringify(switched));
  assert.equal(parsed.questStyle,"papers");
  assert.equal(parsed.grants.find(row=>row.id===daily[0].id)?.style,"planner");
});

test("monthly and seasonal goals aggregate actual local dates; one grant per canonical period",async()=>{
  const {rewardMonth,rewardSeasonStart,studyXP}=await import("../src/lib/studyRewards");
  assert.equal(rewardMonth("2027-01-31"),"2027-01-01");
  assert.equal(rewardSeasonStart("2027-01-01"),"2026-12-01");
  assert.equal(rewardSeasonStart("2027-03-01"),"2027-03-01");
  const rows=Array.from({length:20},(_,i)=>focus("day"+i,`2026-12-${String(i+1).padStart(2,"0")}`));
  const now=time("2026-12-23");
  const ledger=accrueStudyRewards(EMPTY_REWARDS,evidence({now,rows}));
  assert.ok(ledger.grants.some(r=>r.id==="monthly:2026-12-01:monthly-days"));
  assert.ok(ledger.grants.some(r=>r.id==="seasonal:2026-12-01:seasonal-days"));
  assert.equal(ledger.grants.filter(r=>r.id==="seasonal:2026-12-01:seasonal-days").length,1);
  const xp=studyXP(ledger,now);
  assert.ok(xp.questXP>xp.monthlyQuestXP,"seasonal grants do not enter monthly league XP");
});

test("late week receipt remains attributed to its period month, not the date of a return",async()=>{
  const {studyXP}=await import("../src/lib/studyRewards");
  const earlier=accrueStudyRewards(EMPTY_REWARDS,evidence({now:time("2026-12-28")}));
  const rows=["2026-12-28","2026-12-29","2026-12-30"].map((day,i)=>focus("f"+i,day));
  const now=time("2027-01-01");
  const ledger=accrueStudyRewards(earlier,evidence({now,rows}));
  const xp=studyXP(ledger,now);
  assert.ok(xp.monthly>0);
  assert.equal(xp.monthlyQuestXP,0);
});

test("XP level thresholds increase continuously with exact boundary progress",async()=>{
  const {xpLevel}=await import("../src/lib/studyRewards");
  assert.equal(xpLevel(0).level,1);assert.equal(xpLevel(99).level,1);
  assert.equal(xpLevel(100).level,2);assert.equal(xpLevel(100).levelProgress,0);
  assert.equal(xpLevel(224).level,2);assert.equal(xpLevel(225).level,3);
  for(let n=0;n<200;n++){
    const threshold=100*n+25*n*(n-1)/2;
    const level=xpLevel(threshold);
    assert.equal(level.level,n+1);assert.equal(level.levelStart,threshold);assert.equal(level.levelProgress,0);
    assert.ok(level.nextLevelAt>threshold);
  }
});

test("all new cosmetic gifts are represented in obtainable quest pools; malformed spotlight cannot award",async()=>{
  const {QUESTS,studyXP}=await import("../src/lib/studyRewards");
  const pools=new Set(QUESTS.flatMap(q=>[...q.rewards]));
  assert.deepEqual([...pools].sort(),Object.keys(REWARD_ITEMS).sort());
  const original=accrueStudyRewards(EMPTY_REWARDS,evidence({rows:[focus("f","2026-12-23",1200)]}));
  const spot=original.grants.find(grant=>grant.id.endsWith(":spotlight"))!;
  assert.ok(spot);
  const malformed={...original,grants:original.grants.map(grant=>grant===spot?{...grant,style:"not-a-style"}:grant)};
  assert.ok(!parseStudyRewards(JSON.stringify(malformed)).grants.some(grant=>grant.id===spot.id));
  const good=studyXP(original,base),parsed=studyXP(parseStudyRewards(JSON.stringify(malformed)),base);
  assert.equal(good.questXP-parsed.questXP,15);
});

test("trivial paper sessions don't award paper quests",()=>{
  const ledger=accrueStudyRewards(EMPTY_REWARDS,evidence({rows:[{...paper("p","2026-12-23"),seconds:1}]}));
  assert.equal(ledger.records.papers,0);
  assert.equal(ledger.grants.some(grant=>grant.id.endsWith(":paper-day")),false);
});
