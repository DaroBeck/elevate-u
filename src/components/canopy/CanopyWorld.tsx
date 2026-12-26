"use client";

import {CanopyCalendarButton} from "./CanopyDesk";
import { BookOpen, CalendarDays, Check, Clock3, Flower2, Leaf, LockKeyhole, Sprout, Trees, Trophy, Users } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { CanopyXPLeague } from "./CanopyXPLeague";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { plantGroveTree, useGrove } from "@/components/hub/groveStorage";
import { canopyDurations, canopyPreviewDurations, type CanopyRoom } from "@/lib/canopy";
import { canopyGardenMilestones, canopyGardenWeeklyTarget, canopyGardenTargets, canopyXPPerDay, canopyCalendarEvent, gardenDate, gardenDayTimestamp, gardenDaysTogether, initialRoomSettings, roomModes, summarizeCanopyGarden, type CanopyWorld, type RoomMode } from "@/lib/canopyWorld";

const button="hub-soft min-h-11 justify-center";
const field="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--surface-border)] bg-primary-light px-3 text-sm";
const icons={quiet:BookOpen,pomodoro:Clock3,subject:Leaf};
const dateFormat=new Intl.DateTimeFormat("en-GB",{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});
type Request=(suffix:string,options?:RequestInit)=>Promise<Response>;

export function CanopyRoomKinds() {
  return <div className="grid gap-2 sm:grid-cols-3" aria-label="Study room types">
    {Object.entries(roomModes).map(([id,mode])=>{
      const Icon=icons[id as RoomMode];
      return <article key={id} className="hub-card min-w-0 p-4"><Icon className="mb-2 size-6 text-emerald-500" aria-hidden="true"/><h3 className="font-bold">{mode.label}</h3><p className="mt-1 text-sm leading-relaxed text-secondary">{mode.description}</p></article>;
    })}
  </div>;
}

function GardenScene({count}:{count:number}) {
  // Original vector scene; it stays usable in light, dark and cosy themes.
  const growing=canopyGardenMilestones.map(m=>count>=m.count);
  return <svg role="img" aria-label={count===0?"A garden waiting for its first seed":`A garden with ${growing.filter(Boolean).length} unlocked growth stages`} viewBox="0 0 560 272" className="block w-full rounded-2xl border border-emerald-500/20">
    <defs>
      <linearGradient id="canopy-sky" x1="0" x2="0" y2="1"><stop stopColor="#dceef0"/><stop offset="1" stopColor="#fff4d8"/></linearGradient>
      <linearGradient id="canopy-grass" x1="0" x2="1" y2="1"><stop stopColor="#94bd8e"/><stop offset="1" stopColor="#658d74"/></linearGradient>
    </defs>
    <rect width="560" height="272" rx="14" fill="url(#canopy-sky)"/>
    <circle cx="461" cy="47" r="24" fill="#fae4a8" opacity=".9"/>
    <path d="M0 128 Q110 50 210 115 Q333 30 450 112 Q504 85 560 108 V272 H0Z" fill="#a0bba8"/>
    <path d="M0 153 Q152 82 280 155 T560 143 V272 H0Z" fill="url(#canopy-grass)"/>
    <path d="M0 216 Q160 165 251 215 T560 214 V272 H0Z" fill="#8fb18c"/>
    <path d="M0 269 Q130 205 260 240 Q379 266 560 190" stroke="#e8d5ad" strokeWidth="20" fill="none"/>
    <path d="M385 243 Q389 220 413 217 T451 232 Q448 250 421 251Z" fill="#87c0c4" stroke="#cbe1df" strokeWidth="3"/>
    {/* Greenhouse starts as a foundation; features grow without disappearing on a missed day. */}
    <g transform="translate(205 106)">
      <ellipse cx="65" cy="90" rx="74" ry="14" fill="#4e7258" opacity=".29"/>
      <path d="M10 78V32L65 0 120 32V78Z" fill={growing[2]?"#dbede0":"#b4c2a4"} fillOpacity=".9" stroke="#5a806b" strokeWidth="4"/>
      <path d="M65 0V78M10 32H120M38 16V78M92 16V78" stroke="#6b947c" strokeWidth="2" fill="none"/>
      {growing[2]&&<g fill="#608f63"><path d="M28 70Q24 42 41 47Q46 65 28 70ZM51 70Q47 37 61 40Q69 62 51 70ZM85 70Q78 46 91 42Q104 60 85 70Z"/></g>}
      <rect x="10" y="78" width="110" height="10" rx="3" fill="#b19169"/>
    </g>
    {/* A little garden bed, even before the first contribution. */}
    <g transform="translate(68 203)">
      <ellipse cx="49" cy="11" rx="66" ry="18" fill="#ba936b" stroke="#896b50" strokeWidth="3"/>
      <ellipse cx="49" cy="5" rx="58" ry="11" fill="#75593f"/>
      {growing[0]&&<g fill="#9cc475" stroke="#5b8c57" strokeWidth="1.5"><path d="M20 5V-13M20-4Q4-19 9-22Q22-23 20-4ZM20-9Q35-25 37-17Q36-10 20-9Z"/><path d="M45 5V-16M45-5Q28-14 33-24Q46-23 45-5Z"/></g>}
      {growing[1]&&<g stroke="#578954" strokeWidth="2"><path d="M61 5V-18M78 5V-22M94 5V-14"/>{[[61,-18,"#e8b5b6"],[78,-22,"#f7d58c"],[94,-14,"#e3adce"]].map(([x,y,c])=><circle key={String(x)} cx={Number(x)} cy={Number(y)} r="6" fill={String(c)}/>)}</g>}
    </g>
    <g transform="translate(150 141)" opacity={growing[3]?1:.24}>
      <ellipse cx="0" cy="70" rx="42" ry="10" fill="#426c50" opacity=".28"/>
      <path d="M-5 69L-3 23H5L8 69Z" fill="#8a684c"/>
      <circle cx="-11" cy="19" r="27" fill="#56865b"/><circle cx="11" cy="7" r="30" fill="#78a269"/><circle cx="26" cy="27" r="23" fill="#5e9562"/>
      {growing[3]&&<g fill="#c66b64">{[[-18,23],[7,6],[30,25],[13,31]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4"/>)}</g>}
    </g>
    <g transform="translate(468 106)" opacity={growing[4]?1:.24}>
      <ellipse cx="0" cy="91" rx="48" ry="10" fill="#416448" opacity=".3"/>
      <path d="M-7 90L-5 22H5L9 90Z" fill="#806347"/>
      <path d="M0-35L-30 18H-19L-46 51H46L19 18H30Z" fill="#427e68"/>
      <path d="M0-35L0 51H46L19 18H30Z" fill="#58947a"/>
    </g>
    <g transform="translate(32 239)" fill="#e8d6b3" stroke="#a98b63" strokeWidth="3"><rect width="42" height="6" rx="2"/><path d="M4 6V15M38 6V15"/></g>
    <g transform="translate(495 220)"><path d="M0 3Q20 0 32 9L30 15H2Z" fill="#d7b168"/><path d="M4 15L1 24M27 15L30 24" stroke="#715d4a" strokeWidth="3"/></g>
  </svg>;
}
export function CanopySharedGarden({data,demo,onStudy,host=false,busy=false,onTarget}:{data:CanopyWorld;demo:boolean;onStudy:()=>void;host?:boolean;busy?:boolean;onTarget?:(target:number)=>Promise<boolean>}) {
  const [targetDraft,setTargetDraft]=useState<number>();
  if(data.garden===null)return <p className="hub-card p-5">Shared gardens are only available within invite-only groups.</p>;
  const stats=summarizeCanopyGarden(data.garden,data.serverTime);
  const target=data.gardenTarget??canopyGardenWeeklyTarget;
  const next=canopyGardenMilestones.find(m=>m.count>stats.total);
  const badges=[
    {label:"Study buddies",caption:"Study together on 1 day",value:stats.togetherDays,goal:1},
    {label:"Helping hands",caption:"3 contributing members",value:stats.contributors,goal:3},
    {label:"The regulars",caption:"3 days together",value:stats.togetherDays,goal:3},
    {label:"Garden club",caption:"Study in 4 different weeks",value:stats.weeksWithActivity,goal:4},
  ];
  return <section className="hub-card min-w-0 overflow-hidden p-4 sm:p-6" aria-label="Shared Canopy garden">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div><p className="text-xs font-bold uppercase tracking-widest text-secondary">Your little patch of Canopy</p><h3 className="mt-1 text-2xl font-bold">Group garden</h3><p className="mt-1 text-sm text-secondary">Every shared, completed study day adds something to this garden.</p></div>
      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold"><LockKeyhole className="mr-1 inline size-3"/>Invite only</span>
    </div>
    <div className="mt-4"><GardenScene count={stats.total}/></div>
    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
      <div className="rounded-xl border border-[var(--surface-border)] p-3"><p className="text-xs text-secondary">Garden contributions</p><p className="mt-1 text-2xl font-bold tabular-nums">{stats.total}</p></div>
      <div className="rounded-xl border border-[var(--surface-border)] p-3"><p className="text-xs text-secondary">Your contributions</p><p className="mt-1 text-2xl font-bold tabular-nums">{stats.mine}</p></div>
      <div className="col-span-2 rounded-xl border border-[var(--surface-border)] p-3 sm:col-span-1"><p className="text-xs text-secondary">Next milestone</p><p className="mt-1 font-bold">{next?next.label:"Garden in bloom!"}</p><p className="text-xs text-secondary">{next?`${next.count-stats.total} more contributions`:"All five stages unlocked"}</p></div>
    </div>
    <div className="mt-4 rounded-xl border border-[var(--surface-border)] p-4">
      <h4 className="flex items-center gap-2 font-bold"><Flower2 className="size-5 text-emerald-500"/>Weekly planting challenge</h4>
      <p className="mt-1 text-sm text-secondary">{stats.weekly} of {target} shared member-days this week{stats.weekly>=target?" · Challenge complete!":""}</p>
      <progress className="mt-2 block h-3 w-full accent-emerald-600" max={target} value={Math.min(stats.weekly,target)} aria-label="Weekly planting challenge progress"/>
      <p className="mt-2 text-xs text-secondary">One contribution per person per day. A new planting challenge each Monday. The garden keeps all its growth when you take a break.</p>
      {host&&data.gardenTarget!=null&&onTarget&&<form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={event=>{event.preventDefault();void onTarget(targetDraft??target).then(ok=>{if(ok)setTargetDraft(undefined);});}}>
        <label className="flex-1 text-sm">Set a realistic group target<select className={field} value={targetDraft??target} onChange={event=>setTargetDraft(Number(event.target.value))}>{canopyGardenTargets.map(n=><option key={n} value={n}>{n} member-days per week</option>)}</select></label>
        <button type="submit" className={button} disabled={busy||(targetDraft??target)===target}>Save target</button>
      </form>}
      <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg border border-[var(--surface-border)] p-3"><p className="text-xs text-secondary">Days studied together this week</p><p className="text-xl font-bold tabular-nums">{stats.weeklyTogether}</p></div>
        <div className="rounded-lg border border-[var(--surface-border)] p-3"><p className="text-xs text-secondary">Contributing group members</p><p className="text-xl font-bold tabular-nums">{stats.contributors}</p></div>
      </div>
    </div>
    <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5" aria-label="Shared garden milestones">
      {canopyGardenMilestones.map(m=><li key={m.count} className={`rounded-xl border p-3 text-sm ${stats.total>=m.count?"border-emerald-500/40 bg-emerald-500/10":"border-[var(--surface-border)]"}`}><Sprout className={`mb-1 size-5 ${stats.total>=m.count?"text-emerald-500":"text-secondary/70"}`} aria-hidden="true"/><p className="font-semibold">{m.label}</p><p className="text-xs text-secondary">{stats.total>=m.count?"Unlocked":`${m.count} days`}</p></li>)}
    </ul>
    <div className="mt-5 border-t border-[var(--surface-border)] pt-4">
      <h4 className="flex items-center gap-2 font-bold"><Trophy className="size-5 text-amber-500" aria-hidden="true"/> Group achievements</h4>
      <p className="mt-1 text-sm text-secondary">These celebrate helping each other and showing up across different days, rather than long hours.</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">{badges.map(badge=><li key={badge.label} className={"rounded-xl border p-3 text-sm "+(badge.value>=badge.goal?"border-amber-500/30 bg-amber-500/5":"border-[var(--surface-border)]")}>
        <div className="flex items-center justify-between gap-2"><strong>{badge.label}</strong>{badge.value>=badge.goal?<Check className="size-4 text-emerald-500" aria-label="Achieved"/>:<span className="text-xs tabular-nums text-secondary">{Math.min(badge.value,badge.goal)}/{badge.goal}</span>}</div><p className="mt-1 text-xs text-secondary">{badge.caption}</p>
        <progress className="mt-2 block h-2 w-full accent-amber-500" max={badge.goal} value={Math.min(badge.value,badge.goal)} aria-label={badge.label+" progress"}/>
      </li>)}</ul>
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2"><p className="text-sm">{stats.contributedToday?<><Check className="mr-1 inline size-4 text-emerald-500"/>Your planting for today is complete.</>:"One small study session is enough to help the garden today."}</p><button type="button" className={button} onClick={onStudy}><Sprout size={16} aria-hidden/>Plant together</button></div>
    <p className="mt-2 text-xs leading-relaxed text-secondary">Only completed, opt-in shared stopwatch logs of at least 5 minutes count, once per member per UK day. Unshared, removed or corrected manual logs are not counted; no personal notes are shared. {demo?"This is a browser-only demonstration: sample buddies don’t create real contributions.":"Only current group members’ shared logs contribute."} There is no penalty for missing a day.</p>
  </section>;
}
export function CanopyWorldPanel({room,view,request,demo,onStudy,onTimer,onGarden,onLeague}:{room:CanopyRoom;view:"board"|"garden"|"league";request:Request;demo:boolean;onStudy:(subject?:string)=>void;onTimer:(minutes?:number)=>void;onGarden:()=>void;onLeague:()=>void}) {
  const [data,setData]=useState<CanopyWorld>();
  const owner=useAccountOwner();
  const grove=useGrove();
  // Only the authenticated, genuinely participating member earns a personal
  // tree. Never reward a timer watched passively or a browser-only sample.
  useEffect(()=>{
    if(demo||room.publicGroup||!owner||owner==="visitor"||!data?.garden)return;
    const existing=new Set(grove.filter(tree=>tree.room===room.id).map(tree=>gardenDate(tree.at)));
    for(const day of gardenDaysTogether(data.garden,data.serverTime))if(!existing.has(day))
      plantGroveTree(room.id,room.name,gardenDayTimestamp(day),owner);
  },[data,demo,grove,owner,room.id,room.name,room.publicGroup]);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [editing,setEditing]=useState(false);
  const [mode,setMode]=useState<RoomMode>("quiet");
  const [subject,setSubject]=useState("");
  const [schedule,setSchedule]=useState(false);
  const [title,setTitle]=useState("");
  const [startsAt,setStartsAt]=useState("");
  const [length,setLength]=useState(25);
  const [status,setStatus]=useState("");
  const revision=useRef(0);
  const refresh=useCallback(async(signal?:AbortSignal)=>{
    if(document.hidden&&signal)return;
    const rev=++revision.current;
    try {
      const response=await request("/world?room="+room.id,{signal});
      const value=await response.json();
      if(!response.ok)throw new Error(value.error??"Couldn’t load your room.");
      if(!signal?.aborted&&rev===revision.current){setData(value as CanopyWorld);setError("");}
    } catch(e) {if(!signal?.aborted&&rev===revision.current)setError(e instanceof Error?e.message:"Couldn’t load your room.");}
  },[request,room.id]);
  useEffect(()=>{
    const controller=new AbortController();
    const sync=()=>void refresh(controller.signal);
    sync();const interval=window.setInterval(sync,10_000);
    document.addEventListener("visibilitychange",sync);
    return ()=>{controller.abort();window.clearInterval(interval);document.removeEventListener("visibilitychange",sync);};
  },[refresh]);
  async function write(payload:object,message:string) {
    if(busy)return false;
    setBusy(true);setError("");setStatus("");
    try {
      const response=await request("/world",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({room:room.id,...payload})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error??"Couldn’t save the room.");
      await refresh();setStatus(message);return true;
    } catch(e){setError(e instanceof Error?e.message:"Couldn’t save the room.");return false;}
    finally{setBusy(false);}
  }
  async function saveSession(event:FormEvent) {
    event.preventDefault();
    const date=new Date(startsAt);
    if(!Number.isFinite(date.getTime())){setError("Choose a date and time.");return;}
    if(await write({action:"schedule",title,startsAt:date.toISOString(),minutes:length},"Session scheduled.")){setSchedule(false);setTitle("");setStartsAt("");}
  }
  const settings=data?.settings??initialRoomSettings;
  const Icon=icons[settings.mode];
  return <div className="space-y-3">
    {error&&<div className="hub-card p-3 text-sm" role="alert">{error} <button type="button" className="hub-link min-h-11" onClick={()=>void refresh()}>Retry</button></div>}
    {status&&<p role="status" className="text-sm font-semibold">{status}</p>}
    {!data?(!error&&<p className="hub-card p-4 text-sm text-secondary" role="status">Loading your room and garden…</p>): view==="garden"?<CanopySharedGarden data={data} demo={demo} host={room.host} busy={busy} onTarget={target=>write({action:"garden-goal",target},"Weekly planting target saved.")} onStudy={()=>onStudy()}/>:view==="league"?<CanopyXPLeague room={room.id} league={data.league} demo={demo} busy={busy} onToggle={enabled=>write({action:"league-opt-in",enabled},enabled?"You opted in to the Canopy XP league.":"Your league position has been hidden.")} onStudy={()=>onStudy()}/>:<>
      <section className="hub-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3"><div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-500/10"><Icon className="size-6 text-emerald-500" aria-hidden="true"/></div><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-widest text-secondary">Study room</p><h4 className="mt-1 break-words text-lg font-bold">{roomModes[settings.mode].label}{settings.subject?` · ${settings.subject}`:""}</h4><p className="mt-1 max-w-xl text-sm text-secondary">{roomModes[settings.mode].description}</p></div></div>
          {room.host&&data.settings&&!editing&&<button type="button" className={button} onClick={()=>{setMode(settings.mode);setSubject(settings.subject);setEditing(true);}}>Change room type</button>}
        </div>
        {data.settings===null&&<p className="mt-3 text-xs text-secondary">Room customisation storage isn’t enabled on this preview yet. Drop in and use the existing timer or study log.</p>}
        {editing&&<form className="mt-4 space-y-3 rounded-xl border border-[var(--surface-border)] p-3" onSubmit={e=>{e.preventDefault();void write({action:"settings",mode,subject},"Room type saved.").then(ok=>{if(ok)setEditing(false);});}}>
          <fieldset className="grid gap-2 sm:grid-cols-3"><legend className="mb-2 text-sm font-semibold">Choose a room type</legend>
            {Object.entries(roomModes).map(([key,item])=><label key={key} className={`min-w-0 rounded-xl border p-3 text-sm ${mode===key?"border-emerald-500 bg-emerald-500/10":"border-[var(--surface-border)]"}`}><span className="flex items-center gap-2 font-bold"><input type="radio" name="room-type" value={key} checked={mode===key} onChange={()=>setMode(key as RoomMode)}/>{item.label}</span><span className="mt-1 block text-xs text-secondary">{item.description}</span></label>)}
          </fieldset>
          {mode==="subject"&&<label className="block text-sm">Subject name<input className={field} required maxLength={60} value={subject} onChange={e=>setSubject(e.target.value)} placeholder="e.g. A Level Biology"/></label>}
          <div className="flex flex-wrap gap-2"><button className={button} disabled={busy}>Save room type</button><button type="button" className={button} onClick={()=>setEditing(false)}>Cancel</button></div>
        </form>}
        <div className="mt-4 flex flex-wrap gap-2"><button type="button" className={button} onClick={()=>onStudy(settings.mode==="subject"?settings.subject:undefined)}>{settings.mode==="pomodoro"?"Track my own focus":"Set intention & start studying"}</button>{(settings.mode!=="quiet"||room.status==="running"||room.status==="paused")&&<button type="button" className={button} onClick={()=>onTimer(settings.mode==="pomodoro"?25:undefined)}><Clock3 className="size-4"/> {room.status==="running"?"Join running timer":room.status==="paused"?"Open paused timer":"Shared timer"}</button>} {!room.publicGroup&&<button className={button} type="button" onClick={onGarden}><Trees className="size-4"/> Group garden</button>}</div>
      </section>
      {!room.publicGroup&&<section className="hub-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 gap-3"><div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-amber-500/10"><Trophy className="size-6 text-amber-500" aria-hidden="true"/></div><div><h4 className="font-bold">Canopy XP league</h4><p className="mt-1 text-sm text-secondary">{data.league?.optedIn?(data.league.earnedToday?"Daily XP earned. Enjoy your study or take a break.":"Earn "+canopyXPPerDay+" XP on one qualifying shared study day."): "Optional points for showing up, not studying the longest."}</p></div></div>
          <button className={button} type="button" onClick={onLeague}>{data.league?.optedIn?"See standings":"Explore group XP"}</button>
        </div>
      </section>}
      {!room.publicGroup&&<section className="hub-card p-4 sm:p-5" aria-label="Upcoming group sessions">
        <div className="flex flex-wrap items-start justify-between gap-2"><div><h4 className="flex items-center gap-2 text-lg font-bold"><CalendarDays className="size-5"/> Upcoming group sessions</h4><p className="mt-1 text-sm text-secondary">Arrange a study date and count yourself in. Only RSVP counts are shared; no attendance penalty. Times are shown in your local timezone.</p></div>{room.host&&data.sessions&&!schedule&&<button type="button" className={button} onClick={()=>setSchedule(true)}>Schedule a session</button>}</div>
        {data.sessions===null?<p className="mt-3 text-sm text-secondary">Scheduling storage isn’t enabled on this preview yet.</p>:data.sessions.length===0?<p className="mt-3 rounded-xl border border-dashed border-[var(--surface-border)] p-3 text-sm text-secondary">Nothing scheduled yet. Keep the room open for drop-in study.</p>:<ul className="mt-3 space-y-2">{data.sessions.map(item=><li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--surface-border)] p-3"><div className="min-w-0"><p className="break-words font-semibold">{item.title}</p><p className="text-xs text-secondary"><time dateTime={item.startsAt}>{dateFormat.format(new Date(item.startsAt))}</time> · {item.minutes} min</p>{item.attendance&&<p className="mt-1 flex items-center gap-1 text-xs text-secondary"><Users className="size-3" aria-hidden="true"/>{item.attendance.count} {item.attendance.count===1?"member":"members"} planning to join{item.attendance.going?" · including you":""}</p>}</div><div className="flex flex-wrap gap-2">{item.attendance&&<button type="button" className={button} aria-pressed={item.attendance.going} disabled={busy} onClick={()=>void write({action:"rsvp",id:item.id,going:!item.attendance!.going},item.attendance!.going?"RSVP removed.":"You marked yourself as planning to join.")}>{item.attendance.going?"Going ✓":"Count me in"}</button>}<button type="button" className={button} onClick={()=>onTimer(item.minutes)}>{room.host?"Open timer":"Join study room"}</button><CanopyCalendarButton room={room.id} event={item}/><a className={button} download="canopy-study-session.ics" href={"data:text/calendar;charset=utf-8,"+encodeURIComponent(canopyCalendarEvent(item,data.serverTime))}>Export calendar file</a>{room.host&&<button type="button" className="hub-link min-h-11 px-2 text-sm" disabled={busy} onClick={()=>void write({action:"cancel",id:item.id},"Session cancelled.")}>Cancel session</button>}</div></li>)}</ul>}
        {schedule&&<form onSubmit={saveSession} className="mt-4 grid gap-3 rounded-xl border border-[var(--surface-border)] p-3 sm:grid-cols-2">
          <label className="text-sm sm:col-span-2">Session title<input className={field} required minLength={2} maxLength={80} placeholder="Biology review" value={title} onChange={e=>setTitle(e.target.value)}/></label>
          <label className="min-w-0 text-sm">Start (your local time)<input className={field+" min-w-0"} type="datetime-local" required value={startsAt} onChange={e=>setStartsAt(e.target.value)}/></label>
          <label className="text-sm">Duration<select className={field} value={length} onChange={e=>setLength(Number(e.target.value))}>{(demo?canopyPreviewDurations:canopyDurations).map(n=><option value={n} key={n}>{n} minutes</option>)}</select></label>
          <div className="flex flex-wrap gap-2 sm:col-span-2"><button className={button} disabled={busy}>Schedule</button><button type="button" className={button} onClick={()=>setSchedule(false)}>Cancel</button></div><p className="text-xs text-secondary sm:col-span-2">Invite-only members can see the session title and time. No personal details or links; the host starts the timer manually.</p>
        </form>}
      </section>}
    </>}
  </div>;
}
