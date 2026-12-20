import test from "node:test";
import assert from "node:assert/strict";
import { initialNotebookState, notebookBacklinks, notebookSubpages, validateNotebookState } from "../src/lib/notebook";
import { addNotebookExample } from "../src/lib/notebookExample";

test("an explicitly added example contains usable links, subpages and study cards without touching existing notes",()=>{
  const previous=initialNotebookState(), result=addNotebookExample(previous);
  assert.equal(previous.notes.length,0); assert.ok(result.id);
  assert.equal(notebookSubpages(result.state,result.id).length,2);
  const reading=result.state.notes.find(note=>note.id===result.id)?.sources;
  assert.deepEqual(reading?.map(source=>source.href),[
    "/gcse/biology/aqa/question-bank",
    "/gcse/biology/aqa/past-papers",
  ]);
  const lesson=result.state.notes.find(p=>p.title==="Microscopy")!;
  assert.equal(notebookBacklinks(result.state,lesson.id).length,2);
  assert.equal(lesson.recall?.[0].step,0);
  assert.ok(validateNotebookState(result.state));
  const again=addNotebookExample(result.state);
  assert.equal(again.state,result.state);
});
