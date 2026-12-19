import assert from "node:assert/strict";
import test from "node:test";
import {
 createNotebook, createNotebookNote, createNotebookSection, emptyNotebookState, initialNotebookState, NOTEBOOK_LIMITS,
 renameNotebookSection, trashNotebookNote, updateNotebookNote, validateNotebookState,
} from "../src/lib/notebook";
import {exportNotebookBackup, mergeNotebookBackup, parseNotebookBackup} from "../src/lib/notebookBackup";
import {
 ensureNotebookSubjectShelf, notebookCourseFromResource, notebookCoursePath, notebookSubjectShelves, notebookSubjectShelfTitle, type NotebookShelfSubject,
} from "../src/lib/notebookSubjectShelves";

const aqa={name:"Biology",path:"/gcse/biology/aqa",board:"AQA",level:"GCSE"};
const ocr={name:"Biology",path:"/gcse/biology/ocr",board:"OCR",level:"GCSE"};
const ocrA={name:"Biology",path:"/a-level/biology/ocr-a",board:"OCR A",level:"A Level"};
const paper=(subject:NotebookShelfSubject)=>({href:subject.path+"/past-papers?focusPaper=June%202025%7CBiology",title:"Past paper"});
const folder=(id:string,title:string)=>({id,title,notebookId:"study-notebook",createdAt:0,updatedAt:0});

test("General and exact saved courses render without mutating or eagerly creating any sections",()=>{
 const state=initialNotebookState();
 const shelves=notebookSubjectShelves(state,[aqa,ocr,ocrA,{...aqa,name:"Duplicate"},{...ocr,path:"/gcse/biology"}]);
 assert.deepEqual(shelves.map(item=>item.key),["general",aqa.path,ocr.path,ocrA.path]);
 assert.equal(shelves[0].sectionId,"general-notes");
 assert.equal(shelves[0].title,"General");
 assert.equal(shelves[1].subject?.board,"AQA");
 assert.equal(shelves[2].subject?.board,"OCR");
 assert.ok(shelves.slice(1).every(item=>!item.sectionId));
 assert.equal(state.sections.length,1);
 assert.deepEqual(notebookSubjectShelves(emptyNotebookState(),[]).map(x=>x.key),["general"]);
});

test("lazy ensure creates in default home, then preserves one exact route when renamed/reselected",()=>{
 const base=initialNotebookState();
 const another=createNotebook(base,"My projects");
 const a=ensureNotebookSubjectShelf(another.state,aqa);
 assert.equal(a.notebookId,"study-notebook");
 assert.ok(a.sectionId);
 const renamed=renameNotebookSection(a.state,a.sectionId,"Biology ideas");
 const again=ensureNotebookSubjectShelf(renamed,aqa.path);
 assert.equal(again.state,renamed);
 assert.equal(again.sectionId,a.sectionId);
 const second=ensureNotebookSubjectShelf(again.state,ocr);
 const third=ensureNotebookSubjectShelf(second.state,ocrA);
 assert.notEqual(second.sectionId,a.sectionId);
 assert.notEqual(third.sectionId,second.sectionId);
 assert.equal(third.state.sections.find(row=>row.id===a.sectionId)?.title,"Biology ideas");
 assert.ok(validateNotebookState(third.state));
 assert.equal(notebookSubjectShelves(third.state,[aqa])[1].sectionTitle,"Biology ideas");
});

test("legacy adoption follows exact linked resource evidence; mixed projects, common titles and other-board notes are never moved",()=>{
 const state=initialNotebookState();
 const older=createNotebookSection(state,"study-notebook","My hand-written bio shelf");
 const only=createNotebookNote(older.state,older.id,"Exact AQA",paper(aqa));
 const mixed=createNotebookSection(only.state,"study-notebook","Study group");
 const mixedAqa=createNotebookNote(mixed.state,mixed.id,"AQA prep",paper(aqa));
 const mixedOcr=createNotebookNote(mixedAqa.state,mixed.id,"OCR prep",paper(ocr));
 const plain=createNotebookSection(mixedOcr.state,"study-notebook","Biology");
 const sameName=createNotebookSection(plain.state,"study-notebook",notebookSubjectShelfTitle(ocr));
 const generalLinked=createNotebookNote(sameName.state,"general-notes","File later",paper(aqa));
 const before=generalLinked.state;
 const preview=notebookSubjectShelves(before,[aqa,ocr]);
 assert.equal(preview[1].sectionId,older.id);
 assert.equal(preview[1].linkedElsewhereCount,2);
 assert.equal(preview[2].sectionId,undefined);
 const bound=ensureNotebookSubjectShelf(before,aqa);
 assert.equal(bound.sectionId,older.id);
 assert.equal(bound.state.notes,before.notes);
 assert.equal(bound.state.sections.find(x=>x.id===older.id)?.title,"My hand-written bio shelf");
 const other=ensureNotebookSubjectShelf(bound.state,ocr);
 assert.notEqual(other.sectionId,mixed.id);
 assert.notEqual(other.sectionId,plain.id);
 assert.notEqual(other.sectionId,sameName.id);
 assert.equal(other.state.notes,before.notes);
 assert.deepEqual(other.state.notes.map(n=>[n.id,n.sectionId]),before.notes.map(n=>[n.id,n.sectionId]));
});

test("complete legacy course label requires a matching resource and permits previously filed unlinked student pages",()=>{
 const state=initialNotebookState();
 const legacy=createNotebookSection(state,"study-notebook",notebookSubjectShelfTitle(aqa));
 const linked=createNotebookNote(legacy.state,legacy.id,"Revision from paper",paper(aqa));
 const unlinked=createNotebookNote(linked.state,legacy.id,"Lesson ideas");
 const adopted=ensureNotebookSubjectShelf(unlinked.state,aqa);
 assert.equal(adopted.sectionId,legacy.id);
 assert.equal(adopted.state.notes,unlinked.state.notes);
 assert.equal(adopted.state.sections.length,unlinked.state.sections.length);
 const trashed=trashNotebookNote(adopted.state,linked.id);
 assert.equal(notebookSubjectShelves(trashed,[aqa])[1].noteCount,1);
 assert.equal(ensureNotebookSubjectShelf(trashed,aqa).sectionId,legacy.id);
});

test("General is found by durable marker even after rename, and safely created only on action",()=>{
 const legacy=initialNotebookState();
 const rawGeneral=legacy.sections[0];
 delete rawGeneral.purpose;
 const renamed=renameNotebookSection(legacy,rawGeneral.id,"Loose notes");
 const bound=ensureNotebookSubjectShelf(renamed);
 assert.equal(bound.sectionId,"general-notes");
 assert.equal(bound.state.sections[0].title,"Loose notes");
 assert.equal(bound.state.sections[0].purpose,"general");
 const second=ensureNotebookSubjectShelf(bound.state);
 assert.equal(second.state,bound.state);
 const onlySubject=ensureNotebookSubjectShelf(emptyNotebookState(),aqa,1000);
 assert.equal(onlySubject.state.notebooks.length,1);
 assert.equal(onlySubject.state.sections.length,2);
 assert.equal(onlySubject.state.sections[0].purpose,"general");
 assert.equal(onlySubject.state.sections[1].coursePath,aqa.path);
 assert.ok(validateNotebookState(onlySubject.state));
});

test("full backup retains course and General metadata; additive restore never creates a second canonical course shelf",()=>{
 const first=ensureNotebookSubjectShelf(initialNotebookState(),aqa);
 const note=createNotebookNote(first.state,first.sectionId!,"Paper note",paper(aqa));
 const other=ensureNotebookSubjectShelf(note.state,ocr);
 const data=parseNotebookBackup(exportNotebookBackup(other.state));
 assert.ok(data.ok);
 assert.equal(data.state.sections.find(section=>section.id===first.sectionId)?.coursePath,aqa.path);
 const copy=mergeNotebookBackup(first.state,data.state);
 assert.equal(copy.state.sections.filter(section=>section.coursePath===aqa.path).length,1);
 assert.equal(copy.state.sections.filter(section=>section.coursePath===ocr.path).length,1);
 assert.equal(copy.state.sections.filter(section=>section.purpose==="general").length,1);
 assert.equal(copy.state.notes.length,1);
 assert.equal(copy.state.sections.find(section=>section.id===copy.state.notes[0].sectionId)?.coursePath,undefined);
 assert.ok(validateNotebookState(copy.state));
 assert.equal(validateNotebookState({...data.state,sections:[...data.state.sections,{...data.state.sections[1],id:"second-course-copy"}]}),null);
});

test("unsafe, nonexact and unsupported routes cannot bind shelves or alter state; capacity does not leave partial folders",()=>{
 for (const href of ["/gcse/biology/aqa\n","/gcse/biology/aqa?foo=bar","//gcse/biology/aqa","https://elevate-u-one.vercel.app/gcse/biology/aqa","/other/biology/aqa","/gcse/biology/aqa/past-papers"]){
  assert.equal(notebookCoursePath(href),undefined);
 }
 assert.equal(notebookCourseFromResource("/gcse/biology/aqa/past-papers?attempt=exact%2F1#Sitting"),aqa.path);
 assert.equal(notebookCourseFromResource("/gcse/biology/aqa/past-papers?test=%0a"),undefined);
 assert.equal(notebookCourseFromResource("/gcse/biology/aqa/../../ocr"),undefined);
 assert.equal(notebookCourseFromResource("//example.test/gcse/biology/aqa"),undefined);
 const state=initialNotebookState();
 assert.deepEqual(ensureNotebookSubjectShelf(state,"/gcse/bad"),{state,reason:"invalid-course"});
 const full={...state,sections:[...state.sections,...Array.from({length:NOTEBOOK_LIMITS.sections-1},(_,i)=>folder("custom-"+i,"Section "+i))]};
 assert.deepEqual(ensureNotebookSubjectShelf(full,aqa),{state:full,reason:"section-limit"});
});

test("the subject shelf finds multi-source notes filed elsewhere without moving or double counting", () => {
  const own=ensureNotebookSubjectShelf(initialNotebookState(),"/gcse/biology/aqa");
  const general=ensureNotebookSubjectShelf(own.state);
  const created=createNotebookNote(general.state,general.sectionId!,"Healthy cells",{href:"/gcse/biology/aqa/question-bank?item=cells-1",title:"Cell biology"});
  const updated=updateNotebookNote(created.state,created.id,{sources:[
    {href:"/gcse/biology/aqa/revision-notes",title:"Cell biology notes",kind:"notes"},
    {href:"/gcse/biology/aqa/past-papers",title:"Biology papers",kind:"paper"},
    {href:"/a-level/biology/ocr-a/revision-notes",title:"Cell structure",kind:"notes"},
  ]});
  const biology={path:"/gcse/biology/aqa",name:"Biology",level:"GCSE",board:"AQA"};
  const shelves=notebookSubjectShelves(updated,[biology]);
  assert.equal(shelves[1].linkedElsewhereCount,1);
  assert.equal(shelves[1].noteCount,0);
  assert.equal(updated.notes[0].sectionId,general.sectionId);
});
