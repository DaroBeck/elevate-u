"use client";
import { useCallback, useSyncExternalStore } from "react";
import { emptyExamRoutes, examRouteEvent, examRouteKey, parseExamRoutes, type ExamRoutes, type SavedExamRoute } from "./myExamRoute";
const cache=new Map<string,{raw:string|null;value:ExamRoutes}>();
function subscribe(onStoreChange:()=>void) {
  window.addEventListener("storage",onStoreChange);
  window.addEventListener(examRouteEvent,onStoreChange);
  return ()=>{window.removeEventListener("storage",onStoreChange);window.removeEventListener(examRouteEvent,onStoreChange);};
}
function read(userId:string) {
  if(typeof window==="undefined")return emptyExamRoutes;
  try {
    const raw=localStorage.getItem(examRouteKey(userId));
    const previous=cache.get(userId);if(previous?.raw===raw)return previous.value;
    const value=parseExamRoutes(raw);cache.set(userId,{raw,value});return value;
  }catch{return emptyExamRoutes;}
}
export function useExamRoutes(userId:string) {
  return useSyncExternalStore(subscribe,useCallback(()=>read(userId),[userId]),()=>emptyExamRoutes);
}
export function saveExamRoute(userId:string,path:string,value:SavedExamRoute|undefined) {
  try {
    const next={...read(userId)};
    if(value)next[path]=value;else delete next[path];
    localStorage.setItem(examRouteKey(userId),JSON.stringify(next));
    window.dispatchEvent(new Event(examRouteEvent)); return true;
  }catch{return false;}
}
