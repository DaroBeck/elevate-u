"use client";
import {useState,type FormEvent} from "react";
import Link from "next/link";
import {PlannerDialog} from "./StudyCalendarGrid";
import {addPrepSessions} from "./StudyPlanner";
import {directPlanSlot} from "@/lib/directPlanSlot";
import {collectionStudyMode, privateCollectionHref, type CollectionStudyMode} from "@/lib/practiceCollections";
import {parsePlanResource,type PlanResource} from "@/lib/planResourceLinks";

const field="min-h-11 w-full rounded-lg border border-[var(--surface-border)] bg-primary px-2 text-base";
export function DirectPlanDialog({owner,course,resource,duration,onClose,stillAvailable}:{
  owner:string;course:string;resource:PlanResource;duration:number;onClose:()=>void;stillAvailable?:()=>boolean;
}) {
  const [mode,setMode]=useState<CollectionStudyMode>(()=>collectionStudyMode(new URLSearchParams(resource.href.split("?")[1]))??"practice");
  const [title,setTitle]=useState(resource.label.slice(0,100));
  const [date,setDate]=useState("");
  const [time,setTime]=useState("");
  const [minutes,setMinutes]=useState(String(Math.max(5,Math.min(480,Math.ceil(duration)))));
  const [result,setResult]=useState("");
  const [saved,setSaved]=useState(false);
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(saved)return;
    if(stillAvailable&&!stillAvailable()){setResult("This set is no longer available. Check your saved collection and mock protection before scheduling.");return;}
    const now=Date.now();
    const validResource=parsePlanResource(resource,course);
    const collectionId=new URLSearchParams(validResource?.href.split("?")[1]).get("collection");
    const intendedHref=validResource?.kind==="collection" && collectionId ? privateCollectionHref(course,collectionId,mode) : undefined;
    const intendedResource=intendedHref?{...resource,href:intendedHref}:resource;
    const slot=directPlanSlot(intendedResource,course,title,minutes,date,time,now);
    if(!slot.ok){setResult(slot.message);return;}
    const added=addPrepSessions(owner,[slot.draft],now);
    setSaved(added===1);
    setResult(added===1?"Added to your Study Plan.":added===0?"That slot overlaps your plan, Usual Week or a linked calendar. Choose another slot.":"Could not save the study block on this device.");
  }
  return <PlannerDialog title="Schedule in Study Plan" onClose={onClose}>
    <form className="space-y-3 p-3" onSubmit={submit}>
      <p className="text-sm text-secondary">Exact resource: {resource.label}. Your study plan stays on this browser.</p>
      <fieldset disabled={saved} className="grid gap-2 sm:grid-cols-2">
        {resource.kind==="collection"&&<label className="text-sm sm:col-span-2">Study mode <select className={field} value={mode} onChange={e=>setMode(e.target.value==="exam"?"exam":"practice")}><option value="practice">Untimed practice · mark as you go</option><option value="exam">Timed exam · no spoilers</option></select><span className="mt-1 block text-xs text-secondary">The study block opens this exact collection in your chosen mode. It starts only when you confirm.</span></label>}
        <label className="text-sm sm:col-span-2">Task name <input className={field} value={title} onChange={e=>setTitle(e.target.value)} maxLength={100} required/></label>
        <label className="text-sm">Date <input type="date" className={field} value={date} onChange={e=>setDate(e.target.value)} required/></label>
        <label className="text-sm">Start time <input type="time" className={field} value={time} onChange={e=>setTime(e.target.value)} required/></label>
        <label className="text-sm">Minutes <input type="number" min={5} max={480} className={field} value={minutes} onChange={e=>setMinutes(e.target.value)} required/></label>
      </fieldset>
      {result&&<p role="status" className="text-sm text-secondary">{result}</p>}
      {saved?<Link href={"/hub?view=plan&day="+encodeURIComponent(date)} className="text-accent underline">Open Study Plan</Link>:<button type="submit" className="min-h-11 rounded-lg bg-accent px-4 font-semibold text-white">Schedule</button>}
    </form>
  </PlannerDialog>;
}
