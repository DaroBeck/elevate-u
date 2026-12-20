import { initialNotebookState, validateNotebookState, type NotebookState } from "./notebook";
import { mergeNotebookBackup } from "./notebookBackup";

export type NotebookSyncVersion = { revision:number; notebook:NotebookState; savedAt:string };
export type NotebookRemote = { enabled:boolean; revision:number; notebook:NotebookState|null; versions:NotebookSyncVersion[]; savedAt?:string };
export type NotebookSyncStamp = { localRevision:number; remoteRevision:number };
const revision = (v:unknown):v is number => Number.isSafeInteger(v) && Number(v)>=0;

export function parseNotebookRemote(input:unknown):NotebookRemote|null {
  if(!input||typeof input!=="object")return null;
  const v=input as Record<string,unknown>;
  if(typeof v.enabled!=="boolean"||!revision(v.revision)||!Array.isArray(v.versions))return null;
  const notebook=v.notebook===null?null:validateNotebookState(v.notebook);
  if(v.enabled&&!notebook)return null;
  const versions:NotebookSyncVersion[]=[];
  for(const entry of v.versions.slice(0,6)){
    if(!entry||!revision(entry.revision)||typeof entry.savedAt!=="string")continue;
    const saved=validateNotebookState(entry.notebook);
    if(saved)versions.push({revision:entry.revision,notebook:saved,savedAt:entry.savedAt});
  }
  const savedAt=typeof v.savedAt==="string"&&!Number.isNaN(Date.parse(v.savedAt))?v.savedAt:undefined;
  return {enabled:v.enabled,revision:v.revision,notebook,versions,...(savedAt?{savedAt}:{})};
}
export const sameNotebook=(a:NotebookState,b:NotebookState)=>JSON.stringify(a)===JSON.stringify(b);
export function hasLocalNotebookWork(local:NotebookState,localRevision:number) {
  if(localRevision===0)return false;
  const initial=initialNotebookState();
  return local.notes.length>0 || local.notebooks.length!==1 || local.sections.length!==1 ||
    local.notebooks[0]?.id!==initial.notebooks[0].id || local.notebooks[0]?.title!==initial.notebooks[0].title ||
    local.sections[0]?.id!==initial.sections[0].id || local.sections[0]?.title!==initial.sections[0].title;
}
export function notebookSyncNext(local:NotebookState,localRevision:number,remote:NotebookRemote,stamp?:NotebookSyncStamp) {
  if(!remote.enabled||!remote.notebook)return "off";
  if(sameNotebook(local,remote.notebook))return "aligned";
  if(stamp && remote.revision===stamp.remoteRevision && localRevision>stamp.localRevision)return "push";
  if(stamp && remote.revision>stamp.remoteRevision && localRevision===stamp.localRevision)return "pull";
  if(!stamp&&!hasLocalNotebookWork(local,localRevision))return "pull";
  return "conflict";
}
/** Retain this device's IDs so local attachments stay in place. Recovered pages get fresh IDs. */
export function keepBothNotebooks(local:NotebookState,remote:NotebookState) {
  if(sameNotebook(local,remote))return {state:local};
  const result=mergeNotebookBackup(local,remote);
  if(result.error)return {error:result.error};
  const recoveredIds=new Set(result.bookIds.values());
  return {state:{...result.state,notebooks:result.state.notebooks.map(book=>recoveredIds.has(book.id)
    ? {...book,title:("Recovered: "+book.title).slice(0,160)}:book)}};
}
