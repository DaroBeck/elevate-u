"use client";
import {useCallback,useSyncExternalStore} from "react";
import {parsePlanner,type PlannerEntry} from "@/lib/studyPlanner";
import {plannerChanged as changed,plannerStorageKey as storageKey} from "@/lib/plannedStudy";
import {moveDay} from "@/lib/plannerCalendar";
import {projectUsualWeek} from "@/lib/usualWeek";
import {readUsualWeek} from "./usualWeekStorage";
import {readExternalCalendars} from "./externalCalendars";
import {schoolDayBusyBlocks} from "@/lib/schoolDayStorage";
import {slotsOverlap} from "@/lib/revisionGuide";
const empty:PlannerEntry[]=[];
export function subscribePlanner(listener:()=>void) {
  window.addEventListener("storage",listener);
  window.addEventListener(changed,listener);
  return () => {window.removeEventListener("storage",listener);window.removeEventListener(changed,listener);};
}
const cache=new Map<string,{raw:string;entries:PlannerEntry[]}>();
export function plannerSnapshot(key:string) {
  let raw:string;
  try {raw=localStorage.getItem(key)||"[]";} catch {return empty;}
  const existing=cache.get(key);
  if(existing?.raw===raw) return existing.entries;
  const entries=parsePlanner(raw);
  cache.set(key,{raw,entries});
  return entries;
}
export function usePlannerEntries(userId:string) {
  const key=storageKey(userId);
  const read=useCallback(()=>plannerSnapshot(key),[key]);
  return useSyncExternalStore(subscribePlanner,read,()=>empty);
}
export function addPrepSessions(userId:string, drafts: readonly Omit<PlannerEntry,"id">[], now:number){
  try {
    const raw=localStorage.getItem(storageKey(userId))??"[]";
    if(!Array.isArray(JSON.parse(raw)))return -1;
    const existing=parsePlanner(raw);
    const dates=[...new Set(drafts.flatMap(slot=>[moveDay(slot.date,-1),slot.date,moveDay(slot.date,1)]))];
    const routine=projectUsualWeek(readUsualWeek(userId),dates).filter(x=>x.kind!=="free").map(x=>({...x,time:x.start}));
    const external=readExternalCalendars(userId).flatMap(calendar=>calendar.events.map(e=>({...e,time:e.allDay?"00:00":e.time,duration:e.allDay?Math.max(e.duration,1440):e.duration})));
    const valid:PlannerEntry[]=[];
    for(const slot of drafts){
      if(slot.planKey?.startsWith("canopy-event:")&&existing.some(e=>e.planKey===slot.planKey&&e.status!=="skipped"))continue;
      if(+new Date(slot.date+"T"+slot.time)<=now || [...existing.filter(e=>e.status!=="skipped"),...valid,...routine,...external,...schoolDayBusyBlocks(userId)].some(block=>slotsOverlap(slot,block)))continue;
      const [entry]=parsePlanner(JSON.stringify([{...slot,id:crypto.randomUUID()}]));
      if(entry&&(!slot.sourceHref||entry.sourceHref===slot.sourceHref))valid.push(entry);
    }
    if(valid.length){
      localStorage.setItem(storageKey(userId),JSON.stringify([...existing,...valid]));
      window.dispatchEvent(new Event(changed));
    }
    return valid.length;
  }catch{return -1;}
}
