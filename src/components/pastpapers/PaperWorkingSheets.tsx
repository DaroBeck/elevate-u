"use client";

import {useState} from "react";
import {ExamMarkup} from "./ExamMarkup";
import {workingSheetLimit,type PaperWorking} from "@/lib/paperWorking";

export function PaperWorkingSheets({sheets,onChange,locked,status}:{
  sheets:PaperWorking[];onChange:(sheets:PaperWorking[])=>boolean;locked:boolean;status:string;
}){
  const [selected,setSelected]=useState("");
  const [label,setLabel]=useState("");
  const active=sheets.find(x=>x.id===selected)??sheets[0];
  return <details className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
    <summary className="cursor-pointer text-sm font-semibold">Draw or annotate your working</summary>
    <p className="my-2 text-xs text-secondary">Use a separate sheet for any question. Drawings stay beside the question paper; they don’t alter the PDF.</p>
    {!locked && <form className="flex flex-wrap items-end gap-2" onSubmit={e=>{
      e.preventDefault(); if(!label.trim())return;
      const id=crypto.randomUUID();
      if(onChange([...sheets,{id,label:label.trim(),marks:[]}])){setSelected(id);setLabel("");}
    }}>
      <label className="grid gap-1 text-sm">Sheet name <input maxLength={100} required placeholder="e.g. Question 4(b)" value={label} onChange={e=>setLabel(e.target.value)} className="min-h-11 min-w-0 rounded border border-[var(--surface-border)] bg-primary px-2"/></label>
      <button disabled={sheets.length>=workingSheetLimit} className="min-h-11 rounded border border-[var(--surface-border)] px-3 text-sm disabled:opacity-50">Add working sheet</button>
      {sheets.length>=workingSheetLimit&&<p className="text-xs">This attempt already has {workingSheetLimit} sheets.</p>}
    </form>}
    {locked && !sheets.length && <p className="text-xs text-secondary">No working sheets were saved for this attempt.</p>}
    {active && <>
      <label className="my-2 grid gap-1 text-sm">Working sheet
        <select value={active.id} onChange={e=>setSelected(e.target.value)} className="min-h-11 w-full rounded border border-[var(--surface-border)] bg-primary px-2">
          {sheets.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </label>
      <ExamMarkup key={active.id} marks={active.marks} disabled={locked} onChange={marks=>onChange(sheets.map(s=>s.id===active.id?{...s,marks}:s))}/>
    </>}
    <p role="status" className="mt-2 text-xs text-secondary">{status}</p>
  </details>;
}
