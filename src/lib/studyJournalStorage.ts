"use client";
import { useSyncExternalStore } from "react";
import { EMPTY_JOURNAL,journalStorageKey,parseStudyJournal,type StudyJournalEntry } from "./studyJournal";
const event="elevateu:study-journal";
const cache=new Map<string,{raw:string|null;entries:StudyJournalEntry[]}>();
export function readStudyJournal(owner:string):StudyJournalEntry[]{
  if(!owner)return EMPTY_JOURNAL;
  try {
    const raw=localStorage.getItem(journalStorageKey(owner)),old=cache.get(owner);
    if(old?.raw===raw)return old.entries;
    const entries=parseStudyJournal(raw);cache.set(owner,{raw,entries});return entries;
  }catch{return EMPTY_JOURNAL;}
}
function subscribe(listener:()=>void){
  const change=(e:StorageEvent)=>{if(!e.key||e.key.startsWith("elevateu:study-journal:v1:"))listener();};
  window.addEventListener(event,listener);window.addEventListener("storage",change);return ()=>{window.removeEventListener(event,listener);window.removeEventListener("storage",change);};
}
export function useStudyJournal(owner:string){return useSyncExternalStore(subscribe,()=>readStudyJournal(owner),()=>EMPTY_JOURNAL);}
export function updateStudyJournal(owner:string,update:(existing:StudyJournalEntry[])=>StudyJournalEntry[]|undefined){
  if(!owner)return false;
  try {
    const key=journalStorageKey(owner),before=localStorage.getItem(key);
    if(before!==null&&!Array.isArray(JSON.parse(before)))return false;
    const entries=update(readStudyJournal(owner));if(!entries)return false;
    const raw=JSON.stringify(entries);if(raw.length>3_000_000)return false;
    if(localStorage.getItem(key)!==before)return false;
    localStorage.setItem(key,raw);cache.set(owner,{raw,entries});window.dispatchEvent(new Event(event));return true;
  }catch{return false;}
}
