import test from "node:test";
import assert from "node:assert/strict";
import {readNotebookRecent,rememberNotebookRecent} from "../src/lib/notebookRecent";
test("recently opened note IDs persist separately by browser account, newest first",()=>{
  const values=new Map<string,string>();
  const storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>void values.set(key,value)};
  rememberNotebookRecent("visitor","note-1",storage);
  rememberNotebookRecent("visitor","note-2",storage);
  rememberNotebookRecent("visitor","note-1",storage);
  rememberNotebookRecent("signed-in","private-note",storage);
  assert.deepEqual(readNotebookRecent("visitor",storage),["note-1","note-2"]);
  assert.deepEqual(readNotebookRecent("signed-in",storage),["private-note"]);
  assert.deepEqual(rememberNotebookRecent("visitor","id?redirect=off-site",storage),["note-1","note-2"]);
});
