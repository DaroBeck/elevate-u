import test from "node:test";
import assert from "node:assert/strict";
import { createNotebookNote,deleteNotebookNote,initialNotebookState,trashNotebookNote } from "../src/lib/notebook";
import { loadNotebook,notebookStorageKeys,saveNotebook } from "../src/lib/notebookStorage";
function memory(){
  const values=new Map<string,string>();
  return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>void values.set(key,value),removeItem:(key:string)=>void values.delete(key)};
}
test("permanent deletion removes private data even from the fallback snapshot; a stale revision leaves it alone",()=>{
  const m=memory(), base=initialNotebookState();
  const first=createNotebookNote(base,base.sections[0].id,"Private data");
  const state=trashNotebookNote(first.state,first.id);
  assert.equal(saveNotebook(first.state,"visitor",0,m).ok,true);
  assert.equal(saveNotebook(state,"visitor",1,m).ok,true);
  const keys=notebookStorageKeys("visitor");
  assert.match(m.getItem(keys.recovery)??"",/Private data/);
  const after=deleteNotebookNote(state,first.id);
  assert.equal(saveNotebook(after,"visitor",1,m,{forgetPrevious:true}).ok,false);
  assert.match(m.getItem(keys.key)??"",/Private data/);
  assert.equal(saveNotebook(after,"visitor",2,m,{forgetPrevious:true}).ok,true);
  assert.doesNotMatch(m.getItem(keys.recovery)??"",/Private data/);
  m.setItem(keys.key,"intentionally damaged");
  const recovered=loadNotebook("visitor",m);
  assert.ok(recovered.ok);
  assert.equal(recovered.state.notes.length,0);
});
