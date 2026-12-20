import assert from "node:assert/strict";
import test from "node:test";
import { firstDeskTask } from "../src/lib/deskFirstVisit";

const unavailable = { papers: false, bank: false, overview: false, practice: false, flashcards: false, specification: false };
const bio = { path: "/gcse/biology/aqa", name: "Biology", level: "GCSE", board: "AQA", defaults: {tier: "Higher" as const, specCode: "8461"} };
const chem = { path: "/igcse/chemistry/edexcel", name: "Chemistry", level: "IGCSE", board: "Pearson Edexcel", defaults: {format: "modular" as const} };

test("first task is a short actionable checklist step for the exact saved course and setup", () => {
  const task = firstDeskTask(bio, { [bio.path]: { ...unavailable, overview: true, papers: true, bank: true } });
  assert.equal(task?.href, "/gcse/biology/aqa/learning-checklist");
  assert.equal(task?.button, "Rate one topic");
  assert.equal(task?.context, "GCSE · AQA · 8461 · Higher");
});
test("fallbacks use confirmed resources and preserve the appropriate tier or format", () => {
  assert.equal(firstDeskTask(chem, { [chem.path]: { ...unavailable, papers: true } })?.href, chem.path + "/past-papers?format=modular");
  assert.equal(firstDeskTask(bio, { [bio.path]: { ...unavailable, bank: true } })?.href, bio.path + "/question-bank?tier=Higher&specCode=8461");
  assert.equal(firstDeskTask(bio, {})?.href, bio.path);
  assert.match(firstDeskTask(bio, { [bio.path]: { ...unavailable, specification: true } })!.task, /specification/);
});
test("first task cannot lead to an external page, subroute or unrelated resource", () => {
  for (const path of ["//unrelated.example/course", "/gcse/biology/aqa/staff", "/gcse/biology/aqa?format=linear"]) {
    assert.equal(firstDeskTask({...bio,path}, {}), undefined);
  }
});
