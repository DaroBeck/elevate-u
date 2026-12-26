import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CANOPY_SAMPLE_INVITE, canopyDemoRequest } from "../src/lib/canopyDemo";
import { canopyCalendarEvent, canopyXPPerDay, rankCanopyXP, summarizeCanopyLeague, summarizeCanopyGarden } from "../src/lib/canopyWorld";
import { CanopyXPLeague } from "../src/components/canopy/CanopyXPLeague";
import { CanopySharedGarden } from "../src/components/canopy/CanopyWorld";

test("Canopy XP is capped at one reward per member-day, with fair ties and independent week/month periods",()=>{
  const now=Date.parse("2027-01-02T13:00:00Z");
  const days=[
    {seat:1,you:true,day:"2027-01-02"},{seat:1,you:true,day:"2027-01-02"},
    {seat:1,you:true,day:"2026-12-31"},{seat:2,you:false,day:"2026-12-31"},
    {seat:2,you:false,day:"2027-01-01"},{seat:3,you:false,day:"2027-01-02"},
    {seat:3,you:false,day:"2027-01-03"},{seat:4,you:false,day:"2026-12-20"},
    {seat:9,you:false,day:"2027-01-02"},{seat:5,you:false,day:"not-a-date"},
  ];
  assert.equal(canopyXPPerDay,20);
  assert.deepEqual(rankCanopyXP(days,now,"week").map(r=>[r.seat,r.xp,r.rank]),[[1,40,1],[2,40,1],[3,20,3]]);
  assert.deepEqual(rankCanopyXP(days,now,"month").map(r=>[r.seat,r.xp,r.rank]),[[1,20,1],[2,20,1],[3,20,1]]);
  assert.equal(summarizeCanopyLeague(days,now,true,3).earnedToday,true);
  assert.equal(summarizeCanopyLeague([],now,false,3).earnedToday,false);
  const garden=summarizeCanopyGarden(days,now);
  assert.equal(garden.togetherDays,2);
  assert.equal(garden.weeklyTogether,2);
  assert.equal(garden.contributors,4);
});

test("league UI separates private personal points, consent and group standings",()=>{
  const base={room:"demo-room",demo:true,busy:false,onStudy:()=>{},onToggle:async()=>true};
  const disabled=renderToStaticMarkup(<CanopyXPLeague {...base} league={null}/>);
  assert.match(disabled,/not connected on this preview/);
  assert.doesNotMatch(disabled,/Opt in to group XP/);
  const noConsent=renderToStaticMarkup(<CanopyXPLeague {...base} league={{optedIn:false,participants:0,earnedToday:false,week:[],month:[]}}/>);
  assert.match(noConsent,/Opt in to group XP/);
  assert.match(noConsent,/Sample buddies never create XP or rankings/);
  const html=renderToStaticMarkup(<CanopyXPLeague {...base} league={{optedIn:true,participants:1,earnedToday:true,
    week:[{seat:1,you:true,xp:20,days:1,rank:1}],month:[{seat:1,you:true,xp:20,days:1,rank:1}]}}/>);
  assert.match(html,/Leave league/);
  assert.match(html,/Rank 1/);
  assert.match(html,/20 XP/);
  assert.match(html,/Equal XP earns equal rank/);
  assert.match(html,/do not share your personal Study World XP/);
  assert.match(html,/More time or more sessions on that day cannot increase your XP/);
});

test("garden achievement UI and target control remain cooperative rather than time-ranked",()=>{
  const html=renderToStaticMarkup(<CanopySharedGarden data={{settings:null,sessions:null,gardenTarget:8,
    garden:[{seat:1,you:true,day:"2026-12-23"},{seat:2,you:false,day:"2026-12-23"}],
    serverTime:Date.parse("2026-12-23T13:00:00Z")}} demo={false} onStudy={()=>{}} host onTarget={async()=>true}/>);
  assert.match(html,/2 of 8 shared member-days/);
  assert.match(html,/Save target/);
  assert.match(html,/Group achievements/);
  assert.match(html,/Days studied together this week/);
  const member=renderToStaticMarkup(<CanopySharedGarden data={{settings:null,sessions:null,gardenTarget:8,garden:[],serverTime:Date.now()}} demo={false} onStudy={()=>{}}/>);
  assert.doesNotMatch(member,/Save target/);
});

test("calendar export contains only the session and valid escaped event fields",()=>{
  const calendar=canopyCalendarEvent({id:"b7066aac-1234-4000-8000-000000000001",title:"Recall, review; finish\nATTENDEE:private",minutes:25,startsAt:"2026-12-24T13:00:00.000Z",attendance:{going:true,count:8}},Date.parse("2026-12-23T13:00:00Z"));
  assert.match(calendar,/DTSTART:20261224T130000Z\r\nDTEND:20261224T132500Z/);
  assert.match(calendar,/SUMMARY:Recall\\, review\\; finish\\nATTENDEE:private/);
  assert.doesNotMatch(calendar,/\r\nATTENDEE:|attendance|invite|roomId/i);
});

test("demo league verifies separate opt-in, excludes old/manual/short/private/corrected study and caps duplicate days; RSVP and targets are private",async()=>{
  const storage=new Map<string,string>();
  Object.defineProperty(globalThis,"window",{value:{localStorage:{getItem:(k:string)=>storage.get(k),setItem:(k:string,v:string)=>storage.set(k,v)}},configurable:true});
  const old=Date.now;let now=Date.parse("2026-12-23T13:00:00Z");Date.now=()=>now;
  const req=async(path="",body?:Record<string,unknown>,owner="league-owner")=>{
    const response=await canopyDemoRequest(path,body?{method:"POST",body:JSON.stringify(body)}:undefined,owner);
    return {status:response.status,data:await response.json()};
  };
  try {
    const room=(await req("",{action:"create",name:"Private league"})).data.room.id;
    const world=async()=> (await req("/world?room="+room)).data;
    const study=async()=> (await req("/study?room="+room)).data;
    async function timer(shared:boolean,seconds:number) {
      await req("/study",{action:"start",room,activity:"notes",subject:"Biology",shared});
      now+=seconds*1000;
      const id=(await study()).open.id;
      await req("/study",{action:"finish",room,id});return id;
    }
    await timer(true,360);
    assert.equal((await world()).league.optedIn,false);
    assert.equal((await world()).league.week.length,0);
    await req("/world",{action:"league-opt-in",room,enabled:true,xp:99_999_999});
    assert.equal((await world()).league.optedIn,true);
    assert.equal((await world()).league.week.length,0);
    await req("/study",{action:"manual",room,activity:"papers",subject:"Biology",minutes:120,shared:true});
    await timer(true,299);
    await timer(false,360);
    assert.equal((await world()).league.week.length,0);
    const one=await timer(true,360), two=await timer(true,360);
    assert.equal((await world()).league.week[0].xp,20);
    assert.equal((await world()).league.week[0].days,1);
    await req("/study",{action:"adjust",room,id:one,seconds:3600});
    assert.equal((await world()).league.week[0].xp,20);
    await req("/study",{action:"privacy",room,id:two,shared:false});
    assert.equal((await world()).league.week.length,0);
    now+=86_400_000;
    await timer(true,360);
    assert.equal((await world()).league.week[0].xp,20);
    await req("/world",{action:"league-opt-in",room,enabled:false});
    assert.equal((await world()).league.week.length,0);
    assert.equal((await world()).garden.length>0,true);
    await req("/world",{action:"league-opt-in",room,enabled:true});
    assert.equal((await world()).league.week.length,0);
    assert.equal((await req("/world?room="+room,undefined,"other-account")).status,404);
    assert.equal((await req("/world",{action:"garden-goal",room,target:8})).status,200);
    assert.equal((await world()).gardenTarget,8);
    assert.equal((await req("/world",{action:"garden-goal",room,target:100})).status,400);
    const scheduled={action:"schedule",room,title:"Sunday study",startsAt:new Date(now+86_400_000).toISOString(),minutes:25};
    assert.equal((await req("/world",scheduled)).status,200);
    const session=(await world()).sessions[0];
    assert.deepEqual(session.attendance,{going:false,count:0});
    await req("/world",{action:"rsvp",room,id:session.id,going:true});
    await req("/world",{action:"rsvp",room,id:session.id,going:true});
    assert.deepEqual((await world()).sessions[0].attendance,{going:true,count:1});
    await req("/world",{action:"rsvp",room,id:session.id,going:false});
    assert.deepEqual((await world()).sessions[0].attendance,{going:false,count:0});
    assert.equal((await req("/world",{action:"rsvp",room,id:"other-session",going:true})).status,404);
    const publicRoom=(await req("",{action:"create",name:"Public group",publicGroup:true})).data.room.id;
    const publicData=(await req("/world?room="+publicRoom)).data;
    assert.equal(publicData.league,null);assert.equal(publicData.gardenTarget,null);
    assert.equal((await req("/world",{action:"league-opt-in",room:publicRoom,enabled:true})).status,403);
    assert.equal((await req("/world",{action:"rsvp",room:publicRoom,id:session.id,going:true})).status,403);
    // Leaving and rejoining does not restore the old consent or private logs.
    const sample=(await req("",{action:"join",code:CANOPY_SAMPLE_INVITE})).data.room.id;
    await req("/world",{action:"league-opt-in",room:sample,enabled:true});
    await req("/study",{action:"manual",room:sample,activity:"homework",subject:"Biology",minutes:20,shared:false});
    assert.equal((await req("/study?room="+sample)).data.mine.length,1);
    await req("",{action:"leave",room:sample});
    await req("",{action:"join",code:CANOPY_SAMPLE_INVITE});
    assert.equal((await req("/world?room="+sample)).data.league.optedIn,false);
    assert.equal((await req("/study?room="+sample)).data.mine.length,0);
  } finally {Date.now=old;}
});
