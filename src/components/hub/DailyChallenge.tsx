"use client";

import { useProtectedPapers } from "@/components/study/useProtectedPapers";
import { isProtectedQuestion } from "@/lib/protectedPapers";
import { MathText } from "@/components/shared/MathText";

import { DocumentLink } from "@/components/shared/DocumentLink";
import Link from "next/link";
import { ArrowUpRight, Check, Flame, Sparkles, Star, Trophy } from "lucide-react";
import { useCallback, useId, useMemo, useState, useSyncExternalStore } from "react";
import { dailyDate, dailyLanes, dailyPoints, dailyQuestion, dailyStats, emptyLedger, gradeDaily, isDailySupported, readDailyLedger, recordDaily, resultKey, type DailyLane, type DailyLedger, type DailyQuestion, type DailyResult } from "@/lib/dailyChallenge";
import { defaultHubDisplay, type HubDisplay } from "@/lib/hubDisplay";
import type { StudySubject } from "@/lib/studyWorkspace";

const event="elevateu:daily-ledger";
const key=(id:string)=>"elevateu:daily-challenge:v1:"+id;
const cache=new Map<string,{raw:string|null;value:DailyLedger}>();
function read(id:string) {
  try {
    const raw=localStorage.getItem(key(id)), previous=cache.get(id);
    if(previous&&previous.raw===raw)return previous.value;
    const value=readDailyLedger(raw);
    cache.set(id,{raw,value});return value;
  }catch{return emptyLedger;}
}
function subscribe(update:()=>void){
  const sync=(e:StorageEvent)=>{if(!e.key||e.key.startsWith("elevateu:daily-challenge:"))update();};
  window.addEventListener("storage",sync);window.addEventListener(event,update);
  return ()=>{window.removeEventListener("storage",sync);window.removeEventListener(event,update);};
}
function save(id:string,day:string,route:string,lane:DailyLane,result:DailyResult){
  try{
    const before=read(id), next=recordDaily(before,day,route,lane,result);
    if(next!==before)localStorage.setItem(key(id),JSON.stringify(next));
    window.dispatchEvent(new Event(event));return true;
  }catch{return false;}
}
const demo:StudySubject={path:"/gcse/mathematics/aqa",name:"Mathematics",level:"GCSE",board:"AQA"};
const control="hub-soft inline-flex gap-2 min-h-11";
function DailyPrompt({q,label,lane,maximum,result,submit,hidePoints}:{q:DailyQuestion;label:string;lane:DailyLane;maximum:number;result?:DailyResult;submit:(r:DailyResult)=>boolean;hidePoints:boolean}){
  const id=useId();
  const [selected,setSelected]=useState<number[]>([]);
  const [review,setReview]=useState(false);
  const [marks,setMarks]=useState("");
  const [error,setError]=useState("");
  const objective=q.kind==="source"?q.objective:undefined;
  const required=objective?objective.answers.length:1;
  const options=q.kind==="original"?q.options:objective?Array.from({length:objective.optionCount},(_,i)=>"Choice "+(i+1)):[];
  const picks=result?.choices??selected;
  const full=result?.awarded===result?.max;
  const checked=(index:number)=>result&&(q.kind==="original"?q.correct===index:objective?.answers.includes(index));
  function select(index:number){
    if(required===1){setSelected([index]);return;}
    setSelected(prev=>prev.includes(index)?prev.filter(v=>v!==index):prev.length<required?[...prev,index]:prev);
  }
  return <article className="hub-card min-w-0 p-4 sm:p-5" aria-labelledby={id}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 id={id} className="flex items-center gap-1.5 text-sm font-extrabold">{lane==="warm-up"?<Sparkles size={17} aria-hidden="true" className="text-accent"/>:<Star size={17} aria-hidden="true" className="text-accent"/>}{label}</h3>
      {!hidePoints && <span className="rounded-full bg-[var(--surface-strong)] px-2.5 py-1 text-xs font-bold">{result ? "+"+dailyPoints(lane,result) : "Up to "+maximum} pts</span>}
    </div>
    <p className="mt-2 text-xs text-secondary">{q.kind==="original"?"Original exam-style question":"Official past-paper question"+(q.tier?" · "+q.tier:"")+" · "+q.max+" marks"}</p>
    <p className="mt-1 break-words text-sm font-semibold"><MathText text={q.prompt}/></p>
    {q.kind==="source"&&<p className="my-2"><DocumentLink className={control} href={q.question}>Open question <ArrowUpRight size={15} aria-hidden="true"/></DocumentLink></p>}
    <form className="mt-3 space-y-3" onSubmit={e=>{
      e.preventDefault();
      if(result)return;
      const graded=gradeDaily(q,options.length?selected:marks);
      if(graded&&!submit(graded))setError("Couldn’t save this attempt in this browser.");
    }}>
      {options.length>0&&<fieldset disabled={Boolean(result)} className="space-y-1.5">
        <legend className="pb-1 text-xs text-secondary">{q.kind==="source"?"Use the order of the options in the original paper. ":""}{required>1?"Select "+required+" choices.":"Choose one answer."}</legend>
        {options.map((option,i)=><label key={i} className={"flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-sm "+(checked(i+1)?"border-accent font-semibold":picks.includes(i+1)?"border-[var(--surface-border-strong)] bg-[var(--surface-strong)]":"border-[var(--surface-border)]")}>
          <input type={required===1?"radio":"checkbox"} name={id} className="size-4 shrink-0 accent-accent" checked={picks.includes(i+1)} disabled={required>1&&picks.length===required&&!picks.includes(i+1)} onChange={()=>select(i+1)}/>
          <span className="min-w-0 flex-1 break-words"><MathText text={option}/></span>{checked(i+1)&&<Check size={15} aria-label="Correct answer" className="shrink-0 text-accent"/>}
        </label>)}
      </fieldset>}
      {q.kind==="source"&&!objective&&!result&&<>
        {!review?<button type="button" className={control} onClick={()=>setReview(true)}>I’ve given it a try</button>:
          <div className="grid gap-2">
            <DocumentLink href={q.scheme} className={control+" w-fit"}>Open official mark scheme <ArrowUpRight size={15} aria-hidden="true"/></DocumentLink>
            <label className="grid w-fit gap-1 text-sm font-semibold">Your marks out of {q.max}<input type="number" min={0} max={q.max} step={1} inputMode="numeric" required className="min-h-11 w-28 rounded-lg border border-[var(--surface-border-strong)] bg-primary px-2 text-base" value={marks} onChange={e=>setMarks(e.target.value)}/></label>
            <p className="text-xs text-secondary">Self-marked using the board’s scheme.{!hidePoints && " Partial marks earn some points."}</p>
          </div>}
      </>}
      {!result?(options.length>0||review)&&<button className="hub-primary disabled:opacity-50" type="submit" disabled={options.length>0?selected.length!==required:!/^\d{1,2}$/.test(marks)||Number(marks)>q.max}>{options.length?"Check answer":"Record my marks"}</button>:
        <div role="status" className="rounded-xl bg-[var(--surface-strong)] p-3 text-sm">
          <strong>{full?"Nice work!":result.awarded?"Partly correct":"Not quite."}</strong> {result.awarded}/{result.max} {result.method==="self"?"self-marked":"checked"}.
          {q.kind==="original"?<p className="mt-1 text-secondary"><MathText text={q.explanation}/></p>:<DocumentLink className="hub-link mt-1" href={q.scheme}>Official mark scheme <ArrowUpRight size={14} aria-hidden="true"/></DocumentLink>}
        </div>}
      {error&&<p role="alert" className="text-sm text-secondary">{error}</p>}
    </form>
  </article>;
}

export function DailyChallenge({subjects,userId,now,display=defaultHubDisplay}:{subjects:readonly StudySubject[];userId:string;now:number;display?:HubDisplay}){
  const [selection,setSelection]=useState("");
  const protectedPapers=useProtectedPapers(userId);
  const [revealed,setRevealed]=useState<string[]>([]);
  const supported=subjects.filter(s=>isDailySupported(s.path));
  const courses=subjects.length&&supported.length?subjects:[...subjects,demo];
  const subject=courses.find(s=>s.path===selection)??supported[0]??demo;
  const day=dailyDate(now);
  const snapshot=useCallback(()=>read(userId),[userId]);
  const ledger=useSyncExternalStore(subscribe,snapshot,()=>emptyLedger);
  const totals=useMemo(()=>dailyStats(ledger,day),[ledger,day]);
  const played=dailyLanes.map(([lane])=>ledger[resultKey(day,subject.path,lane)]);
  const both=played.every(r=>r&&r.awarded===r.max);
  const badge=totals.points>=250?"Revision ace":totals.points>=100?"On a roll":totals.points>=30?"First steps":"New player";
  return <div className="space-y-4">
    <header className="hub-hero">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brain"><Trophy size={16} aria-hidden="true"/> Daily revision game</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="mt-1 text-3xl font-extrabold">Daily Challenge</h2>
        <Link href="/hub?view=progress#hub-display-heading" className="hub-link min-h-11">Display settings</Link>
      </div>
      <p className="mt-2 text-sm text-secondary">One Warm-up and one Stretch per supported subject. Everyone gets the same pair for that course. New questions at midnight UK time.</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <p className="rounded-xl bg-[var(--surface-strong)] p-3"><strong className="block text-xl tabular-nums">{display.hidePoints ? totals.done + " answered" : totals.today + " pts"}</strong><span className="text-xs text-secondary">Today{!display.hidePoints && ` · ${totals.done} answered`}</span></p>
        {!display.hideStreak && <p className="rounded-xl bg-[var(--surface-strong)] p-3"><strong className="flex items-center gap-1.5 text-xl tabular-nums"><Flame size={17} aria-hidden="true"/>{totals.streak}</strong><span className="text-xs text-secondary">Day streak</span></p>}
        {!display.hidePoints && <p className="rounded-xl bg-[var(--surface-strong)] p-3"><strong className="block text-xl tabular-nums">{totals.points} pts</strong><span className="text-xs text-secondary">{badge} · All time</span></p>}
      </div>
    </header>
    <section className="hub-card p-4 sm:p-5">
      <label className="grid gap-1 text-sm font-semibold">Choose a subject
        <select className="min-h-11 w-full min-w-0 rounded-xl border border-[var(--surface-border-strong)] bg-primary px-3 text-base" value={subject.path} onChange={e=>setSelection(e.target.value)}>
          {courses.map(s=><option key={s.path} value={s.path}>{s.name} · {s.level} · {s.board}{isDailySupported(s.path)?"":" (not available yet)"}</option>)}
        </select>
      </label>
      <p className="mt-2 text-xs text-secondary">{subjects.length?`${supported.length} of ${subjects.length} saved courses have a daily pair.`:"You’re trying the GCSE Maths challenge. Add courses to your desk to see their daily pairs."} <Link className="font-semibold text-accent underline" href="/hub?view=subjects">Manage subjects</Link></p>
    </section>
    {isDailySupported(subject.path)?<>
      {both&&<p role="status" className="hub-card flex items-center gap-2 p-3 text-sm font-semibold"><Trophy size={18} className="text-accent" aria-hidden="true"/> {display.hidePoints ? "Clean sweep! Both questions fully correct." : "Clean sweep! +5 bonus points for both questions fully correct."}</p>}
      <div className="grid items-start gap-3 xl:grid-cols-2">
        {dailyLanes.map(([lane,label,maximum],i)=>{
          const q=dailyQuestion(day,subject.path,lane);
          const key=resultKey(day,subject.path,lane);
          if(q?.kind==="source" && isProtectedQuestion(protectedPapers,{questionPdf:q.question,paperCode:q.paperCode,sitting:q.sitting,twin:q.twin},subject.path) && !revealed.includes(key))return <article key={key} className="hub-card p-4"><h3 className="font-bold">{label}</h3><p className="my-2 text-sm text-secondary">Today’s question is from a paper you reserved for a mock. It won’t be revealed unless you choose to see it.</p><button type="button" className="hub-soft" onClick={()=>setRevealed(v=>[...v,key])}>Reveal anyway</button></article>;
          return q&&<DailyPrompt key={resultKey(day,subject.path,lane)} q={q} label={label} lane={lane} hidePoints={display.hidePoints} maximum={maximum} result={played[i]} submit={r=>save(userId,day,subject.path,lane,r)}/>;
        })}
      </div>
    </>:<section className="hub-card p-4 text-sm text-secondary">This course isn’t in the starter question pools yet. <Link href={subject.path+"/past-papers"} className="font-semibold text-accent underline">Browse its past papers</Link> or choose another course.</section>}
    <p className="px-1 text-xs text-secondary">{!display.hidePoints && "Warm-up earns up to 10 points and Stretch up to 20. Get both fully right for +5. "}One scored try per difficulty each day. Your challenge history stays in this browser.</p>
  </div>;
}
