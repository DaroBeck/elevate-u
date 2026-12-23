import assert from "node:assert/strict";
import test from "node:test";
import { initialWorld, gardenEvidence, expeditionProgress, expeditions, availableGardenInventory, changeGardenTile, parseGardenWorld, gardenWorldStorageKey, canVisit, gardenInventory } from "../src/lib/gardenWorld";
import type { HubActivity } from "../src/lib/hubActivity";
const at = (n:number) => +new Date(2026, 11, n, 12);
const rows = (n:number) => Array.from({length:n},(_,i):HubActivity=>({id:String(i),kind:"focus",endedAt:at(i+1),seconds:600,details:{subject:"Biology",subjectKey:"/gcse/biology/aqa",activity:"Topic questions"}}));
test("garden placement uses finite inventory; moving and returning don't consume an extra seed",()=>{
  const stock=availableGardenInventory(initialWorld);
  assert.equal(stock["seed-lavender"],1);
  const planted=changeGardenTile(initialWorld,"home",0,{kind:"place",item:"seed-lavender"});
  assert.equal(availableGardenInventory(planted)["seed-lavender"],0);
  assert.equal(changeGardenTile(planted,"home",1,{kind:"place",item:"seed-lavender"}),planted);
  assert.equal(changeGardenTile(planted,"home",6,{kind:"move",source:0}),planted);
  const moved=changeGardenTile(planted,"home",1,{kind:"move",source:0});
  assert.equal(moved.layouts.home?.[1],"seed-lavender"); assert.equal(moved.layouts.home?.[0],undefined);
  const returned=changeGardenTile(moved,"home",1,{kind:"remove"}); assert.equal(availableGardenInventory(returned)["seed-lavender"],1);
});
test("expeditions unlock with distinct study days, not duplicates/future/empty rows",()=>{
  const evidence=gardenEvidence(initialWorld.evidence,[...rows(3),...rows(3),{id:"future",kind:"focus",seconds:60,endedAt:at(5)},{id:"empty",kind:"questions",seconds:0,questions:0,endedAt:at(4)}],at(4));
  assert.equal(evidence.days.length,3); assert.equal(expeditionProgress(evidence,expeditions[0]).unlocked,true);
  assert.equal(canVisit("glasshouse",evidence),false); assert.equal(canVisit("alpine",evidence),true);
  assert.equal(gardenInventory(evidence)["seed-alpine"],2);
  assert.equal(gardenInventory(evidence)["seed-sunflower"],1);
});
test("study milestones and subject beds survive older activity falling out of history",()=>{
  const course={path:"/gcse/biology/aqa",name:"Biology",board:"AQA",level:"GCSE"};
  const other={path:"/gcse/chemistry/aqa",name:"Chemistry",board:"AQA",level:"GCSE"};
  const earned=gardenEvidence(initialWorld.evidence,rows(14),at(15),[course,other]);
  const later=gardenEvidence(earned,[],at(21),[]);
  assert.deepEqual(later,earned); assert.equal(later.subjects[course.path].days.length,14); assert.equal(later.subjects[other.path].days.length,0);
  assert.equal(canVisit("courtyard",later),true);
});
test("inventory is common across landscapes and includes persisted quest bonuses",()=>{
  const e=gardenEvidence(initialWorld.evidence,rows(3),at(4));
  const w={...initialWorld,evidence:e};
  const planted=changeGardenTile(w,"alpine",1,{kind:"place",item:"decor-lantern"},{"decor-lantern":1});
  assert.equal(availableGardenInventory(planted,{"decor-lantern":1})["decor-lantern"],0);
  assert.equal(changeGardenTile(planted,"home",0,{kind:"place",item:"decor-lantern"},{"decor-lantern":1}),planted);
  assert.equal(changeGardenTile(w,"glasshouse",0,{kind:"place",item:"decor-bench"}),w);
});
test("storage parsing retains valid layouts, ignores malformed keys and locks unavailable biomes",()=>{
  const parsed=parseGardenWorld(JSON.stringify({biome:"orchard",evidence:{days:["invalid","2026-12-01","2026-12-01"]},layouts:{home:{"0":"decor-bench","25":"decor-path","2":"bogus"}}}));
  assert.equal(parsed.biome,"home"); assert.deepEqual(parsed.layouts.home,{"0":"decor-bench"}); assert.deepEqual(parsed.evidence.days,["2026-12-01"]);
  assert.notEqual(gardenWorldStorageKey("visitor"),gardenWorldStorageKey("user_123"));
  assert.notEqual(gardenWorldStorageKey("a:b"),gardenWorldStorageKey("a%3Ab"));
});

test("completed session trees survive history truncation and duplicate activity",async()=>{
  const { gardenForestHistory }=await import("../src/lib/gardenWorld");
  const forest=gardenForestHistory([],rows(3),at(4));
  assert.equal(forest.length,3);
  assert.deepEqual(gardenForestHistory(forest,[...rows(3),...rows(3)],at(7)),forest);
  assert.deepEqual(gardenForestHistory(forest,[],at(8)),forest);
  const parsed=parseGardenWorld(JSON.stringify({...initialWorld,forest}));
  assert.deepEqual(parsed.forest,forest);
});
