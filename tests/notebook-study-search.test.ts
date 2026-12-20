import test from "node:test";
import assert from "node:assert/strict";
import {initialNotebookState,searchNotebookNotes} from "../src/lib/notebook";
import {addNotebookExample} from "../src/lib/notebookExample";
import {getOrCreateNotebookDay} from "../src/lib/notebookDaily";
test("search handles useful study operators and keeps plain language and quoted exact phrases",()=>{
  const now=Date.UTC(2026,11,19,12);
  const example=addNotebookExample(initialNotebookState(),now);
  const state=getOrCreateNotebookDay(example.state,"2026-12-19",now).state;
  assert.deepEqual(searchNotebookNotes(state,"has:cards #practical").map(n=>n.title),["Microscopy"]);
  assert.equal(searchNotebookNotes(state,"is:due",{now:now-1}).length,0);
  assert.equal(searchNotebookNotes(state,"is:due microscopy",{now}).length,1);
  assert.equal(searchNotebookNotes(state,"is:daily")[0].dailyDate,"2026-12-19");
  assert.equal(searchNotebookNotes(state,'"concentration gradient"').length,1);
});
