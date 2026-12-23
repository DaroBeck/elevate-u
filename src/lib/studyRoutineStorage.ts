"use client";
import { useSyncExternalStore } from "react";
import { EMPTY_STUDY_ROUTINES,parseStudyRoutines,routineStorageKey,type StudyRoutinesState } from "./studyRoutines";
const event="elevateu:study-routines";
const cache=new Map<string,{raw:string|null;value:StudyRoutinesState}>();
export function readStudyRoutines(owner:string):StudyRoutinesState{
  if(!owner)return EMPTY_STUDY_ROUTINES;
  try{
    const raw=localStorage.getItem(routineStorageKey(owner)),old=cache.get(owner);
    if(old?.raw===raw)return old.value;
    const value=parseStudyRoutines(raw);cache.set(owner,{raw,value});return value;
  }catch{return EMPTY_STUDY_ROUTINES;}
}
function subscribe(listener:()=>void){
  const change=(e:StorageEvent)=>{if(!e.key||e.key.startsWith("elevateu:study-routines:v1:"))listener();};
  window.addEventListener("storage",change);window.addEventListener(event,listener);
  return ()=>{window.removeEventListener("storage",change);window.removeEventListener(event,listener);};
}
export function useStudyRoutines(owner:string){return useSyncExternalStore(subscribe,()=>readStudyRoutines(owner),()=>EMPTY_STUDY_ROUTINES);}
export function updateStudyRoutines(owner:string,update:(state:StudyRoutinesState)=>StudyRoutinesState|undefined){
  if(!owner)return false;
  try{
    const key=routineStorageKey(owner),before=localStorage.getItem(key);
    if(before!==null){const parsed:unknown=JSON.parse(before);if(!parsed||typeof parsed!=="object"||Array.isArray(parsed)||!("routines" in parsed)||!Array.isArray(parsed.routines))return false;}
    const current=readStudyRoutines(owner),value=update(current);if(!value)return false;
    const raw=JSON.stringify(value);
    if(raw.length>2_000_000)return false;
    if(localStorage.getItem(key)!==before)return false;
    localStorage.setItem(key,raw);cache.set(owner,{raw,value});window.dispatchEvent(new Event(event));return true;
  }catch{return false;}
}
