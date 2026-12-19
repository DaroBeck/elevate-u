import test from "node:test";
import assert from "node:assert/strict";
import { getOrCreateNotebookDay, localNotebookDay } from "../src/lib/notebookDaily";
import { initialNotebookState, validateNotebookState } from "../src/lib/notebook";
test("daily notes are idempotent by local date even after renaming or importing",()=>{
  const state=initialNotebookState(), now=new Date(2026,11,19,23,50);
  assert.equal(localNotebookDay(now),"2026-12-19");
  const opened=getOrCreateNotebookDay(state,"2026-12-19",now.getTime());
  assert.ok(opened.created&&opened.id);
  assert.equal(opened.state.notes[0].dailyDate,"2026-12-19");
  assert.match(opened.state.notes[0].title,/December 2026/);
  assert.deepEqual(getOrCreateNotebookDay(opened.state,"2026-12-19").id,opened.id);
  assert.ok(validateNotebookState(opened.state));
  assert.equal(getOrCreateNotebookDay(opened.state,"2026-02-30").id,undefined);
});
