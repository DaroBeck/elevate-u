"use client";
import Link from "next/link";
import { SUBJECT_SUPPORT_HREF } from "@/lib/subjectLimits";
import { useAuth } from "@clerk/nextjs";
import { useEffect, useState, useSyncExternalStore } from "react";
import { recordKey } from "@/lib/accountProgress";
import { changeStudyAccountScope, getStudyAccountScope, paperDataChanged, scopedStudyPrefix, studyDataChanged } from "@/lib/accountStudyScope";
import {
  accountBaseline, applyAccountData, buildSyncBatch, carryLocalEdits, clearStudyConflicts, getSyncUi, importLocalProgress,
  initialSyncUi, parseCloud, progressData, rememberConflicts, setSyncOptIn, setSyncUi, studyConflicts, subscribeSyncUi,
  syncNowEvent, syncOptedIn, syncPreferenceEvent, writeAccountBaseline,
} from "./accountProgressDevice";

export function StudySyncBridge() {
  const {isLoaded,userId,getToken}=useAuth();
  useEffect(()=>{
    if(!isLoaded||!userId){changeStudyAccountScope(null);setSyncUi({state:"hidden"});return;}
    const id=userId;
    let alive=true,busy=false,queued=false,applying=false,timeout:number|undefined;
    const authRequest=async(init?:RequestInit)=>{
      const token=await getToken();
      if(!alive||getStudyAccountScope()!==id)throw new Error("Study sync stopped on this device.");
      if(!token)throw new Error("Sign in to reconnect study sync.");
      const headers=new Headers(init?.headers);
      headers.set("Authorization","Bearer "+token);
      const r=await fetch("/api/study-sync",{...init,headers,cache:"no-store",redirect:"error"});
      const value=await r.json();
      if(!r.ok)throw new Error(value.error??"Couldn’t sync. Your changes are still on this device.");
      return value;
    };
    async function sync(){
      if(!alive || getStudyAccountScope()!==id)return;
      if(busy){queued=true;return;}
      if(document.hidden)return;
      busy=true;
      setSyncUi({state:"working"});
      try {
        const prefix=scopedStudyPrefix(id);
        const initial=progressData(prefix), currentBaseline=accountBaseline(id);
        const remote=parseCloud((await authRequest()).rows);
        const {edits,conflicts}=buildSyncBatch(initial,currentBaseline,remote);
        let rejectedSubject: string | undefined;
        for(let i=0;i<edits.length;i+=50){
          const batch=edits.slice(i,i+50);
          const data=await authRequest({method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(batch)});
          if(Array.isArray(data.subjectBlocks)&&typeof data.subjectBlocks[0]==="string")rejectedSubject=data.subjectBlocks[0];
          for(const ok of parseCloud(data.rows).values()) remote.set(recordKey(ok),ok);
          if(Array.isArray(data.conflicts)&&data.conflicts.length){
            const got=new Set(data.conflicts);
            conflicts.push(...batch.filter(x=>got.has(recordKey(x))));
            for(const item of parseCloud((await authRequest()).rows).values())remote.set(recordKey(item),item);
          }
        }
        if(!alive||getStudyAccountScope()!==id)return;
        const latest=progressData(prefix);
        const apply=carryLocalEdits(initial,latest,remote);
        rememberConflicts(id,conflicts);
        applying=true;
        applyAccountData(id,apply);
        writeAccountBaseline(id,remote);
        window.dispatchEvent(new Event(studyDataChanged));
        window.dispatchEvent(new Event(paperDataChanged));
        applying=false;
        if(rejectedSubject)setSyncUi({state:"saved",message:rejectedSubject,subjectBlocked:true});
        else setSyncUi(studyConflicts(id).length?{state:"conflict",message:"Another device changed an item too. Your version was kept for review."}:{state:"saved"});
      }catch(err){
        applying=false;
        if(alive&&getStudyAccountScope()===id)setSyncUi({state:"waiting",message:err instanceof Error?err.message:"Couldn’t sync right now. Your changes were kept on this device."});
      }finally{
        busy=false;
        if(queued){queued=false;schedule();}
      }
    }
    function schedule(){
      if(applying||!alive||getStudyAccountScope()!==id)return;
      window.clearTimeout(timeout);timeout=window.setTimeout(()=>void sync(),450);
    }
    function preference(){
      try {
        if(!syncOptedIn(id)){changeStudyAccountScope(null);setSyncUi({state:"available"});return;}
        changeStudyAccountScope(id);
        schedule();
      } catch {changeStudyAccountScope(null);setSyncUi({state:"waiting",message:"This browser isn’t allowing study storage."});}
    }
    preference();
    const interval=window.setInterval(schedule,22000);
    window.addEventListener(syncPreferenceEvent,preference);
    window.addEventListener(syncNowEvent,schedule);
    window.addEventListener(studyDataChanged,schedule);
    window.addEventListener(paperDataChanged,schedule);
    window.addEventListener("focus",schedule);
    window.addEventListener("online",schedule);
    const storage=(event:StorageEvent)=>{if(event.key?.startsWith(scopedStudyPrefix(id)))schedule();};
    window.addEventListener("storage",storage);
    return ()=>{
      alive=false;window.clearInterval(interval);window.clearTimeout(timeout);
      window.removeEventListener(syncPreferenceEvent,preference);
      window.removeEventListener(syncNowEvent,schedule);
      window.removeEventListener(studyDataChanged,schedule);
      window.removeEventListener(paperDataChanged,schedule);
      window.removeEventListener("focus",schedule);
      window.removeEventListener("online",schedule);
      window.removeEventListener("storage",storage);
      if(getStudyAccountScope()===id)changeStudyAccountScope(null);
    };
  },[isLoaded,userId,getToken]);
  return null;
}

export function StudySyncPanel() {
  const ui=useSyncExternalStore(subscribeSyncUi,getSyncUi,()=>initialSyncUi);
  const [copy,setCopy]=useState(false);
  const [message,setMessage]=useState("");
  if(ui.state==="hidden")return null;
  return <SyncControls ui={ui} copy={copy} setCopy={setCopy} message={message} setMessage={setMessage} />;
}

function SyncControls({ui,copy,setCopy,message,setMessage}:{
  ui:ReturnType<typeof getSyncUi>;copy:boolean;setCopy:(value:boolean)=>void;message:string;setMessage:(value:string)=>void;
}){
  const {userId}=useAuth();
  if(!userId)return null;
  const on=ui.state!=="available"&&getStudyAccountScope()===userId;
  const btn="hub-soft min-h-11 justify-center";
  function enable(){
    if(!userId)return;
    try{
      if(copy)importLocalProgress(userId);
      setSyncOptIn(userId,true);window.dispatchEvent(new Event(syncPreferenceEvent));
      setMessage("Progress sync enabled on this device.");
    }catch{setMessage("This browser couldn’t save your sync preference. Nothing was uploaded.");}
  }
  function turnOff(){
    if(!userId)return;
    try{setSyncOptIn(userId,false);window.dispatchEvent(new Event(syncPreferenceEvent));setMessage("Sync paused on this device. Your account and browser copies were kept.");}
    catch{setMessage("Couldn’t change this device’s sync setting.");}
  }
  function resolve(useDevice:boolean) {
    if(!userId)return;
    if(useDevice){
      try{
        const local=progressData(scopedStudyPrefix(userId));
        for(const row of studyConflicts(userId)){if(row.value)local.set(recordKey(row),row);else local.delete(recordKey(row));}
        applyAccountData(userId,local);
        window.dispatchEvent(new Event(studyDataChanged));
        window.dispatchEvent(new Event(paperDataChanged));
      }catch{setMessage("Couldn’t restore that version. Both copies were kept.");return;}
    }
    clearStudyConflicts(userId);
    setMessage(useDevice?"Your device version will sync next.":"Kept the account version.");
    window.dispatchEvent(new Event(syncNowEvent));
  }
  return <section className="hub-card mb-4 p-4 sm:p-5" aria-labelledby="study-sync-title">
    <h3 id="study-sync-title" className="font-bold">Study progress sync <span className="text-xs text-secondary">· Preview</span></h3>
    <p className="mt-1 text-sm text-secondary">Sync pinned subjects, paper checkmarks and Mistake Bank entries to your ElevateU account. Scores, paper answers and in-progress timers stay on this device.</p>
    {!on?<><label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={copy} onChange={e=>setCopy(e.target.checked)} />Copy existing browser progress into this account. The original browser copy stays untouched.</label><button type="button" className={btn+" mt-3"} onClick={enable}>Enable sync on this device</button></>:
    <div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" className={btn} disabled={ui.state==="working"} onClick={()=>window.dispatchEvent(new Event(syncNowEvent))}>Sync now</button><button type="button" className="hub-link min-h-10 px-2 text-sm" onClick={turnOff}>Pause sync on this device</button></div>}
    {ui.state==="conflict"&&on&&<div className="mt-2 flex flex-wrap gap-2"><button className={btn} type="button" onClick={()=>resolve(false)}>Keep account version</button><button className={btn} type="button" onClick={()=>resolve(true)}>Use this device’s version</button></div>}
    <p className="mt-2 text-xs text-secondary" role="status">{ui.message??(ui.state==="working"?"Syncing…":ui.state==="saved"?"Up to date on this device.":message)} {ui.subjectBlocked && <Link href={SUBJECT_SUPPORT_HREF} className="inline-flex min-h-11 items-center font-semibold text-accent underline">Contact support</Link>}</p>
  </section>;
}
