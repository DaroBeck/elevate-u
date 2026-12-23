"use client";
import {useId,useRef,useState} from "react";
import Link from "next/link";
import {CalendarDays,Download,FileUp,Info,ShieldCheck} from "lucide-react";
import {useUsualWeek,readUsualWeek} from "@/components/hub/usualWeekStorage";
import {usualWeekDays,usualWeekKinds,type UsualWeekKind} from "@/lib/usualWeek";
import {SCHOOL_IMPORT_SOURCES,SCHOOL_IMPORT_MAX_BYTES,matchImportedSchoolSubject,type SchoolImportSource} from "@/lib/schoolImport";
import {localSchoolZone} from "@/lib/schoolImportTime";
import {parseSchoolTimetable,schoolWeekMappings,mergeSchoolTimetable,SCHOOL_TIMETABLE_CSV_TEMPLATE,type TimetableDraft,type TimetableSnapshot,type SchoolWeekMapping} from "@/lib/schoolTimetableImport";
import type {StudySubject} from "@/lib/studyWorkspace";

const card="hub-card min-w-0 p-4 sm:p-5";
const field="block min-h-11 w-full min-w-0 rounded-xl border border-[var(--surface-border-strong)] bg-primary px-3 py-2 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-accent";
const action="hub-soft inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed";
const label="grid gap-1 text-xs font-semibold min-w-0";
export function SchoolTimetableImport({owner,subjects}:{owner:string;subjects:readonly StudySubject[]}){
  const id=useId(), generation=useRef(0);
  const {timetable,save}=useUsualWeek(owner);
  const [source,setSource]=useState<SchoolImportSource>("Other school");
  const [paste,setPaste]=useState(""),[preview,setPreview]=useState<TimetableSnapshot>(),[filename,setFilename]=useState("");
  const [selected,setSelected]=useState<Set<string>>(new Set()),[confirmed,setConfirmed]=useState(false);
  const [error,setError]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
  const [zone]=useState(localSchoolZone);
  const [imported,setImported]=useState<Set<string>>(new Set());
  const mappings=schoolWeekMappings(timetable);
  const provider=SCHOOL_IMPORT_SOURCES.find(s=>s.id===source)!;
  function clear(){
    generation.current++;setPreview(undefined);setFilename("");setSelected(new Set());setImported(new Set());setConfirmed(false);setError("");setMessage("");setBusy(false);
  }
  function parse(value:string,name:string){
    setError("");setMessage("");setSelected(new Set());setImported(new Set());setConfirmed(false);
    try{
      const result=parseSchoolTimetable(value,source,name,zone);
      result.rows=result.rows.map(row=>({...row,subjectPath:matchImportedSchoolSubject(row.subject,subjects)}));
      setPreview(result);setFilename(name);
      setMessage(result.rows.length?result.rows.length+" candidate timetable "+(result.rows.length===1?"slot":"slots")+" ready for review.":"No usable timetable entries found.");
    }catch(err){setPreview(undefined);setError(err instanceof Error?err.message:"Could not read this timetable.");}
  }
  async function openFile(file:File|undefined){
    if(!file)return;clear();setPaste("");
    const version=generation.current;
    if(file.size>SCHOOL_IMPORT_MAX_BYTES||!/\.(csv|ics)$/i.test(file.name)){setError("Choose a .csv or .ics file under 2 MB. PDF or image timetables are not decoded; copy your classes into the CSV template.");return;}
    setBusy(true);
    try{const value=await file.text();if(generation.current===version)parse(value,file.name);}
    catch{if(generation.current===version)setError("The file could not be read.");}
    finally{if(generation.current===version)setBusy(false);}
  }
  function download(){
    const url=URL.createObjectURL(new Blob([SCHOOL_TIMETABLE_CSV_TEMPLATE],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");
    a.href=url;a.download="elevateu-weekly-timetable-template.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  function patch(key:string,update:Partial<TimetableDraft>){setPreview(old=>old&&({...old,rows:old.rows.map(row=>row.key===key?{...row,...update}:row)}));setConfirmed(false);}
  function toggle(key:string){setSelected(old=>{const next=new Set(old);if(next.has(key))next.delete(key);else next.add(key);return next;});setConfirmed(false);}
  const rows=preview?.rows??[];
  const chosen=rows.filter(row=>selected.has(row.key)&&!imported.has(row.key));
  const unassigned=chosen.filter(row=>!mappings.includes(row.week)||!row.week).length;
  const proposed=mergeSchoolTimetable(timetable,chosen);
  const wouldAdd=proposed.outcomes.filter(o=>o.state==="added").length;
  function apply(){
    if(!confirmed||!chosen.length||!wouldAdd||unassigned)return;
    const fresh=readUsualWeek(owner),outcome=mergeSchoolTimetable(fresh,chosen),added=outcome.outcomes.filter(o=>o.state==="added");
    const duplicate=outcome.outcomes.filter(o=>o.state==="duplicate");
    const blocked=outcome.outcomes.length-added.length-duplicate.length;
    if(!added.length){setConfirmed(false);setMessage("Nothing new to add. Review conflicts or existing timetable slots.");return;}
    if(!save(outcome.timetable)){setError("Could not save your timetable. Nothing was changed.");return;}
    setImported(old=>new Set([...old,...added.map(o=>o.key),...duplicate.map(o=>o.key)]));
    setSelected(new Set());setConfirmed(false);setError("");
    setMessage(added.length+" timetable "+(added.length===1?"slot added":"slots added")+(duplicate.length?" · "+duplicate.length+" duplicates skipped":"")+(blocked?" · "+blocked+" conflicting or invalid slots left unchanged":"")+".");
  }
  return <div className="grid gap-4 min-w-0" aria-labelledby={id+"heading"}>
    <section className={card}>
      <div className="flex gap-3 items-start"><div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent"><CalendarDays size={24} aria-hidden/></div><div className="min-w-0">
        <h2 className="text-xl font-bold" id={id+"heading"}>Import a weekly timetable</h2><p className="text-sm mt-1 text-secondary">Review your classes, clubs and free periods before adding repeating slots to your usual week. Your existing study plan and timetable are never replaced.</p>
      </div></div>
      <div className="rounded-xl border border-[var(--surface-border)] p-3 mt-4 text-sm">
        <p className="font-semibold"><ShieldCheck size={16} className="inline mr-1 text-accent" aria-hidden/> Local, read-only snapshot</p>
        <p className="mt-1 text-secondary">For real dated events, holidays or full .ics recurring schedules, <Link className="text-accent font-semibold underline" href="/hub?view=plan">open Plan → Connect calendars</Link> instead. Here a dated event becomes repeating only after you choose its cycle explicitly.</p>
      </div>
      <p className="mt-2 text-xs text-secondary">Your current timetable uses {timetable.mode==="weekly"?"one repeating week":mappings.length-1+" rotating weeks"}. Edit cycle and academic terms in Plan; importing never switches the cycle.</p>
    </section>
    <section className={card}>
      <h3 className="font-bold">1. Choose source and file</h3>
      <label className={label+" mt-3"}>Source<select className={field} value={source} onChange={event=>{clear();setPaste("");setSource(event.target.value as SchoolImportSource);}}>{SCHOOL_IMPORT_SOURCES.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <div className="mt-2 text-xs space-y-2 text-secondary">
        <p>{source==="Satchel One"?"Satchel One documents a PDF timetable download where permitted. This importer does not read PDFs; copy your own timetable into the standard CSV template, or use an available .ics calendar snapshot.":source==="MyStudyLife"?"MyStudyLife can mirror schedules into Google and Apple calendars. Use a permitted exported .ics snapshot, or rearrange data from your own export into the standard CSV template.":provider.detail}</p>
        <div className="flex flex-wrap gap-2">{provider.links.map(link=><a key={link.href} href={link.href} className="font-semibold text-accent underline">{link.name}</a>)}</div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 mt-3">
        <label className="min-h-14 flex items-center justify-center gap-2 border-2 border-dashed border-[var(--surface-border-strong)] rounded-xl cursor-pointer px-3 text-sm font-semibold focus-within:outline-2 focus-within:outline-accent"><FileUp size={18} aria-hidden/>{busy?"Reading…":"Choose CSV or ICS file"}<input className="sr-only" type="file" accept=".csv,.ics,text/csv,text/calendar" aria-label="Choose timetable snapshot" disabled={busy} onChange={event=>{void openFile(event.target.files?.[0]);event.target.value="";}}/></label>
        <button className={action} type="button" onClick={download}><Download size={18} aria-hidden/> Weekly timetable CSV template</button>
      </div>
      <details className="rounded-xl border border-[var(--surface-border)] p-3 mt-3">
        <summary className="cursor-pointer min-h-8 text-sm font-semibold">Paste a timetable CSV or iCalendar text</summary>
        <p className="text-xs my-2 text-secondary">CSV requires title, day (Monday–Sunday or 1–7), start and end (24-hour HH:mm), or duration_minutes. Optional fields are week (A–H or both), subject, teacher, room, kind (lesson, club, commitment, free), start_date, end_date and link. Use YYYY-MM-DD for any dates.</p>
        <label className={label}>Snapshot text<textarea className={field+" min-h-24 font-mono"} maxLength={SCHOOL_IMPORT_MAX_BYTES} value={paste} onChange={e=>setPaste(e.target.value)} placeholder="title,day,start,end,week&#10;Biology,Monday,09:00,10:00,both"/></label>
        <button type="button" className={action+" mt-2"} disabled={!paste.trim()||busy} onClick={()=>{generation.current++;parse(paste,"Pasted timetable");}}>Preview timetable</button>
      </details>
      {message&&<p role="status" className="mt-3 text-sm font-semibold">{message}</p>}
      {error&&<p role="alert" className="mt-3 text-sm">{error}</p>}
    </section>
    {preview&&<section className={card}>
      <div className="flex items-start justify-between gap-3"><div><h3 className="font-bold">2. Map and review</h3><p className="text-xs text-secondary break-all mt-1">{filename} · {preview.rows.length} candidates · {preview.skipped} skipped</p></div><button type="button" className={action} onClick={clear}>Discard preview</button></div>
      {preview.warnings.length>0&&<details open className="mt-3 rounded-lg border border-amber-500/40 p-3"><summary className="flex gap-2 items-center cursor-pointer text-sm font-semibold"><Info size={15} aria-hidden/> Review notes</summary><ul className="list-disc ml-4 text-xs text-secondary mt-2 space-y-1">{preview.warnings.map((warning,index)=><li key={index}>{warning}</li>)}</ul></details>}
      <div className="flex flex-wrap gap-2 mt-3">
        <button type="button" className={action} onClick={()=>{setSelected(new Set(rows.filter(row=>!imported.has(row.key)&&Boolean(row.week)&&mappings.includes(row.week)).map(row=>row.key)));setConfirmed(false);}}>Select mapped entries</button>
        <button type="button" className={action} onClick={()=>{setSelected(new Set());setConfirmed(false);}}>Clear selection</button>
      </div>
      <p className="text-xs text-secondary mt-2">Conflicting, duplicate and invalid entries are skipped, not overwritten. Unmapped cycle entries cannot be imported.</p>
      <ul className="grid gap-2 mt-3">
        {rows.map(row=>{
          const done=imported.has(row.key),outcome=proposed.outcomes.find(o=>o.key===row.key),mapped=Boolean(row.week)&&mappings.includes(row.week);
          return <li key={row.key} className={"rounded-xl border p-3 min-w-0 "+(selected.has(row.key)?"border-accent bg-accent/5":"border-[var(--surface-border)]")}>
            <div className="flex items-start gap-2">
              <input className="size-5 shrink-0 mt-1 accent-[var(--color-accent)]" type="checkbox" aria-label={"Select timetable slot "+row.title} checked={selected.has(row.key)} disabled={done} onChange={()=>toggle(row.key)}/>
              <div className="min-w-0 flex-1"><p className="font-semibold break-words">{row.title}</p>
                <p className="text-xs text-secondary mt-1">{usualWeekDays[row.day]} · {row.start} · {row.duration} min · {row.teacher||""} {row.room?("· "+row.room):""}</p>
                {row.sourceDate&&<p className="text-xs text-secondary mt-1">Source date: {row.sourceDate}{row.sourceTime?" · "+row.sourceTime:""}. Conversion to repeating class needs your confirmation.</p>}
                {row.startDate||row.endDate?<p className="text-xs text-secondary">Active range: {row.startDate||"Any start"} to {row.endDate||"No end"}</p>:null}
                {done&&<p className="font-semibold text-xs text-accent">Already added or present</p>}
                {!mapped&&<p className="font-semibold text-xs text-amber-500">Choose a cycle available in your timetable.</p>}
                {outcome&&outcome.state!=="added"&&<p className="text-xs font-semibold">Will skip: {outcome.state==="conflict"?"overlaps an existing or selected slot":outcome.state==="duplicate"?"already present":outcome.state==="full"?"timetable full":"invalid slot or cycle"}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
              <label className={label}>Day<select className={field} aria-label={"Day for "+row.title} value={row.day} disabled={done} onChange={e=>patch(row.key,{day:Number(e.target.value)})}>{usualWeekDays.map((name,index)=><option value={index} key={name}>{name}</option>)}</select></label>
              <label className={label}>Start<input className={field} type="time" aria-label={"Start for "+row.title} value={row.start} disabled={done} onChange={e=>patch(row.key,{start:e.target.value})}/></label>
              <label className={label}>Length (minutes)<input className={field} type="number" min={5} max={960} aria-label={"Length for "+row.title} value={row.duration} disabled={done} onChange={e=>patch(row.key,{duration:Number(e.target.value)})}/></label>
              <label className={label}>Cycle<select className={field} aria-label={"Cycle for "+row.title} value={mapped?row.week:""} disabled={done} onChange={e=>patch(row.key,{week:e.target.value as SchoolWeekMapping})}><option value="">Choose cycle</option>{mappings.map(value=><option key={value} value={value}>{value==="both"?"Every week":"Week "+value}</option>)}</select></label>
              <label className={label+" col-span-2"}>Subject<select className={field} aria-label={"Subject for "+row.title} value={row.subjectPath||""} disabled={done} onChange={e=>patch(row.key,{subjectPath:e.target.value||undefined})}><option value="">Unassigned{row.subject?" (source: "+row.subject+")":""}</option>{subjects.map(s=><option key={s.path} value={s.path}>{s.name} · {s.level} {s.board}</option>)}</select></label>
              <label className={label+" col-span-2"}>Slot type<select className={field} aria-label={"Slot type for "+row.title} value={row.kind} disabled={done} onChange={e=>patch(row.key,{kind:e.target.value as UsualWeekKind})}>{Object.entries(usualWeekKinds).map(([value,name])=><option key={value} value={value}>{name}</option>)}</select></label>
            </div>
          </li>;
        })}
      </ul>
      {chosen.length>0&&<div className="mt-4 rounded-xl border border-[var(--surface-border)] p-3 space-y-3">
        <p role="status" className="text-sm font-semibold">{chosen.length} selected · {wouldAdd} can be added · {proposed.outcomes.length-wouldAdd} would be skipped</p>
        {unassigned>0&&<p className="text-sm" role="alert">Choose a cycle for {unassigned} selected {unassigned===1?"entry":"entries"} before saving.</p>}
        <label className="flex gap-2 items-start text-sm"><input className="size-5 shrink-0 mt-0.5 accent-[var(--color-accent)]" type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>I have permission to copy this timetable, checked the selected times and cycles, and want these entries to repeat in my usual week.</label>
        <div className="flex flex-wrap gap-2"><button type="button" className={action+" border border-accent text-accent"} onClick={apply} disabled={!confirmed||unassigned>0||!wouldAdd}>Add {wouldAdd} timetable {wouldAdd===1?"slot":"slots"}</button><Link href="/hub?view=plan" className={action}>Open Plan</Link></div>
      </div>}
    </section>}
  </div>;
}
