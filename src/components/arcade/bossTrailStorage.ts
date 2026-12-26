"use client";
import { useSyncExternalStore } from "react";
import { completeTrailCheckpoint, emptyTrailRecords, parseTrailRecords, recordTrailSupport, recordTrailReview, type TrailSupportAction, type TrailEvidence, type SubjectTrail, type TrailRecord } from "@/lib/bossTrails";
export const trailStoragePrefix="elevateu:boss-trails:v1:";
const storageKey=(owner:string)=>trailStoragePrefix+encodeURIComponent(owner),event="elevateu:boss-trails-change";
const cache=new Map<string,{raw:string|null;rows:TrailRecord[]}>();
function subscribe(listener:()=>void){
  const storage=(e:StorageEvent)=>{if(!e.key||e.key.startsWith(trailStoragePrefix))listener();};
  window.addEventListener("storage",storage);window.addEventListener(event,listener);
  return ()=>{window.removeEventListener("storage",storage);window.removeEventListener(event,listener);};
}
function snapshot(owner:string){
  if(!owner)return emptyTrailRecords;
  try{
    const key=storageKey(owner),raw=localStorage.getItem(key),previous=cache.get(key);
    if(previous&&previous.raw===raw)return previous.rows;
    const rows=parseTrailRecords(raw);cache.set(key,{raw,rows});return rows;
  }catch{return emptyTrailRecords;}
}
export function useBossTrails(owner:string){
  return useSyncExternalStore(subscribe,()=>snapshot(owner),()=>emptyTrailRecords);
}
function update(owner:string,change:(current:TrailRecord[])=>TrailRecord[]|undefined){
  if(!owner)return false;
  try{
    // Read fresh storage before every change, including across tabs.
    const current=snapshot(owner),next=change(current);
    if(!next)return false;
    const raw=JSON.stringify(next),key=storageKey(owner);
    localStorage.setItem(key,raw);cache.set(key,{raw,rows:next});window.dispatchEvent(new Event(event));return true;
  }catch{return false;}
}
export function saveTrailCheckpoint(owner:string,trail:SubjectTrail,questionId:string,answerIndex:number,methodIndex:number|undefined,retried:boolean){
  return update(owner,current=>completeTrailCheckpoint(current,trail,{questionId,answerIndex,methodIndex,retried,now:Date.now()}));
}
export function saveTrailSupport(owner:string,trail:SubjectTrail,questionId:string,action:TrailSupportAction){
  return update(owner,current=>recordTrailSupport(current,trail,questionId,action,Date.now()));
}
export function saveTrailReview(owner:string,trail:SubjectTrail,questionId:string,answerIndex:number,methodIndex:number|undefined,evidence:TrailEvidence){
  return update(owner,current=>recordTrailReview(current,trail,{questionId,answerIndex,methodIndex,evidence,now:Date.now()}));
}
