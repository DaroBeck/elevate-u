"use client";

import { useState } from "react";
import {parseSchoolLine,schoolDaySummary,schoolDraftValid,schoolKinds,type SchoolAgendaItem,type SchoolDraft} from "@/lib/studyPlannerAssistant";

const input="min-h-11 w-full rounded-lg border border-[var(--surface-border)] bg-primary px-2 text-base";
const button="min-h-11 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold text-accent hover:underline disabled:opacity-50";
const labels={homework:"Homework",class:"Class",extracurricular:"Extracurricular",exam:"Exam",reminder:"Reminder"};
export function StudyPlannerAssistant({today,now,agenda,onConfirm,occupied,subjects=[]}:{
  today:string;now:number;agenda:readonly SchoolAgendaItem[];subjects?:readonly {path:string;name:string;board:string;level:string}[];
  occupied?:readonly {date:string;time:string;duration:number}[];
  onConfirm:(draft:SchoolDraft)=>boolean|{ok:boolean;message?:string};
}) {
  const [text,setText]=useState("");
  const [drafts,setDrafts]=useState<SchoolDraft[]>([]);
  const [status,setStatus]=useState("");
  const {todays,due,tip}=schoolDaySummary(agenda,today,now,occupied);
  function preview(){
    const raw=text.split(/\r?\n/).filter(x=>x.trim());
    const parsed=raw.slice(0,10).map(x=>parseSchoolLine(x,today)).filter((row):row is SchoolDraft=>!!row);
    setDrafts(parsed);
    setStatus(!parsed.length?"Enter one item per line, up to 200 characters per item.":parsed.length!==raw.length?"Some lines weren’t recognised or exceeded the 10-item preview. Check the items shown.":"Review each item. Nothing has been saved.");
  }
  function update(index:number,patch:Partial<SchoolDraft>){setDrafts(old=>old.map((d,i)=>i===index?{...d,...patch}:d));}
  function confirm(index:number){
    const draft=drafts[index];
    if(!schoolDraftValid(draft,today)){setStatus("Check the date, title and duration; classes and clubs also need a time and length.");return;}
    const result=onConfirm({...draft,title:draft.title.trim()});
    const ok=typeof result==="boolean"?result:result.ok;
    setStatus(typeof result!=="boolean"&&result.message?result.message:ok?"Saved to your school planner.":"Couldn’t save. Your draft is unchanged.");
    if(ok)setDrafts(old=>old.filter((_,i)=>i!==index));
  }
  const list=(items:readonly SchoolAgendaItem[],empty:string)=>items.length
    ? <ul className="space-y-1">{items.slice(0,6).map(item=><li key={item.id} className="text-sm"><strong>{item.title}</strong> <span className="text-secondary">· {item.date===today?(item.time??"Today"):item.date}{item.done?" · done":""}</span></li>)}{items.length>6&&<li className="text-xs text-secondary">And {items.length-6} more in your planner.</li>}</ul>
    : <p className="text-sm text-secondary">{empty}</p>;
  return <section className="hub-card space-y-4 p-4 sm:p-5" aria-labelledby="school-assistant-title">
    <div><h2 id="school-assistant-title" className="font-bold">Planner Assistant</h2>
      <p className="text-sm text-secondary">Turn typed school plans into editable drafts. This runs in your browser and only saves when you confirm.</p></div>
    <div className="grid gap-3 sm:grid-cols-2"><section><h3 className="font-semibold">Today’s agenda</h3>{list(todays,"Nothing scheduled today.")}</section><section><h3 className="font-semibold">Due today or earlier</h3>{list(due,"You’re up to date with recorded work.")}</section></div>
    {tip&&<p className="rounded-lg border border-[var(--surface-border)] p-2 text-sm">Start <strong>{tip.title}</strong> with {tip.duration} min{tip.time?" at "+tip.time+", a gap in today’s recorded school schedule": " when you have a gap"}. Nothing has been booked.</p>}
    <label className="block text-sm font-medium">Type or paste one item per line
      <textarea className={input+" py-2"} rows={3} maxLength={2000} value={text} onChange={e=>setText(e.target.value)} placeholder={"Homework: Chemistry questions due tomorrow\nClass: Biology Fri 9am 50m\nClub: Debate Friday 4pm 1h"}/>
    </label>
    <p className="text-xs text-secondary">Start with Homework, Class, Club, Exam or Reminder. Use weekdays, today/tomorrow, or YYYY-MM-DD. These are individual events, not repeating timetable imports.</p>
    <button type="button" className={button} onClick={preview}>Preview drafts</button>
    {drafts.map((d,i)=><fieldset key={i} className="grid gap-2 rounded-lg border border-[var(--surface-border)] p-3 sm:grid-cols-2"><legend className="px-1 text-sm font-semibold">Draft {i+1}</legend>
      <label>Type<select className={input} value={d.kind} onChange={e=>update(i,{kind:e.target.value as SchoolDraft["kind"]})}>{schoolKinds.map(kind=><option key={kind} value={kind}>{labels[kind]}</option>)}</select></label>
      <label>Title<input className={input} maxLength={100} value={d.title} onChange={e=>update(i,{title:e.target.value})}/></label>
      <label>Subject / course<select className={input} value={d.subjectPath??""} onChange={e=>update(i,{subjectPath:e.target.value||undefined})}><option value="">General / unassigned</option>{subjects.map(s=><option key={s.path} value={s.path}>{s.name} · {s.level} · {s.board}</option>)}</select></label>
      <label>Date<input className={input} type="date" value={d.date} onChange={e=>update(i,{date:e.target.value})}/></label>
      <label>Time (optional)<input className={input} type="time" value={d.time??""} onChange={e=>update(i,{time:e.target.value||undefined})}/></label>
      <label>Minutes (optional)<input className={input} type="number" min={5} max={480} value={d.duration??""} onChange={e=>update(i,{duration:e.target.value?Number(e.target.value):undefined})}/></label>
      <div className="flex flex-wrap items-end gap-2"><button type="button" className={button} onClick={()=>confirm(i)}>Confirm and save</button><button type="button" className={button} onClick={()=>setDrafts(old=>old.filter((_,index)=>index!==i))}>Discard draft</button></div>
    </fieldset>)}
    <p role="status" className="text-sm text-secondary">{status}</p>
  </section>;
}
