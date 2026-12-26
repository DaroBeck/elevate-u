"use client";

import { useAccountOwner } from "@/components/auth/AccountStatus";
import { useEffect, useRef, useState } from "react";
import { applyStudyRecovery, createStudyRecovery, parseStudyRecovery, previewStudyRecovery, recoveryCategories, recoveryFileLimit, recoveryLabels, type RecoveryCategory, type RecoveryPreview, type StudyRecovery } from "@/lib/studyRecovery";

export function StudyRecoveryPanel({userId}:{userId:string}){
  const owner=useAccountOwner(),ready=owner===userId;
  const currentOwner=useRef(owner);
  useEffect(()=>{currentOwner.current=owner;return()=>{currentOwner.current=null;};},[owner]);
  const [selected,setSelected]=useState<RecoveryCategory[]>([...recoveryCategories]);
  const [incoming,setIncoming]=useState<StudyRecovery>();
  const [restore,setRestore]=useState<RecoveryCategory[]>([]);
  const [preview,setPreview]=useState<RecoveryPreview>();
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  function toggle(list:RecoveryCategory[],category:RecoveryCategory){return list.includes(category)?list.filter(x=>x!==category):[...list,category];}
  async function download(){
    if(!ready||busy)return;
    setBusy(true);setNotice("");
    try{
      const file=await createStudyRecovery(userId,new Set(selected));
      if(currentOwner.current!==userId)throw Error("Your profile changed. Download cancelled.");
      const url=URL.createObjectURL(file),link=document.createElement("a");
      link.href=url;link.download="elevateu-desk-"+new Date().toISOString().slice(0,10)+".eubackup";
      document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
      setNotice("Recovery file downloaded. Keep it private; it includes your saved work.");
    }catch(error){setNotice(error instanceof Error?error.message:"Could not create the recovery file.");}
    finally{setBusy(false);}
  }
  async function open(file:File){
    if(!ready||busy)return;
    setBusy(true);setNotice("");setIncoming(undefined);setPreview(undefined);setRestore([]);
    try{
      if(file.size>recoveryFileLimit)throw Error("Choose a backup smaller than 90 MB.");
      const backup=await parseStudyRecovery(file,userId);
      if(currentOwner.current!==userId)throw Error("Your profile changed. Reopen the backup.");
      const categories=backup.categories;
      setIncoming(backup);setRestore(categories);setPreview(previewStudyRecovery(localStorage,userId,backup,new Set(categories)));
    }catch(error){setNotice(error instanceof Error?error.message:"Could not read the backup.");}
    finally{setBusy(false);}
  }
  function changeRestore(category:RecoveryCategory){
    if(!incoming||!ready)return;
    const next=toggle(restore,category);setRestore(next);setPreview(undefined);setNotice("");
    try{setPreview(previewStudyRecovery(localStorage,userId,incoming,new Set(next)));}catch(error){setNotice(error instanceof Error?error.message:"Could not preview the restore.");}
  }
  async function apply(){
    if(!preview||!incoming||!ready||busy||currentOwner.current!==userId)return;
    setBusy(true);setNotice("");
    try{
      const result=await applyStudyRecovery(localStorage,userId,preview);
      // Same-document data subscribers (a native storage event is normally only
      // sent to other tabs). Call each existing change signal too.
      window.dispatchEvent(new StorageEvent("storage",{key:null}));
      for(const name of ["elevateu:study-planner","elevateu:question-scores-changed","elevateu:saved-question-refs-changed","elevateu:qbank-answers-changed","elevateu:revision-shortcuts","elevateu:practice-resume"])window.dispatchEvent(new Event(name));
      setIncoming(undefined);setPreview(undefined);setRestore([]);
      setNotice(result.sidecars?.failures? `Restored the selected saved records. ${result.sidecars.failures} Notebook attachment or board items couldn’t be copied. Keep the backup and use Notebook’s own recovery tools for those items.`:
        "Restore finished. Existing conflicting records were kept; Notebook pages were added as copies.");
    }catch(error){setPreview(undefined);setNotice(error instanceof Error?error.message:"Restore could not finish.");}
    finally{setBusy(false);}
  }
  return <section className="hub-card mb-4 p-4 sm:p-5" aria-label="Study Desk backup and recovery">
    <h3 className="font-bold">Study Desk backup & recovery</h3>
    <p className="mt-1 text-sm text-secondary">Save your private work in one file, then restore selected categories into this same profile. This is a manual backup, not cloud sync. Only saved work is included; protected ElevateU resources stay as links.</p>
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <fieldset disabled={!ready||busy} className="rounded-xl border border-[var(--surface-border)] p-3 disabled:opacity-60">
        <legend className="px-1 font-semibold">Create a recovery file</legend>
        {recoveryCategories.map(category=><label key={category} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={selected.includes(category)} onChange={()=>setSelected(toggle(selected,category))}/>{recoveryLabels[category]}</label>)}
        <button type="button" className="hub-soft mt-2 min-h-11 disabled:opacity-50" disabled={!selected.length} onClick={download}>Download backup</button>
      </fieldset>
      <fieldset disabled={!ready||busy} className="rounded-xl border border-[var(--surface-border)] p-3 disabled:opacity-60">
        <legend className="px-1 font-semibold">Restore from a backup</legend>
        <label className="block text-sm font-semibold" htmlFor="study-recovery-file">Choose your recovery file</label>
        <input id="study-recovery-file" className="mt-2 w-full min-h-11 text-sm" type="file" accept=".eubackup,application/octet-stream" onChange={event=>{const file=event.target.files?.[0];if(file)void open(file);event.target.value="";}}/>
        {incoming&&<div className="mt-3 space-y-2">
          <p className="text-sm text-secondary">Backup dated {new Date(incoming.exportedAt).toLocaleString("en-GB")}. Current records win on conflicts; Notebook pages are copied rather than overwritten.</p>
          {incoming.categories.map(category=><label className="flex min-h-11 items-start gap-2 text-sm" key={category}><input className="mt-1" type="checkbox" checked={restore.includes(category)} onChange={()=>changeRestore(category)}/><span>{recoveryLabels[category]}{preview&&<span className="block text-xs text-secondary">{preview.counts[category].added} to add · {preview.counts[category].identical} already present · {preview.counts[category].kept} conflicts kept</span>}</span></label>)}
          {preview?<button type="button" disabled={!restore.length||!preview.writes.size} className="hub-soft min-h-11 disabled:opacity-50" onClick={apply}>Restore selected work</button>:<button type="button" className="hub-soft min-h-11" onClick={()=>{try{setPreview(previewStudyRecovery(localStorage,userId,incoming,new Set(restore)));setNotice("");}catch(error){setNotice(error instanceof Error?error.message:"Could not preview.");}}}>Refresh restore preview</button>}
          <button type="button" className="hub-soft ml-2 min-h-11" onClick={()=>{setIncoming(undefined);setPreview(undefined);setRestore([]);}}>Cancel</button>
        </div>}
      </fieldset>
    </div>
    <p className="mt-2 text-sm text-secondary" role="status">{busy?"Working…":notice}</p>
  </section>;
}
