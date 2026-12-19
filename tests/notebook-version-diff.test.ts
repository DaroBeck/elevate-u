import test from "node:test";
import assert from "node:assert/strict";
import type {JSONContent} from "@tiptap/core";
import {diffNotebookVersion} from "../src/lib/notebookVersionDiff";
const para=(text:string,bold=false):JSONContent=>({type:"paragraph",content:[{type:"text",text,...bold&&{marks:[{type:"bold"}]}}]});
test("version comparisons distinguish formatting, old blocks, and new blocks",()=>{
  const a={type:"doc",content:[para("Keep"),para("Change formatting"),para("Remove")]};
  const b={type:"doc",content:[para("Keep"),para("Change formatting",true),para("Add")]};
  assert.deepEqual(diffNotebookVersion(a,b).rows.map(row=>[row.kind,row.text]),[["same","Keep"],["format","Change formatting"],["removed","Remove"],["added","Add"]]);
});
test("comparison is bounded and detects changes beyond the visible snippet",()=>{
  const long="x".repeat(361);
  const a={type:"doc",content:[para(long+"old"),...Array.from({length:230},()=>para("repeat"))]};
  const b={type:"doc",content:[para(long+"new")]};
  const diff=diffNotebookVersion(a,b);
  assert.equal(diff.limited,true);
  assert.equal(diff.rows[0].kind,"removed");
  assert.equal(diff.rows[1].kind,"added");
});
