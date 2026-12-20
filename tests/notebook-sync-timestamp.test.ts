import assert from "node:assert/strict";
import test from "node:test";
import { parseNotebookRemote } from "../src/lib/notebookSyncClient";
import { initialNotebookState } from "../src/lib/notebook";
test("private sync preserves a real account save time but not an invalid one",()=>{
  const snapshot={enabled:true,revision:1,notebook:initialNotebookState(),versions:[]};
  assert.equal(parseNotebookRemote({...snapshot,savedAt:"2026-12-20T08:00:00Z"})?.savedAt,"2026-12-20T08:00:00Z");
  assert.equal(parseNotebookRemote({...snapshot,savedAt:"invalid"})?.savedAt,undefined);
  assert.equal(parseNotebookRemote(snapshot)?.savedAt,undefined);
});
