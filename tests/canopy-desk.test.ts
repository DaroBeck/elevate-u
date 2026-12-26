import {test} from "node:test";
import assert from "node:assert/strict";
import {personalDeskSlot,groupDeskSlot,parseDeskReflection,isDeskBlock,canopyDeskRoomHref} from "../src/lib/canopyDesk";
import {parsePlanner} from "../src/lib/studyPlanner";
import {parseScheduledStudy} from "../src/lib/canopyWorld";
import {canopyPreviewDurations} from "../src/lib/canopy";
const now=Date.parse("2026-12-23T12:00:00Z");
const room="aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
const event="11111111-2222-3333-4444-555555555555";
test("private session reserves a 50-minute calendar block without claiming attendance",()=>{
  const slot=personalDeskSlot({title:" Revise biology ",mode:"buddy",startsAt:"2026-12-24T13:00:00",minutes:50,room},now)!;
  assert.equal(slot.title,"Revise biology");assert.equal(slot.duration,50);assert.equal(slot.noReview,true);
  const [parsed]=parsePlanner(JSON.stringify([{...slot,id:"test"}]));
  assert.equal(parsed.sourceHref,"/hub?view=canopy&room="+room);
  assert.equal(isDeskBlock(parsed),true);
  assert.equal(parsed.status,undefined);
  assert.equal(personalDeskSlot({title:"",mode:"solo",startsAt:"2026-12-24T13:00:00",minutes:50},now),undefined);
  assert.equal(personalDeskSlot({title:"Past",mode:"solo",startsAt:"2026-12-22T13:00:00",minutes:25},now),undefined);
});
test("room link must match the exact plan identity and no external links are accepted",()=>{
  const slot=groupDeskSlot(room,{id:event,title:"Study sprint",minutes:75,startsAt:"2026-12-24T13:00:00Z"},now)!;
  assert.equal(slot.planKey,"canopy-event:"+room+":"+event);
  assert.equal(canopyDeskRoomHref(slot.planKey,slot.sourceHref),slot.sourceHref);
  assert.equal(canopyDeskRoomHref(slot.planKey,"https://example.org"),undefined);
  assert.equal(canopyDeskRoomHref(slot.planKey,"/hub?view=canopy&room="+event),undefined);
  assert.equal(canopyDeskRoomHref("unrelated",slot.sourceHref),undefined);
  assert.equal(groupDeskSlot(room,{id:event,title:"Study sprint",minutes:75,startsAt:"2026-12-22T13:00:00Z"},now),undefined);
});
test("reflection stays private and only accepts valid checklist items",()=>{
  const good={id:"one",label:"Study",done:false};
  const data=parseDeskReflection(JSON.stringify({goals:[good,{id:"two",label:"",done:true},{id:"bad/id",label:"No",done:false}],outcome:"Learned",next:"Try again"}));
  assert.deepEqual(data,{goals:[good],outcome:"Learned",next:"Try again"});
  assert.equal(parseDeskReflection("invalid").goals.length,0);
});
test("longer shared durations are demo-only until SQL migration",()=>{
  const session={title:"Study sprint",minutes:75,startsAt:"2026-12-24T13:00:00.000Z"};
  assert.equal(parseScheduledStudy(session,now),undefined);
  assert.deepEqual(parseScheduledStudy(session,now,canopyPreviewDurations),session);
});

test("calendar adds exact group booking once, prevents conflicts and isolates accounts",async()=>{
  const values=new Map<string,string>();
  const storage={getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>{values.set(k,v);}};
  const old=Object.getOwnPropertyDescriptor(globalThis,"localStorage"),oldWindow=Object.getOwnPropertyDescriptor(globalThis,"window");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:storage});
  Object.defineProperty(globalThis,"window",{configurable:true,value:{localStorage:storage,dispatchEvent:()=>true}});
  try {
    const {addPrepSessions}=await import("../src/components/hub/plannerStorage");
    const {plannerStorageKey}=await import("../src/lib/plannedStudy");
    const slot=groupDeskSlot(room,{id:event,title:"Joint focus",minutes:50,startsAt:"2026-12-24T13:00:00Z"},now)!;
    assert.equal(addPrepSessions("owner-a",[slot],now),1);
    assert.equal(addPrepSessions("owner-a",[{...slot,time:"16:00"}],now),0,"same shared event must not be added twice");
    assert.equal(addPrepSessions("owner-a",[{...slot,planKey:"canopy-desk:solo",sourceHref:undefined}],now),0,"clashing event must not be added");
    assert.equal(addPrepSessions("owner-b",[slot],now),1);
    assert.equal(parsePlanner(values.get(plannerStorageKey("owner-a"))??"[]").length,1);
    assert.equal(parsePlanner(values.get(plannerStorageKey("owner-b"))??"[]").length,1);
  }finally{
    if(old)Object.defineProperty(globalThis,"localStorage",old);else Reflect.deleteProperty(globalThis,"localStorage");
    if(oldWindow)Object.defineProperty(globalThis,"window",oldWindow);else Reflect.deleteProperty(globalThis,"window");
  }
});
