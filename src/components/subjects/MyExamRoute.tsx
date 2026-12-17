"use client";
import Link from "next/link";
import { Save, CalendarDays, FileText, Route } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { useStudy } from "@/components/study/studyStorage";
import { exactSetupSpecification } from "@/lib/studySubjectDefaults";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { componentCode, examRoutePaperCodes, meiAPath, meiCodes, meiRouteKind, type SavedExamRoute } from "@/lib/myExamRoute";
import { saveExamRoute, useExamRoutes } from "@/lib/myExamRouteBrowser";
import type { ExamRouteVariant } from "@/lib/myExamRouteCatalogue";
import { aqaHistoryPath } from "@/lib/myExamRouteAqaHistory";

const subscribeHydration=()=>()=>{};
const clientReady=()=>true;
const serverReady=()=>false;

type DateEntry={date:string;session:"AM"|"PM";codes:string[];source?:string};
const panel="min-w-0 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-5";
const select="min-h-11 w-full min-w-0 rounded-lg border border-[var(--surface-border-strong)] bg-primary px-2 text-base";
const button="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--surface-border-strong)] px-3 text-sm font-semibold hover:border-accent focus-visible:outline-2 focus-visible:outline-accent";
const ukDate=(date:string)=>new Intl.DateTimeFormat("en-GB",{dateStyle:"long",timeZone:"Europe/London"}).format(new Date(date+"T12:00:00Z"));

export function MyExamRoute({path,userId,variants,dates}:{path:string;userId:string;variants:ExamRouteVariant[];dates:readonly DateEntry[]}) {
  const saved=useExamRoutes(userId)[path];
  const ready=useSyncExternalStore(subscribeHydration,clientReady,serverReady);
  const [feedback,setFeedback]=useState("");
  const pinned=useStudy().subjects.find(subject=>subject.path===path)?.defaults;
  const matched=exactSetupSpecification(variants.map(v=>({code:v.code,name:v.name})),pinned?.specCode,pinned?.format,pinned?.tier);
  const initialId=variants.find(v=>v.code===matched?.code)?.id;
  const valid=saved&&variants.some(v=>v.id===saved.variant)?saved:undefined;
  function onSave(value:SavedExamRoute|undefined){
    const success=saveExamRoute(userId,path,value);
    setFeedback(success?value?"Exam route saved on this device.":"Saved exam route removed.":"This browser could not save your exam route.");
  }
  return <div className="grid gap-4">
    <fieldset className="contents" disabled={!ready} aria-busy={!ready}>
      <ExamRouteDraft key={valid?JSON.stringify(valid):initialId??"not-saved"} {...{path,variants,dates,onSave,initialId}} saved={valid}/>
    </fieldset>
    <p role="status" className={feedback?"text-sm font-semibold text-accent":"sr-only"}>{feedback}</p>
  </div>;
}
function ExamRouteDraft({path,variants,dates,saved,onSave,initialId}:{path:string;variants:ExamRouteVariant[];dates:readonly DateEntry[];saved?:SavedExamRoute;initialId?:string;onSave:(draft?:SavedExamRoute)=>void}){
  const [id,setId]=useState(saved?.variant??initialId??(variants.length===1?variants[0].id:""));
  const [chosen,setChosen]=useState<string[]>(saved?.papers??[]);
  const [notes,setNotes]=useState<Record<string,string>>(saved?.choices??{});
  const variant=variants.find(v=>v.id===id);
  const model=meiCodes[path];
  const history=path===aqaHistoryPath;
  const stableNotes=Object.fromEntries((variant?.groups??[]).flatMap(group=>group.choices.some(choice=>choice.id===notes[group.id])?[[group.id,notes[group.id]]]:[]));
  const draft:SavedExamRoute={version:1,variant:id,papers:chosen,choices:stableNotes};
  const route=meiRouteKind(path,chosen);
  const activeCodes=examRoutePaperCodes(path,saved);
  const draftCodes=examRoutePaperCodes(path,draft);
  const papers=model?[...(variant?.assessments??[])].filter(a=>a.code && (componentCode(a.code)===model.core || draftCodes?.has(componentCode(a.code)))):variant?.assessments??[];
  const total=papers.length>1&&papers.every(p=>typeof p.minutes==="number")?papers.reduce((sum,p)=>sum+(p.minutes??0),0):undefined;
  const dirty=Boolean(variant&&(JSON.stringify(draft)!==JSON.stringify(saved)));
  const checkedNames=variant?.groups.flatMap(g=>g.choices.filter(c=>c.id===stableNotes[g.id]).map(c=>c.label))??[];
  return <>
    <section className={panel} aria-labelledby="my-exam-setup">
      <h2 id="my-exam-setup" className="flex items-center gap-2 text-xl font-bold"><Route className="size-5 text-accent" aria-hidden="true"/>Your exam setup</h2>
      <p className="mt-1 text-sm text-secondary">Use your school’s entry details to check your papers, timings and marks. This doesn’t change your exam entry or your saved tier.</p>
      {variants.length>1&&<label className="mt-4 grid max-w-xl gap-1 text-sm font-semibold">Specification
        <select className={select} value={id} onChange={e=>{setId(e.target.value);setChosen([]);setNotes({});}}>
          <option value="">Choose your specification</option>
          {variants.map(v=><option value={v.id} key={v.id}>{v.name}{v.code?" · "+v.code:""}</option>)}
        </select>
      </label>}
      {!variants.length&&<p className="mt-3 text-sm text-secondary">Verified component details aren’t listed for this course yet. Check the specification or your school timetable.</p>}
      {variant&&<div className="mt-4 space-y-4">
        <p className="text-sm font-semibold">{variant.name}{variant.code?" · "+variant.code:""}</p>
        {model&&<fieldset className="min-w-0 rounded-xl border border-[var(--surface-border)] p-3">
          <legend className="px-1 text-sm font-bold">Optional papers you’re taking</legend>
          <p className="text-xs leading-relaxed text-secondary">{path===meiAPath?"Take Core Pure and at least one valid combination: Mechanics Major and a minor, Statistics Major and a minor, or three minors. You can enter extra valid options. You can’t mix both majors or take the major and minor of the same specialism.":"Take Core Pure and at least two optional papers."}</p>
          <div className="mt-2 grid gap-1 sm:grid-cols-2">{variant.assessments.filter(a=>a.code&&model.options.includes(componentCode(a.code))).map(a=>{
            const code=componentCode(a.code!);
            return <label className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm hover:bg-white/5" key={code}>
              <input type="checkbox" className="size-4 shrink-0 accent-accent" checked={chosen.includes(code)} onChange={e=>setChosen(e.target.checked?[...chosen,code]:chosen.filter(c=>c!==code))}/>
              <span className="min-w-0 break-words">{a.label} <span className="text-xs text-secondary">· {code}</span></span>
            </label>;
          })}</div>
          {path===meiAPath&&<p className="mt-1 text-xs text-secondary">Y436 has its final assessment in summer 2028.</p>}
          <p className="mt-2 text-sm font-semibold text-accent" role="status">{route??"Select a valid combination to save your route."}</p>
        </fieldset>}
        {variant.groups.length>0&&<div className="grid gap-3 sm:grid-cols-2">
          {variant.groups.map(g=><label key={g.id} className="grid min-w-0 content-start gap-1 text-sm font-semibold">{g.label}
            {g.note&&<span className="font-normal text-xs text-secondary">{g.note}</span>}
            <select className={select} value={notes[g.id]??""} onChange={e=>{const value=e.target.value;setNotes(current=>({...current,[g.id]:value}));}}>
              <option value="">Not selected</option>
              {g.choices.map(c=><option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>)}
        </div>}
        {variant.groups.length>0&&!model&&<p className="text-xs text-secondary">{history ? "Choose all four sections to filter option papers in Past Papers. The two exam dates are the same for every topic combination."
          : "Text and topic choices help you remember what to prepare. They don’t filter out whole papers or change timetable entries."}</p>}
        {(model||variants.length>1||variant.groups.length>0)&&<div className="flex flex-wrap gap-2">
          <button type="button" onClick={()=>onSave(draft)} disabled={!dirty||(Boolean(model)&&!route)} className={button+" border-accent/50 text-accent disabled:opacity-50"}><Save className="size-4" aria-hidden="true"/>{!dirty&&saved?"Exam route saved":"Save exam route"}</button>
          {saved&&<button type="button" className={button} onClick={()=>onSave()}>Clear saved route</button>}
        </div>}
      </div>}
    </section>
    <section className={panel} aria-labelledby="my-exam-papers">
      <h2 id="my-exam-papers" className="text-lg font-bold">{draftCodes?"Your selected papers":"Assessment components"}</h2>
      {total!==undefined&&draftCodes&&<p className="mt-1 text-sm text-secondary">{papers.length} papers · {Math.floor(total/60)}h {total%60}m total written time</p>}
      {checkedNames.length>0&&<p className="mt-2 break-words text-sm text-secondary">{checkedNames.join(" · ")}</p>}
      {model&&!draftCodes&&<p className="mt-1 text-sm text-secondary">Core Pure is compulsory. Add your optional papers above.</p>}
      {!model&&variant&&<p className="mt-1 text-sm text-secondary">These are the components listed in the specification. If it offers routes or coursework choices, confirm which apply to you before planning around them.</p>}
      {papers.length>0?<ul className="mt-3 grid gap-2 sm:grid-cols-2">{papers.map(p=>{
        const code=p.code ? componentCode(p.code) : history && /^paper-[12]$/.test(p.id) ? "8145/"+p.id.slice(-1) : undefined;
        const entries=code?dates.filter(d=>d.codes.some(c=>componentCode(c)===code)):[];
        const unique=new Set(entries.map(d=>d.date+":"+d.session));
        const date=unique.size===1?entries[0]:undefined;
        return <li key={p.id} className="min-w-0 rounded-xl border border-[var(--surface-border)] p-3">
          <h3 className="break-words text-sm font-semibold">{p.label}</h3>
          <p className="mt-1 text-xs text-secondary">{[p.code,p.minutes!==undefined?p.minutes+" min":undefined,p.marks!==undefined?p.marks+" marks":undefined,p.weight].filter(Boolean).join(" · ")}</p>
          {date&&<p className="mt-1 text-xs">{ukDate(date.date)} · {date.session}{date.source&&<> · <DocumentLink href={date.source} className="text-accent underline">Board timetable</DocumentLink></>}</p>}
        </li>;
      })}</ul>:<p className="mt-2 text-sm text-secondary">{variants.length&&!variant?"Choose a specification to see its components.":"No component breakdown listed yet."}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {activeCodes&&<Link className={button+" text-accent"} href={path+"/past-papers?myRoute=1"}><FileText className="size-4" aria-hidden="true"/>Past papers for my route</Link>}
        <Link className={button} href={path+"/past-papers"}>Full past-paper archive</Link>
        <Link className={button} href="/hub?view=exams"><CalendarDays className="size-4" aria-hidden="true"/>Exam Runway</Link>
      </div>
      {activeCodes&&<p className="mt-2 text-xs text-secondary">{history
        ? "Both official exam dates are shown in Exam Runway when this course is in My Subjects."
        : "If this course is in My Subjects, your verified optional entries are picked up in Exam Runway. Your manual exam details aren’t changed."}</p>}
    </section>
    {Boolean(variant?.sources.length)&&<details className={panel}>
      <summary className="cursor-pointer text-sm font-semibold">Sources</summary>
      <ul className="mt-2 space-y-1 text-sm text-accent">{[...new Map(variant!.sources.map(s=>[s.href,s])).values()].map(s=><li key={s.href}><DocumentLink href={s.href} className="underline">{s.label}</DocumentLink></li>)}</ul>
    </details>}
  </>;
}
