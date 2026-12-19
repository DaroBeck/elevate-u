import assert from "node:assert/strict";
import test from "node:test";
import { createNotebookNote, duplicateNotebookNote, initialNotebookState, searchNotebookNotes, updateNotebookNote, validateNotebookState } from "../src/lib/notebook";
import { exportNotebookBackup, exportNotebookMarkdown, mergeNotebookBackup, parseNotebookBackup } from "../src/lib/notebookBackup";
import {
 NOTEBOOK_SOURCE_LIMIT, notebookNoteSourceReferences, notebookSourceReference, sanitizeNotebookSources, withNotebookSource, withoutNotebookSource,
} from "../src/lib/notebookSources";

const course="/gcse/biology/aqa";
function href(slug:string,query:Record<string,string>={}){const search=new URLSearchParams(query).toString();return course+"/"+slug+(search?"?"+search:"");}

test("public references preserve exact paper, question, blurt topic and checklist selectors",()=>{
 const paper="2025|June|Paper 1|Biology Paper 1 (Higher)|8461/1H|Higher|";
 const captured=notebookSourceReference(href("past-papers",{focusPaper:paper,session:"June 2025",tier:"higher",spec:"current"}),"June paper");
 assert.ok(captured);
 assert.equal(captured.kind,"paper");
 const params=new URL(captured.href,"https://test.invalid").searchParams;
 assert.equal(params.get("focusPaper"),paper);
 assert.equal(params.get("session"),"June 2025");
 assert.equal(params.get("tier"),"Higher");
 const attempted=notebookSourceReference(href("past-papers",{attempt:paper,search:"a thought"}));
 assert.equal(new URL(attempted!.href,"https://test.invalid").searchParams.get("focusPaper"),paper);
 assert.doesNotMatch(attempted!.href,/attempt|thought/);
 const question="a-level-biology-ocr-a-q19.2/ii";
 assert.deepEqual(notebookSourceReference(href("question-bank",{item:question,token:"do not keep"}),"Question 19b"),{
  href:href("question-bank",{item:question}), title:"Question 19b", kind:"question",
 });
 const topic="cell-biology/cell-structure";
 assert.equal(notebookSourceReference(href("blurt-mode",{topic,q:"private notes"}))?.href,href("blurt-mode",{topic}));
 const ancestry='["chem-1", "g-1", "t-1", "specific"]';
 assert.equal(notebookSourceReference(href("learning-checklist",{topic:ancestry}))?.href,href("learning-checklist",{topic:'["chem-1","g-1","t-1","specific"]'}));
});

test("never keeps destinations outside course pages, raw documents, private selectors, or imported type/answer fields",()=>{
 for(const value of [
   "https://example.test/gcse/biology/aqa/past-papers","//example.test/gcse/biology/aqa/question-bank",
   "/api/revision-notes/asset","/gcse/biology/aqa/paper.pdf","/gcse/biology/aqa/api/export",
   "/gcse/biology/aqa/x/../question-bank","/gcse/biology/aqa/%2e%2e/aqa/question-bank",
   "/gcse/biology/aqa/not-a-library-resource","/gcse/biology/aqa/","javascript:alert(1)",
 ])assert.equal(notebookSourceReference(value),undefined,value);
 const dirty=href("revision-notes",{tier:"higher",format:"linear",item:"cell-biology/cell-membranes",notePage:"3",download:"1",asset:"XYZ",token:"SECRET"});
 assert.deepEqual(sanitizeNotebookSources([{href:dirty,title:"Revision reference",kind:"paper",answers:"KEEP PRIVATE",file:"another"}]),[
  {href:href("revision-notes",{tier:"Higher",format:"linear",item:"cell-biology/cell-membranes",notePage:"3"}),title:"Revision reference",kind:"notes"},
 ]);
 assert.equal(notebookSourceReference(href("revision-notes",{item:"cell-biology/cell-membranes",notePage:"61"}))?.href,href("revision-notes",{item:"cell-biology/cell-membranes"}));
 assert.equal(notebookSourceReference(href("revision-notes",{item:"chapter/../../secret",notePage:"3"}))?.href,href("revision-notes"));
 assert.equal(notebookSourceReference(href("revision-notes",{item:"/api/resource/secret",notePage:"3"}))?.href,href("revision-notes"));
 assert.equal(notebookSourceReference(href("revision-notes",{bundle:"fa0dfg-23",notePage:"3"}))?.href,href("revision-notes"));
 const pdf=notebookSourceReference(href("past-papers",{focusPaper:"https://example.test/archive.pdf",session:"June 2025"}));
 assert.equal(pdf?.href,href("past-papers",{session:"June 2025"}));
 assert.equal(notebookSourceReference(href("question-bank",{item:"../bad.pdf"}))?.href,href("question-bank"));
 assert.equal(notebookSourceReference(course+"/blurt-mode?topic=alpha&topic=beta")?.href,href("blurt-mode"));
});

test("canonical identities ignore parameter order, aliases and removed metadata while retaining distinct exact IDs",()=>{
 const a=course+"/topical-questions?item=q1&format=linear&retry=1";
 const b=course+"/question-bank?format=linear&inviteCode=private&item=q1";
 const c=course+"/question-bank?item=q2&format=linear";
 const source=sanitizeNotebookSources([{href:a,title:"First label"},{href:b,title:"No duplicate"},{href:c,title:"Second question"}]);
 assert.deepEqual(source.map(s=>s.title),["First label","Second question"]);
 assert.deepEqual(withNotebookSource(source,b,"No rename"),source);
 assert.deepEqual(withoutNotebookSource(source,b).map(s=>s.title),["Second question"]);
 assert.equal(sanitizeNotebookSources(Array.from({length:60},(_,i)=>({href:href("question-bank",{item:"q"+i})}))).length,NOTEBOOK_SOURCE_LIMIT);
});

test("sources survive edits, duplicate, backup and additive restoration independently of legacy external resources",()=>{
 const base=createNotebookNote(initialNotebookState(),"general-notes","Physics links",{href:"https://example.test/reference",title:"Optional external source"});
 const state=updateNotebookNote(base.state,base.id,{sources:withNotebookSource(undefined,href("question-bank",{item:"topic17"}),"Wave equation")});
 const note=state.notes[0];
 assert.equal(note.resource?.href,"https://example.test/reference");
 assert.equal(note.sources?.[0].title,"Wave equation");
 assert.equal(searchNotebookNotes(state,'has:resource "wave equation"')[0].id,base.id);
 const duplicate=duplicateNotebookNote(state,base.id);
 assert.deepEqual(duplicate.state.notes[1].sources,note.sources);
 const backup=parseNotebookBackup(exportNotebookBackup(state));
 assert.ok(backup.ok);
 assert.deepEqual(backup.state.notes[0].sources,note.sources);
 const merged=mergeNotebookBackup(state,backup.state);
 assert.deepEqual(merged.state.notes[1].sources,note.sources);
 assert.equal(merged.state.notes[1].resource?.href,note.resource?.href);
 assert.equal(updateNotebookNote(state,base.id,{sources:[]}).notes[0].sources?.length,0);
 assert.match(exportNotebookMarkdown(note),/## Sources\n\n- \[Wave equation\]/);
 assert.match(exportNotebookMarkdown(note),/Optional external source/);
});

test("import ignores invalid extra metadata without dropping an existing note, and legacy chip merging keeps all explicit entries",()=>{
 const note=createNotebookNote(initialNotebookState(),"general-notes","Links",{href:href("past-papers",{focusPaper:"2025|June|Biology"}),title:"Original"});
 const imported=validateNotebookState({...note.state,notes:[{...note.state.notes[0],sources:[
  {href:"/api/attachments/download"}, {href:href("question-bank",{item:"A-Level-1"}),title:"Topic",sourceHref:"https://unknown.test",id:"private-22"},
 ]}]});
 assert.ok(imported);
 assert.deepEqual(imported.notes[0].sources,[{href:href("question-bank",{item:"A-Level-1"}),title:"Topic",kind:"question"}]);
 const many=sanitizeNotebookSources(Array.from({length:NOTEBOOK_SOURCE_LIMIT},(_,i)=>({href:href("question-bank",{item:"test-"+i})})));
 assert.equal(notebookNoteSourceReferences({...note.state.notes[0],sources:many}).length,NOTEBOOK_SOURCE_LIMIT+1);
});
