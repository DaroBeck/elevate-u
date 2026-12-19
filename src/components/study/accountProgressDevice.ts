"use client";
import { parseStudy, type Mistake, type StudySubject } from "@/lib/studyWorkspace";
import {
  parseProgressChange, pendingProgress, recordKey, sameProgress, splitPaperItem,
  syncedArchive, paperItemKey, type CloudItem, type ProgressChange, type ProgressItem,
} from "@/lib/accountProgress";
import { paperRecordPrefix, scopedStudyPrefix, studyDataKey } from "@/lib/accountStudyScope";

const cloudKey=(user:string)=>scopedStudyPrefix(user)+"baseline";
const optionKey=(user:string)=>scopedStudyPrefix(user)+"enabled";
const conflictKey=(user:string)=>scopedStudyPrefix(user)+"conflicts";
const readJson=(key:string):unknown=>{try{return JSON.parse(localStorage.getItem(key)??"null");}catch{return null;}};
export function syncOptedIn(user:string){return localStorage.getItem(optionKey(user))==="yes";}
export function setSyncOptIn(user:string,value:boolean){if(value)localStorage.setItem(optionKey(user),"yes");else localStorage.removeItem(optionKey(user));}
export const syncPreferenceEvent="elevateu:study-sync-preference";
export const syncUiEvent="elevateu:study-sync-ui";
export const syncNowEvent="elevateu:study-sync-now";
export type SyncUi={state:"hidden"|"available"|"working"|"saved"|"waiting"|"conflict"; message?:string; subjectBlocked?:boolean};
export const initialSyncUi:SyncUi={state:"hidden"};
let ui:SyncUi=initialSyncUi;
export const getSyncUi=()=>ui;
export function setSyncUi(value:SyncUi) {
  if(sameProgress(ui,value))return;
  ui=value;window.dispatchEvent(new Event(syncUiEvent));
}
export function subscribeSyncUi(callback:()=>void) {
  window.addEventListener(syncUiEvent,callback);
  return()=>window.removeEventListener(syncUiEvent,callback);
}

export function progressData(prefix:string) {
  const result=new Map<string,ProgressItem>();
  const stored=parseStudy(localStorage.getItem(prefix+studyDataKey));
  for(const subject of stored.subjects){
    const row=parseProgressChange({kind:"subject",itemKey:subject.path,revision:0,value:subject});
    if(row)result.set(recordKey(row),row);
  }
  for(const mistake of stored.mistakes){
    const row=parseProgressChange({kind:"mistake",itemKey:mistake.id,revision:0,value:mistake});
    if(row)result.set(recordKey(row),row);
  }
  const storagePrefix=prefix+paperRecordPrefix;
  for(let i=0;i<localStorage.length;i++){
    const storageKey=localStorage.key(i)??"";
    if(!storageKey.startsWith(storagePrefix))continue;
    const archive=storageKey.slice(storagePrefix.length);
    if(!syncedArchive.test(archive))continue;
    const value=readJson(storageKey);
    if(!value||typeof value!=="object"||Array.isArray(value))continue;
    for(const [paper,v] of Object.entries(value)){
      const row=parseProgressChange({kind:"completion",itemKey:paperItemKey(archive,paper),revision:0,value:v});
      if(row)result.set(recordKey(row),row);
    }
  }
  return result;
}
export function parseCloud(rows:unknown):Map<string,CloudItem>{
  if(!Array.isArray(rows)||rows.length>4500)throw new Error("Couldn’t read account progress. Your device copy was kept.");
  const parsed=rows.map(parseProgressChange);
  if(parsed.some(x=>!x||x.revision===0))throw new Error("Couldn’t read account progress. Your device copy was kept.");
  return new Map((parsed as CloudItem[]).map(row=>[recordKey(row),row]));
}
export function accountBaseline(user:string){
  return parseCloud(readJson(cloudKey(user))??[]);
}
export function writeAccountBaseline(user:string,baseline:Map<string,CloudItem>){
  localStorage.setItem(cloudKey(user),JSON.stringify([...baseline.values()]));
}
export function rememberConflicts(user:string,conflicts:ProgressChange[]){
  if(!conflicts.length)return;
  const raw=readJson(conflictKey(user));const old=Array.isArray(raw)?raw:[];
  localStorage.setItem(conflictKey(user),JSON.stringify([...old,...conflicts].slice(-200)));
}
export function studyConflicts(user:string) {
  const raw=readJson(conflictKey(user));
  return Array.isArray(raw)?raw.map(parseProgressChange).filter((row):row is ProgressChange=>!!row):[];
}
export function clearStudyConflicts(user:string){localStorage.removeItem(conflictKey(user));}
export function applyAccountData(user:string,rows:Map<string,ProgressItem>){
  const prefix=scopedStudyPrefix(user);
  const key=prefix+studyDataKey;
  const prior=parseStudy(localStorage.getItem(key));
  const subjects:StudySubject[]=[],mistakes:Mistake[]=[];
  const papers=new Map<string,Record<string,unknown>>();
  for(const row of rows.values()){
    if(!row.value)continue;
    if(row.kind==="subject")subjects.push(row.value as StudySubject);
    else if(row.kind==="mistake")mistakes.push(row.value as Mistake);
    else {
      const part=splitPaperItem(row.itemKey);if(!part)continue;
      const entries=papers.get(part.archive)??Object.create(null) as Record<string,unknown>;
      entries[part.paper]=row.value;papers.set(part.archive,entries);
    }
  }
  // Keep the local ordering for pinned subjects, and group account mistakes newest first.
  const order=new Map(prior.subjects.map((s,i)=>[s.path,i]));
  subjects.sort((a,b)=>(order.get(a.path)??50)-(order.get(b.path)??50));
  mistakes.sort((a,b)=>b.createdAt-a.createdAt);
  if(subjects.length>48||mistakes.length>250)throw new Error("This sync would exceed the study workspace limit. Your device copy was kept.");
  const existing:string[]=[];
  for(let i=0;i<localStorage.length;i++){
    const slot=localStorage.key(i)??"";
    if(slot.startsWith(prefix+paperRecordPrefix)) existing.push(slot);
  }
  const next=JSON.stringify({...prior,subjects,mistakes});
  if(localStorage.getItem(key)!==next)localStorage.setItem(key,next);
  for(const [archive,records] of papers){
    const slot=prefix+paperRecordPrefix+archive, val=JSON.stringify(records);
    if(localStorage.getItem(slot)!==val)localStorage.setItem(slot,val);
  }
  for(const slot of existing){if(!papers.has(slot.slice((prefix+paperRecordPrefix).length)))localStorage.removeItem(slot);}
}
export function importLocalProgress(user:string) {
  const prefix=scopedStudyPrefix(user);
  const incoming=progressData("");
  const account=progressData(prefix);
  const cloud=accountBaseline(user);
  for(const [key,value] of incoming){if(!account.has(key)&&!cloud.has(key))account.set(key,value);}
  applyAccountData(user,account);
}
export function buildSyncBatch(local:Map<string,ProgressItem>,baseline:Map<string,CloudItem>,server:Map<string,CloudItem>) {
  const edits:ProgressChange[]=[],conflicts:ProgressChange[]=[];
  for(const change of pendingProgress(local,baseline)){
    const key=recordKey(change), latest=server.get(key);
    if(sameProgress(change.value,latest?.value))continue;
    if(change.revision===(latest?.revision??0))edits.push(change);
    else conflicts.push(change);
  }
  return {edits,conflicts};
}
export function carryLocalEdits(atStart:Map<string,ProgressItem>,latest:Map<string,ProgressItem>,server:Map<string,CloudItem>) {
  const next=new Map<string,ProgressItem>(server);
  const ids=new Set([...atStart.keys(),...latest.keys()]);
  for(const id of ids){
    const before=atStart.get(id), after=latest.get(id);
    if(sameProgress(before?.value,after?.value))continue;
    if(after)next.set(id,after);else next.delete(id);
  }
  return next;
}
