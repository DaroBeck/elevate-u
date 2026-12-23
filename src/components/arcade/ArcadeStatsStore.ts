"use client";
import {useCallback,useSyncExternalStore} from "react";
import {arcadeRecordRound,arcadeStatsKey,emptyArcadeStats,parseArcadeStats,type ArcadeRoundResult,type ArcadeStats} from "@/lib/recallArcadeStats";
const changed="elevateu:recall-arcade-change";
const cache=new Map<string,{raw:string|null;state:ArcadeStats}>();
function read(key:string){try{const raw=localStorage.getItem(key),old=cache.get(key);if(old?.raw===raw)return old.state;const state=parseArcadeStats(raw);cache.set(key,{raw,state});return state;}catch{return emptyArcadeStats;}}
function subscribe(callback:()=>void){window.addEventListener("storage",callback);window.addEventListener(changed,callback);return ()=>{window.removeEventListener("storage",callback);window.removeEventListener(changed,callback);};}
export function useArcadeStats(owner:string){
  const key=arcadeStatsKey(owner);
  const stats=useSyncExternalStore(subscribe,useCallback(()=>read(key),[key]),()=>emptyArcadeStats);
  const save=useCallback((result:ArcadeRoundResult)=>{try{const before=read(key),state=arcadeRecordRound(before,result);if(state===before)return true;const raw=JSON.stringify(state);localStorage.setItem(key,raw);cache.set(key,{raw,state});window.dispatchEvent(new Event(changed));return true;}catch{return false;}},[key]);
  return {stats,save};
}
