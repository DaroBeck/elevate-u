"use client";
import { useCallback,useSyncExternalStore } from "react";
import { cleanSchoolGradePlan,parseSchoolGradePlans,type GradePlanDraft,type SchoolGradePlan } from "./schoolGradebook";
export const schoolGradebookKey=(owner:string)=>"elevateu:school-gradebook:v1:"+encodeURIComponent(owner);
const event="elevateu:school-gradebook";
const empty:SchoolGradePlan[]=[];
type Store=Pick<Storage,"getItem"|"setItem">;
const cache=new Map<string,{raw:string|null;rows:SchoolGradePlan[]|null}>();
function read(owner:string,override?:Store){
  if(!owner)return {raw:null,rows:null};
  try{
    const raw=(override??localStorage).getItem(schoolGradebookKey(owner)),old=override?undefined:cache.get(owner);
    if(old&&old.raw===raw)return old;
    const next={raw,rows:parseSchoolGradePlans(raw)};if(!override)cache.set(owner,next);return next;
  }catch{return {raw:null,rows:null};}
}
export const readSchoolGradebooks=(owner:string,override?:Store)=>read(owner,override).rows??empty;
function subscribe(cb:()=>void){
  function storage(e:StorageEvent){if(!e.key||e.key.startsWith("elevateu:school-gradebook:v1:"))cb();}
  window.addEventListener("storage",storage);window.addEventListener(event,cb);
  return ()=>{window.removeEventListener("storage",storage);window.removeEventListener(event,cb);};
}
export function useSchoolGradebooks(owner:string){return useSyncExternalStore(subscribe,useCallback(()=>readSchoolGradebooks(owner),[owner]),()=>empty);}
function write(owner:string,rows:SchoolGradePlan[],prior:string|null,override?:Store){
  if(!owner||rows.length>100)return false;
  try{const store=override??localStorage,key=schoolGradebookKey(owner);if(store.getItem(key)!==prior)return false;
    const raw=JSON.stringify(rows);if(parseSchoolGradePlans(raw)===null)return false;
    store.setItem(key,raw);if(!override){cache.set(owner,{raw,rows});window.dispatchEvent(new Event(event));}return true;
  }catch{return false;}
}
export function saveSchoolGradebook(owner:string,draft:GradePlanDraft,id?:string,revision?:number,override?:Store,now=Date.now(),newId=()=>crypto.randomUUID()){
  const data=read(owner,override);if(!data.rows)return {ok:false as const,message:"Your gradebook could not be read safely. No changes saved."};
  const previous=id?data.rows.find(row=>row.id===id):undefined;
  if(id&&!previous||previous&&revision!==undefined&&previous.updatedAt!==revision)return {ok:false as const,message:"This gradebook changed elsewhere. Reopen it before saving."};
  const row=cleanSchoolGradePlan({...draft,id:previous?.id??newId(),createdAt:previous?.createdAt??now,updatedAt:Math.max(now,previous?previous.updatedAt+1:0)});
  if(!row)return {ok:false as const,message:"Enter valid course, term, components, weights and optional grade bands."};
  return write(owner,[row,...data.rows.filter(r=>r.id!==row.id)],data.raw,override)?{ok:true as const,id:row.id}:{ok:false as const,message:"Could not save this gradebook. Existing records are unchanged."};
}
export function removeSchoolGradebook(owner:string,id:string,revision:number,override?:Store){
  const data=read(owner,override),row=data.rows?.find(r=>r.id===id);
  return Boolean(data.rows&&row&&row.updatedAt===revision&&write(owner,data.rows.filter(r=>r.id!==id),data.raw,override));
}
