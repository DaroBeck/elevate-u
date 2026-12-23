"use client";

import {useState} from "react";
import {createSupporterBrief,type SupporterChoices,type SupporterGrade} from "@/lib/schoolSupporterBrief";
import type {SchoolAgendaItem} from "@/lib/studyPlannerAssistant";

const button="min-h-11 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold text-accent hover:underline disabled:opacity-50";
export function SchoolSupporterBriefing({today,agenda,grades=[]}:{
  today:string;agenda:readonly SchoolAgendaItem[];grades?:readonly SupporterGrade[];
}){
  const [choices,setChoices]=useState<SupporterChoices>({schedule:true,details:false,grades:false});
  const [status,setStatus]=useState("");
  const preview=createSupporterBrief(today,agenda,grades,choices);
  const empty=!preview||!choices.schedule&&!choices.grades;
  function download(){
    if(empty)return;
    try{
      const url=URL.createObjectURL(new Blob([preview+"\n"],{type:"text/plain;charset=utf-8"}));
      const link=document.createElement("a");
      link.href=url; link.download="weekly-supporter-briefing.txt";
      link.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      setStatus("Download requested. Nothing was sent.");
    }catch{setStatus("Couldn’t download; you can copy the preview.");}
  }
  function print(){
    if(empty)return;
    const frame=document.createElement("iframe");
    frame.title="Print supporter briefing";
    frame.setAttribute("aria-hidden","true");
    frame.style.cssText="position:fixed;width:0;height:0;border:0;inset:auto 0 0 auto";
    document.body.appendChild(frame);
    try{
      const doc=frame.contentDocument, target=frame.contentWindow;
      if(!doc?.body||!target)throw new Error();
      doc.title="Weekly supporter briefing";
      const body=doc.createElement("pre");
      body.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere;font:12pt/1.5 system-ui;color:#111";
      body.textContent=preview;
      doc.body.replaceChildren(body);
      target.addEventListener("afterprint",()=>frame.remove(),{once:true});
      window.setTimeout(()=>frame.remove(),120_000);
      target.focus();target.print();
      setStatus("Print dialog requested. Nothing was sent.");
    }catch{frame.remove();setStatus("Couldn’t open printing here. Try downloading instead.");}
  }
  return <details id="supporter-briefing" className="hub-card scroll-mt-28 space-y-3 p-4 sm:p-5">
    <summary className="min-h-9 cursor-pointer font-bold">Weekly supporter briefing</summary>
    <p className="text-sm text-secondary">Prepare a copy for someone you trust. Nothing is shared automatically. Private notes and teacher messages are never included.</p>
    <fieldset className="space-y-1 text-sm">
      <legend className="font-semibold">Include in this copy</legend>
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={choices.schedule} onChange={e=>setChoices({...choices,schedule:e.target.checked,details:e.target.checked?choices.details:false})}/> Counts of pending school commitments</label>
      <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={choices.details} disabled={!choices.schedule} onChange={e=>setChoices({...choices,details:e.target.checked})}/> Titles, dates and times of school commitments</label>
      {grades.length>0&&<label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={choices.grades} onChange={e=>setChoices({...choices,grades:e.target.checked})}/> Grade summaries</label>}
    </fieldset>
    <section aria-label="Exact print and download preview"><h3 className="font-semibold">Preview</h3>
      <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[var(--surface-border)] bg-primary p-3 text-sm">{preview||"No valid briefing week."}</pre>
    </section>
    <div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={empty} onClick={print}>Print this briefing</button>
      <button type="button" className={button} disabled={empty} onClick={download}>Download text copy</button></div>
    <p role="status" className="text-sm text-secondary">{status}</p>
  </details>;
}
