import {
  createNotebookNote, isNotebookId, NOTEBOOK_LIMITS, notebookCoursePath, sanitizeNotebookContent,
  updateNotebookNote, type NotebookState,
} from "./notebook";
import {ensureNotebookSubjectShelf, notebookSubjectShelfTitle, type NotebookShelfSubject} from "./notebookSubjectShelves";
import {loadNotebook,saveNotebook} from "./notebookStorage";

export const quickNoteLength=4500;
const draftPrefix="elevateu:notebook-quick-draft:v1:";
export type QuickNoteDraft={id:string; title:string; body:string; coursePath:string};
type StorageHandle=Pick<Storage,"getItem"|"setItem"|"removeItem">;
type QuickNoteResult={ok:true;state:NotebookState;noteId:string}|{ok:false;error:string};
type Commit=(next:(state:NotebookState)=>NotebookState)=>boolean;
const writers=new Map<string,Set<Commit>>();

export function registerNotebookQuickWriter(scope:string, writer:Commit){
  const set=writers.get(scope)??new Set<Commit>();
  set.add(writer);writers.set(scope,set);
  return ()=>{set.delete(writer);if(!set.size)writers.delete(scope);};
}

export function quickNoteSubjectDefault(context:unknown,subjects:readonly NotebookShelfSubject[]){
  const exact=notebookCoursePath(context);
  return exact&&subjects.some(s=>s.path===exact)?exact:"";
}
const draftKey=(scope:string)=>draftPrefix+encodeURIComponent(scope);
export const newQuickNoteDraft=(coursePath=""):QuickNoteDraft=>({id:crypto.randomUUID(),title:"",body:"",coursePath});
export function loadQuickNoteDraft(scope:string,storage?:StorageHandle):QuickNoteDraft|undefined {
  try{
    const raw=(storage??sessionStorage).getItem(draftKey(scope));
    if(!raw||raw.length>40_000)return;
    const d=JSON.parse(raw) as Partial<QuickNoteDraft>;
    if(!d||!isNotebookId(d.id)||typeof d.title!=="string"||d.title.length>NOTEBOOK_LIMITS.title||
      typeof d.body!=="string"||d.body.length>quickNoteLength||typeof d.coursePath!=="string"||d.coursePath&&notebookCoursePath(d.coursePath)!==d.coursePath)return;
    return {id:d.id,title:d.title,body:d.body,coursePath:d.coursePath};
  }catch{return;}
}
export function keepQuickNoteDraft(scope:string,draft:QuickNoteDraft,storage?:StorageHandle){
  try{(storage??sessionStorage).setItem(draftKey(scope),JSON.stringify(draft));return true;}catch{return false;}
}
export function clearQuickNoteDraft(scope:string,id:string,storage?:StorageHandle){
  try{
    const store=storage??sessionStorage;
    if(loadQuickNoteDraft(scope,store)?.id===id)store.removeItem(draftKey(scope));
  }catch{/* A saved note is not contingent on deleting its temporary draft. */}
}

function appendQuickNote(state:NotebookState,draft:QuickNoteDraft,subjects:readonly NotebookShelfSubject[],now:number):QuickNoteResult {
  if(!isNotebookId(draft.id)||typeof draft.body!=="string"||draft.body.length>quickNoteLength||!draft.body.trim())
    return {ok:false,error:"Write a quick note before saving."};
  const lines=draft.body.replace(/\r\n?/g,"\n").split("\n");
  const title=(draft.title.trim()||lines.find(line=>line.trim())?.trim()||"Quick note").replace(/\s+/gu," ").slice(0,NOTEBOOK_LIMITS.title);
  const content=sanitizeNotebookContent({type:"doc",content:lines.map(text=>({
    type:"paragraph",...(text&&{content:[{type:"text",text}]}),
  }))});
  if(!content)return {ok:false,error:"This quick note could not be saved. Shorten the text and try again."};
  const subject=draft.coursePath?subjects.find(s=>s.path===draft.coursePath&&notebookCoursePath(s.path)):undefined;
  if(draft.coursePath&&!subject)return {ok:false,error:"That subject is no longer on your desk. Choose General or another subject."};
  const resource=subject?{href:subject.path,title:notebookSubjectShelfTitle(subject)}:undefined;
  const previous=state.notes.find(n=>n.captureId===draft.id&&n.title===title&&n.resource?.href===resource?.href&&
    JSON.stringify(n.content)===JSON.stringify(content));
  if(previous)return {ok:true,state,noteId:previous.id};
  const shelf=ensureNotebookSubjectShelf(state,subject,now);
  if(!shelf.sectionId)return {ok:false,error:"My Notebook has no room for another shelf. Your draft is still here."};
  const created=createNotebookNote(shelf.state,shelf.sectionId,title,resource,now);
  if(!created.id)return {ok:false,error:"My Notebook’s page limit has been reached. Your draft is still here."};
  // A duplicated browser tab may contain an edited draft with the same ID.
  // Preserve both versions rather than replacing either note.
  const captureId=state.notes.some(n=>n.captureId===draft.id)?crypto.randomUUID():draft.id;
  const saved=updateNotebookNote(created.state,created.id,{content,captureId},now);
  return {ok:true,state:saved,noteId:created.id};
}

export function saveNotebookQuickNote(scope:string,draft:QuickNoteDraft,subjects:readonly NotebookShelfSubject[],storage?:StorageHandle,now=Date.now()):
  {ok:true;noteId:string}|{ok:false;error:string}{
  const localWriters=storage?undefined:writers.get(scope);
  if(localWriters&&localWriters.size>1)return {ok:false,error:"Close any extra Notebook editors in this tab before saving. Your quick note is still here."};
  const writer=localWriters?.values().next().value;
  if(writer){
    let outcome:QuickNoteResult|undefined;
    const saved=writer(state=>{
      outcome=appendQuickNote(state,draft,subjects,now);
      return outcome.ok?outcome.state:state;
    });
    if(!saved||!outcome)return {ok:false,error:"My Notebook couldn’t save safely. Resolve any open draft or storage warnings and try again. Your quick note is still here."};
    return outcome.ok?{ok:true,noteId:outcome.noteId}:outcome;
  }
  const latest=loadNotebook(scope,storage);
  if(!latest.ok)return latest;
  const outcome=appendQuickNote(latest.state,draft,subjects,now);
  if(!outcome.ok)return outcome;
  if(outcome.state===latest.state)return {ok:true,noteId:outcome.noteId};
  const result=saveNotebook(outcome.state,scope,latest.revision,storage);
  return result.ok?{ok:true,noteId:outcome.noteId}:{ok:false,error:result.error};
}
