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

test("version one worlds migrate without losing existing placements or old expeditions",async()=>{
  const {gardenPlotSize,ownedGardenInventory}=await import("../src/lib/gardenWorld");
  const evidence=gardenEvidence(initialWorld.evidence,rows(14),at(15));
  const parsed=parseGardenWorld(JSON.stringify({evidence,biome:"courtyard",layouts:{home:{"0":"seed-lavender","1":"decor-lantern","24":"decor-path"},courtyard:{"3":"seed-sakura"}}}));
  assert.equal(parsed.biome,"courtyard");assert.equal(parsed.time,"morning");assert.equal(gardenPlotSize(parsed.evidence),35);
  assert.equal(parsed.layouts.home?.[24],"decor-path");assert.equal(parsed.layouts.courtyard?.[3],"seed-sakura");
  assert.ok(ownedGardenInventory(parsed)["decor-lantern"]>=1);
});
test("expanded garden retains older plots, and swaps and undo don't consume an extra item",async()=>{
  const {gardenPlotSize,replaceGardenLayout}=await import("../src/lib/gardenWorld");
  const e=gardenEvidence(initialWorld.evidence,rows(45),at(46));
  const world={...initialWorld,evidence:e};assert.equal(gardenPlotSize(e),45);
  const before=world.layouts.home!;
  const swapped=changeGardenTile(world,"home",16,{kind:"swap",source:17});
  assert.equal(swapped.layouts.home?.[16],"decor-bench");assert.equal(swapped.layouts.home?.[17],"decor-pond");
  assert.deepEqual(availableGardenInventory(swapped),availableGardenInventory(world));
  const undone=replaceGardenLayout(swapped,"home",swapped.layouts.home!,before);
  assert.deepEqual(undone.layouts.home,before);
  const placed=changeGardenTile(undone,"home",44,{kind:"place",item:"seed-daisy"});
  assert.equal(placed.layouts.home?.[44],"seed-daisy"); assert.equal(placed.layouts.home?.[24],before[24]);
  assert.equal(changeGardenTile(placed,"home",45,{kind:"place",item:"seed-daisy"}),placed);
  assert.equal(replaceGardenLayout(placed,"home",swapped.layouts.home!,before),placed);
});
test("presets only fill empty spots and use existing stock; undo cannot create missing items",async()=>{
  const {gardenPresets,previewGardenPreset,replaceGardenLayout}=await import("../src/lib/gardenWorld");
  const before=initialWorld.layouts.home!, preset=previewGardenPreset(initialWorld,"home",gardenPresets[0]);
  assert.equal(preset.added,3);for(const [key,id] of Object.entries(before))assert.equal(preset.layout[key],id);
  const placed=replaceGardenLayout(initialWorld,"home",before,preset.layout);
  assert.equal(availableGardenInventory(placed)["decor-path"],0);
  assert.equal(previewGardenPreset(placed,"home",gardenPresets[0]).added,0);
  assert.equal(replaceGardenLayout(placed,"home",preset.layout,{...preset.layout,"24":"decor-path"}),placed);
});
test("discovered sets award one non-repeating bonus and a previously placed collectible is always recoverable",async()=>{
  const {ownedGardenInventory,retainGardenInventory}=await import("../src/lib/gardenWorld");
  const e=gardenEvidence(initialWorld.evidence,rows(3),at(4));
  const world={...initialWorld,evidence:e};const retained=retainGardenInventory(world);
  assert.equal(ownedGardenInventory(retained)["decor-gazebo"],1);
  assert.equal(ownedGardenInventory(retainGardenInventory(retained))["decor-gazebo"],1);
  const old=parseGardenWorld(JSON.stringify({evidence:initialWorld.evidence,layouts:{home:{"3":"decor-lantern"}}}));
  const returned=changeGardenTile(old,"home",3,{kind:"remove"});
  assert.equal(availableGardenInventory(returned)["decor-lantern"],1);
  const again=changeGardenTile(returned,"home",7,{kind:"place",item:"decor-lantern"});
  assert.equal(again.layouts.home?.[7],"decor-lantern");
});
test("all new expedition landscapes unlock by real non-consecutive study days and every collectible has a route to earn it",async()=>{
  const {gardenBiomes,gardenWorldItems,gardenPlotSize}=await import("../src/lib/gardenWorld");
  const early=gardenEvidence(initialWorld.evidence,rows(34),at(35));assert.equal(canVisit("woodland",early),false);
  const evidence=gardenEvidence(initialWorld.evidence,rows(180),at(181));
  assert.equal(gardenPlotSize(evidence),45);assert.equal(gardenBiomes.every(id=>canVisit(id,evidence)),true);
  const stock=gardenInventory(evidence);assert.deepEqual(gardenWorldItems.filter(item=>!stock[item.id]).map(item=>item.id),[]);
});
