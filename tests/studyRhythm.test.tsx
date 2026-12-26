import assert from "node:assert/strict";
import {test} from "node:test";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {
  EMPTY_RHYTHM,accrueRhythm,addHabit,adventureTickets,archiveHabit,buyRhythmDecor,checkInRhythm,
  coinBalance,editHabit,equipRhythmDecor,habitDue,habitWeekProgress,parseRhythm,rhythmDate,rhythmEvidence,rhythmStorageKey,
  takeAdventure,toggleHabitCheck,toggleRhythmRest,type RhythmState,
} from "../src/lib/studyRhythm";
import type {HubActivity} from "../src/lib/hubActivity";
import {DailyRhythm,CompanionAdventures,CompanionDecor} from "../src/components/hub/StudyRhythm";

const date=(day:number)=>`2026-12-${String(day).padStart(2,"0")}`;
const at=(day:number)=>+new Date(2026,11,day,12);
const focus=(day:number,id:string,seconds:number):HubActivity=>({kind:"focus",id,endedAt:at(day),seconds});
const question=(day:number,count:number):HubActivity=>({kind:"questions",id:"q"+day,endedAt:at(day),seconds:0,questions:count});

test("leaf coins are capped at one per qualifying day, not hours, and do not claim old unowned days",()=>{
  const started=accrueRhythm(EMPTY_RHYTHM,[focus(19,"prior",3600),focus(20,"tiny",299)],at(20));
  assert.equal(started.started,date(20));assert.deepEqual(started.coinDays,[]);
  const rows=[focus(20,"tiny",299),focus(20,"add",1),focus(20,"add",1),focus(21,"very-long",21600),focus(22,"manual:made",7200),question(23,1),focus(24,"future",400)];
  const earned=accrueRhythm(started,rows,at(23));
  assert.deepEqual(earned.coinDays,[date(20),date(21),date(23)]);
  assert.equal(coinBalance(earned).available,3);
  assert.deepEqual(rhythmEvidence(rows,at(23)).get(date(20)),{seconds:300,questions:0});
  assert.equal(accrueRhythm(earned,[],at(25)),earned,"no missing-day penalty, old evidence rolls off safely");
  assert.equal(accrueRhythm(earned,rows,at(23)),earned,"replaying rows doesn't duplicate receipts");
});
test("manual small goals and rest check-ins never increase XP, coins or tickets",()=>{
  const initial=addHabit(EMPTY_RHYTHM,{label:"Take a break",source:"manual",amount:1,schedule:{kind:"flex",target:3}},"manual",date(20))!;
  const checked=toggleHabitCheck(initial,"manual",date(20),date(20))!;
  assert.deepEqual(checked.checkoffs.manual,[date(20)]);
  const resting=toggleRhythmRest(checked,date(20)),paced=checkInRhythm(resting,date(20),"light");
  assert.deepEqual(paced.rests,[date(20)]);assert.equal(paced.readiness[date(20)],"light");assert.equal(coinBalance(paced).available,0);
  assert.deepEqual(adventureTickets(paced),[]);
  assert.deepEqual(toggleHabitCheck(paced,"manual",date(20),date(20))!.checkoffs.manual,[]);
  assert.equal(toggleHabitCheck(paced,"manual",date(19),date(20)),undefined,"no retroactive completion");
});
test("automatic goals require recorded evidence and retain completed dates across archive and restore",()=>{
  const initial=accrueRhythm(EMPTY_RHYTHM,[],at(21));
  let state=addHabit(initial,{label:"Ten focus minutes",source:"focus",amount:10,schedule:{kind:"days",days:[1,3]}},"focus",date(21))!;
  state=addHabit(state,{label:"Mark 3 Qs",source:"recall",amount:3,schedule:{kind:"flex",target:2}},"recall",date(21))!;
  // 21 December 2026 is Monday, 22 Tuesday, 23 Wednesday.
  state=accrueRhythm(state,[focus(21,"f1",500),focus(21,"f2",100),focus(22,"f3",1000),focus(23,"f4",700),question(21,2),question(23,3)],at(23));
  assert.deepEqual(state.checkoffs.focus,[date(21),date(23)]);
  assert.deepEqual(state.checkoffs.recall,[date(23)]);
  assert.equal(toggleHabitCheck(state,"focus",date(23),date(23)),undefined);
  assert.equal(habitWeekProgress(state,state.habits[0],date(23)).count,2);
  const archived=archiveHabit(state,"focus",true,date(23))!;
  assert.equal(habitDue(archived.habits[0],date(23)),false);
  assert.deepEqual(archived.checkoffs.focus,[date(21),date(23)]);
  const restored=archiveHabit(archived,"focus",false,date(25))!;
  assert.equal(restored.habits[0].activeFrom,date(25));
  assert.deepEqual(restored.checkoffs.focus,[date(21),date(23)]);
  const edited=editHabit(restored,"focus",{label:"New title",schedule:{kind:"flex",target:2}},date(25))!;
  assert.equal(edited.habits[0].source,"focus");assert.equal(edited.habits[0].amount,10);
  assert.deepEqual(edited.checkoffs.focus,[date(21),date(23)]);
});
test("tickets never expire, each receipt redeems once and route milestones are deterministic",()=>{
  let state:RhythmState={...EMPTY_RHYTHM,started:date(20),coinDays:[date(20),date(22),date(23),date(24),date(25)]};
  const first=takeAdventure(state,"woodland",date(26))!;
  assert.deepEqual(first.adventures,[{earned:date(20),claimed:date(26),trail:"woodland",stop:0}]);
  state=first;
  state=takeAdventure(state,"woodland",date(26))!;
  state=takeAdventure(state,"woodland",date(26))!;
  state=takeAdventure(state,"woodland",date(26))!;
  assert.equal(takeAdventure(state,"woodland",date(26)),undefined,"no duplicate completed trail");
  assert.deepEqual(adventureTickets(state),[date(25)]);
  state=takeAdventure(state,"highlands",date(26))!;
  assert.equal(takeAdventure(state,"lakeside",date(26)),undefined);
  assert.equal(coinBalance(state).available,5,"tickets are separate from cosmetic coins");
  assert.deepEqual(parseRhythm(JSON.stringify(state)),state);
});
test("cosmetic purchases validate balance and owned objects before displaying; rest never removes them",()=>{
  const state:RhythmState={...EMPTY_RHYTHM,started:date(20),coinDays:[date(20),date(21),date(22)]};
  assert.equal(buyRhythmDecor(state,"stars",date(22)),undefined,"not enough coins");
  assert.equal(equipRhythmDecor(state,"teapot"),undefined,"can't display unowned decor");
  const tea=buyRhythmDecor(state,"teapot",date(22))!;
  assert.equal(tea.decor.table,"teapot");assert.equal(coinBalance(tea).available,2);
  assert.equal(buyRhythmDecor(tea,"teapot",date(22)),undefined,"collect once");
  const flowers=buyRhythmDecor(tea,"vase",date(22))!;
  assert.equal(flowers.decor.table,"vase");assert.equal(coinBalance(flowers).available,0);assert.equal(flowers.purchases.length,2);
  const swapped=equipRhythmDecor(flowers,"teapot")!;
  assert.equal(swapped.decor.table,"teapot");assert.equal(coinBalance(swapped).available,0);
  const away=equipRhythmDecor(swapped,"teapot")!;
  assert.deepEqual(away.decor,{});assert.equal(away.purchases.length,2);
  const resting=toggleRhythmRest(away,date(23));
  assert.equal(coinBalance(resting).available,0);assert.deepEqual(parseRhythm(JSON.stringify(resting)),resting);
});
test("strict storage validation preserves corrupted state and owner keys are isolated",()=>{
  assert.equal(parseRhythm(null),EMPTY_RHYTHM);
  assert.equal(parseRhythm("{broken"),undefined);
  assert.equal(parseRhythm(JSON.stringify({...EMPTY_RHYTHM,decor:{table:"teapot"}})),undefined);
  assert.equal(parseRhythm(JSON.stringify({...EMPTY_RHYTHM,started:date(20),coinDays:[date(21)],purchases:[{id:"vase",day:date(22)}]})),undefined);
  assert.equal(parseRhythm(JSON.stringify({...EMPTY_RHYTHM,started:date(20),coinDays:[date(21)],adventures:[{earned:date(20),claimed:date(21),trail:"woodland",stop:0}]})),undefined);
  assert.equal(rhythmDate("2026-02-29"),false);assert.equal(rhythmDate("2024-02-29"),true);
  assert.notEqual(rhythmStorageKey("visitor"),rhythmStorageKey("account"));
  assert.notEqual(rhythmStorageKey("abc:def"),rhythmStorageKey("abc%3Adef"));
});
test("daily rhythm presents small-goal and quiet rest workflows, links to existing tools",()=>{
  const html=renderToStaticMarkup(createElement(DailyRhythm,{owner:"visitor",rows:[],now:at(23),busy:true}));
  assert.match(html,/Daily rhythm/);
  assert.match(html,/Busy week mode is already on/);
  assert.match(html,/Rest today/);
  assert.match(html,/Small steps|small steps/);
  assert.match(html,/Five minutes of focus/);
  assert.match(html,/Save to Study journal/);
  assert.match(html,/Self-reported checks never add time, XP or currency/);
});
test("adventure entry presents four destinations and actual currency disclosure; owned decor draws real scene",()=>{
  const html=renderToStaticMarkup(createElement(CompanionAdventures,{owner:"visitor",now:at(23)}));
  assert.match(html,/Woodland walk/);assert.match(html,/Lakeside trail/);assert.match(html,/Secret library/);assert.match(html,/Highland skies/);
  assert.match(html,/one leaf coin and one adventure ticket/);assert.match(html,/never expire/);assert.match(html,/not money, XP, prizes or leaderboard credit/);
  assert.match(renderToStaticMarkup(createElement(CompanionDecor,{decor:{table:"teapot",ground:"cushion"}})),/<svg/);
  assert.equal(renderToStaticMarkup(createElement(CompanionDecor,{decor:{}})),"");
});

test("browser storage transactions persist receipts per owner and never overwrite corrupted data",async()=>{
  const {mutateRhythm}=await import("../src/components/hub/studyRhythmStorage");
  const store=new Map<string,string>();
  const oldStorage=Object.getOwnPropertyDescriptor(globalThis,"localStorage"),oldWindow=Object.getOwnPropertyDescriptor(globalThis,"window");
  Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:(key:string)=>store.get(key)??null,setItem:(key:string,value:string)=>{store.set(key,value);}}});
  Object.defineProperty(globalThis,"window",{configurable:true,value:{dispatchEvent:()=>true}});
  try{
    assert.equal(await mutateRhythm("owner-a",current=>accrueRhythm(current,[focus(22,"timer-1",300)],at(22))),true);
    assert.deepEqual(parseRhythm(store.get(rhythmStorageKey("owner-a"))??null)?.coinDays,[date(22)]);
    assert.equal(store.has(rhythmStorageKey("owner-b")),false);
    assert.equal(await mutateRhythm("owner-b",current=>accrueRhythm(current,[],at(22))),true);
    assert.equal(coinBalance(parseRhythm(store.get(rhythmStorageKey("owner-b"))??null)!).available,0);
    assert.equal(await mutateRhythm("owner-a",current=>buyRhythmDecor(current,"teapot",date(22))),true);
    assert.equal(await mutateRhythm("owner-a",current=>buyRhythmDecor(current,"teapot",date(22))),false);
    assert.equal(parseRhythm(store.get(rhythmStorageKey("owner-a"))??null)?.purchases.length,1);
    store.set(rhythmStorageKey("owner-b"),"{damaged");
    assert.equal(await mutateRhythm("owner-b",current=>toggleRhythmRest(current,date(22))),false);
    assert.equal(store.get(rhythmStorageKey("owner-b")),"{damaged");
  }finally{
    if(oldStorage)Object.defineProperty(globalThis,"localStorage",oldStorage);else Reflect.deleteProperty(globalThis,"localStorage");
    if(oldWindow)Object.defineProperty(globalThis,"window",oldWindow);else Reflect.deleteProperty(globalThis,"window");
  }
});
