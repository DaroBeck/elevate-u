"use client";
import {useSyncExternalStore} from "react";
import {cleanManualStudy,manualConflict,studyRecords,type ManualStudy} from "./focusTracking";
import type {HubActivity} from "./hubActivity";
export type FocusLog={entries:ManualStudy[];dailyGoal:number};
const empty:FocusLog={entries:[],dailyGoal:60};
const key=(owner:string)=>"elevateu:focus-log:v1:"+encodeURIComponent(owner);
const changed="elevateu:focus-log-change";
const cache=new Map<string,{raw:string|null;data:FocusLog|null}>();
function read(owner:string){try{const raw=localStorage.getItem(key(owner)),old=cache.get(owner);if(old?.raw===raw)return old.data;
 let data:FocusLog|null=null;
 if(raw===null)data=empty;
 else if(raw.length<1_000_000){const p=JSON.parse(raw),entries=Array.isArray(p?.entries)?p.entries.map(cleanManualStudy):null;
 if(entries&&entries.length<=1000&&entries.every(Boolean)&&new Set(entries.map((x:ManualStudy)=>x.id)).size===entries.length&&Number.isInteger(p.dailyGoal)&&p.dailyGoal>=0&&p.dailyGoal<=720)data={entries,dailyGoal:p.dailyGoal};}
 cache.set(owner,{raw,data});return data;
 }catch{return null;}}
function subscribe(fn:()=>void){window.addEventListener(changed,fn);window.addEventListener("storage",fn);return()=>{window.removeEventListener(changed,fn);window.removeEventListener("storage",fn);};}
export function useFocusLog(owner:string){return useSyncExternalStore(subscribe,()=>read(owner),()=>empty);}
function write(owner:string,change:(before:FocusLog)=>FocusLog|undefined){
 try{const raw=localStorage.getItem(key(owner)),before=read(owner);if(!before)return false;const next=change(before);if(!next||localStorage.getItem(key(owner))!==raw)return false;localStorage.setItem(key(owner),JSON.stringify(next));window.dispatchEvent(new Event(changed));return true;}catch{return false;}
}
export function setFocusGoal(owner:string,minutes:number){return Number.isInteger(minutes)&&minutes>=0&&minutes<=720&&write(owner,s=>({...s,dailyGoal:minutes}));}
export function saveManualStudy(owner:string,row:ManualStudy,activities:readonly HubActivity[],now=Date.now()){
 const entry=cleanManualStudy(row);
 if(!entry||entry.end>now)return "invalid";
 let conflict=false;
 const ok=write(owner,s=>{if(manualConflict(entry,studyRecords(activities,s.entries))){conflict=true;return;}if(s.entries.length>=1000&&!s.entries.some(a=>a.id===entry.id))return;return {...s,entries:[entry,...s.entries.filter(x=>x.id!==entry.id)]};});
 return ok?"saved":conflict?"conflict":"storage";
}
export function removeManualStudy(owner:string,id:string){return write(owner,s=>({...s,entries:s.entries.filter(x=>x.id!==id)}));}
