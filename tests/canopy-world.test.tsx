import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CANOPY_SAMPLE_INVITE, canopyDemoRequest } from "../src/lib/canopyDemo";
import { gardenDate, gardenDayTimestamp, gardenDaysTogether, gardenWeekStart, parseRoomSettings, parseScheduledStudy, summarizeCanopyGarden } from "../src/lib/canopyWorld";
import { CanopyRoomKinds, CanopySharedGarden } from "../src/components/canopy/CanopyWorld";

test("room types and schedule inputs reject unsafe text, stale dates and unsupported durations",()=>{
  assert.deepEqual(parseRoomSettings({mode:"quiet",subject:"ignored"}),{mode:"quiet",subject:""});
  assert.deepEqual(parseRoomSettings({mode:"subject",subject:"  Biology  "}),{mode:"subject",subject:"Biology"});
  assert.equal(parseRoomSettings({mode:"subject",subject:"me@example.org"}),undefined);
  assert.equal(parseRoomSettings({mode:"unknown"}),undefined);
  assert.equal(parseRoomSettings({mode:"subject",subject:""}),undefined);
  const now=Date.parse("2026-12-23T13:00:00Z");
  const valid={title:"Chemistry study",startsAt:"2026-12-24T13:00:00.000Z",minutes:25};
  assert.deepEqual(parseScheduledStudy(valid,now),valid);
  for(const input of [{minutes:20},{title:"Use https://example.org"},{startsAt:"2026-12-22T13:00:00.000Z"},{startsAt:"2027-05-01T13:00:00.000Z"},{startsAt:"2026-12-24T13:00:00"},{startsAt:"2027-02-30T13:00:00.000Z"}])
    assert.equal(parseScheduledStudy({...valid,...input},now),undefined);
});

test("garden member-days are deduplicated and missed weeks do not erase progress",()=>{
  const now=Date.parse("2026-12-23T13:00:00Z");
  const rows=[
    {seat:1,you:true,day:"2026-12-23"},{seat:1,you:true,day:"2026-12-23"},
    {seat:2,you:false,day:"2026-12-23"},{seat:1,you:true,day:"2026-12-20"},
    {seat:2,you:false,day:"2026-12-17"},{seat:3,you:false,day:"2026-12-17"},
    {seat:3,you:false,day:"2026-12-27"},
  ];
  const summary=summarizeCanopyGarden(rows,now);
  assert.equal(summary.total,5);
  assert.equal(summary.mine,2);
  assert.equal(summary.weekly,2);
  assert.equal(summary.milestones.length,2);
  assert.equal(summary.contributedToday,true);
  const later=summarizeCanopyGarden(rows.slice(0,-1),now+14*86_400_000);
  assert.equal(later.total,5);
  assert.equal(later.weekly,0);
  assert.equal(later.milestones.length,2);
  assert.equal(gardenDate(Date.parse("2026-07-05T23:30:00Z")),"2026-07-06");
  assert.equal(gardenWeekStart(Date.parse("2026-07-05T23:30:00Z")),"2026-07-06");
  assert.deepEqual(gardenDaysTogether(rows,now),["2026-12-23"]);
  assert.equal(gardenDate(gardenDayTimestamp("2026-07-06")),"2026-07-06");
  assert.equal(gardenDayTimestamp("2026-07-06"),Date.parse("2026-07-05T23:00:00Z"));
});

test("room and garden example UI has accessible milestone text and transparent scope",()=>{
  const types=renderToStaticMarkup(<CanopyRoomKinds/>);
  assert.match(types,/Quiet library/);
  assert.match(types,/Pomodoro room/);
  assert.match(types,/Subject studio/);
  const garden=renderToStaticMarkup(<CanopySharedGarden data={{settings:null,sessions:null,garden:[],serverTime:Date.parse("2026-12-23T13:00:00Z")}} demo={true} onStudy={()=>{}}/>);
  assert.match(garden,/Invite only/);
  assert.match(garden,/Weekly planting challenge/);
  assert.match(garden,/completed, opt-in shared stopwatch logs/);
  assert.match(garden,/browser-only demonstration/);
  assert.match(garden,/no penalty for missing a day/);
  const publicGarden=renderToStaticMarkup(<CanopySharedGarden data={{settings:null,sessions:null,garden:null,serverTime:Date.now()}} demo={false} onStudy={()=>{}}/>);
  assert.match(publicGarden,/only available within invite-only groups/);
});

test("browser demo: valid room scheduling, private reflection, true stopwatch garden contributions, and owner separation",async()=>{
  const storage=new Map<string,string>();
  Object.defineProperty(globalThis,"window",{value:{localStorage:{getItem:(k:string)=>storage.get(k),setItem:(k:string,v:string)=>storage.set(k,v)}},configurable:true});
  const old=Date.now;
  let now=Date.parse("2026-12-23T13:00:00Z");
  Date.now=()=>now;
  const request=async(path="",body?:Record<string,unknown>,owner="one")=>{
    const response=await canopyDemoRequest(path,body?{method:"POST",body:JSON.stringify(body)}:undefined,owner);
    return {status:response.status,data:await response.json()};
  };
  try {
    const created=await request("",{action:"create",name:"Test private room"});
    const room=created.data.room.id;
    const world=async()=> (await request("/world?room="+room)).data;
    const study=async()=> (await request("/study?room="+room)).data;
    assert.equal((await world()).settings.mode,"quiet");
    assert.equal((await request("/world",{action:"settings",room,mode:"subject",subject:"Biology"})).status,200);
    assert.equal((await world()).settings.subject,"Biology");
    const future={action:"schedule",room,title:"Review biology",startsAt:"2026-12-24T13:00:00.000Z",minutes:25};
    assert.equal((await request("/world",future)).status,200);
    assert.equal((await world()).sessions.length,1);
    assert.equal((await request("/world",{...future,title:"Overlap",startsAt:"2026-12-24T13:10:00.000Z"})).status,409);
    assert.equal((await request("/world",{action:"cancel",room,id:(await world()).sessions[0].id})).status,200);
    assert.equal((await world()).sessions.length,0);
    assert.equal((await request("/world?room="+room,undefined,"two")).status,404);
    assert.equal((await request("",undefined,"two")).data.rooms.length,0);

    await request("/study",{action:"manual",room,activity:"notes",subject:"Biology",minutes:60,shared:true});
    assert.equal((await world()).garden.length,0);
    await request("/study",{action:"start",room,activity:"notes",subject:"Biology",detail:"Private intention"});
    now+=6*60_000;
    await request("/study",{action:"finish",room,id:(await study()).open.id});
    const privateLog=(await study()).mine.find((row:{source:string})=>row.source==="timer");
    assert.equal((await world()).garden.length,0);
    await request("/study",{action:"reflection",room,id:privateLog.id,outcome:"Private accomplishment"});
    await request("/study",{action:"privacy",room,id:privateLog.id,shared:true});
    assert.equal(summarizeCanopyGarden((await world()).garden,now).total,1);
    assert.equal((await study()).mine.find((row:{id:string})=>row.id===privateLog.id).outcome,"Private accomplishment");
    assert.equal((await study()).feed.find((row:{id:string})=>row.id===privateLog.id).outcome,undefined);
    assert.equal((await study()).feed.find((row:{id:string})=>row.id===privateLog.id).detail,undefined);

    await request("/study",{action:"start",room,activity:"papers",subject:"Biology",shared:true});
    now+=7*60_000;
    await request("/study",{action:"finish",room,id:(await study()).open.id});
    assert.equal(summarizeCanopyGarden((await world()).garden,now).total,1);
    await request("/study",{action:"privacy",room,id:privateLog.id,shared:false});
    assert.equal(summarizeCanopyGarden((await world()).garden,now).total,1);
    const id=(await study()).mine[0].id;
    await request("/study",{action:"adjust",room,id,seconds:600});
    assert.equal(summarizeCanopyGarden((await world()).garden,now).total,0);

    const sample=(await request("",{action:"join",code:CANOPY_SAMPLE_INVITE})).data.room;
    assert.equal((await request("/world",{action:"settings",room:sample.id,mode:"pomodoro"})).status,403);
    assert.equal((await request("/world?room="+sample.id)).data.garden.length,0);
    const publicRoom=(await request("",{action:"create",name:"Public room",publicGroup:true})).data.room.id;
    assert.equal((await request("/world?room="+publicRoom)).data.garden,null);
    assert.equal((await request("/world",{...future,room:publicRoom})).status,403);
  } finally {Date.now=old;}
});
