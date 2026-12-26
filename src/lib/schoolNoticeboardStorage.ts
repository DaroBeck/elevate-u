"use client";
import { useCallback, useSyncExternalStore } from "react";
import {
  applyNoticeAction, cleanNoticePreferences, cleanNoticeStatus, cleanSchoolNotice, emptyNoticeboard, manualNoticeKey,
  noticeLimit, parseNoticeboard, type BoardPreferences, type NoticeAction, type NoticeboardState, type NoticeDraft, type NoticeStatus, type SchoolNotice,
} from "./schoolNoticeboard";

type Store=Pick<Storage,"getItem"|"setItem">;
const prefix="elevateu:school-noticeboard:v1:";
const changeEvent="elevateu:school-noticeboard";
export const schoolNoticeboardKey=(owner:string)=>prefix+encodeURIComponent(owner);
const empty=emptyNoticeboard(),unavailable={state:empty,corrupt:true,raw:null},server={state:empty,corrupt:false,raw:null};
type Snapshot={state:NoticeboardState;corrupt:boolean;raw:string|null};
const cache=new Map<string,Snapshot>();
const ownerOK=(owner:string)=>typeof owner==="string"&&owner.length>0&&owner.length<=300;
export function readSchoolNoticeboard(owner:string,override?:Store):Snapshot{
  if(!ownerOK(owner))return unavailable;
  try{
    const raw=(override??localStorage).getItem(schoolNoticeboardKey(owner)),known=override?undefined:cache.get(owner);
    if(known&&known.raw===raw)return known;
    const parsed=parseNoticeboard(raw);
    const fresh={state:parsed??empty,corrupt:parsed===null,raw};
    if(!override)cache.set(owner,fresh);
    return fresh;
  }catch{return unavailable;}
}
function subscribe(listener:()=>void){
  const storage=(event:StorageEvent)=>{if(!event.key||event.key.startsWith(prefix))listener();};
  window.addEventListener(changeEvent,listener);window.addEventListener("storage",storage);
  return ()=>{window.removeEventListener(changeEvent,listener);window.removeEventListener("storage",storage);};
}
export function useSchoolNoticeboard(owner:string){
  return useSyncExternalStore(subscribe,useCallback(()=>readSchoolNoticeboard(owner),[owner]),()=>server);
}
function write(owner:string,state:NoticeboardState,prior:string|null,override?:Store){
  if(!ownerOK(owner))return false;
  try{
    const store=override??localStorage,key=schoolNoticeboardKey(owner);
    if(store.getItem(key)!==prior)return false;
    const raw=JSON.stringify(state);
    if(!parseNoticeboard(raw))return false;
    store.setItem(key,raw);
    if(!override){cache.set(owner,{state,raw,corrupt:false});window.dispatchEvent(new Event(changeEvent));}
    return true;
  }catch{return false;}
}
const storageFailure="Could not save to this browser safely. Your previous records are unchanged.";
type NoticeResult={ok:true;notice:SchoolNotice}|{ok:false;error:string};
export function saveSchoolNotice(owner:string,draft:NoticeDraft,edit?:{id:string;updatedAt:number},override?:Store,now=Date.now(),newId=()=>crypto.randomUUID()):NoticeResult {
  const current=readSchoolNoticeboard(owner,override);
  if(current.corrupt)return {ok:false,error:storageFailure};
  const old=edit?current.state.notices.find(row=>row.id===edit.id):undefined;
  if(edit&&(!old||old.updatedAt!==edit.updatedAt))return {ok:false,error:"This notice changed in another tab. Reopen it to make changes."};
  if(!old&&current.state.notices.length>=noticeLimit)return {ok:false,error:"Your noticeboard is full. Remove a personal notice first."};
  const row=cleanSchoolNotice({...draft,id:old?.id??newId(),createdAt:old?.createdAt??now,updatedAt:Math.max(now,old?old.updatedAt+1:0)});
  if(!row||!old&&current.state.notices.some(n=>n.id===row.id))return {ok:false,error:"Enter the notice title and a valid date/time. Reminders require a date; links must be HTTPS."};
  const state={...current.state,notices:[...current.state.notices.filter(n=>n.id!==row.id),row],status:{...current.state.status}};
  // Editing a date/time or reminder schedule should not silently inherit the old dismissal.
  if(old&&(old.date!==row.date||old.time!==row.time||old.reminderLead!==row.reminderLead))delete state.status[manualNoticeKey(row.id)];
  return write(owner,state,current.raw,override)?{ok:true,notice:row}:{ok:false,error:storageFailure};
}
export function deleteSchoolNotice(owner:string,id:string,expectedUpdatedAt:number,override?:Store){
  const current=readSchoolNoticeboard(owner,override),old=current.state.notices.find(row=>row.id===id);
  if(current.corrupt||!old||old.updatedAt!==expectedUpdatedAt)return false;
  const state={...current.state,notices:current.state.notices.filter(row=>row.id!==id),status:{...current.state.status}};
  delete state.status[manualNoticeKey(id)];
  return write(owner,state,current.raw,override);
}
export type NoticeActionResult={ok:true;before?:NoticeStatus;after?:NoticeStatus}|{ok:false;error:string};
export function updateSchoolNoticeStatus(owner:string,id:string,action:NoticeAction,override?:Store,now=Date.now()):NoticeActionResult{
  const current=readSchoolNoticeboard(owner,override);
  if(current.corrupt)return {ok:false,error:storageFailure};
  const next=applyNoticeAction(current.state,id,action,now);
  if(!next)return {ok:false,error:"That item or action is no longer available."};
  return write(owner,next,current.raw,override)?{ok:true,before:current.state.status[id],after:next.status[id]}:{ok:false,error:storageFailure};
}
export function undoSchoolNoticeStatus(owner:string,id:string,before:NoticeStatus|undefined,after:NoticeStatus|undefined,override?:Store){
  const current=readSchoolNoticeboard(owner,override);
  if(current.corrupt||! /^(manual|assignment|assessment|planner|calendar|timetable|exam)-[a-zA-Z0-9_-]{1,150}$/.test(id)||
    before!==undefined&&!cleanNoticeStatus(before)||id.startsWith("manual-")&&!current.state.notices.some(n=>manualNoticeKey(n.id)===id)||JSON.stringify(after)!==JSON.stringify(current.state.status[id]))return false;
  const state={...current.state,status:{...current.state.status}};
  if(before!==undefined)state.status[id]=before;else delete state.status[id];
  return write(owner,state,current.raw,override);
}
export function saveNoticePreferences(owner:string,prefs:BoardPreferences,override?:Store){
  const current=readSchoolNoticeboard(owner,override),next=cleanNoticePreferences(prefs);
  return Boolean(!current.corrupt&&next&&write(owner,{...current.state,preferences:next},current.raw,override));
}
/** The School Assistant creates an ordinary personal reminder, not a school-posted notice. */
export function addSchoolReminder(owner:string,input:{title:string;date:string;time?:string},override?:Store,now=Date.now()){
  const current=readSchoolNoticeboard(owner,override);
  if(current.corrupt||!input||typeof input.title!=="string")return false;
  const target=input.title.trim().replace(/\s+/gu," ").toLowerCase();
  const same=current.state.notices.find(n=>n.kind==="reminder"&&n.source==="personal"&&n.title.toLowerCase().trim()===target&&
    n.date===input.date&&n.time===(input.time||undefined)&&current.state.status[manualNoticeKey(n.id)]?.dismissedAt===undefined);
  if(same)return true;
  return saveSchoolNotice(owner,{kind:"reminder",source:"personal",title:input.title,body:"",date:input.date,time:input.time||undefined,reminderLead:0},undefined,override,now).ok;
}
