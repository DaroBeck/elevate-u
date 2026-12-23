"use client";
import {useCallback,useSyncExternalStore} from "react";
export const preparationChecks={materials:"Pack materials",reading:"Review previous lesson",homework:"Check homework"} as const;
export type PreparationCheck=keyof typeof preparationChecks;
export type LessonLog={id:string;checked:PreparationCheck[];reflection:string;attendance?:"attended"|"missed"|"not-recorded";notebookId?:string;reviewTaskId?:string;updatedAt:number};
type Store=Pick<Storage,"getItem"|"setItem">;
const prefix="elevateu:school-lesson-log:v1:",change="elevateu:school-lesson-log";
const empty:LessonLog[]=[];
const key=(owner:string)=>prefix+encodeURIComponent(owner);
const idPattern=/^[a-zA-Z0-9_-]{1,180}$/;
const short=(s:unknown,max:number)=>typeof s==="string"?s.slice(0,max):"";
function clean(value:unknown):LessonLog|undefined{
 if(!value||typeof value!=="object")return;
 const x=value as Partial<LessonLog>;
 if(typeof x.id!=="string"||!idPattern.test(x.id)||!Array.isArray(x.checked)||typeof x.updatedAt!=="number"||!Number.isSafeInteger(x.updatedAt)||x.updatedAt<0)return;
 const attendance=x.attendance==="attended"||x.attendance==="missed"||x.attendance==="not-recorded"?x.attendance:undefined;
 return {id:x.id,checked:[...new Set(x.checked.filter(k=>Object.hasOwn(preparationChecks,k)))],reflection:short(x.reflection,3500),attendance,notebookId:typeof x.notebookId==="string"&&idPattern.test(x.notebookId)?x.notebookId:undefined,reviewTaskId:typeof x.reviewTaskId==="string"&&idPattern.test(x.reviewTaskId)?x.reviewTaskId:undefined,updatedAt:x.updatedAt};
}
export function parseLessonLogs(raw:string|null):LessonLog[]|null{
 if(raw===null)return [];
 if(raw.length>6_000_000)return null;
 try{const rows=JSON.parse(raw);if(!Array.isArray(rows)||rows.length>1500)return null;const ids=new Set<string>();return rows.every(x=>{const c=clean(x);if(!c||ids.has(c.id))return false;ids.add(c.id);return true;})?rows.map(clean) as LessonLog[]:null;}catch{return null;}
}
const cache=new Map<string,{raw:string|null;rows:LessonLog[];valid:boolean}>();
function read(owner:string,store?:Store){try{if(!owner)return {raw:null,rows:empty,valid:false};const raw=(store??localStorage).getItem(key(owner));const old=!store?cache.get(owner):undefined;if(old&&old.raw===raw)return old;const value=parseLessonLogs(raw),out={raw,rows:value??empty,valid:value!==null};if(!store)cache.set(owner,out);return out;}catch{return {raw:null,rows:empty,valid:false};}}
export const readLessonLogs=(owner:string,store?:Store)=>read(owner,store).rows;
const subscribe=(cb:()=>void)=>{const handler=(e:StorageEvent)=>{if(!e.key||e.key.startsWith(prefix))cb();};window.addEventListener(change,cb);window.addEventListener("storage",handler);return()=>{window.removeEventListener(change,cb);window.removeEventListener("storage",handler);};};
export function useLessonLogs(owner:string){return useSyncExternalStore(subscribe,useCallback(()=>readLessonLogs(owner),[owner]),()=>empty);}
export function saveLessonLog(owner:string,id:string,patch:Partial<LessonLog>,expectedUpdatedAt?:number,store?:Store,now=Date.now()){
 const current=read(owner,store),old=current.rows.find(r=>r.id===id);
 if(!current.valid||old&&expectedUpdatedAt!==old.updatedAt||!old&&expectedUpdatedAt!==undefined||!old&&current.rows.length>=1500)return false;
 const row=clean({...old,checked:old?.checked??[],reflection:old?.reflection??"",...patch,id,updatedAt:Math.max(now,(old?.updatedAt??0)+1)});if(!row)return false;
 try{const s=store??localStorage;if(s.getItem(key(owner))!==current.raw)return false;const raw=JSON.stringify([...current.rows.filter(r=>r.id!==id),row]);if(!parseLessonLogs(raw))return false;s.setItem(key(owner),raw);if(!store)window.dispatchEvent(new Event(change));return true;}catch{return false;}
}

export function deleteLessonLog(owner:string,id:string,expectedUpdatedAt:number,store?:Store){
 const current=read(owner,store),old=current.rows.find(r=>r.id===id);if(!current.valid||!old||old.updatedAt!==expectedUpdatedAt)return false;
 try{const s=store??localStorage;if(s.getItem(key(owner))!==current.raw)return false;s.setItem(key(owner),JSON.stringify(current.rows.filter(r=>r.id!==id)));if(!store)window.dispatchEvent(new Event(change));return true;}catch{return false;}
}
