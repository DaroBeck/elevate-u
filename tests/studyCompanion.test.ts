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
