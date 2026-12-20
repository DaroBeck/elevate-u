"use client";
import {useCallback,useSyncExternalStore} from "react";
import {calendarDefaults,parseCalendarPreferences,type StudyCalendarPreferences} from "@/lib/calendarEnhancements";
const changed="elevateu:calendar-view-changed";
const cache=new Map<string,{raw:string|null;value:StudyCalendarPreferences}>();
function read(key:string){
  try{
    const raw=localStorage.getItem(key),prev=cache.get(key);
    if(prev&&prev.raw===raw)return prev.value;
    const value=parseCalendarPreferences(raw);
    cache.set(key,{raw,value});
    return value;
  }catch{return calendarDefaults;}
}
function subscribe(fn:()=>void){
  window.addEventListener(changed,fn);window.addEventListener("storage",fn);
  return ()=>{window.removeEventListener(changed,fn);window.removeEventListener("storage",fn);};
}
export function useCalendarPreferences(user:string){
  const key="elevateu:calendar-view:v1:"+user;
  const preferences=useSyncExternalStore(subscribe,useCallback(()=>read(key),[key]),()=>calendarDefaults);
  const save=useCallback((next:Partial<StudyCalendarPreferences>)=>{
    try{
      localStorage.setItem(key,JSON.stringify({...read(key),...next}));
      window.dispatchEvent(new Event(changed));
      return true;
    }catch{return false;}
  },[key]);
  return {preferences,save};
}
