"use client";
import {useCallback,useEffect,useRef,useSyncExternalStore} from "react";
import {dayKey,type HubActivity} from "@/lib/hubActivity";
import {accrueRhythm,EMPTY_RHYTHM,parseRhythm,rhythmStorageKey,type RhythmState} from "@/lib/studyRhythm";
const changeEvent="elevateu:study-rhythm";
const prefix="elevateu:study-rhythm:v1:";
const cache=new Map<string,{raw:string|null,state:RhythmState|undefined}>();
function read(owner:string|null){
  if(!owner)return EMPTY_RHYTHM;
  try{
    const key=rhythmStorageKey(owner),raw=localStorage.getItem(key),old=cache.get(key);
    if(old?.raw===raw)return old.state;
    const state=parseRhythm(raw);
    cache.set(key,{raw,state});return state;
  }catch{return;}
}
function subscribe(onChange:()=>void){
  const changed=(event:StorageEvent)=>{if(!event.key||event.key.startsWith(prefix))onChange();};
  window.addEventListener(changeEvent,onChange);
  window.addEventListener("storage",changed);
  return ()=>{window.removeEventListener(changeEvent,onChange);window.removeEventListener("storage",changed);};
}
function commit(owner:string,operation:(current:RhythmState)=>RhythmState|undefined){
  try{
    const key=rhythmStorageKey(owner),previousRaw=localStorage.getItem(key),current=parseRhythm(previousRaw);
    if(!current)return false;
    const state=operation(current);
    if(!state)return false;
    if(state===current)return true;
    const raw=JSON.stringify(state);
    if(!parseRhythm(raw)||localStorage.getItem(key)!==previousRaw)return false;
    localStorage.setItem(key,raw);cache.set(key,{raw,state});window.dispatchEvent(new Event(changeEvent));
    return true;
  }catch{return false;}
}
export async function mutateRhythm(owner:string|null,operation:(current:RhythmState)=>RhythmState|undefined){
  if(!owner)return false;
  // The wallet is always derived from idempotent receipts; serialize a shop
  // purchase or adventuring claim across tabs when the browser supports it.
  if(typeof navigator!=="undefined"&&navigator.locks){
    try{return await navigator.locks.request(rhythmStorageKey(owner),()=>commit(owner,operation));}catch{return false;}
  }
  return commit(owner,operation);
}
export function useStudyRhythm(owner:string|null){
  const state=useSyncExternalStore(subscribe,useCallback(()=>read(owner),[owner]),()=>EMPTY_RHYTHM);
  const update=useCallback((operation:(current:RhythmState)=>RhythmState|undefined)=>mutateRhythm(owner,operation),[owner]);
  return {state:state??EMPTY_RHYTHM,invalid:state===undefined,update};
}
export function useCaptureRhythmEvidence(owner:string|null,rows:readonly HubActivity[],now:number){
  const last=useRef<{owner:string;day:string;rows:readonly HubActivity[];at:number}|null>(null);
  useEffect(()=>{
    if(!owner){last.current=null;return;}
    const day=dayKey(now),previous=last.current;
    if(previous?.owner===owner&&previous.rows===rows&&previous.day===day&&now>=previous.at&&now-previous.at<60_000)return;
    last.current={owner,day,rows,at:now};
    void mutateRhythm(owner,current=>accrueRhythm(current,rows,now));
  },[owner,rows,now]);
}
