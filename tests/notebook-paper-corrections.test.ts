import test from "node:test";
import assert from "node:assert/strict";
import { cleanPaperCorrections, correctionPaperTarget } from "../src/lib/notebookPaperCorrections";

test("corrections validate authored text and a stable original response without accepting extra fields",()=>{
  const row={id:"question-1",question:"4(a)",text:"My correction",responseIndex:1};
  assert.deepEqual(cleanPaperCorrections([{...row,answers:["not imported"]}]),[row]);
  assert.equal(cleanPaperCorrections([row,row]),undefined);
  assert.equal(cleanPaperCorrections([{...row,responseIndex:150}]),undefined);
});
test("question lookup accepts only an exact local archive selector, not URLs, filters or supplied PDF fields",()=>{
  const path="/gcse/biology/aqa/past-papers";
  const valid=path+"?focusPaper=2024%7CJune&markScheme=https%3A%2F%2Fexample.test";
  assert.deepEqual(correctionPaperTarget(valid),{archive:"gcse/biology/aqa",key:"2024|June",href:path+"?focusPaper=2024%7CJune"});
  assert.equal(correctionPaperTarget("https://example.test"+valid),undefined);
  assert.equal(correctionPaperTarget(path+"?focusPaper=a&focusPaper=b"),undefined);
});

import {createNotebookNote,initialNotebookState,updateNotebookNote} from "../src/lib/notebook";
import {exportNotebookBackup,parseNotebookBackup} from "../src/lib/notebookBackup";
test("the backup round-trips corrections separately from unchanged typed and drawn work",()=>{
  const initial=initialNotebookState();
  const note=createNotebookNote(initial,initial.sections[0].id,"My paper");
  const paper={id:"paper1",title:"My paper",source:{href:"/gcse/biology/aqa/past-papers?focusPaper=2024",title:"Paper"},createdAt:1,
    responses:[{label:"Question 1",page:3,answer:"Original answer",marks:[{id:"m1",kind:"text" as const,x:3,y:4,color:"#123456",text:"Original drawing label"}]}]};
  const corrections=[{id:"correct1",question:"1",text:"New correction",responseIndex:0}];
  const state=updateNotebookNote(note.state,note.id,{paperWork:paper,paperCorrections:corrections});
  const restored=parseNotebookBackup(exportNotebookBackup(state));
  assert.ok(restored.ok);
  const found=restored.state.notes.find(n=>n.id===note.id);
  assert.deepEqual(found?.paperWork?.responses,paper.responses);
  assert.deepEqual(found?.paperCorrections,corrections);
});
