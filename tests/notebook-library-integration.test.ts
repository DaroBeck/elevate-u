import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createNotebookNote, duplicateNotebookNote, initialNotebookState, updateNotebookNote, validateNotebookState } from "../src/lib/notebook";
import { ensureNotebookSubjectShelf } from "../src/lib/notebookSubjectShelves";
import { exportNotebookBackup, exportNotebookMarkdown, parseNotebookBackup, mergeNotebookBackup } from "../src/lib/notebookBackup";
import { notebookSource } from "../src/lib/notebookContext";

test("paper working survives reload, page duplication and portable restore without copying board assets",()=>{
  const source={href:"/gcse/biology/aqa/past-papers?focusPaper=paper-a",title:"AQA GCSE Biology"};
  const work={id:"attempt-1",title:"June 2024 · AQA Biology",createdAt:1720000000000,source,responses:[
    {label:"Question 2",page:5,answer:"My own answer",marks:[
      {id:"s1",kind:"ink" as const,color:"#111111",opacity:1,width:4,points:[{x:30,y:20,p:.5},{x:77,y:50,p:.8}]},
    ]},
  ],originalPdf:"MUST NOT KEEP",attachmentUrl:"https://example.org/private-notes.pdf",answerScheme:"MUST NOT KEEP"};
  const shelf=ensureNotebookSubjectShelf(initialNotebookState(),"/gcse/biology/aqa");
  const empty=createNotebookNote(shelf.state,shelf.sectionId!,work.title,source);
  const saved=updateNotebookNote(empty.state,empty.id,{paperWork:work,captureId:work.id});
  const reload=validateNotebookState(JSON.parse(JSON.stringify(saved)))!;
  assert.equal(reload.notes[0].paperWork?.responses[0].marks[0].kind,"ink");
  assert.equal(reload.notes[0].paperWork?.responses[0].answer,"My own answer");
  assert.equal(reload.notes[0].paperWork?.source.href,source.href);
  assert.deepEqual(Object.keys(reload.notes[0].paperWork!).sort(),["createdAt","id","responses","source","title"]);
  const dup=duplicateNotebookNote(reload,empty.id);
  assert.equal(dup.state.notes[1].paperWork?.responses[0].page,5);
  assert.equal(dup.state.notes[1].captureId,undefined);
  const json=exportNotebookBackup(dup.state);
  assert.doesNotMatch(json,/MUST NOT KEEP|private-notes\.pdf/);
  const markdown=exportNotebookMarkdown(reload.notes[0],reload);
  assert.match(markdown,/Saved paper work/);
  assert.match(markdown,/My own answer/);
  assert.doesNotMatch(markdown,/MUST NOT KEEP|private-notes\.pdf/);
  const parsed=parseNotebookBackup(json);
  if(!parsed.ok)throw new Error(parsed.error);
  const copied=mergeNotebookBackup(initialNotebookState(),parsed.state).state;
  assert.equal(copied.notes[0].paperWork?.source.href,source.href);
  assert.equal(copied.sections.find(s=>s.id===copied.notes[0].sectionId)?.coursePath,"/gcse/biology/aqa");
});

test("revision source accepts only reader selectors, not download URLs or arbitrary request data",()=>{
  const source=notebookSource("/igcse/chemistry/edexcel/revision-notes?format=modular&tier=higher&item=topic%2Fsub&notePage=4&download=1&asset=abc","Chemistry notes");
  assert.equal(source?.href,"/igcse/chemistry/edexcel/revision-notes?tier=Higher&format=modular&item=topic%2Fsub&notePage=4");
  assert.equal(notebookSource("/api/revision-notes/gcse/biology/aqa/0/download","Ignore"),undefined);
});
