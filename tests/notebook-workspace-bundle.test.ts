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

test("restored named deck retains exact subject, review history and independent pages when destination already has the shelf", async()=>{
  const {ensureNotebookSubjectShelf,notebookPageCourses,notebookLinkedPagesElsewhere}=await import("../src/lib/notebookSubjectShelves");
  const {createNotebookNote,updateNotebookNote,validateNotebookState}=await import("../src/lib/notebook");
  const {addNotebookRecall,rateNotebookRecall}=await import("../src/lib/notebookRecall");
  const {arcadeCards}=await import("../src/lib/recallArcade");
  const {initialFlashcardSchedule}=await import("../src/lib/flashcardScheduler");
  const chemistry="/a-level/chemistry/edexcel";
  const otherBoard="/a-level/chemistry/aqa";
  const source=ensureNotebookSubjectShelf(initialNotebookState(),chemistry);
  const deck=createNotebookNote(source.state,source.sectionId!,"Named deck");
  let card:import("../src/lib/notebookRecall").NotebookRecallCard={...addNotebookRecall([],"My question","My own answer",100,"card").card!,personal:true as const,schedule:initialFlashcardSchedule("steady")};
  for(let i=0;i<6;i++)card=rateNotebookRecall(card,"easy",card.dueAt);
  assert.equal(card.schedule?.history.length,6);
  const input=updateNotebookNote(deck.state,deck.id,{recall:[card]});
  const imported=await readNotebookWorkspaceBundle(writeNotebookWorkspaceBundle(input,[]));
  assert.ok(imported.ok);
  const dest=ensureNotebookSubjectShelf(initialNotebookState(),chemistry);
  const original=createNotebookNote(dest.state,dest.sectionId!,"Existing deck");
  const second=ensureNotebookSubjectShelf(original.state,otherBoard);
  const merged=mergeNotebookBackup(second.state,imported.state);
  const valid=validateNotebookState(merged.state);
  assert.ok(valid);
  const copy=valid.notes.find(note=>note.id===merged.noteIds.get(deck.id))!;
  assert.notEqual(copy.id,deck.id);
  assert.notEqual(copy.sectionId,dest.sectionId);
  assert.deepEqual(copy.recall,[card]);
  assert.deepEqual(valid.notes.find(note=>note.id===original.id),original.state.notes[0]);
  assert.deepEqual(notebookPageCourses(copy,valid.sections.find(section=>section.id===copy.sectionId)),[chemistry]);
  assert.deepEqual(notebookLinkedPagesElsewhere(valid,chemistry,dest.sectionId).map(note=>note.id),[copy.id]);
  assert.equal(ensureNotebookSubjectShelf(valid,chemistry).sectionId,dest.sectionId);
  assert.equal(ensureNotebookSubjectShelf(valid,otherBoard).sectionId,second.sectionId);
  assert.deepEqual(arcadeCards(valid).find(item=>item.noteId===copy.id)?.courses,[chemistry]);
  const clean=mergeNotebookBackup(initialNotebookState(),imported.state);
  assert.equal(clean.state.sections.find(section=>section.id===clean.state.notes[0].sectionId)?.coursePath,chemistry);
  const restoredAgain=await readNotebookWorkspaceBundle(writeNotebookWorkspaceBundle(valid,[]));
  assert.ok(restoredAgain.ok);
  assert.equal(restoredAgain.state.sections.find(section=>section.id===copy.sectionId)?.restoredCoursePath,chemistry);
});
