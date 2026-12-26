"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useCaptureRhythmEvidence } from "./studyRhythmStorage";
import { dayKey } from "@/lib/hubActivity";
import { accrueStudyRewards, awardTargetMedal, chooseQuestStyle, EMPTY_REWARDS, parseStudyRewards, type QuestStyle, type RewardEvidence, type StudyRewardLedger } from "@/lib/studyRewards";

export const rewardsStoragePrefix="elevateu:study-rewards:v1:";
export const rewardsStorageKey=(owner:string)=>rewardsStoragePrefix+encodeURIComponent(owner);
const changed="elevateu:study-rewards";
const cache=new Map<string,{raw:string|null;value:StudyRewardLedger}>();
const failures=new Set<string>();
function subscribe(callback:()=>void) {
  const onStorage=(e:StorageEvent)=>{if(!e.key||e.key.startsWith(rewardsStoragePrefix))callback();};
  window.addEventListener("storage",onStorage);window.addEventListener(changed,callback);
  return ()=>{window.removeEventListener("storage",onStorage);window.removeEventListener(changed,callback);};
}
function snapshot(owner:string|null):StudyRewardLedger {
  if(!owner) return EMPTY_REWARDS;
  try {
    const key=rewardsStorageKey(owner),raw=localStorage.getItem(key),old=cache.get(key);
    if(old?.raw===raw)return old.value;
    const value=parseStudyRewards(raw);
    cache.set(key,{raw,value});return value;
  } catch {return EMPTY_REWARDS;}
}
export function useStudyRewards(owner:string|null) {
  return useSyncExternalStore(subscribe,()=>snapshot(owner),()=>EMPTY_REWARDS);
}
export function useRewardSaveFailed(owner:string|null) {
  return useSyncExternalStore(subscribe,()=>Boolean(owner&&failures.has(owner)),()=>false);
}

function writeLedger(owner:string,updated:StudyRewardLedger) {
  try {
    const raw=JSON.stringify(updated),key=rewardsStorageKey(owner);
    localStorage.setItem(key,raw);cache.set(key,{raw,value:updated});
    failures.delete(owner);window.dispatchEvent(new Event(changed));
    return true;
  } catch {
    // Keep the previous persisted ledger. Never grant unsaved items to the Garden.
    if(!failures.has(owner)){failures.add(owner);window.dispatchEvent(new Event(changed));}
    return false;
  }
}
function mutateLedger(owner:string,update:(current:StudyRewardLedger)=>StudyRewardLedger) {
  const commit=()=>{
    const current=snapshot(owner),updated=update(current);
    return current===updated||writeLedger(owner,updated);
  };
  // Serialize receipt writes from different tabs where Web Locks are available.
  // Same-account reward IDs remain deterministic and validated on all browsers.
  if(typeof navigator!=="undefined" && navigator.locks) {
    void navigator.locks.request(rewardsStorageKey(owner),()=>commit()).catch(()=>commit());
  } else commit();
}
export function chooseStudyQuestStyle(owner:string,style:QuestStyle,evidence:RewardEvidence){
  mutateLedger(owner,current=>accrueStudyRewards(chooseQuestStyle(current,style),evidence));
}
export function recordTargetMedal(owner:string,now:number) {
  mutateLedger(owner,current=>awardTargetMedal(current,now));
}

/** Mount once in My Desk. Evidence is already owner-scoped by its callers.
 * Recompute after midnight or later return from a practice page, retaining grants. */
export function useAccrueStudyRewards({owner,rows,entries,mistakes,now}:RewardEvidence & {owner:string|null}) {
  useCaptureRhythmEvidence(owner,rows,now);
  const previous=useRef<{owner:string;day:string;rows:RewardEvidence["rows"];entries:RewardEvidence["entries"];mistakes:RewardEvidence["mistakes"];at:number}|null>(null);
  useEffect(()=>{
    if(!owner){previous.current=null;return;}
    const day=dayKey(now),last=previous.current;
    // My Desk updates its clock every second. A stable feed need not be
    // reprocessed each second; dates and changed evidence always rerun.
    if(last?.owner===owner&&last.day===day&&last.rows===rows&&last.entries===entries&&last.mistakes===mistakes
      && now>=last.at && now-last.at<60_000 && !failures.has(owner))return;
    previous.current={owner,day,rows,entries,mistakes,at:now};
    mutateLedger(owner,current=>accrueStudyRewards(current,{rows,entries,mistakes,now}));
  },[owner,rows,entries,mistakes,now]);
}
