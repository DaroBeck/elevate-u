"use client";

import Link from "next/link";
import { checklistPracticeHref, checklistTopicCodes } from "@/lib/checklistPractice";
import { useEffect, useState, useSyncExternalStore } from "react";
import { notebookCaptureHref } from "@/lib/notebookContext";
import { rememberExactStudy } from "@/components/study/ExactResume";
import { ChevronDown } from "lucide-react";
import { PrintSheetButton, printStyles as ps } from "./PrintSheet";
import { scopedStudyKey, studyScopeChanged } from "@/lib/accountStudyScope";
import type { ChecklistExtras } from "@/lib/checklistOutlines";
import type { buildBankOutline, BankTopic } from "@/lib/questionBank";

type Rating = "practice" | "learning" | "confident";
type Filter = "all" | "work" | "unrated";
const rag: { value: Rating; short: string; label: string; on: string; dot: string }[] = [
  { value: "practice", short: "R", label: "Needs work", on: "border-red-500 bg-red-500 text-white", dot: "bg-red-500" },
  { value: "learning", short: "A", label: "Getting there", on: "border-amber-400 bg-amber-400 text-black", dot: "bg-amber-400" },
  { value: "confident", short: "G", label: "Confident", on: "border-emerald-500 bg-emerald-500 text-white", dot: "bg-emerald-500" },
];
const isRating = (value: unknown): value is Rating => value === "practice" || value === "learning" || value === "confident";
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
export function LearningChecklist({coursePath,outlines,indexedTopicCodes=[], extras={}, title="Learning Checklist", eyebrow}:{
  coursePath:string; indexedTopicCodes?:string[]; extras?:ChecklistExtras; outlines:ReturnType<typeof buildBankOutline>;
  title?:string; eyebrow?:string;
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
  const [filter,setFilter]=useState<Filter>("all");
  const [saveError,setSaveError]=useState(false);
  const key=()=>scopedStudyKey("elevateu:subject-checklist:v1:"+coursePath);
  const raw=useSyncExternalStore(subscribe,()=>{
    try {return window.localStorage.getItem(key()) ?? "{}";} catch {return "{}";}
  },()=>"{}");
  const ratings:Record<string,Rating>={};
  try {
    const value:unknown=JSON.parse(raw);
    if(value&&typeof value==="object"&&!Array.isArray(value)) for(const [id,rating] of Object.entries(value)) if(isRating(rating)) ratings[id]=rating;
  } catch { /* no saved ratings */ }
  const outline=outlines.find(o=>o.id===selected)??outlines[0];
  const groups=outline ? sections(outline,extras) : [];
  const all=groups.flatMap(g=>g.rows);
  const count=(list:Row[],rating:Rating)=>list.filter(row=>ratings[row.id]===rating).length;
  function rate(row:Row,value:Rating) {
    const next={...ratings};
    if(next[row.id]===value) delete next[row.id];
    else next[row.id]=value;
    try { window.localStorage.setItem(key(),JSON.stringify(next)); setSaveError(false); window.dispatchEvent(new Event(change)); } catch {setSaveError(true);}
    rememberExactStudy("checklist",coursePath+"/learning-checklist",row.id,row.title+" checklist");
  }
  const shows=(row:Row)=>filter==="all" || (filter==="unrated" ? !ratings[row.id] : ratings[row.id]==="practice"||ratings[row.id]==="learning");
  if (!all.length) return <p className="mt-6 rounded-xl border border-[var(--surface-border)] p-4 text-sm text-secondary">A topic outline isn’t available for this course yet.</p>;
  const rated=all.filter(row=>ratings[row.id]).length;
  const filters:[Filter,string][]=[["all","All topics"],["work","To work on"],["unrated","Not rated"]];
  return <section className="mt-6 grid gap-4" aria-label="Your checklist">
    <div className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold" aria-live="polite">{rated} of {all.length} topics rated</p>
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-secondary">
            {rag.map(r=><span key={r.value} className="inline-flex items-center gap-1.5"><span className={"size-2.5 rounded-full "+r.dot} aria-hidden="true"/>{count(all,r.value)} {r.label.toLowerCase()}</span>)}
          </p>
        </div>
        <PrintSheetButton title={title} eyebrow={[eyebrow, outlines.length>1 || !eyebrow ? outline.label : ""].filter(Boolean).join(" · ")} description="Red, amber, green: tick a box for each topic as you revise. Boxes already filled show your ratings on ElevateU."
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold text-accent hover:border-accent">
          {()=><ChecklistPrint groups={groups} ratings={ratings} />}
        </PrintSheetButton>
      </div>
      <Progress rows={all} ratings={ratings} className="mt-3 h-2" />
      {outlines.length>1 && <label className="mt-4 grid max-w-md gap-1 text-sm font-medium">Course option
        <select className="min-h-11 w-full rounded-lg border border-[var(--surface-border)] bg-primary-light px-3" value={outline.id} onChange={e=>{setSelected(e.target.value);setResumeTopic("");setFilter("all");}}>
          {outlines.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
      </label>}
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div role="group" aria-label="Show" className="inline-flex rounded-lg border border-[var(--surface-border)] bg-primary p-1">
          {filters.map(([value,label])=><button key={value} type="button" aria-pressed={filter===value} onClick={()=>setFilter(value)}
            className="min-h-9 rounded-md px-3 text-sm font-semibold text-secondary hover:text-foreground aria-pressed:bg-accent/15 aria-pressed:text-accent">{label}</button>)}
        </div>
        <p className="text-xs text-secondary">Tap R, A or G for each topic. Tap it again to clear.</p>
      </div>
      {count(all,"practice")>0 && <p className="mt-3 text-sm text-secondary">Stuck on a red topic? <Link className="font-semibold text-accent underline" href={"/tuition?"+new URLSearchParams({course:coursePath,topics:all.filter(row=>ratings[row.id]==="practice").slice(0,5).map(row=>row.title).join(", ")})}>Ask about tuition</Link> with a subject specialist.</p>}
      {saveError && <p role="alert" className="mt-2 text-sm">This browser couldn’t save your rating.</p>}
    </div>
    {filter!=="all" && !all.some(shows) && <p role="status" className="text-sm text-secondary">{filter==="work" ? "Nothing marked red or amber yet." : "Every topic has a rating."}</p>}
    {groups.map(group=>{
      const visible=group.rows.filter(shows);
      if(!visible.length)return null;
      const done=count(group.rows,"confident");
      return <details key={outline.id+group.id+filter} open={filter!=="all" || visible.some(r=>r.id===resumeTopic) || undefined} className="group rounded-xl border border-[var(--surface-border)] bg-[var(--surface)]">
        <summary className="flex min-h-12 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1.5 p-3 font-semibold [&::-webkit-details-marker]:hidden">
          <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
          <span className="min-w-0 flex-1">{group.title}</span>
          <span className="flex items-center gap-2 text-xs font-normal text-secondary">
            <Progress rows={group.rows} ratings={ratings} className="hidden h-1.5 w-24 sm:flex" />
            {done}/{group.rows.length} confident
          </span>
        </summary>
        <ul className="divide-y divide-[var(--surface-border)] border-t border-[var(--surface-border)]">
          {visible.map(row=>{
            const rating=ratings[row.id];
            const needsWork=rating==="practice"||rating==="learning";
            const href=needsWork ? checklistPracticeHref(coursePath,outline.id,row.groupId,row.topicId,row.codes,indexedCodes) : undefined;
            const tint=rating==="practice" ? "border-l-red-500" : rating==="learning" ? "border-l-amber-400" : rating==="confident" ? "border-l-emerald-500" : "border-l-transparent";
            return <li key={row.id} id={"checklist-"+row.id} className={"flex flex-wrap items-center gap-x-3 gap-y-1.5 border-l-4 py-2 pr-3 "+tint+(row.depth ? " pl-7" : " pl-3")}>
              <span className={"min-w-0 flex-1 text-sm "+(row.depth ? "text-secondary" : "font-medium")}>{row.title}
                {needsWork && <> {href ? <Link className="ml-1 whitespace-nowrap text-xs font-semibold text-accent underline" href={href}>Practise<span className="sr-only">: {row.title}</span></Link>
                  : <Link className="ml-1 whitespace-nowrap text-xs text-accent underline" href={coursePath+"/past-papers"}>Past papers<span className="sr-only"> for {row.title}</span></Link>}</>}
              </span>
              <Link className="inline-flex min-h-11 items-center rounded-md px-2 text-xs font-semibold text-accent hover:bg-accent/10 print:hidden" aria-label={`Take a note on ${row.title}`}
                href={notebookCaptureHref(coursePath+"/learning-checklist?"+new URLSearchParams({topic:row.id}),row.title)} prefetch={false}>Note</Link>
              <span role="group" aria-label={row.title+" confidence"} className="flex shrink-0 gap-1">
                {rag.map(r=><button key={r.value} type="button" aria-pressed={rating===r.value} title={r.label} onClick={()=>rate(row,r.value)}
                  className={"grid size-9 place-items-center rounded-md border text-xs font-bold transition-colors "+(rating===r.value ? r.on : "border-[var(--surface-border)] text-secondary hover:border-[var(--surface-border-strong)] hover:text-foreground")}>
                  {r.short}<span className="sr-only">: {r.label}</span>
                </button>)}
              </span>
            </li>;})}
        </ul>
      </details>;
    })}
  </section>;
}

function Progress({rows,ratings,className}:{rows:Row[];ratings:Record<string,Rating>;className:string}) {
  const total=rows.length||1;
  const part=(rating:Rating)=>rows.filter(row=>ratings[row.id]===rating).length/total*100+"%";
  return <span className={"flex overflow-hidden rounded-full bg-[var(--surface-border)] "+className} aria-hidden="true">
    <span className="bg-emerald-500" style={{width:part("confident")}} />
    <span className="bg-amber-400" style={{width:part("learning")}} />
    <span className="bg-red-500" style={{width:part("practice")}} />
  </span>;
}

function ChecklistPrint({groups,ratings}:{groups:Section[];ratings:Record<string,Rating>}) {
  const box=(row:Row,rating:Rating,tone:string)=><td className={ps.box+" "+tone}><span data-on={ratings[row.id]===rating || undefined} /></td>;
  return <table>
    <thead><tr><th>Topic</th><th className={ps.box}>R</th><th className={ps.box}>A</th><th className={ps.box}>G</th><th className={ps.notes}>Notes</th></tr></thead>
    {groups.map(group=><tbody key={group.id}>
      <tr className={ps.group}><td colSpan={5}>{group.title}</td></tr>
      {group.rows.map(row=><tr key={row.id} className={row.depth ? ps.sub : undefined}>
        <td>{row.title}</td>{box(row,"practice",ps.red)}{box(row,"learning",ps.amber)}{box(row,"confident",ps.green)}<td />
      </tr>)}
    </tbody>)}
  </table>;
}
