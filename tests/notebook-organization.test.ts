import assert from "node:assert/strict";
import test from "node:test";
import {
 createNotebook, createNotebookNote, createNotebookSection, createNotebookSubpage, initialNotebookState,
 notebookParentChain, restoreNotebookNote, trashNotebookNote, validateNotebookState,
} from "../src/lib/notebook";
import { exportNotebookBackup, mergeNotebookBackup, parseNotebookBackup } from "../src/lib/notebookBackup";
import {
 canDeleteEmptyNotebook, canDeleteEmptyNotebookSection, deleteEmptyNotebook, deleteEmptyNotebookSection,
 moveNotebookSection, orderedNotebookPages, orderedNotebookSiblings, reorderNotebook, reorderNotebookPage, reorderNotebookSection,
} from "../src/lib/notebookOrganization";

function model(){
 const second=createNotebook(initialNotebookState(),"Biology");
 const third=createNotebook(second.state,"Chemistry");
 const biology=createNotebookSection(third.state,second.id,"Cells");
 const general=createNotebookSection(biology.state,"study-notebook","Formulas");
 const parent=createNotebookNote(general.state,"general-notes","Study plan");
 const sub1=createNotebookSubpage(parent.state,parent.id,"Week 1");
 const unrelated=createNotebookNote(sub1.state,biology.id,"Cell membranes");
 const sub2=createNotebookSubpage(unrelated.state,parent.id,"Week 2");
 const root2=createNotebookNote(sub2.state,"general-notes","Homework");
 const child=createNotebookSubpage(root2.state,sub1.id,"Monday");
 return {state:child.state,second:second.id,third:third.id,biology:biology.id,formulas:general.id,parent:parent.id,sub1:sub1.id,sub2:sub2.id,unrelated:unrelated.id,root2:root2.id,child:child.id};
}

test("book and section order are persisted without touching notes or crossing unrelated sibling slots",()=>{
 const x=model();
 assert.equal(reorderNotebook(x.state,"study-notebook",-1),x.state);
 const notebook=reorderNotebook(x.state,x.third,-1);
 assert.deepEqual(notebook.notebooks.map(n=>n.id),["study-notebook",x.third,x.second]);
 const section=reorderNotebookSection(notebook,x.formulas,-1);
 assert.deepEqual(section.sections.map(s=>s.id),[x.formulas,x.biology,"general-notes"]);
 assert.equal(section.notes,x.state.notes);
 const imported=parseNotebookBackup(exportNotebookBackup(section));
 assert.ok(imported.ok);
 assert.deepEqual(imported.state.notebooks.map(n=>n.id),notebook.notebooks.map(n=>n.id));
 assert.deepEqual(imported.state.sections.map(s=>s.id),section.sections.map(s=>s.id));
});

test("reorderings stay inside sibling level and keep timestamps, subtrees, trash slots and other shelves",()=>{
 const x=model();
 assert.equal(reorderNotebookPage(x.state,x.child,-1),x.state);
 assert.equal(reorderNotebookPage(x.state,x.unrelated,-1),x.state);
 const sibling=reorderNotebookPage(x.state,x.sub2,-1);
 assert.deepEqual(orderedNotebookSiblings(sibling,"general-notes",x.parent).map(n=>n.id),[x.sub2,x.sub1]);
 assert.equal(sibling.notes.find(n=>n.id===x.sub2),x.state.notes.find(n=>n.id===x.sub2));
 assert.equal(sibling.notes[2].id,x.unrelated);
 assert.deepEqual(notebookParentChain(sibling,x.child).map(n=>n.id),[x.parent,x.sub1]);
 const root=reorderNotebookPage(sibling,x.root2,-1);
 assert.equal(orderedNotebookPages(root,"general-notes")[0].id,x.root2);
 assert.deepEqual(orderedNotebookSiblings(root,"general-notes",x.parent).map(n=>n.id),[x.sub2,x.sub1]);
 const trashed=trashNotebookNote(root,x.sub2);
 assert.equal(reorderNotebookPage(trashed,x.sub2,1),trashed);
 assert.equal(reorderNotebookPage(trashed,x.sub1,-1),trashed);
 assert.deepEqual(orderedNotebookSiblings(restoreNotebookNote(trashed,x.sub2),"general-notes",x.parent).map(n=>n.id),[x.sub2,x.sub1]);
});

test("moving a whole section appends it under destination and retains saved page, parent and trash identities",()=>{
 const x=model();
 const more=createNotebookSection(x.state,x.second,"Genetics");
 const archived=trashNotebookNote(more.state,x.sub2);
 const moved=moveNotebookSection(archived,"general-notes",x.second);
 assert.equal(moved.notes,archived.notes);
 assert.deepEqual(moved.sections.filter(s=>s.notebookId===x.second).map(s=>s.id),[x.biology,more.id,"general-notes"]);
 assert.deepEqual(notebookParentChain(moved,x.child).map(n=>n.id),[x.parent,x.sub1]);
 assert.ok(moved.notes.find(n=>n.id===x.sub2)?.archivedAt);
 assert.ok(validateNotebookState(moved));
 assert.equal(moveNotebookSection(moved,"general-notes",x.second),moved);
 assert.equal(moveNotebookSection(moved,"general-notes","unknown"),moved);
});

test("empty guards retain active or trashed notes and never delete sections implicitly",()=>{
 const x=model();
 assert.equal(canDeleteEmptyNotebookSection(x.state,"general-notes"),false);
 assert.equal(deleteEmptyNotebookSection(x.state,"general-notes"),x.state);
 const trash=trashNotebookNote(x.state,x.unrelated);
 assert.equal(canDeleteEmptyNotebookSection(trash,x.biology),false);
 assert.equal(deleteEmptyNotebookSection(trash,x.biology),trash);
 assert.equal(canDeleteEmptyNotebook(trash,"study-notebook"),false);
 assert.equal(deleteEmptyNotebook(trash,"study-notebook"),trash);
 assert.equal(canDeleteEmptyNotebookSection(trash,x.formulas),true);
 const section=deleteEmptyNotebookSection(trash,x.formulas);
 assert.equal(section.notes,trash.notes);
 assert.equal(section.sections.some(s=>s.id===x.formulas),false);
 const notebook=deleteEmptyNotebook(section,x.third);
 assert.equal(notebook.notebooks.some(n=>n.id===x.third),false);
 assert.ok(validateNotebookState(notebook));
});

test("manual order persists when a portable backup is imported as a separate copy",()=>{
 const x=model();
 const ordered=reorderNotebookPage(x.state,x.sub2,-1);
 const imported=mergeNotebookBackup(initialNotebookState(),ordered);
 assert.ok(!imported.error);
 const sectionId=imported.state.sections.find(s=>s.id!=="general-notes"&&s.title==="General")?.id;
 const parent=imported.state.notes.find(n=>n.title==="Study plan");
 assert.ok(parent&&sectionId);
 assert.deepEqual(orderedNotebookSiblings(imported.state,sectionId,parent.id).map(n=>n.title),["Week 2","Week 1"]);
});
