"use client";

import Link from "next/link";
import { checklistPracticeHref, checklistTopicCodes } from "@/lib/checklistPractice";
import { useEffect, useState, useSyncExternalStore } from "react";
import { rememberExactStudy } from "@/components/study/ExactResume";
import { ChevronDown } from "lucide-react";
import { scopedStudyKey, studyScopeChanged } from "@/lib/accountStudyScope";
import type { ChecklistExtras } from "@/lib/checklistOutlines";
import type { buildBankOutline, BankTopic } from "@/lib/questionBank";

type Rating = "practice" | "confident";
type Row = { id:string; title:string; depth:number; topicId:string; groupId:string; codes:string[] };
type Section = { id:string; title:string; rows:Row[] };
const change = "elevateu:subject-checklist";
function subscribe(callback: () => void) {
  for (const event of [change, "storage", studyScopeChanged]) window.addEventListener(event,callback);
  return () => { for (const event of [change, "storage", studyScopeChanged]) window.removeEventListener(event,callback); };
}
function rows(topic: BankTopic, ancestry: string[], extras:ChecklistExtras, depth=0):Row[] {
  const path=[...ancestry, topic.id];
  const id=JSON.stringify(path), meta={topicId:topic.id,groupId:ancestry[1],codes:checklistTopicCodes(topic)};
  return [{id,title:topic.title,depth,...meta},...(topic.children??[]).flatMap(child=>rows(child,path,extras,depth+1)),
    ...(extras[id]??[]).map(skill=>({...skill,depth:depth+1,...meta,codes:[]}))];
}
function sections(outline: ReturnType<typeof buildBankOutline>[number], extras:ChecklistExtras): Section[] {
  if (outline.groups.length===1 && outline.groups[0].topics.some(t=>t.children?.length)) {
    const group=outline.groups[0];
    return group.topics.map(topic=>({id:topic.id,title:topic.title,rows:rows(topic,[outline.id,group.id],extras)}));
  }
  return outline.groups.map(group=>({id:group.id,title:group.title,rows:group.topics.flatMap(topic=>rows(topic,[outline.id,group.id],extras))}));
}
export function LearningChecklist({coursePath,outlines,indexedTopicCodes=[], extras={}}:{
  coursePath:string; indexedTopicCodes?:string[]; extras?:ChecklistExtras; outlines:ReturnType<typeof buildBankOutline>;
}) {
  const indexedCodes=new Set(indexedTopicCodes);
  const [selected,setSelected]=useState(outlines[0]?.id ?? "");
  const [resumeTopic,setResumeTopic]=useState("");
  useEffect(()=>{
    const id=new URLSearchParams(window.location.search).get("topic");
    const option=id&&outlines.find(o=>sections(o,extras).some(group=>group.rows.some(row=>row.id===id)));
    if(option&&id){
      // eslint-disable-next-line react-hooks/set-state-in-effect -- exact selection is a browser URL parameter
      setSelected(option.id);
      setResumeTopic(id);
      requestAnimationFrame(()=>document.getElementById("checklist-"+id)?.scrollIntoView({block:"center"}));
    }
  // Only hydrate the exact resume target once; manual selection remains in control.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  const [review,setReview]=useState(false);
  const [saveError,setSaveError]=useState(false);
  const key=()=>scopedStudyKey("elevateu:subject-checklist:v1:"+coursePath);
  const raw=useSyncExternalStore(subscribe,()=>{
    try {return window.localStorage.getItem(key()) ?? "{}";} catch {return "{}";}
  },()=>"{}");
  let ratings:Record<string,Rating>={};
  try {const value:unknown=JSON.parse(raw);if(value&&typeof value==="object"&&!Array.isArray(value)) ratings=value as Record<string,Rating>;} catch { /* no saved ratings */ }
  const outline=outlines.find(o=>o.id===selected)??outlines[0];
  const groups=outline ? sections(outline,extras) : [];
  const all=groups.flatMap(g=>g.rows);
  const confident=all.filter(row=>ratings[row.id]==="confident").length;
  const practice=all.filter(row=>ratings[row.id]==="practice").length;
  function rate(id:string,value:string) {
    const next={...ratings};
    if(value==="practice"||value==="confident") next[id]=value;
    else delete next[id];
    try { window.localStorage.setItem(key(),JSON.stringify(next)); setSaveError(false); window.dispatchEvent(new Event(change)); } catch {setSaveError(true);}
  }
  if (!all.length) return <p className="mt-6 rounded-xl border border-[var(--surface-border)] p-4 text-sm text-secondary">A topic outline isn’t available for this course yet.</p>;
  return <section className="mt-6 grid gap-4" aria-label="Your checklist">
    <div className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
      {outlines.length>1 && <label className="mb-3 grid max-w-md gap-1 text-sm font-medium">Course option
        <select className="min-h-11 w-full rounded-lg border border-[var(--surface-border)] bg-primary-light px-3" value={outline.id} onChange={e=>{setSelected(e.target.value);setResumeTopic("");setReview(false);}}>
          {outlines.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </label>}
      <p className="font-semibold" aria-live="polite">{confident} of {all.length} confident · {practice} to revisit</p>
      <p className="mt-1 text-sm text-secondary">Open a section to rate its topics. Your ratings stay in this browser.</p>
      <button type="button" aria-pressed={review} onClick={()=>setReview(!review)} className="mt-2 min-h-11 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold text-accent">{review ? "Show all topics" : "Needs practice only"}</button>
      <Link className="ml-3 inline-flex min-h-11 items-center text-sm font-semibold text-accent underline" href={coursePath+"/learning-checklist?"+new URLSearchParams({print:"1",variant:outline.id})}>Print / Save as PDF</Link>
      {saveError && <p role="alert" className="text-sm">This browser couldn’t save your rating.</p>}
    </div>
    {review && !practice && <p role="status" className="text-sm text-secondary">No topics marked Needs practice yet.</p>}
    {groups.map(group=>{
      const visible=review ? group.rows.filter(r=>ratings[r.id]==="practice") : group.rows;
      if(!visible.length)return null;
      return <details key={outline.id+group.id+review} open={review || visible.some(r=>r.id===resumeTopic) || undefined} className="group rounded-xl border border-[var(--surface-border)] bg-[var(--surface)]">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 p-3 font-semibold [&::-webkit-details-marker]:hidden">
          <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
          <span className="flex-1">{group.title}</span>
          <span className="text-xs font-normal text-secondary">{group.rows.filter(r=>ratings[r.id]==="confident").length}/{group.rows.length}</span>
        </summary>
        <ul className="divide-y divide-[var(--surface-border)] border-t border-[var(--surface-border)]">
          {visible.map(row=>{
            const href=ratings[row.id]==="practice" ? checklistPracticeHref(coursePath,outline.id,row.groupId,row.topicId,row.codes,indexedCodes) : undefined;
            return <li key={row.id} id={"checklist-"+row.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2">
            <span className={row.depth ? "min-w-0 border-l border-accent/40 pl-3 text-sm" : "min-w-0 text-sm font-medium"}>{row.title}</span>
            <select aria-label={row.title+" confidence"} className="min-h-10 max-w-full rounded-lg border border-[var(--surface-border)] bg-primary-light px-2 text-sm" value={ratings[row.id]??""} onChange={e=>{rate(row.id,e.target.value);rememberExactStudy("checklist",coursePath+"/learning-checklist",row.id,row.title+" checklist");}}>
              <option value="">Not rated</option><option value="practice">Needs practice</option><option value="confident">Confident</option>
            </select>
            {href ? <Link className="min-h-10 content-center text-sm font-semibold text-accent underline" href={href}>Practise this topic<span className="sr-only">: {row.title}</span></Link> :
              ratings[row.id]==="practice" ? <Link className="min-h-10 content-center text-sm text-accent underline" href={coursePath+"/past-papers"}>Browse past papers<span className="sr-only"> for {row.title}</span></Link> : null}
          </li>;})}
        </ul>
      </details>;
    })}
  </section>;
}
