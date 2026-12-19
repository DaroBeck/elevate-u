import assert from "node:assert/strict";
import test from "node:test";
import {
 createNotebookNote, createNotebookSection, createNotebookSubpage, deleteNotebookNote, initialNotebookState,
 moveNotebookNote, notebookBacklinks, notebookParentChain, notebookSubpages, NOTEBOOK_LIMITS, notebookWikiHref,
 reparentNotebookNote, restoreNotebookNote, sanitizeNotebookContent, searchNotebookNotes,
 trashNotebookNote, updateNotebookNote, validateNotebookState,
} from "../src/lib/notebook";
import { exportNotebookBackup, exportNotebookMarkdown, importNotebookMarkdown, mergeNotebookBackup, parseNotebookBackup } from "../src/lib/notebookBackup";
import { loadNotebook, saveNotebook } from "../src/lib/notebookStorage";

function tree(){
 const root=createNotebookNote(initialNotebookState(),"general-notes","Main ideas");
 const parent=createNotebookSubpage(root.state,root.id,"Methods",{title:"Course guide",href:"/gcse/maths/aqa/course-overview"});
 const child=createNotebookSubpage(parent.state,parent.id,"Worked quadratics");
 const descendant=createNotebookSubpage(child.state,child.id,"Coordinates");
 const sibling=createNotebookSubpage(descendant.state,parent.id,"Definitions");
 const section=createNotebookSection(sibling.state,"study-notebook","Revision");
 return {state:section.state,root:root.id,parent:parent.id,child:child.id,descendant:descendant.id,sibling:sibling.id,section:section.id};
}

test("subpage moves keep the full subtree in one section and reject cyclic/missing parents",()=>{
 const {state,root,parent,child,descendant,sibling,section}=tree();
 assert.deepEqual(notebookParentChain(state,child).map(x=>x.id),[root,parent]);
 assert.deepEqual(notebookSubpages(state,parent).map(x=>x.id),[child,sibling]);
 assert.equal(reparentNotebookNote(state,root,descendant),state);
 assert.equal(reparentNotebookNote(state,root,"unknown"),state);
 assert.equal(reparentNotebookNote(state,root,root),state);
 const relocated=moveNotebookNote(state,parent,section);
 assert.equal(relocated.notes.find(x=>x.id===parent)?.parentId,undefined);
 assert.equal(relocated.notes.find(x=>x.id===descendant)?.sectionId,section);
 assert.equal(relocated.notes.find(x=>x.id===child)?.parentId,parent);
 assert.equal(relocated.notes.find(x=>x.id===root)?.sectionId,"general-notes");
 assert.ok(validateNotebookState(relocated));
 const back=reparentNotebookNote(relocated,parent,root);
 assert.ok(validateNotebookState(back));
 assert.equal(back.notes.find(x=>x.id===sibling)?.sectionId,"general-notes");
 const viaPatch=updateNotebookNote(back,parent,{sectionId:section,title:"Moved methods"});
 assert.equal(viaPatch.notes.find(x=>x.id===child)?.sectionId,section);
 assert.equal(viaPatch.notes.find(x=>x.id===parent)?.title,"Moved methods");
});

test("nesting cap also applies to moving a subtree with descendants",()=>{
 const {state,parent,root,child}=tree();
 let current=state;
 let head=root;
 for(let depth=0;depth<NOTEBOOK_LIMITS.pageDepth;depth++){
  const created=createNotebookSubpage(current,head,"nested "+depth);
  assert.ok(created.id);
  current=created.state; head=created.id;
 }
 assert.equal(createNotebookSubpage(current,head,"too deep").id,"");
 assert.equal(reparentNotebookNote(current,parent,head),current);
 assert.ok(validateNotebookState(current));
 assert.notEqual(reparentNotebookNote(current,child,undefined),current);
});

test("trash groups descendants without swallowing separate deletions; harder deletes keep descendants",()=>{
 const {state,parent,child,descendant,sibling,root}=tree();
 const independent=trashNotebookNote(state,sibling,100);
 const archived=trashNotebookNote(independent,parent,101);
 assert.equal(searchNotebookNotes(archived,"",{}).length,1);
 assert.equal(archived.notes.find(x=>x.id===child)?.archivedWith,parent);
 const restored=restoreNotebookNote(archived,parent,102);
 assert.equal(restored.notes.find(x=>x.id===descendant)?.archivedAt,null);
 assert.equal(restored.notes.find(x=>x.id===sibling)?.archivedAt,100);
 assert.ok(validateNotebookState(restored));
 const onlyChild=restoreNotebookNote(archived,child,102);
 assert.equal(onlyChild.notes.find(x=>x.id===child)?.parentId,root);
 assert.equal(onlyChild.notes.find(x=>x.id===descendant)?.archivedAt,null);
 assert.ok(validateNotebookState(onlyChild));
 const deletedParent=deleteNotebookNote(archived,parent);
 assert.equal(deletedParent.notes.find(x=>x.id===child)?.parentId,root);
 assert.equal(deletedParent.notes.find(x=>x.id===child)?.archivedAt,101);
 assert.ok(validateNotebookState(deletedParent));
});

test("backup and same-tab reload preserve hierarchy, and reject invalid/cross-section/cyclic archives",()=>{
 const {state,parent,child,descendant,section}=tree();
 const withLink=updateNotebookNote(state,parent,{content:{type:"doc",content:[{type:"paragraph",content:[
  {type:"text",text:"Worked",marks:[{type:"link",attrs:{href:notebookWikiHref(child)}}]},
 ]}]}});
 const backup=parseNotebookBackup(exportNotebookBackup(withLink));
 assert.ok(backup.ok);
 const merged=mergeNotebookBackup(state,backup.state).state;
 const copiedChild=merged.notes.find(note=>note.id!==child&&note.title==="Worked quadratics");
 assert.ok(copiedChild?.parentId);
 assert.equal(merged.notes.find(x=>x.id===copiedChild.parentId)?.title,"Methods");
 assert.equal(notebookBacklinks(merged,copiedChild.id)[0].id,copiedChild.parentId);
 const cross={...state,notes:state.notes.map(note=>note.id===child?{...note,sectionId:section}:note)};
 assert.equal(validateNotebookState(cross),null);
 const cyclic={...state,notes:state.notes.map(note=>note.id===parent?{...note,parentId:descendant}:note)};
 assert.equal(validateNotebookState(cyclic),null);
 assert.equal(parseNotebookBackup(exportNotebookBackup(cyclic)).ok,false);
 const records=new Map<string,string>();
 const storage={getItem:(key:string)=>records.get(key)??null,setItem:(key:string,val:string)=>{records.set(key,val)},removeItem:(key:string)=>{records.delete(key)}};
 assert.ok(saveNotebook(withLink,"my-account",0,storage).ok);
 const loaded=loadNotebook("my-account",storage);
 assert.ok(loaded.ok);
 assert.ok(loaded.state.notes.find(x=>x.id===child)?.parentId===parent);
});

test("advanced search combines exact phrases, folder, favorites, resource, trash, and children",()=>{
 const {state,parent,child,root}=tree();
 const starred=updateNotebookNote(state,parent,{favorite:true});
 assert.deepEqual(searchNotebookNotes(starred,"is:favourite has:resource has:subpages").map(n=>n.id),[parent]);
 assert.deepEqual(searchNotebookNotes(starred,'"worked quadratics"',{parentId:parent}).map(n=>n.id),[child]);
 assert.deepEqual(searchNotebookNotes(starred,"",{parentId:null}).map(n=>n.id),[root]);
 assert.deepEqual(searchNotebookNotes(trashNotebookNote(starred,child),"in:trash worked").map(n=>n.id),[child]);
});

test("editor toggle, font selections, same-tab links, and old math normalize safely and Markdown round-trips toggles",()=>{
 const {state,parent}=tree();
 const content=sanitizeNotebookContent({type:"doc",content:[
  {type:"notebookToggle",attrs:{title:"Next steps",onClick:"bad"},content:[
   {type:"paragraph",content:[
    {type:"text",text:"Guide",marks:[{type:"link",attrs:{href:"https://example.com/article?q=.pdf",target:"_blank"}},{type:"textStyle",attrs:{fontSize:"24px",fontFamily:"Serif",color:"#3177de",bad:"style"}}]},
    {type:"text",text:" PDF",marks:[{type:"link",attrs:{href:"https://example.com/notes.pdf?download=true"}}]},
    {type:"text",text:" mail",marks:[{type:"link",attrs:{href:"mailto:teacher@example.com"}}]},
    {type:"text",text:" unsafe",marks:[{type:"link",attrs:{href:"https://example.com/%0abad"}}]},
    {type:"inlineMath",attrs:{latex:"2/3"}}
   ]}
  ]},
  {type:"blockMath",attrs:{latex:"4/5"}},
 ]});
 assert.ok(content);
 const nodes=content.content ?? [];
 assert.equal(nodes[0].attrs?.title,"Next steps");
 assert.equal(nodes[0].attrs?.onClick,undefined);
 const parts=nodes[0].content?.[0].content ?? [];
 assert.equal(parts[0].marks?.[0].attrs?.target,null);
 assert.deepEqual(parts[0].marks?.[1].attrs,{color:"#3177de",fontFamily:"Serif",fontSize:"24px"});
 assert.equal(parts[1].marks?.[0].attrs?.target,"_blank");
 assert.equal(parts[2].marks?.[0].attrs?.href,"mailto:teacher@example.com");
 assert.equal(parts[3].marks,undefined);
 assert.equal(parts[4].type,"notebookMath");
 assert.equal(nodes[1].content?.[0].type,"notebookMath");
 const note=updateNotebookNote(state,parent,{content}).notes.find(n=>n.id===parent)!;
 const md=exportNotebookMarkdown(note);
 assert.match(md,/\[!TOGGLE\] Next steps/);
 const imported=importNotebookMarkdown(md);
 assert.ok(imported.ok);
 assert.equal(imported.content.content?.[0].type,"notebookToggle");
 assert.equal(imported.content.content?.[0].attrs?.title,"Next steps");
});
