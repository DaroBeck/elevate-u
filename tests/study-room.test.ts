import {test} from "node:test";
import assert from "node:assert/strict";
import {defaultRoom,parseRoom,roomPlanChoices,roomStorageKey} from "../src/lib/studyRoom";

test("safe room preferences and owner-specific keys",()=>{
  assert.deepEqual(parseRoom(null),defaultRoom);
  assert.deepEqual(parseRoom("not JSON"),defaultRoom);
  assert.deepEqual(parseRoom("[]"),defaultRoom);
  assert.notEqual(roomStorageKey("visitor"),roomStorageKey("user_123"));
  assert.notEqual(roomStorageKey("a:b"),roomStorageKey("a%3Ab"));
  const room=parseRoom(JSON.stringify({style:"midnight",window:"rain",shelf:"keepsakes",plant:"cactus",clock:false,lamp:false,sound:"waves",task:"Read chapter 1",volume:80,planId:"entry_1",subjectKey:"/gcse/biology/aqa"}));
  assert.equal(room.style,"midnight");assert.equal(room.clock,false);assert.equal(room.volume,80);assert.equal(room.task,"Read chapter 1");
  assert.deepEqual(parseRoom(JSON.stringify(room)),room);
});
test("invalid decoration values and task data never become executable",()=>{
  const value=parseRoom(JSON.stringify({style:"__proto__",window:"<script>",plant:"dog",volume:200,task:"hello\u0000 world",planId:"../broken",subjectKey:"https://wrong.example"}));
  assert.equal(value.style,"sage");assert.equal(value.window,"forest");assert.equal(value.plant,"fern");assert.equal(value.volume,100);assert.equal(value.task,"hello world");assert.equal(value.planId,"");assert.equal(value.subjectKey,"");
});
test("room chooses only upcoming unfinished planner blocks in chronological order",()=>{
  const e=(id:string,date:string,time:string,status?:"done"|"skipped"|"moved")=>({id,date,time,title:id,duration:25,status});
  const choices=roomPlanChoices([e("future","2026-12-24","08:00"),e("late","2026-12-23","17:00"),e("past","2026-12-22","18:00"),e("done","2026-12-23","08:00","done"),e("skipped","2026-12-23","09:00","skipped"),e("moved","2026-12-23","10:00","moved"),e("today","2026-12-23","16:00")],new Date(2026,11,23,12));
  assert.deepEqual(choices.map(x=>x.id),["today","late","future"]);
});

test("original scene changes with decoration choices and stays decorative",async()=>{
  const {createElement}=await import("react");
  const {renderToStaticMarkup}=await import("react-dom/server");
  const {StudyRoomScene}=await import("../src/components/hub/StudyRoomScene");
  const date=+new Date(2026,11,23,14,30);
  const day=renderToStaticMarkup(createElement(StudyRoomScene,{room:defaultRoom,now:date}));
  const evening=renderToStaticMarkup(createElement(StudyRoomScene,{room:{...defaultRoom,style:"midnight",window:"stars",plant:"none",lamp:false,clock:false},now:date}));
  assert.match(day,/aria-hidden="true"/);
  assert.match(day,/viewBox="0 0 840 440"/);
  assert.match(day,/#e6e5d3/);assert.match(evening,/#343c58/);
  assert.match(evening,/#27314b/);
  assert.notEqual(day,evening);
  assert.doesNotMatch(evening,/<image|<script/i);
});

test("preset changes preserve task, subject, plan and break reminder settings",async()=>{
  const {starterPresets,applyRoomPreset,roomDecor,presetStorageKey,parseRoomPresets}=await import("../src/lib/studyRoom");
  const current={...defaultRoom,task:"Practise quadratics",subjectKey:"/gcse/mathematics/edexcel",planId:"block-01",breakEvery:30 as const};
  const preset={id:"room-1",name:"Saved original",decor:roomDecor(current)};
  const next=applyRoomPreset(current,starterPresets.find(p=>p.id==="starter-campus")!,{});
  assert.equal(next.style,"academia");assert.equal(next.shelf,"science");
  assert.equal(next.task,current.task);assert.equal(next.planId,current.planId);assert.equal(next.breakEvery,30);
  assert.deepEqual(applyRoomPreset(next,preset,{}),current);
  assert.notEqual(presetStorageKey("a:b"),presetStorageKey("a%3Ab"));
  assert.deepEqual(parseRoomPresets(JSON.stringify([preset,preset])),[preset]);
  assert.deepEqual(parseRoomPresets(JSON.stringify([{id:"starter-woodland",name:"Override",decor:{}},{id:"room-X",name:" ",decor:{}}])),[]);
  const many=Array.from({length:50},(_,i)=>({...preset,id:"room-"+i}));
  assert.equal(parseRoomPresets(JSON.stringify(many)).length,12);
});
test("keepsakes are unlocked only by the existing earned milestone",async()=>{
  const {applyRoomPreset,collectibleUnlocked,roomDecor}=await import("../src/lib/studyRoom");
  assert.equal(collectibleUnlocked("none",{}),true);
  assert.equal(collectibleUnlocked("telescope",{"first-session":1}),false);
  assert.equal(collectibleUnlocked("telescope",{"steady-growth":1}),true);
  const preset={id:"room-keepsake",name:"Stars",decor:{...roomDecor(defaultRoom),collectible:"telescope" as const}};
  assert.equal(applyRoomPreset(defaultRoom,preset,{}).collectible,"none");
  assert.equal(applyRoomPreset(defaultRoom,preset,{"steady-growth":1}).collectible,"telescope");
});
test("optional break reminder runs on actual elapsed focus and honors dismissed milestones",async()=>{
  const {roomBreakReminder}=await import("../src/lib/studyRoom");
  assert.equal(roomBreakReminder(100000000,0,0),0);
  assert.equal(roomBreakReminder(20*60_000-1,20,0),0);
  assert.equal(roomBreakReminder(20*60_000,20,0),1);
  assert.equal(roomBreakReminder(25*60_000,20,1),0);
  assert.equal(roomBreakReminder(40*60_000,20,1),2);
  assert.equal(roomBreakReminder(60*60_000,20,2),3);
});
test("every starter layout and new window scene render original image-free art",async()=>{
  const {createElement}=await import("react");
  const {renderToStaticMarkup}=await import("react-dom/server");
  const {StudyRoomScene}=await import("../src/components/hub/StudyRoomScene");
  const {roomWindows,roomPlants,roomShelves,roomCollectibles,starterPresets}=await import("../src/lib/studyRoom");
  const date=+new Date(2026,11,23,14,30);
  const windows=Object.keys(roomWindows) as (keyof typeof roomWindows)[];
  const plants=Object.keys(roomPlants) as (keyof typeof roomPlants)[];
  const shelves=Object.keys(roomShelves) as (keyof typeof roomShelves)[];
  const keepsakes=Object.keys(roomCollectibles) as (keyof typeof roomCollectibles)[];
  const rendered=windows.map((window,i)=>renderToStaticMarkup(createElement(StudyRoomScene,{room:{...defaultRoom,window,plant:plants[i%plants.length],shelf:shelves[i%shelves.length],collectible:keepsakes[i%keepsakes.length]},now:date})));
  assert.equal(rendered.length,10);
  for(const preset of starterPresets)assert.match(renderToStaticMarkup(createElement(StudyRoomScene,{room:preset.decor,now:date})),/<svg/);
  for(const markup of rendered){assert.match(markup,/aria-hidden="true"/);assert.doesNotMatch(markup,/<image|<script/i);}
});
