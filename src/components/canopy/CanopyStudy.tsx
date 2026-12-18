"use client";

import { Activity, BookOpen, CalendarDays, ChevronLeft, ChevronRight, Clock, Heart, LockKeyhole, Plus, Sprout, Target, Users } from "lucide-react";
import { useCallback, useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { canopyActivities, runningSeconds, studyDestination, studyWeekSummary, type CanopyWeeklyBoard, type GroupStudy, type StudyWeek, type StudyActivity, type StudyLog } from "@/lib/canopyStudy";
import type { StudySubject } from "@/lib/studyWorkspace";

type Props = {
  room:string; subjects:StudySubject[]; view:"board"|"log"; publicGroup?:boolean;
  request:(suffix:string,init?:RequestInit)=>Promise<Response>;
  openGroup:(id:string)=>void;
};
const soft="hub-soft min-h-11 justify-center";
const input="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--surface-border)] bg-primary-light px-3 text-sm";
const seatName=(seat:number,you:boolean)=>you?"You":seat===1?"Host":`Study buddy ${seat-1}`;
type SeatNamer=(seat:number,you:boolean)=>string;
// Nicknames for group members stay on this browser: only you see them, and nothing is sent to the group.
const nicknameKey=(room:string)=>"elevateu:canopy-nicknames:v1:"+room;
const nicknameEvent="elevateu:canopy-nicknames";
function nicknameSubscribe(callback:()=>void) {
  window.addEventListener("storage",callback);window.addEventListener(nicknameEvent,callback);
  return ()=>{window.removeEventListener("storage",callback);window.removeEventListener(nicknameEvent,callback);};
}
function useNicknames(room:string) {
  const raw=useSyncExternalStore(nicknameSubscribe,()=>{try{return localStorage.getItem(nicknameKey(room))??"{}";}catch{return "{}";}},()=>"{}");
  let names:Record<string,string>={};
  try{const value:unknown=JSON.parse(raw);if(value&&typeof value==="object"&&!Array.isArray(value))names=Object.fromEntries(Object.entries(value).filter(([,v])=>typeof v==="string"&&v.length<=20)) as Record<string,string>;}catch{/* none saved */}
  const name:SeatNamer=(seat,you)=>you?"You":names[seat]?.trim()||seatName(seat,false);
  function rename(seat:number,value:string) {
    const next:Record<string,string>={...names,[seat]:value.slice(0,20)};
    if(!value.trim())delete next[seat];
    try{localStorage.setItem(nicknameKey(room),JSON.stringify(next));window.dispatchEvent(new Event(nicknameEvent));}catch{/* optional */}
  }
  return {names,name,rename};
}
const medals=["🥇","🥈","🥉"];
function Leaderboard({room,request}:{room:string;request:Props["request"]}) {
  const {names,name,rename}=useNicknames(room);
  const [editing,setEditing]=useState(false);
  const [board,setBoard]=useState<CanopyWeeklyBoard>();
  const [busy,setBusy]=useState(false);
  const [problem,setProblem]=useState("");
  const [unavailable,setUnavailable]=useState(false);
  const load=useCallback(async(signal?:AbortSignal)=>{
    try {
      const response=await request("/leaderboard?room="+room,{signal});
      const value=await response.json();
      if(signal?.aborted)return;
      if(response.status===404 || response.status===503){setBoard(undefined);setUnavailable(true);return;}
      if(!response.ok)throw new Error(value.error??"Couldn’t load the leaderboard.");
      setUnavailable(false);setBoard(value);setProblem("");
    } catch(error){
      if(signal?.aborted)return;
      setBoard(undefined);setProblem(error instanceof Error?error.message:"Couldn’t load the leaderboard.");
    }
  },[room,request]);
  useEffect(()=>{
    const controller=new AbortController();
    const update=()=>{if(!document.hidden && !busy)void load(controller.signal);};
    update();
    const tick=window.setInterval(update,30000);
    document.addEventListener("visibilitychange",update);
    return ()=>{controller.abort();window.clearInterval(tick);document.removeEventListener("visibilitychange",update);};
  },[load,busy]);

  async function changeParticipation(join:boolean) {
    if(busy)return;
    setBusy(true);setProblem("");
    try {
      const response=await request("/leaderboard",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({room,join})});
      const value=await response.json();
      if(response.status===404 || response.status===503){setBoard(undefined);setUnavailable(true);return;}
      if(!response.ok)throw new Error(value.error??"Couldn’t update your participation.");
      setBoard(value);setUnavailable(false);
    } catch(error){setProblem(error instanceof Error?error.message:"Couldn’t update your participation.");}
    finally{setBusy(false);}
  }

  return <section className="hub-card p-5" aria-labelledby={"leaderboard-"+room}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 id={"leaderboard-"+room} className="flex items-center gap-2 font-bold"><Users className="size-5" aria-hidden="true"/> This week’s leaderboard</h3>
      {!!board?.rows.some(row=>!row.you)&&<button type="button" className="hub-link min-h-11 text-xs" aria-expanded={editing} onClick={()=>setEditing(!editing)}>{editing?"Done":"Nicknames"}</button>}
    </div>
    {unavailable ? <p className="mt-2 text-sm text-secondary">The private group leaderboard isn’t open here yet.</p> : <>
      <p className="mt-1 text-sm text-secondary">Only shared stopwatch sessions started after you join count. The whole session counts in the week you finish it (Monday to Sunday, UK time).</p>
      {problem&&<p role="alert" className="mt-2 text-sm">{problem}</p>}
      {!board ? (problem?<button type="button" className={soft+" mt-2"} onClick={()=>void load()}>Retry</button>:<p role="status" className="mt-2 text-sm text-secondary">Loading leaderboard…</p>) : <>
        <button type="button" className={soft+" mt-3"} disabled={busy} onClick={()=>void changeParticipation(!board.joined)}>{board.joined?"Leave leaderboard":"Join leaderboard"}</button>
        <p className="mt-2 text-xs text-secondary">{board.joined?"Leaving removes your row and does not change what you shared in the group feed.":"Joining shares your seat and total focus time with this group, not your notes or private sessions."}</p>
        {editing&&board.rows.some(row=>!row.you)&&<div className="mt-3 grid gap-2 rounded-xl border border-[var(--surface-border)] p-3">
          {board.rows.filter(row=>!row.you).map(row=><label key={row.seat} className="flex flex-wrap items-center justify-between gap-2 text-xs">{seatName(row.seat,false)}
            <input className="min-h-11 w-full max-w-40 rounded-lg border border-[var(--surface-border)] bg-primary-light px-2 text-sm" maxLength={20} placeholder="Add a nickname" defaultValue={names[row.seat]??""} onBlur={e=>rename(row.seat,e.target.value)}/>
          </label>)}
          <p className="text-xs text-secondary">Only you can see these nicknames. They stay on this browser.</p>
        </div>}
        {!board.rows.length ? <p className="mt-3 rounded-xl border border-dashed border-[var(--surface-border)] p-3 text-sm text-secondary">No qualifying study time yet.</p> :
        <ol className="mt-4 space-y-2" aria-label="Weekly focus standings">{board.rows.map(row=>{
          const rank=board.rows.findIndex(other=>other.seconds===row.seconds)+1;
          return <li key={row.seat} className={"flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm "+(row.you?"bg-accent/10":"border border-[var(--surface-border)]")}>
            <span className="flex min-w-0 items-center gap-3">
              <span className="w-6 shrink-0 text-center font-semibold text-secondary" aria-label={`Rank ${rank}`}>{medals[rank-1]??rank}</span>
              <span className="min-w-0 break-words font-semibold">{name(row.seat,row.you)}</span>
            </span>
            <strong className="shrink-0 tabular-nums">{format(row.seconds)}</strong>
          </li>;
        })}</ol>}
      </>}
    </>}
  </section>;
}
const format=(seconds:number)=>{
  const mins=Math.floor(seconds/60), hours=Math.floor(mins/60);
  return hours ? `${hours}h ${mins % 60}m` : mins ? `${mins} min` : `${seconds}s`;
};
const clock=(s:number)=>`${String(Math.floor(s/3600)).padStart(2,"0")}:${String(Math.floor(s/60)%60).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
const when=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",dateStyle:"medium",timeStyle:"short"});
const draftKey=(room:string)=>"canopy-study-draft:"+room;
function readDraft(room:string):{subject:string;activity:StudyActivity} {
  try {
    const x=JSON.parse(sessionStorage.getItem(draftKey(room))??"null");
    if(x && typeof x.subject==="string" && Object.hasOwn(canopyActivities,x.activity)) return x;
  } catch { /* browser storage is optional */ }
  return {subject:"",activity:"questions"};
}
const weekDate=new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",timeZone:"UTC"});
const weekday=new Intl.DateTimeFormat("en-GB",{weekday:"short",timeZone:"UTC"});
function WeekSummary({week,offset,onChange}:{week:StudyWeek;offset:number;onChange:(offset:number)=>void}) {
  const {days,total,subjects}=studyWeekSummary(week);
  const date=(day:string)=>new Date(day+"T00:00:00Z");
  return <section className="hub-card p-5" aria-label="Weekly study breakdown">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 className="flex items-center gap-2 text-lg font-bold"><CalendarDays className="size-5" aria-hidden="true"/> {week.offset===0?"This week":"Study week"}</h3>
        <p className="mt-1 text-sm text-secondary">{weekDate.format(date(days[0].day))} to {weekDate.format(date(days[6].day))} · {format(total)} in this group</p>
      </div>
      <div className="flex gap-2">
        <button className={soft} type="button" onClick={()=>onChange(offset+1)} disabled={offset>=52} aria-label="Previous study week"><ChevronLeft className="size-4" aria-hidden="true"/></button>
        <button className={soft} type="button" onClick={()=>onChange(offset-1)} disabled={offset<=0} aria-label="Next study week"><ChevronRight className="size-4" aria-hidden="true"/></button>
      </div>
    </div>
    <ul className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {days.map(({day,rows,total})=><li key={day} className="min-w-0 rounded-xl border border-[var(--surface-border)] p-3">
        <div className="flex items-center justify-between gap-2 text-sm">
          <time className="font-semibold" dateTime={day}>{weekday.format(date(day))}</time>
          <span className="shrink-0 text-xs text-secondary">{total?format(total):"—"}</span>
        </div>
        {rows.length ? <ul className="mt-2 space-y-1">{rows.map(row=><li className="break-words text-xs text-secondary" key={row.subject}>{row.subject} · {format(row.seconds)}</li>)}</ul> :
          <p className="mt-2 text-xs text-secondary">No entries</p>}
      </li>)}
    </ul>
    {subjects.length>0&&<ul className="mt-3 flex flex-wrap gap-2" aria-label="Weekly totals by subject">
      {subjects.map(({subject,seconds})=><li key={subject} className="rounded-full bg-primary-light px-3 py-1 text-xs">{subject} · {format(seconds)}</li>)}
    </ul>}
    <p className="mt-3 text-xs text-secondary">Only you see this breakdown, including private entries. Sessions count on the day they’re saved, UK time.</p>
  </section>;
}

type StudyWrite=(payload:Record<string,unknown>,message?:string)=>Promise<boolean>;
function WeeklyGoal({data,busy,write,name}:{data:GroupStudy;busy:boolean;write:StudyWrite;name:SeatNamer}) {
  const {goal,goalContributions:totals,canManageGoal}=data;
  const [editing,setEditing]=useState(false);
  const [subject,setSubject]=useState("");
  const [target,setTarget]=useState("3");
  const progress=totals.reduce((sum,row)=>sum+row.goalCount,0);
  async function save(event:FormEvent) {
    event.preventDefault();
    if(await write({action:"goal",subject:subject.trim(),sessions:Number(target)},"Weekly goal pinned."))setEditing(false);
  }
  return <section className="hub-card p-5" aria-label="Pinned weekly goal">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 className="flex items-center gap-2 text-lg font-bold"><Target className="size-5" aria-hidden="true"/> Weekly group goal</h3>
        {goal ? <p className="mt-1 break-words text-sm font-semibold">{goal.sessions} {goal.subject?goal.subject+" ":"study "}{goal.sessions===1?"session":"sessions"} each week</p> :
          <p className="mt-1 text-sm text-secondary">No goal pinned yet. Set one target to work towards together.</p>}
      </div>
      {canManageGoal&&!editing&&<button type="button" className={soft} disabled={busy} onClick={()=>{setSubject(goal?.subject??"");setTarget(String(goal?.sessions??3));setEditing(true);}}>{goal?"Edit goal":"Pin a goal"}</button>}
    </div>
    {goal&&<div className="mt-3">
      <div className="flex flex-wrap items-center justify-between gap-1 text-sm"><span>{progress} of {goal.sessions} sessions</span>{progress>=goal.sessions&&<strong className="text-emerald-600">Goal reached!</strong>}</div>
      <progress className="mt-1 block h-3 w-full accent-emerald-600" aria-label="Weekly group goal progress" value={Math.min(progress,goal.sessions)} max={goal.sessions}/>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Member contributions">{totals.map(row=><li key={row.seat} className="rounded-full bg-primary-light px-3 py-1 text-xs">{name(row.seat,row.you)} · {row.goalCount}</li>)}</ul>
      <p className="mt-3 text-xs text-secondary">Only matching shared sessions count. Progress resets every Monday, UK time.</p>
    </div>}
    {editing&&<form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={save}>
      <label className="min-w-36 flex-1 text-sm">Subject (optional)<input className={input} maxLength={100} placeholder="Any subject, or e.g. Biology" value={subject} onChange={e=>setSubject(e.target.value)} /></label>
      <label className="w-28 text-sm">Sessions<input className={input} type="number" min={1} max={100} step={1} required value={target} onChange={e=>setTarget(e.target.value)} /></label>
      <button className={soft} disabled={busy}>Save goal</button>
      <button className="hub-link min-h-11 px-2 text-sm" type="button" onClick={()=>setEditing(false)}>Cancel</button>
      {goal&&<button className="hub-link min-h-11 px-2 text-sm" type="button" disabled={busy} onClick={()=>void write({action:"unpin-goal"},"Goal unpinned.").then(ok=>{if(ok)setEditing(false);})}>Unpin</button>}
      <p className="w-full text-xs text-secondary">Use the same subject label as your group’s study logs, or leave it blank to count every subject.</p>
    </form>}
  </section>;
}
export function CanopyStudy({room,subjects,view,publicGroup,request,openGroup}:Props) {
  const [data,setData]=useState<GroupStudy>();
  const [problem,setProblem]=useState("");
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const [stamp,setStamp]=useState({now:0,offset:0});
  const [draft,setDraft]=useState(()=>readDraft(room));
  const [custom,setCustom]=useState("");
  const [adding,setAdding]=useState(false);
  const [detail,setDetail]=useState("");
  const [minutes,setMinutes]=useState("30");
  const [manual,setManual]=useState(false);
  const [shared,setShared]=useState(false);
  const [remove,setRemove]=useState<string>();
  const [weekOffset,setWeekOffset]=useState(0);
  const [correction,setCorrection]=useState<{id:string;minutes:string;seconds:string}>();
  const {name}=useNicknames(room);

  const saved=subjects.map(s=>({value:"course:"+s.path,label:s.name,name:s.name,meta:[s.level,s.board].filter(Boolean).join(" · ")}));
  const extras=(data?.custom??[]).map(s=>({value:"custom:"+s,label:s,name:s,meta:"Personal"}));
  const selection=[...saved,...extras].find(x=>x.value===draft.subject) ?? saved[0] ?? extras[0];
  const subject=selection?.name;
  const destination=selection?.value.startsWith("course:") ? studyDestination(selection.value.slice(7),draft.activity) : undefined;
  const session=data?.openGroup?.id===room?data?.open:null;
  const otherSession=data?.openGroup && data.openGroup.id!==room ? data.openGroup : null;

  const refresh=useCallback(async(signal?:AbortSignal,afterSave=false)=>{
    if(document.hidden&&!afterSave) return;
    try {
      const raw=await request("/study?room="+room+"&weeksAgo="+weekOffset,{signal});
      const result=await raw.json();
      if(!raw.ok) throw new Error(result.error ?? "Couldn’t load the study group.");
      if(signal?.aborted) return;
      setData(result);
      const now=Date.now();
      setStamp({now:result.serverTime,offset:result.serverTime-now});
      setProblem("");
    } catch (err) {
      if(!signal?.aborted) setProblem(err instanceof Error?err.message:"Couldn’t load the study group.");
    }
  },[room,request,weekOffset]);

  useEffect(()=>{
    const controller=new AbortController();
    const sync=()=>void refresh(controller.signal);
    sync();
    const interval=window.setInterval(sync,9000);
    document.addEventListener("visibilitychange",sync);
    return ()=>{controller.abort();window.clearInterval(interval);document.removeEventListener("visibilitychange",sync);};
  },[refresh]);

  useEffect(()=>{
    if(!session?.runningAt)return;
    const interval=window.setInterval(()=>setStamp(old=>({...old,now:Date.now()+old.offset})),1000);
    return ()=>window.clearInterval(interval);
  },[session?.runningAt]);

  useEffect(()=>{
    try { sessionStorage.setItem(draftKey(room),JSON.stringify(draft)); } catch { /* optional */ }
  },[draft,room]);

  async function write(payload:Record<string,unknown>, message?:string) {
    if(busy) return false;
    setBusy(true);setProblem("");setNotice("");
    try {
      const raw=await request("/study",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({room,...payload})});
      const result=await raw.json();
      if(!raw.ok) throw new Error(result.error ?? "Couldn’t save your study activity.");
      await refresh(undefined,true);
      if(message)setNotice(message);
      return true;
    } catch (err) {
      setProblem(err instanceof Error?err.message:"Couldn’t save your study activity.");
      return false;
    } finally { setBusy(false); }
  }

  async function addSubject(event:FormEvent) {
    event.preventDefault();
    const name=custom.trim().replace(/\s+/g," ");
    if(await write({action:"subject",subject:name},"Subject added.")){
      setDraft(old=>({...old,subject:"custom:"+(data?.custom.find(s=>s.toLowerCase()===name.toLowerCase())??name)}));
      setCustom("");setAdding(false);
    }
  }
  async function save(event:FormEvent) {
    event.preventDefault();
    const success=await write({action:manual?"manual":"start",subject,activity:draft.activity,detail,shared,minutes:Number(minutes)},manual?"Study time logged.":"Stopwatch started.");
    if(success){setDetail("");setShared(false);}
  }

  function logActions(entry:StudyLog) {
    const beginCorrection=()=>{
      const duration=runningSeconds(entry,stamp.now);
      setCorrection({id:entry.id,minutes:String(Math.max(0,Math.floor(duration/60))),seconds:String(duration%60)});
      setRemove(undefined);
    };
    return <>
    <div className="mt-2 flex flex-wrap gap-2">
      <button type="button" className="hub-link min-h-10 px-2 text-xs" disabled={busy} onClick={beginCorrection}>{entry.completedAt?"Edit duration":"Finish with corrected time"}</button>
      {entry.completedAt && <button type="button" className="hub-link min-h-10 px-2 text-xs" disabled={busy} onClick={()=>void write({action:"privacy",id:entry.id,shared:!entry.shared},entry.shared?"Activity made private.":"Activity shared with your group.")}>{entry.shared?"Make private":"Share with group"}</button>}
      {remove===entry.id ? <><button type="button" className={soft+" text-xs"} disabled={busy} onClick={()=>void write({action:"delete",id:entry.id},entry.completedAt?"Entry removed.":"Stopwatch discarded.").then(ok=>{if(ok)setRemove(undefined);})}>Confirm {entry.completedAt?"remove":"discard"}</button><button type="button" className="hub-link min-h-10 px-2 text-xs" onClick={()=>setRemove(undefined)}>Cancel</button></> :
        <button type="button" className="hub-link min-h-10 px-2 text-xs" disabled={busy} onClick={()=>setRemove(entry.id)}>{entry.completedAt?"Remove":"Discard"}</button>}
    </div>
    {correction?.id===entry.id&&<form className="mt-2 rounded-lg border border-[var(--surface-border)] p-3" onSubmit={async event=>{
      event.preventDefault();
      const seconds=Number(correction.minutes)*60+Number(correction.seconds);
      if(seconds<1||seconds>43200){setProblem("Enter between 1 second and 12 hours.");return;}
      if(await write({action:"adjust",id:entry.id,seconds},"Corrected study time saved."))setCorrection(undefined);
    }}>
      <div className="flex flex-wrap items-end gap-2">
        <label className="w-24 text-xs">Minutes<input className={input} type="number" min={0} max={720} step={1} required value={correction.minutes} onChange={e=>setCorrection({...correction,minutes:e.target.value})}/></label>
        <label className="w-24 text-xs">Seconds<input className={input} type="number" min={0} max={59} step={1} required value={correction.seconds} onChange={e=>setCorrection({...correction,seconds:e.target.value})}/></label>
        <button className={soft} disabled={busy}>{entry.completedAt?"Save duration":"Finish & save"}</button>
        <button type="button" className="hub-link min-h-11 px-2 text-sm" onClick={()=>setCorrection(undefined)}>Cancel</button>
      </div>
      <p className="mt-2 text-xs text-secondary">Corrected entries are labelled as manual. Your sharing choice won’t change.</p>
    </form>}
    </>;
  }

  return <div className="space-y-4">
    {problem && <div role="alert" className="hub-card flex flex-wrap items-center gap-3 p-4 text-sm">{problem}<button className={soft} type="button" onClick={()=>void refresh()}>Retry</button></div>}
    {notice && <p className="text-sm font-semibold" role="status">{notice}</p>}
    {!data ? (!problem&&<p role="status" className="hub-card p-5 text-sm">Loading study activity…</p>) : view==="board" ? <>
      <WeeklyGoal data={data} busy={busy} write={write} name={name}/>
      <div className={publicGroup?"grid gap-4":"grid gap-4 xl:grid-cols-[1.2fr_.8fr]"}>
        <section className="hub-card p-5">
          <h3 className="flex items-center gap-2 text-lg font-bold"><Activity className="size-5" aria-hidden="true"/> Group feed</h3>
          <p className="mt-1 text-sm text-secondary">Shared study check-ins from this group. Cheers only for now, no messages.</p>
          {!data.feed.length ? <p className="mt-5 rounded-xl border border-dashed border-[var(--surface-border)] p-4 text-sm text-secondary">No shared activity yet. Log a session and choose to share it to start the feed.</p> : <ol className="mt-4 space-y-2">
            {data.feed.map(entry=><li key={entry.id} className="rounded-xl border border-[var(--surface-border)] p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0"><p className="break-words text-sm font-semibold">{name(entry.seat,entry.you)} · {entry.subject}</p>
                <p className="text-xs text-secondary">{canopyActivities[entry.activity]} · {format(entry.seconds)} · {entry.source==="manual"?"Manual log":"Stopwatch"}</p>
                {entry.completedAt&&<time className="text-xs text-secondary" dateTime={entry.completedAt}>{when.format(new Date(entry.completedAt))}</time>}</div>
                {!entry.you ? <button type="button" aria-pressed={entry.cheered} className={soft+" text-xs"} disabled={busy} onClick={()=>void write({action:"cheer",id:entry.id,cheered:!entry.cheered})}><Heart className={"size-4 "+(entry.cheered?"fill-current text-pink-400":"")} aria-hidden="true"/> {entry.kudos} {entry.cheered?"Cheered":"Cheer"}</button> :
                  entry.kudos>0&&<span className="text-xs text-secondary">{entry.kudos} {entry.kudos===1?"cheer":"cheers"}</span>}
              </div>
            </li>)}
          </ol>}
        </section>
        {!publicGroup&&<Leaderboard room={room} request={request}/>}
      </div></> : <>
      <WeekSummary week={data.studyWeek} offset={weekOffset} onChange={setWeekOffset}/>
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="hub-card p-5">
          <h3 className="flex items-center gap-2 text-lg font-bold"><Clock className="size-5" aria-hidden="true"/> My study time</h3>
          <div className="mt-3 flex gap-6 text-sm"><p><strong>{format(data.today)}</strong><br/><span className="text-secondary">Today</span></p><p><strong>{format(data.week)}</strong><br/><span className="text-secondary">This week</span></p></div>
          {session && <div className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
            <p className="break-words font-semibold">{session.subject} · {canopyActivities[session.activity]}</p>
            <p role="timer" aria-label="Elapsed study time" className="py-2 text-3xl font-bold tabular-nums">{clock(runningSeconds(session,stamp.now))}</p>
            <p className="text-xs text-secondary">{session.runningAt?"Stopwatch running":"Stopwatch paused"} · {session.shared?"Sharing with this group":"Private to you"}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={soft} disabled={busy} onClick={()=>void write({action:session.runningAt?"pause":"resume",id:session.id})}>{session.runningAt?"Pause":"Resume"}</button>
              <button type="button" className={soft} disabled={busy} onClick={()=>void write({action:"finish",id:session.id},"Study time saved.")}>Finish & save</button>
              {destination&&subject===session.subject&&draft.activity===session.activity&&<a className={soft} href={destination}>Open {canopyActivities[session.activity].toLowerCase()}</a>}
            </div>
            {logActions(session)}
          </div>}
          {otherSession && <div className="mt-4 rounded-xl border border-[var(--surface-border)] p-3 text-sm">Your stopwatch is in {otherSession.name}. <button type="button" className="hub-link min-h-10" onClick={()=>openGroup(otherSession.id)}>Open that group</button></div>}
          <div className="mt-4 flex flex-wrap gap-2" aria-label="Logging method">
            <button type="button" className={soft} aria-pressed={!manual} disabled={Boolean(session||otherSession)} onClick={()=>setManual(false)}>Stopwatch</button>
            <button type="button" className={soft} aria-pressed={manual} onClick={()=>setManual(true)}>Log past study</button>
          </div>
          {(!session&&!otherSession||manual)&& <form className="mt-3 space-y-3" onSubmit={save}>
            <label className="block text-sm">Subject
              <select className={input} required value={selection?.value??""} onChange={e=>setDraft(old=>({...old,subject:e.target.value}))}>
                {!saved.length&&!extras.length&&<option value="">Add a subject to start</option>}
                {saved.length>0&&<optgroup label="My Subjects">{saved.map(s=><option key={s.value} value={s.value}>{s.label}{s.meta?" · "+s.meta:""}</option>)}</optgroup>}
                {extras.length>0&&<optgroup label="Custom subjects">{extras.map(s=><option key={s.value} value={s.value}>{s.label}</option>)}</optgroup>}
              </select>
            </label>
            <label className="block text-sm">Activity<select className={input} value={draft.activity} onChange={e=>setDraft(old=>({...old,activity:e.target.value as StudyActivity}))}>{Object.entries(canopyActivities).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
            <label className="block text-sm">{draft.activity==="other"?"Name your activity (private)":"Private note (optional)"}<input className={input} value={detail} required={draft.activity==="other"} onChange={e=>setDetail(e.target.value)} maxLength={160} placeholder={draft.activity==="other"?"E.g. UCAT mock review":"E.g. Cell structure practice"} /></label>
            {manual&&<label className="block text-sm">Minutes studied<input className={input} type="number" min={1} max={720} required value={minutes} onChange={e=>setMinutes(e.target.value)} /></label>}
            <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={shared} onChange={e=>setShared(e.target.checked)}/><span>Share subject, activity type and study time with this group. Private notes are never shared.</span></label>
            <div className="flex flex-wrap items-center gap-2">
              <button className={soft} disabled={busy||!subject}>{manual?"Save manual log":"Start stopwatch"}</button>
              {!manual&&destination&&<p className="text-xs text-secondary">You can open the ElevateU resource after starting.</p>}
            </div>
          </form>}
          <div className="mt-4">
            <button type="button" className="hub-link min-h-10 gap-2 text-sm" onClick={()=>setAdding(!adding)} aria-expanded={adding}><Plus className="size-4" aria-hidden="true"/> Add a custom subject</button>
            {adding&&<form className="mt-2 flex flex-wrap items-end gap-2" onSubmit={addSubject}><label className="min-w-36 flex-1 text-sm">Subject name<input className={input} value={custom} onChange={e=>setCustom(e.target.value)} placeholder="UCAT, EPQ, Spanish…" required maxLength={60} /></label><button className={soft} disabled={busy}>Add subject</button></form>}
          </div>
        </section>
        <section className="hub-card p-5">
          <h3 className="flex items-center gap-2 text-lg font-bold"><BookOpen className="size-5" aria-hidden="true"/> My log</h3>
          <p className="mt-1 text-sm text-secondary">Your latest entries in this group. Manual entries are labelled.</p>
          {!data.mine.length?<p className="mt-5 text-sm text-secondary"><Sprout className="mb-2 size-5" aria-hidden="true"/> Your study log is empty.</p>:
            <ul className="mt-4 space-y-2">{data.mine.map(entry=><li key={entry.id} className="rounded-xl border border-[var(--surface-border)] p-3 text-sm">
              <p className="break-words font-semibold">{entry.subject} · {format(entry.seconds)}</p>
              <p className="text-xs text-secondary">{canopyActivities[entry.activity]} · {entry.source==="manual"?"Manual log":"Stopwatch"}</p>
              {entry.detail&&<p className="mt-1 break-words text-xs"><LockKeyhole className="mr-1 inline size-3" aria-hidden="true"/>{entry.detail}</p>}
              {entry.completedAt&&<time className="text-xs text-secondary" dateTime={entry.completedAt}>{when.format(new Date(entry.completedAt))}</time>}
              <p className="mt-1 text-xs text-secondary">{entry.shared?"Shared with this group":"Private to you"}</p>
              {logActions(entry)}
            </li>)}</ul>}
        </section>
      </div></>}
  </div>;
}
