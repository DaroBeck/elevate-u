import test from "node:test";
import assert from "node:assert/strict";
import { addNotebookExample } from "../src/lib/notebookExample";
import { initialNotebookState } from "../src/lib/notebook";
import { mergeNotebookBackup } from "../src/lib/notebookBackup";
import { emptyCanvas } from "../src/lib/notebookCanvas";
import { handwritingKey, type Handwriting } from "../src/lib/notebookHandwriting";
import { readNotebookWorkspaceBundle,remapWorkspaceCanvas,writeNotebookWorkspaceBundle } from "../src/lib/notebookWorkspaceBundle";

test("workspace bundle roundtrips note content and visual links, then remaps them to imported copies",async()=>{
  const example=addNotebookExample(initialNotebookState());
  assert.ok(example.id);
  const backend={...emptyCanvas,cards:[{id:"one",title:"Useful idea",body:"",x:0,y:10,color:"paper" as const,noteId:example.id}]};
  const file=writeNotebookWorkspaceBundle(example.state,[{noteId:example.id,canvas:backend}]);
  const result=await readNotebookWorkspaceBundle(file);
  assert.ok(result.ok);
  assert.equal(result.state.notes.length,4);
  assert.equal(result.parts[0].canvas?.cards[0].noteId,example.id);
  const merged=mergeNotebookBackup(example.state,result.state);
  const copy=merged.noteIds.get(example.id);
  assert.ok(copy&&copy!==example.id);
  assert.equal(merged.state.notes.length,8);
  assert.equal(remapWorkspaceCanvas(result.parts[0].canvas!,merged.noteIds).cards[0].noteId,copy);
});

test("workspace bundle refuses non-owned records, malformed files and trailing bytes",async()=>{
  const state=initialNotebookState();
  assert.throws(()=>writeNotebookWorkspaceBundle(state,[{noteId:"elsewhere",canvas:emptyCanvas}]),/does not belong/);
  assert.equal((await readNotebookWorkspaceBundle(new Blob(["a text file"]))).ok,false);
  const valid=writeNotebookWorkspaceBundle(state,[]);
  assert.equal((await readNotebookWorkspaceBundle(new Blob([valid,"hidden"]))).ok,false);
});


test("complete backup roundtrips pressure-sensitive handwriting and shape metadata",async()=>{
  const example=addNotebookExample(initialNotebookState());
  assert.ok(example.id);
  const handwriting:Handwriting={v:1,height:1800,strokes:[{id:"stroke",tool:"pen",colour:"ink",size:4,shape:"line",pts:[15,15,78,200,150,78]}]};
  const result=await readNotebookWorkspaceBundle(writeNotebookWorkspaceBundle(example.state,[{noteId:example.id,handwriting}]));
  assert.ok(result.ok);assert.deepEqual(result.parts[0].handwriting,handwriting);
  assert.notEqual(handwritingKey("user-a",example.id),handwritingKey("user_a",example.id));
});
