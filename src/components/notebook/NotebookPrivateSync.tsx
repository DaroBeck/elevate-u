"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Cloud, CloudOff } from "lucide-react";
import { loadNotebook, saveNotebook, exportNotebookBackup } from "@/lib/notebookStorage";
import { keepBothNotebooks, notebookSyncNext, parseNotebookRemote, sameNotebook, type NotebookRemote, type NotebookSyncStamp } from "@/lib/notebookSyncClient";
import type { NotebookState } from "@/lib/notebook";

const key=(scope:string)=>"elevateu:my-notebook-sync-device:v1:"+encodeURIComponent(scope);
type RecordOnDevice={active:boolean;stamp?:NotebookSyncStamp};
const read=(scope:string):RecordOnDevice=>{
  try {
    const data=JSON.parse(localStorage.getItem(key(scope))??"null");
    const s=data?.stamp;
    return {active:data?.active===true,stamp:s&&Number.isSafeInteger(s.localRevision)&&s.localRevision>=0&&Number.isSafeInteger(s.remoteRevision)&&s.remoteRevision>=0?s:undefined};
  } catch {return {active:false};}
};
const button="inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold hover:bg-[var(--surface-strong)]";
const help="text-xs leading-relaxed text-secondary";
const unavailable="Private sync isn't available right now. Your notes are still on this browser.";
type Mode="check"|"enable"|"merge";

export function NotebookPrivateSync({scope,flush,refresh}:{
  scope:string;flush:()=>boolean;refresh:()=>void;
}) {
  const [open,setOpen]=useState(false);
  const [active,setActive]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [remote,setRemote]=useState<NotebookRemote>();
  const [conflict,setConflict]=useState(false);
  const [recoverRevision,setRecoverRevision]=useState<number>();
  const [confirmDelete,setConfirmDelete]=useState(false);
  const pending=useRef<AbortController|null>(null);

  const persist=useCallback((value:RecordOnDevice)=>{
    try{localStorage.setItem(key(scope),JSON.stringify(value));setActive(value.active);return true;}
    catch{setMessage("This browser couldn't remember the sync setting. Your notes were not deleted.");return false;}
  },[scope]);

  const run=useCallback(async (mode:Mode="check")=>{
    if(scope==="visitor"||pending.current)return;
    const device=read(scope);
    if(mode==="check"&&!device.active&&!open)return;
    if(!flush()){setMessage("Save or recover this browser’s edits before syncing.");return;}
    const local=loadNotebook(scope);
    if(!local.ok){setMessage(local.error);return;}
    const controller=new AbortController();
    pending.current=controller;
    setBusy(true);
    const request=async(method:"GET"|"PUT",payload?:object)=>{
      const res=await fetch("/api/notebook-sync",{method,signal:controller.signal,cache:"no-store",credentials:"same-origin",
        headers:{"X-Notebook-Owner":scope,"Content-Type":"application/json"},...(payload?{body:JSON.stringify(payload)}:{})});
      if(!res.ok&&res.status!==409){
        if(res.status===413)throw Error("This workspace is too large to sync. Your local notebook is unchanged.");
        if(res.status===401||res.status===403)throw Error("This tab no longer matches the signed-in account. Reload before syncing.");
        throw Error(unavailable);
      }
      const state=parseNotebookRemote(await res.json());
      if(!state)throw Error(unavailable);
      return {state,conflict:res.status===409};
    };
    const currentLocal=()=>{
      if(!flush())return null;
      const latest=loadNotebook(scope);
      return latest.ok&&latest.revision===local.revision?latest:null;
    };
    const accept=(state:NotebookRemote,localRevision:number)=>{
      setRemote(state);setConflict(false);
      if(persist({active:true,stamp:{localRevision,remoteRevision:state.revision}}))setMessage("Notebook synced.");
    };
    try{
      const {state}=await request("GET");
      if(controller.signal.aborted)return;
      setRemote(state);
      if(mode==="check"&&!device.active){
        setMessage(state.enabled?"Your private account copy is ready. Choose to sync it on this device.":"Sync is off.");
        return;
      }
      if(!currentLocal()){setMessage("Your notebook changed while checking. Sync again when ready.");return;}
      if(!state.enabled&&mode==="check"){
        persist({active:false});setConflict(false);setMessage("Sync is off. This browser’s notes haven’t changed.");return;
      }
      let action=notebookSyncNext(local.state,local.revision,state,device.stamp);
      if(mode==="merge"&&state.enabled&&state.notebook&&action==="conflict"){
        const merged=keepBothNotebooks(local.state,state.notebook);
        if(!merged.state){setMessage("Both copies are still safe. There isn't room to combine them here. Download the account copy instead.");return;}
        const saved=saveNotebook(merged.state,scope,local.revision);
        if(!saved.ok){setMessage(saved.error);return;}
        refresh();
        // Keep the recovered local copy if the network fails; the server is never overwritten without a version check.
        persist({active:true,stamp:{localRevision:local.revision,remoteRevision:state.revision}});
        const result=await request("PUT",{revision:state.revision,notebook:merged.state});
        if(controller.signal.aborted)return;
        if(result.conflict){setRemote(result.state);setConflict(true);setMessage("The account copy changed again. Your recovery copies are still on this browser.");return;}
        accept(result.state,saved.revision);return;
      }
      if(action==="conflict"){
        setConflict(true);setMessage("This browser and your account have different notes. Nothing was overwritten.");return;
      }
      if(mode==="enable"&&action==="off")action="push";
      if(action==="push"){
        const result=await request("PUT",{revision:state.revision,notebook:local.state,...(!state.enabled?{enable:true}:{})});
        if(controller.signal.aborted)return;
        if(result.conflict){setRemote(result.state);setConflict(true);setMessage("The account copy changed. Your browser’s notes are safe.");return;}
        accept(result.state,local.revision);return;
      }
      if(action==="pull"&&state.notebook&&!sameNotebook(local.state,state.notebook)){
        const saved=saveNotebook(state.notebook,scope,local.revision);
        if(!saved.ok){setMessage(saved.error);return;}
        refresh();accept(state,saved.revision);return;
      }
      if(action==="aligned")accept(state,local.revision);
    }catch(error){
      if(!controller.signal.aborted)setMessage(error instanceof Error?error.message:unavailable);
    }finally{
      if(pending.current===controller)pending.current=null;
      if(!controller.signal.aborted)setBusy(false);
    }
  },[scope,flush,refresh,persist,open]);

  useEffect(()=>{
    if(scope==="visitor")return;
    const frame=requestAnimationFrame(()=>{setActive(read(scope).active);if(read(scope).active||open)void run();});
    const focus=()=>{if(read(scope).active)void run();};
    const timer=window.setInterval(()=>{if(document.visibilityState==="visible")focus();},14000);
    window.addEventListener("focus",focus);
    window.addEventListener("online",focus);
    return ()=>{cancelAnimationFrame(frame);window.clearInterval(timer);window.removeEventListener("focus",focus);window.removeEventListener("online",focus);};
  },[scope,run,open]);
  useEffect(()=>()=>pending.current?.abort(),[scope]);
  function download(state:NotebookState){
    const url=URL.createObjectURL(new Blob([exportNotebookBackup(state,undefined,false)],{type:"application/json"}));
    const link=document.createElement("a");link.href=url;link.download="elevateu-account-notebook.json";
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),400);
  }
  function recoverCopy(revision:number){
    if(busy||pending.current)return;
    const selected=remote?.versions.find(v=>v.revision===revision);
    if(!selected)return;
    if(!flush()){setMessage("Save or recover this browser’s edits first.");return;}
    const local=loadNotebook(scope);
    if(!local.ok){setMessage(local.error);return;}
    if(sameNotebook(local.state,selected.notebook)){
      setRecoverRevision(undefined);setMessage("That copy already matches this browser’s notebook.");return;
    }
    const merged=keepBothNotebooks(local.state,selected.notebook);
    if(!merged.state){setMessage("There isn’t room to keep both copies. Download the earlier copy instead.");return;}
    // Pause first: restoring an old revision must not automatically change the account copy.
    if(!persist({...read(scope),active:false}))return;
    const saved=saveNotebook(merged.state,scope,local.revision);
    if(!saved.ok){setMessage(saved.error+" Sync is paused on this device.");return;}
    refresh();
    setRecoverRevision(undefined);
    setMessage("Both copies are now in this browser. Sync is paused; your account copy is unchanged.");
  }
  async function deleteRemote(){
    if(!remote?.enabled||pending.current)return;
    const controller=new AbortController();
    pending.current=controller;setBusy(true);
    try{
      const res=await fetch("/api/notebook-sync",{method:"DELETE",signal:controller.signal,cache:"no-store",credentials:"same-origin",
        headers:{"X-Notebook-Owner":scope,"Content-Type":"application/json"},body:JSON.stringify({revision:remote.revision})});
      if(controller.signal.aborted)return;
      if(res.status===409){
        const current=parseNotebookRemote(await res.json());
        if(current)setRemote(current);
        setMessage("The account copy changed. Check it before choosing to delete it again.");
        return;
      }
      if(!res.ok)throw Error(unavailable);
      persist({active:false});setRemote(undefined);setConflict(false);
      setMessage("Account copies were removed. Your notes are still on this browser.");
    }catch(error){if(!controller.signal.aborted)setMessage(error instanceof Error?error.message:unavailable);}
    finally{
      if(pending.current===controller)pending.current=null;
      if(!controller.signal.aborted){setBusy(false);setConfirmDelete(false);}
    }
  }
  if(scope==="visitor")return null;
  return <details open={open} onToggle={event=>{
    const next=event.currentTarget.open;setOpen(next);
    if(next&&!busy){setMessage("Checking private sync…");}
  }} className="rounded-xl border border-[var(--surface-border)] px-3">
    <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">{active?<Cloud size={16} aria-hidden="true"/>:<CloudOff size={16} aria-hidden="true"/>} Private sync {active?"· on":""}</summary>
    <div className="grid gap-2 pb-3">
      <p className={help}>Opt in to keep your writing and saved paper work in your own account. Uploaded files, canvases and databases stay on this device; protected Library PDFs are never uploaded.</p>
      {remote?.enabled&&remote.savedAt&&<p className={help}>Account copy saved {new Date(remote.savedAt).toLocaleString()}.</p>}
      <p className={help} role="status">{busy?"Checking…":message}</p>
      <div className="flex flex-wrap gap-2">
        {!active&&<button className={button} type="button" disabled={busy} onClick={()=>void run("enable")}>Turn on sync for this device</button>}
        {active&&<><button className={button} type="button" disabled={busy} onClick={()=>void run()}>Sync now</button>
          <button className={button} type="button" disabled={busy} onClick={()=>{persist({...read(scope),active:false});setMessage("Paused on this browser. Your local and account copies are unchanged.");}}>Pause on this device</button></>}
        {!active&&!remote&&<button className={button} type="button" disabled={busy} onClick={()=>void run()}>Check availability</button>}
        {conflict&&<button className={button} type="button" disabled={busy} onClick={()=>void run("merge")}>Keep both copies</button>}
        {conflict&&remote?.notebook&&<button className={button} type="button" onClick={()=>download(remote.notebook!)}>Download account copy</button>}
      </div>
      {remote?.enabled&&<div className="flex flex-wrap items-center gap-2">
        {!confirmDelete?<button className={button} type="button" disabled={busy} onClick={()=>setConfirmDelete(true)}>Remove account copies</button>:<>
          <p className={help}>Delete the account copy and its history? Notes already saved on this browser stay here.</p>
          <button className={button} type="button" disabled={busy} onClick={()=>void deleteRemote()}>Delete account copies</button>
          <button className={button} type="button" disabled={busy} onClick={()=>setConfirmDelete(false)}>Cancel</button>
        </>}
      </div>}
      {!!remote?.versions.length&&<details><summary className="min-h-10 cursor-pointer text-sm">Earlier account copies</summary>
        <p className={help}>Keep an earlier copy beside your current notes, or download it. Recovering a copy pauses sync on this device.</p>
        {remote.versions.map(v=><div className="mb-2 grid gap-1" key={v.revision}>
          <p className={help}>Revision {v.revision} · {new Date(v.savedAt).toLocaleString()}</p>
          <div className="flex flex-wrap gap-2">
            <button className={button} type="button" onClick={()=>download(v.notebook)}>Download revision {v.revision}</button>
            {recoverRevision===v.revision?<><button className={button} type="button" disabled={busy} onClick={()=>recoverCopy(v.revision)}>Confirm recovery on this device</button>
              <button className={button} type="button" onClick={()=>setRecoverRevision(undefined)}>Cancel</button></>
              :<button className={button} type="button" disabled={busy} onClick={()=>setRecoverRevision(v.revision)}>Recover a copy</button>}
          </div>
        </div>)}
      </details>}
    </div>
  </details>;
}
