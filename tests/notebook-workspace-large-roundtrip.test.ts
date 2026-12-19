import assert from "node:assert/strict";
import test from "node:test";
import { initialNotebookState, createNotebookNote, updateNotebookNote } from "../src/lib/notebook";
import { exportNotebookBackup } from "../src/lib/notebookBackup";
import { inkBounds, type NotebookInkStroke, type NotebookInkPoint } from "../src/lib/notebookInk";
import { readNotebookWorkspaceBundle, writeNotebookWorkspaceBundle } from "../src/lib/notebookWorkspaceBundle";

test("a stored workspace with many private sketches can always restore its own full bundle", async () => {
  let state=initialNotebookState();
  const ink:NotebookInkStroke[]=[];
  for(let n=0;n<inkBounds.points;n+=inkBounds.pointsPerStroke){
    const points=Array.from({length:Math.min(inkBounds.pointsPerStroke,inkBounds.points-n)},(_,i):NotebookInkPoint=>[i,i]);
    ink.push({tool:"pen",color:"blue",width:4,points});
  }
  for(let i=0;i<20;i++){
    const created=createNotebookNote(state,"general-notes","Sketch "+i);
    state=updateNotebookNote(created.state,created.id,{ink});
  }
  assert.ok(exportNotebookBackup(state,0,false).length<5_000_000,"fixture fits the local notebook character budget");
  assert.ok(exportNotebookBackup(state,0,true).length>10_000_000,"fixture exceeds the standalone pretty-JSON restoration limit");
  const restored=await readNotebookWorkspaceBundle(writeNotebookWorkspaceBundle(state,[]));
  assert.ok(restored.ok,restored.ok?undefined:restored.error);
  assert.equal(restored.state.notes.length,20);
  assert.deepEqual(restored.state.notes.at(-1)?.ink,ink);
});
