"use client";
import { useSyncExternalStore } from "react";
const changed="elevateu:week-preferences";
const empty={busy:false,paused:[] as string[]};
const cache=new Map<string,{raw:string|null,value:typeof empty}>();
function subscribe(cb:()=>void) {
  window.addEventListener(changed,cb);window.addEventListener("storage",cb);
  return ()=>{window.removeEventListener(changed,cb);window.removeEventListener("storage",cb);};
}
const key=(user:string,week:string)=>"elevateu:week-preferences:"+user+":"+week;
function read(k:string):typeof empty {
  try {
    const raw=localStorage.getItem(k), old=cache.get(k);
    if(old?.raw===raw)return old.value;
    const data=JSON.parse(raw??"null");
    const value:typeof empty={busy:data?.busy===true,paused:Array.isArray(data?.paused)?data.paused.filter((v:unknown):v is string=>typeof v==="string"&&/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(v)).slice(0,50):[]};
    cache.set(k,{raw,value});return value;
  }catch{return empty;}
}
export function readWeekPreferences(user:string,week:string) { return read(key(user,week)); }
export function useWeekPreferences(user:string,week:string) {
  const k=key(user,week);
  const state=useSyncExternalStore(subscribe,()=>read(k),()=>empty);
  function write(next:typeof empty) {
    try {localStorage.setItem(k,JSON.stringify(next));window.dispatchEvent(new Event(changed));return true;}catch{return false;}
  }
  return { ...state, setBusy:(busy:boolean)=>write({...read(k),busy}), setPaused:(path:string,paused:boolean)=>{
    const old=read(k);
    return write({...old,paused:paused?[...new Set([...old.paused,path])]:old.paused.filter(x=>x!==path)});
  } };
}
