"use client";
import { useCallback,useSyncExternalStore } from "react";
import { emptyProtectedPapers,parseProtectedPapers,protectedPaperKey,paperIsReserved,type ProtectedPaper } from "@/lib/protectedPapers";
const event="elevateu:protected-papers";
const cache=new Map<string,{raw:string|null;value:readonly ProtectedPaper[]}>();
function read(owner:string|null){
  if(!owner)return emptyProtectedPapers;
  try{
    const raw=localStorage.getItem(protectedPaperKey(owner)),cached=cache.get(owner);
    if(cached?.raw===raw)return cached.value;
    const value=parseProtectedPapers(raw);cache.set(owner,{raw,value});return value;
  }catch{return emptyProtectedPapers;}
}
function subscribe(notify:()=>void){
  window.addEventListener(event,notify);window.addEventListener("storage",notify);
  return ()=>{window.removeEventListener(event,notify);window.removeEventListener("storage",notify);};
}
export function useProtectedPapers(owner:string|null){
  const snapshot=useCallback(()=>read(owner),[owner]);
  return useSyncExternalStore(subscribe,snapshot,()=>emptyProtectedPapers);
}
export function toggleProtectedPaper(owner:string,paper:ProtectedPaper){
  try{
    const before=read(owner);
    const after=paperIsReserved(before,paper)?before.filter(p=>p.course!==paper.course||p.key!==paper.key):[...before,paper];
    localStorage.setItem(protectedPaperKey(owner),JSON.stringify(after));
    window.dispatchEvent(new Event(event));return true;
  }catch{return false;}
}
