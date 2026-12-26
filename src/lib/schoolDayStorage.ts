"use client";
import {useCallback,useSyncExternalStore} from "react";
import {cleanSchoolEvent,parseSchoolEvents,type SchoolEvent} from "./schoolDay";
import {readSchoolAssessments,useSchoolAssessments} from "./schoolAssessmentsStorage";
import {internalAssessmentSlots} from "./schoolAssessments";
const prefix="elevateu:school-events:v1:";
const eventName="elevateu:school-events";
const empty:SchoolEvent[]=[];
const cache=new Map<string,{raw:string|null;rows:SchoolEvent[];valid:boolean}>();
const key=(owner:string)=>prefix+encodeURIComponent(owner);
type Store=Pick<Storage,"getItem"|"setItem">;
function read(owner:string,store?:Store){try{if(!owner)return {raw:null,rows:empty,valid:false};const raw=(store??localStorage).getItem(key(owner));const old=!store?cache.get(owner):undefined;if(old&&old.raw===raw)return old;const parsed=parseSchoolEvents(raw);const result={raw,rows:parsed??empty,valid:parsed!==null};if(!store)cache.set(owner,result);return result;}catch{return {raw:null,rows:empty,valid:false};}}
export const readSchoolEvents=(owner:string,store?:Store)=>read(owner,store).rows;
function subscribe(cb:()=>void){const change=(e:StorageEvent)=>{if(!e.key||e.key.startsWith(prefix))cb();};window.addEventListener(eventName,cb);window.addEventListener("storage",change);return ()=>{window.removeEventListener(eventName,cb);window.removeEventListener("storage",change);};}
export function useSchoolEvents(owner:string){return useSyncExternalStore(subscribe,useCallback(()=>readSchoolEvents(owner),[owner]),()=>empty);}
function mutate(owner:string,fn:(rows:SchoolEvent[])=>SchoolEvent[]|undefined,store?:Store){try{const state=read(owner,store);if(!state.valid)return false;const rows=fn(state.rows);if(!rows||rows.length>1000)return false;const raw=JSON.stringify(rows);if(!parseSchoolEvents(raw)||(store??localStorage).getItem(key(owner))!==state.raw)return false;(store??localStorage).setItem(key(owner),raw);if(!store)window.dispatchEvent(new Event(eventName));return true;}catch{return false;}}
export function saveSchoolEvent(owner:string,event:SchoolEvent,store?:Store){const clean=cleanSchoolEvent(event);return Boolean(clean&&mutate(owner,rows=>[...rows.filter(row=>row.id!==clean.id),clean],store));}
export function deleteSchoolEvent(owner:string,id:string,store?:Store){return mutate(owner,rows=>rows.some(r=>r.id===id)?rows.filter(r=>r.id!==id):undefined,store);}
export type SchoolBusyBlock={id:string;title:string;date:string;time:string;duration:number};
function assessmentBlocks(assessments:ReturnType<typeof readSchoolAssessments>):SchoolBusyBlock[]{
  return internalAssessmentSlots(assessments).filter(a=>a.status==="scheduled").map(a=>({id:"school-assessment-"+a.id,title:a.title,date:a.date,time:a.time,duration:a.duration}));
}
export function schoolDayBusyBlocks(owner:string):SchoolBusyBlock[]{return [...readSchoolEvents(owner),...assessmentBlocks(readSchoolAssessments(owner))];}
export function useSchoolDayBusyBlocks(owner:string):SchoolBusyBlock[]{return [...useSchoolEvents(owner),...assessmentBlocks(useSchoolAssessments(owner))];}
