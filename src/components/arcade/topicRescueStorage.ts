"use client";

import {useSyncExternalStore} from "react";
import {emptyRescue,parseRescueProfile,rescueStorageKey,type RescueProfile} from "@/lib/topicRescue";
const event="elevateu:topic-rescue-change";
const cache=new Map<string,{raw:string|null;value:RescueProfile}>();
function snapshot(owner:string|null){
  if(!owner)return emptyRescue;
  try{const key=rescueStorageKey(owner),raw=localStorage.getItem(key),prior=cache.get(owner);if(prior?.raw===raw)return prior.value;
    const value=parseRescueProfile(raw);cache.set(owner,{raw,value});return value;}catch{return emptyRescue;}
}
function subscribe(callback:()=>void){const other=(e:StorageEvent)=>{if(!e.key||e.key.startsWith("elevateu:topic-rescue:v1:"))callback();};window.addEventListener("storage",other);window.addEventListener(event,callback);return()=>{window.removeEventListener("storage",other);window.removeEventListener(event,callback);};}
export function useRescueProfile(owner:string|null){return useSyncExternalStore(subscribe,()=>snapshot(owner),()=>emptyRescue);}
export function saveRescueProfile(owner:string|null,change:(old:RescueProfile)=>RescueProfile){
  if(!owner)return false;
  try{const old=snapshot(owner),value=change(old);if(value===old)return false;const raw=JSON.stringify(value);localStorage.setItem(rescueStorageKey(owner),raw);cache.set(owner,{raw,value});window.dispatchEvent(new Event(event));return true;}catch{return false;}
}
/** Timestamp for explicit player actions; never call during a render. */
export function rescueActionTime(){return Date.now();}
