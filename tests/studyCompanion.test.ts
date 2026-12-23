import { test } from "node:test";
import assert from "node:assert/strict";
import { adoptCompanion, companionProgress, companionStorageKey, companionStudyDays, emptyCompanion, equipCompanion, growCompanion, parseCompanion } from "../src/lib/studyCompanion";
import type { HubActivity } from "../src/lib/hubActivity";

const at = (day: number) => +new Date(2026, 11, day, 12, 0);
const focus = (day: number, id: string, seconds = 60): HubActivity => ({ id, endedAt: at(day), seconds, kind: "focus" });
const questions = (day: number, count: number): HubActivity => ({ id: `q${day}`, endedAt: at(day), seconds: 0, kind: "questions", questions: count });
const paper = (day: number): HubActivity => ({ id: `p${day}`, endedAt: at(day), seconds: 0, kind: "paper" });

test("growth counts actual distinct days, ignores blank/future sessions and questions", () => {
  assert.deepEqual(companionStudyDays([focus(1,"a"), focus(1,"b",3600), focus(2,"c",0), questions(2,0), questions(3,5), paper(4), focus(8,"future")], at(6)), ["2026-12-01", "2026-12-03", "2026-12-04"]);
});

test("no opt-in means no companion progress is recorded", () => {
  assert.equal(growCompanion(emptyCompanion, ["2026-12-01"]), emptyCompanion);
  assert.deepEqual(parseCompanion(JSON.stringify({...emptyCompanion,hidden:true})), {...emptyCompanion,hidden:true});
});

test("earned growth stays when history rolls off or student rests", () => {
  const initial = adoptCompanion(emptyCompanion, "moss", "  Fern\n  ", companionStudyDays([focus(1,"a"),focus(2,"b"),focus(3,"c")],at(3)));
  assert.equal(initial.name,"Fern");
  assert.equal(companionProgress(initial).stage.name,"Settling in");
  assert.equal(growCompanion(initial, []), initial);
  const next = growCompanion(initial,["2026-12-07","2026-12-03"]);
  assert.deepEqual(next.days,["2026-12-01","2026-12-02","2026-12-03","2026-12-07"]);
});

test("discovery and wardrobe thresholds are earned, no locked accessory can be equipped", () => {
  const first = adoptCompanion(emptyCompanion,"ember","",["2026-12-01"]);
  assert.equal(companionProgress(first).discoveries[0].id,"acorn");
  assert.equal(equipCompanion(first,"crown"),first);
  const second = growCompanion(first,["2026-12-02"]);
  const dressed = equipCompanion(second,"scarf");
  assert.equal(dressed.accessory,"scarf");
  assert.equal(parseCompanion(JSON.stringify(dressed)).accessory,"scarf");
  assert.equal(parseCompanion(JSON.stringify({...dressed,accessory:"crown"})).accessory,"none");
});

test("appearance and ownership are independent from progress", () => {
  const adopted = adoptCompanion(emptyCompanion,"moss","Fern",["2026-12-01","2026-12-02"]);
  const swapped = adoptCompanion(adopted,"cloud","Pip",[]);
  assert.equal(swapped.species,"cloud");
  assert.equal(swapped.days.length,2);
  assert.notEqual(companionStorageKey("user_a"),companionStorageKey("user_b"));
  assert.notEqual(companionStorageKey("visitor"),companionStorageKey("user_a"));
});

test("invalid storage is safe, calendar dates and duplicate days are validated", () => {
  assert.equal(parseCompanion("{"),emptyCompanion);
  assert.equal(parseCompanion('{"species":"missing"}'),emptyCompanion);
  const state = parseCompanion(JSON.stringify({species:"moss",name:"  P\u0000ip  ",hidden:true,days:["2026-02-29","2026-13-01","2026-12-01","2026-12-01"]}));
  assert.deepEqual(state.days,["2026-12-01"]);
  assert.equal(state.name,"Pip");
  assert.equal(state.hidden,true);
});

test("older wardrobe state is migrated into layered outfit without losing growth",async()=>{
  const { companionOutfit, unequipCompanion }=await import("../src/lib/studyCompanion");
  const days=Array.from({length:20},(_,i)=>`2026-12-${String(i+1).padStart(2,"0")}`);
  const legacy=parseCompanion(JSON.stringify({species:"moss",name:"Fern",hidden:false,accessory:"scarf",days}));
  assert.deepEqual(companionOutfit(legacy),["scarf"]);
  const layered=equipCompanion(equipCompanion(legacy,"glasses"),"crown");
  assert.deepEqual(companionOutfit(layered),["crown","glasses","scarf"]);
  assert.deepEqual(companionOutfit(equipCompanion(layered,"bow")),["crown","glasses","bow"]);
  assert.deepEqual(companionOutfit(unequipCompanion(layered,"face")),["crown","scarf"]);
  assert.deepEqual(companionOutfit(equipCompanion(layered,"none")),[]);
  assert.deepEqual(parseCompanion(JSON.stringify(layered)).outfit,["crown","glasses","scarf"]);
  assert.equal(layered.days.length,20);
});

test("new companions and habitats cannot be selected before earning milestone",async()=>{
  const { chooseCompanionHabitat }=await import("../src/lib/studyCompanion");
  const one=adoptCompanion(emptyCompanion,"moss","Fern",["2026-12-01"]);
  assert.equal(adoptCompanion(one,"aurora","Fern",[]),one);
  assert.equal(chooseCompanionHabitat(one,"snow"),one);
  const seven=growCompanion(one,Array.from({length:7},(_,i)=>`2026-12-0${i+1}`));
  const friend=adoptCompanion(seven,"slate","Fern",[]);
  assert.equal(friend.species,"slate");
  assert.equal(chooseCompanionHabitat(friend,"shore").habitat,"shore");
  assert.equal(parseCompanion(JSON.stringify({...one,habitat:"snow"})).habitat,"meadow");
  assert.equal(companionProgress(seven).species.length,5);
});

test("method-specific collections reflect real study and preserve earlier method evidence",async()=>{
  const { companionStudyEvidence, companionDiscoveries, discoveryProgress }=await import("../src/lib/studyCompanion");
  const evidence=companionStudyEvidence([focus(1,"a"),focus(1,"b",3600),focus(2,"blank",0),questions(3,2),paper(4),paper(4),paper(8)],at(5));
  assert.deepEqual(evidence.methods,{focus:["2026-12-01"],questions:["2026-12-03"],paper:["2026-12-04"]});
  const state=adoptCompanion(emptyCompanion,"moss","",evidence.days,evidence.methods);
  const after=growCompanion(state,[],{});
  assert.equal(after,state);
  const p=companionProgress(after);
  const practice=p.sets.find(item=>item.id==="practice")!;
  assert.equal(practice.found,3);
  const paperSeal=companionDiscoveries.find(item=>item.id==="paper-seal")!;
  assert.deepEqual(discoveryProgress(state,paperSeal),{current:1,target:5,unlocked:false,label:"5 past paper days"});
  const parsed=parseCompanion(JSON.stringify({...state,methods:{...state.methods,focus:["2026-12-01","2099-12-01"]}}));
  assert.deepEqual(parsed.methods?.focus,["2026-12-01"]);
});
