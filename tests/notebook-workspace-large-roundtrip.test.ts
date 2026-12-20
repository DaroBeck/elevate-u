import assert from "node:assert/strict";
import test from "node:test";
import { initialNotebookState, createNotebookNote, updateNotebookNote } from "../src/lib/notebook";
import { exportNotebookBackup, notebookJsonBackupFileLimit, parseNotebookBackup } from "../src/lib/notebookBackup";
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


test("compact JSON accommodates multilingual notes within the stored character budget", () => {
  let state=initialNotebookState();
  const words="生物學習".repeat(22_000);
  for(let n=0;n<42;n++){
    const created=createNotebookNote(state,"general-notes","Lesson "+n);
    state=updateNotebookNote(created.state,created.id,{content:{type:"doc",content:[{type:"paragraph",content:[{type:"text",text:words}]}]}});
  }
  const json=exportNotebookBackup(state,0,false), bytes=Buffer.byteLength(json);
  assert.ok(json.length<5_000_000);
  assert.ok(bytes>10_000_000&&bytes<notebookJsonBackupFileLimit);
  const restored=parseNotebookBackup(json);
  assert.ok(restored.ok);
  assert.equal(restored.state.notes.length,42);
});
