"use client";
import { useCallback, useSyncExternalStore } from "react";
import { cleanAssessment, parseSchoolAssessments, type AssessmentDraft, type SchoolAssessment } from "./schoolAssessments";

export const schoolAssessmentsKey = (owner: string) => "elevateu:school-assessments:v1:" + encodeURIComponent(owner);
const changeEvent = "elevateu:school-assessments";
const empty: SchoolAssessment[] = [];
const cache = new Map<string, { raw: string|null; rows: SchoolAssessment[] }>();
export function readSchoolAssessments(owner: string): SchoolAssessment[] {
  if (!owner) return empty;
  try {
    const key = schoolAssessmentsKey(owner), raw = localStorage.getItem(key), prior=cache.get(key);
    if (prior && prior.raw===raw) return prior.rows;
    const rows=parseSchoolAssessments(raw);
    cache.set(key,{raw,rows}); return rows;
  } catch { return empty; }
}
function subscribe(cb: ()=>void) {
  function changed(e: StorageEvent) { if (!e.key || e.key.startsWith("elevateu:school-assessments:v1:")) cb(); }
  window.addEventListener(changeEvent,cb); window.addEventListener("storage",changed);
  return ()=>{window.removeEventListener(changeEvent,cb);window.removeEventListener("storage",changed);};
}
export function useSchoolAssessments(owner: string) {
  return useSyncExternalStore(subscribe,useCallback(()=>readSchoolAssessments(owner),[owner]),()=>empty);
}
function readForMutation(owner: string) {
  if (!owner) return;
  const raw=localStorage.getItem(schoolAssessmentsKey(owner));
  if (raw!==null) {
    if (raw.length>5_000_000 || !Array.isArray(JSON.parse(raw))) return;
    // Do not overwrite corrupted or unrecognised history.
    if (JSON.parse(raw).length!==parseSchoolAssessments(raw).length) return;
  }
  return readSchoolAssessments(owner);
}
function save(owner: string, rows: SchoolAssessment[]) {
  const serialized=JSON.stringify(rows);
  if(serialized.length>5_000_000) return false;
  localStorage.setItem(schoolAssessmentsKey(owner),serialized);
  window.dispatchEvent(new Event(changeEvent));return true;
}
export function saveSchoolAssessment(owner:string,draft:AssessmentDraft,id?:string,now=Date.now(),expectedUpdatedAt?:number) {
  try {
    const existing=readForMutation(owner);
    if (!existing) return {ok:false as const,message:"Your saved assessment history cannot be read safely."};
    const old=id?existing.find(row=>row.id===id):undefined;
    if (id&&!old) return {ok:false as const,message:"This assessment has been removed."};
    if (old&&expectedUpdatedAt!==undefined&&old.updatedAt!==expectedUpdatedAt) return {ok:false as const,message:"This assessment changed in another tab. Reopen it before editing."};
    if (!old&&existing.length>=1000) return {ok:false as const,message:"Your assessment history is full; remove or export an entry first."};
    const row=cleanAssessment({...draft,id:old?.id??crypto.randomUUID(),createdAt:old?.createdAt??now,updatedAt:Math.max(now,old?old.updatedAt+1:0)});
    if (!row) return {ok:false as const,message:"Check the required fields, assessment date and marks."};
    if (draft.scheduledTime&&row.scheduledTime!==draft.scheduledTime||draft.durationMinutes!==undefined&&row.durationMinutes!==draft.durationMinutes) return {ok:false as const,message:"Enter a valid same-day assessment start and duration, or leave them blank."};
    return save(owner,[row,...existing.filter(item=>item.id!==row.id)]) ? {ok:true as const,id:row.id} : {ok:false as const,message:"Browser storage is full."};
  } catch {return {ok:false as const,message:"Could not save. Your existing history has not changed."};}
}
export function removeSchoolAssessment(owner:string,id:string) {
  try {const existing=readForMutation(owner); return Boolean(existing&&save(owner,existing.filter(row=>row.id!==id)));}catch{return false;}
}
