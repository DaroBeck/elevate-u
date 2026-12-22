"use client";

import { BookOpen, Check, FileText, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { collectionStudyMode, privateCollectionHref } from "@/lib/practiceCollections";
import { parsePlanResource, type PlanResource, type PlanResourceOption } from "@/lib/planResourceLinks";
export type PlanStudyResource = PlanResource | {kind:"cards";label:string;href:string};
export type { PlanResource } from "@/lib/planResourceLinks";

type Mode = "free" | PlanStudyResource["kind"];
const tabs = [["topic","Topics"],["paper","Past paper"],["cards","Flashcards"],["free","Free study"]] as const;

export function PlanResourcePicker({coursePath,value,onChange}:{
  coursePath?:string;value?:PlanStudyResource;onChange:(value:PlanStudyResource|undefined)=>void;
}){
  const selected=coursePath?(value?.kind==="cards"&&value.href===coursePath+"/flashcards" ? value : parsePlanResource(value,coursePath)):undefined;
  // A course switch clears the old search UI without trying to update parent state.
  return <CourseResourcePicker key={coursePath??"free"} coursePath={coursePath} value={selected} onChange={onChange} />;
}

function CourseResourcePicker({coursePath,value,onChange}:{
  coursePath?:string;value?:PlanStudyResource;onChange:(value:PlanStudyResource|undefined)=>void;
}){
  const [mode,setMode]=useState<Mode>(value?.kind??"free");
  const [query,setQuery]=useState("");
  const [data,setData]=useState<{key:string; rows:PlanResourceOption[]; failed?:boolean}>();
  const clean=query.trim();
  const key=coursePath&&(mode==="topic"||mode==="paper")?JSON.stringify([coursePath,mode,clean]):"";
  useEffect(()=>{
    if(!key||!coursePath)return;
    const controller=new AbortController();
    const timeout=window.setTimeout(async()=>{
      try{
        const params=new URLSearchParams({course:coursePath,kind:mode,q:clean});
        const response=await fetch("/api/hub/plan-resources?"+params,{signal:controller.signal});
        if(!response.ok)throw new Error();
        const rows=await response.json() as PlanResourceOption[];
        if(!controller.signal.aborted)setData({key,rows:rows.filter(row=>Boolean(parsePlanResource(row,coursePath)))});
      }catch{if(!controller.signal.aborted)setData({key,rows:[],failed:true});}
    },clean?180:0);
    return ()=>{window.clearTimeout(timeout);controller.abort();};
  },[key,coursePath,mode,clean]);

  const current=data?.key===key?data:undefined;
  const searchLabel=mode==="topic"?"Search syllabus topics":"Search past papers";
  return <fieldset className="min-w-0 space-y-2">
    <legend className="mb-2 text-sm font-semibold">What will you work on?</legend>
    <div className="flex flex-wrap gap-1 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] p-1">
      {(value?.kind==="collection"?[...tabs,["collection","Collection"] as const]:tabs).map(([id,label])=><button key={id} type="button" aria-pressed={id===mode} disabled={!coursePath&&id!=="free"}
        className={"min-h-10 flex-1 whitespace-nowrap rounded-md px-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-45 "+(id===mode?"bg-[var(--surface-strong)] text-foreground shadow-sm":"text-secondary hover:text-foreground")}
        onClick={()=>{if(id===mode)return;setMode(id);setQuery("");onChange(id==="cards"&&coursePath?{kind:"cards",label:"Flashcards",href:coursePath+"/flashcards"}:undefined);}}>{label}</button>)}
    </div>
    {!coursePath&&<p className="text-xs text-secondary">Choose a subject to link a topic or paper.</p>}
    {coursePath&&mode==="collection"&&value?.kind==="collection"&&<div className="space-y-2 rounded-lg border border-accent/30 bg-accent/10 p-3 text-sm">
      <div className="flex items-center gap-2"><span className="min-w-0 flex-1 break-words font-semibold">{value.label} · Practice collection</span>
      <button type="button" className="min-h-11 px-2" onClick={()=>{onChange(undefined);setMode("free");}}>Remove</button></div>
      <label className="flex flex-wrap items-center gap-2">Study mode <select className="min-h-11 min-w-0 max-w-full rounded-lg border border-[var(--surface-border)] bg-primary px-2"
        value={collectionStudyMode(new URLSearchParams(value.href.split("?")[1]))??"choose"} onChange={event=>{
          const desired=event.target.value; const id=new URLSearchParams(value.href.split("?")[1]).get("collection");
          const href=id?privateCollectionHref(coursePath,id,desired==="exam"?"exam":desired==="practice"?"practice":undefined):undefined;
          if(href)onChange({...value,href});
        }}><option value="choose">Choose when opening</option><option value="practice">Untimed practice</option><option value="exam">Timed exam</option></select></label>
      <p className="text-xs text-secondary">Your saved mode opens with the exact collection. Nothing starts automatically.</p></div>}
    {coursePath&&mode==="cards"&&<p className="text-xs text-secondary">This block will open the course’s Flashcards page.</p>}
    {coursePath&&(mode==="topic"||mode==="paper")&&<div className="space-y-2">
      {value&&<div className="flex items-center gap-2 rounded-lg border border-accent/30 bg-accent/10 px-3 text-sm">
        {value.kind==="topic"?<BookOpen className="size-4 shrink-0 text-accent" aria-hidden="true"/>:<FileText className="size-4 shrink-0 text-accent" aria-hidden="true"/>}
        <span className="min-w-0 flex-1 break-words font-semibold">{value.label}</span>
        <button type="button" className="flex size-10 shrink-0 items-center justify-center rounded focus-visible:outline-2 focus-visible:outline-accent" aria-label="Remove linked resource" onClick={()=>onChange(undefined)}><X className="size-4" aria-hidden="true"/></button>
      </div>}
      <label className="relative block">
        <span className="sr-only">{searchLabel}</span>
        <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-secondary" aria-hidden="true" />
        <input type="search" value={query} maxLength={100} onChange={event=>setQuery(event.target.value)}
          placeholder={mode==="topic"?"Search topics, e.g. cell structure":"Search by sitting, paper or code"}
          className="min-h-11 w-full rounded-lg border border-[var(--surface-border-strong)] bg-primary pl-9 pr-3 text-sm focus-visible:outline-2 focus-visible:outline-accent"/>
      </label>
      {!current?<p role="status" className="px-1 text-xs text-secondary">Finding {mode==="topic"?"topics":"papers"}…</p>:
        current.failed?<p role="status" className="px-1 text-xs text-secondary">Couldn’t load this list. You can still save the block without a resource.</p>:
        !current.rows.length?<p role="status" className="px-1 text-xs text-secondary">{clean?"No matches. Try a shorter search.":mode==="topic"?"No syllabus topics are listed for this course.":"No question papers are listed for this course."}</p>:
        <ul aria-label={mode==="topic"?"Syllabus topics":"Past papers"} className="max-h-40 overflow-auto rounded-lg border border-[var(--surface-border)]">
          {current.rows.map(row=><li key={row.href} className="border-b border-[var(--surface-border)] last:border-b-0"><button type="button" aria-pressed={row.href===value?.href}
            className="flex min-h-11 w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-[var(--surface)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
            onClick={()=>onChange({kind:row.kind,label:row.label,href:row.href})}>
            <span className="min-w-0 flex-1"><span className="block break-words font-semibold">{row.label}</span>{(row.detail||row.duration)&&<span className="block break-words text-xs text-secondary">{[row.detail,row.duration&&row.duration+" min"].filter(Boolean).join(" · ")}</span>}</span>
            {row.href===value?.href&&<Check className="size-4 shrink-0 text-accent" aria-hidden="true" />}
          </button></li>)}
        </ul>}
    </div>}
  </fieldset>;
}
