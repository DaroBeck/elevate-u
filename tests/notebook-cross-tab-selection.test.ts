import test from "node:test";
import assert from "node:assert/strict";
import { createNotebookNote, initialNotebookState, notebookInitialPageId, trashVisibleNotebookNote, updateNotebookNote } from "../src/lib/notebook";
import { loadNotebook,saveNotebook } from "../src/lib/notebookStorage";

test("an initial notebook page stays selected after another tab updates a different page",()=>{
  const start=initialNotebookState(), section=start.sections[0].id;
  const deck=createNotebookNote(start,section,"QA cloze deck",undefined,100);
  const copy=createNotebookNote(deck.state,section,"QA linked idea (copy)",undefined,200);
  assert.ok(deck.id&&copy.id);
  const visible=notebookInitialPageId(copy.state.notes);
  assert.equal(visible,copy.id);
  const updated=updateNotebookNote(copy.state,deck.id,{title:"QA cloze deck"},300);
  assert.equal(notebookInitialPageId(updated.notes),deck.id);
  assert.equal(notebookInitialPageId(updated.notes,visible),copy.id);
  assert.equal(notebookInitialPageId(updated.notes,""),"");
  const removed=trashVisibleNotebookNote(updated,{id:visible,title:"QA linked idea (copy)"},400);
  assert.equal(removed.notes.find(n=>n.id===copy.id)?.archivedAt,400);
  assert.equal(removed.notes.find(n=>n.id===deck.id)?.archivedAt,null);
  assert.equal(trashVisibleNotebookNote(removed,{id:visible,title:"QA linked idea (copy)"}),removed);
});

test("a stale named trash action does not remove the newly renamed page or overwrite newer storage",()=>{
  const start=initialNotebookState(), section=start.sections[0].id;
  const page=createNotebookNote(start,section,"Original",undefined,100);
  assert.ok(page.id);
  const map=new Map<string,string>();
  const store={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v)},removeItem:(k:string)=>{map.delete(k)}};
  assert.ok(saveNotebook(page.state,"qa",0,store).ok);
  const latest=updateNotebookNote(page.state,page.id,{title:"Renamed remotely"},200);
  assert.ok(saveNotebook(latest,"qa",1,store).ok);
  const stale=trashVisibleNotebookNote(page.state,{id:page.id,title:"Original"},300);
  assert.equal(saveNotebook(stale,"qa",1,store).ok,false);
  const read=loadNotebook("qa",store);assert.ok(read.ok);
  assert.equal(trashVisibleNotebookNote(read.state,{id:page.id,title:"Original"}),read.state);
  assert.equal(read.state.notes.find(n=>n.id===page.id)?.title,"Renamed remotely");
  assert.equal(read.state.notes.find(n=>n.id===page.id)?.archivedAt,null);
});
