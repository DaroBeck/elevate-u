"use client";
import {useCallback,useEffect,useState,useSyncExternalStore,type FormEvent} from "react";
import Link from "next/link";
import {CalendarDays,Clock3,BookOpen,Users,Heart,CheckCircle2,Plus,ArrowRight,LockKeyhole,Star,Trash2} from "lucide-react";
import {useAccountOwner} from "@/components/auth/AccountStatus";
import {addPrepSessions,usePlannerEntries} from "@/components/hub/plannerStorage";
import {deskDurations,deskModes,deskModeLabel,personalDeskSlot,groupDeskSlot,isDeskBlock,parseDeskReflection,type DeskMode,type DeskReflection} from "@/lib/canopyDesk";
import {dateKey,type PlannerEntry} from "@/lib/studyPlanner";
import type {CanopyListItem} from "@/lib/canopy";
import type {CanopyWorld,ScheduledStudy} from "@/lib/canopyWorld";
import type {StudySubject} from "@/lib/studyWorkspace";

const changed="elevateu:canopy-desk-changed";
const soft="hub-soft min-h-11 justify-center";
const field="mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2 text-sm";
const empty=()=> "";
function read(key:string){try{return localStorage.getItem(key)??"";}catch{return "";}}
function subscribe(callback:()=>void){window.addEventListener("storage",callback);window.addEventListener(changed,callback);return()=>{window.removeEventListener("storage",callback);window.removeEventListener(changed,callback);};}
function usePrivateValue(owner:string,key:string){
  const name="elevateu:canopy-desk:"+encodeURIComponent(owner)+":"+key;
  const raw=useSyncExternalStore(subscribe,useCallback(()=>read(name),[name]),empty);
  const save=(value:unknown)=>{try{localStorage.setItem(name,JSON.stringify(value));window.dispatchEvent(new Event(changed));return true;}catch{return false;}};
  return {raw,save};
}
const safeList=(raw:string):string[]=>{try{const v=JSON.parse(raw);return Array.isArray(v)?v.filter((x:unknown)=>typeof x==="string"&&/^[a-f0-9-]{36}$/.test(x)):[];}catch{return [];}};
export function CanopyGroupShelf({owner,rooms,onOpen}:{owner:string;rooms:CanopyListItem[];onOpen:(id:string)=>void}){
  const {raw,save}=usePrivateValue(owner,"favourites"),favourites=safeList(raw);
  const [query,setQuery]=useState(""),[filter,setFilter]=useState<"all"|"active"|"starred">("all"),[error,setError]=useState("");
  const filtered=rooms.filter(r=>r.name.toLowerCase().includes(query.trim().toLowerCase())&&(filter==="all"||filter==="active"&&r.status==="running"||filter==="starred"&&favourites.includes(r.id)))
    .sort((a,b)=>Number(favourites.includes(b.id))-Number(favourites.includes(a.id))||Number(b.status==="running")-Number(a.status==="running")||a.name.localeCompare(b.name));
  return <section className="hub-card p-5"><div className="flex flex-wrap justify-between gap-3"><div><h3 className="text-lg font-bold">Your groups</h3><p className="mt-1 text-sm text-secondary">Return to your regular study rooms.</p></div><label className="text-sm">Find your group<input type="search" value={query} onChange={e=>setQuery(e.target.value)} className={field} placeholder="Search your groups"/></label></div>
    <div className="my-3 flex flex-wrap gap-2" aria-label="Filter your groups">{(["all","active","starred"] as const).map(f=><button type="button" aria-pressed={filter===f} key={f} className={soft+(filter===f?" border-emerald-500 bg-emerald-500/10":"")} onClick={()=>setFilter(f)}>{f==="all"?"All rooms":f==="active"?"Focusing now":"Favourites"}</button>)}</div>
    {filtered.length?<ul className="grid gap-2 sm:grid-cols-2">{filtered.map(r=><li key={r.id} className="flex items-center gap-1 rounded-xl border border-[var(--surface-border)] p-2"><button type="button" onClick={()=>onOpen(r.id)} className="min-h-12 min-w-0 flex-1 text-left px-2"><strong className="block break-words">{r.name}</strong><small className="text-secondary">{r.status==="running"?"Shared timer running · ":""}{r.publicGroup?"Public":"Invite only"}</small></button><button type="button" className={soft} aria-label={(favourites.includes(r.id)?"Remove favourite: ":"Favourite: ")+r.name} aria-pressed={favourites.includes(r.id)} onClick={()=>{if(!save(favourites.includes(r.id)?favourites.filter(x=>x!==r.id):[...favourites,r.id]))setError("Couldn’t save favourites.");}}><Star className={favourites.includes(r.id)?"size-5 fill-amber-400 text-amber-500":"size-5"}/></button></li>)}</ul>:<p className="text-sm text-secondary">{rooms.length?"No rooms match these filters.":"Groups you create or join will appear here."}</p>}{error&&<p role="alert">{error}</p>}</section>;
}

/** A read-only overview of real membership schedules, never a simulated match. */
export function CanopyUpcoming({rooms,request,onOpen}:{rooms:CanopyListItem[];request:(suffix:string,init?:RequestInit)=>Promise<Response>;onOpen:(id:string)=>void}){
  const keys=rooms.filter(r=>!r.publicGroup).map(r=>r.id).sort().join(",");
  const [rows,setRows]=useState<{room:string;event:ScheduledStudy}[]>([]),[failed,setFailed]=useState(0),[loading,setLoading]=useState(false),[refresh,setRefresh]=useState(0);
  useEffect(()=>{
    if(!keys)return;
    const controller=new AbortController();
    const ids=keys.split(",");
    const frame=requestAnimationFrame(()=>{setLoading(true);setRows([]);setFailed(0);
    // Restrict requests to current invite-only memberships. Never ask the public directory for schedules.
    void (async()=>{
      const results=await Promise.allSettled(ids.map(async room=>{
        const response=await request("/world?room="+encodeURIComponent(room),{signal:controller.signal});
        if(!response.ok)throw Error("unavailable");
        const data=await response.json() as CanopyWorld;
        if(!Array.isArray(data.sessions))throw Error("unavailable");
        return data.sessions.map(event=>({room,event}));
      }));
      if(controller.signal.aborted)return;
      setRows(results.flatMap(r=>r.status==="fulfilled"?r.value:[]).filter(r=>Date.parse(r.event.startsAt)+r.event.minutes*60_000>Date.now()).sort((a,b)=>a.event.startsAt.localeCompare(b.event.startsAt)));
      setFailed(results.filter(r=>r.status==="rejected").length);setLoading(false);
    })();});
    return()=>{cancelAnimationFrame(frame);controller.abort();};
  },[keys,request,refresh]);
  if(!keys)return null;
  return <section className="hub-card p-4 sm:p-5" aria-label="Your upcoming private group sessions"><div className="flex justify-between flex-wrap gap-2"><div><h3 className="text-lg font-bold flex items-center gap-2"><CalendarDays size={19}/> Upcoming together</h3><p className="text-xs text-secondary">Sessions scheduled inside your invite-only groups.</p></div><button type="button" className={soft} disabled={loading} onClick={()=>setRefresh(r=>r+1)}>Refresh sessions</button></div>
    {loading?<p className="text-sm text-secondary mt-3" role="status">Checking your groups…</p>:rows.length?<ul className="mt-3 space-y-2">{rows.map(({room,event})=><li key={room+event.id} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-[var(--surface-border)]"><div className="min-w-0"><p className="font-semibold break-words">{event.title}</p><p className="text-xs text-secondary">{rooms.find(r=>r.id===room)?.name} · {new Date(event.startsAt).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"})} · {event.minutes} min</p>{event.attendance&&<p className="text-xs text-secondary">{event.attendance.going?"You’re going":"Not yet RSVP’d"} · {event.attendance.count} going</p>}</div><div className="flex flex-wrap gap-2"><CanopyCalendarButton room={room} event={event}/><button type="button" className={soft} onClick={()=>onOpen(room)}>Open group <ArrowRight size={16}/></button></div></li>)}</ul>:<p className="text-sm text-secondary mt-3">{failed?"No available schedules were returned.":"Nothing booked yet. Schedule something inside a group."}</p>}
    {failed>0&&<p className="mt-2 text-xs text-secondary">Couldn’t load {failed} {failed===1?"group schedule":"group schedules"}. Refresh when ready.</p>}
  </section>;
}

export function CanopySessionGoals({owner,scope}:{owner:string;scope:string}){
  const {raw,save}=usePrivateValue(owner,"goals:"+scope),data=parseDeskReflection(raw);
  const [draft,setDraft]=useState(""),[error,setError]=useState("");
  const write=(next:DeskReflection)=>{const ok=save(next);setError(ok?"":"Couldn’t save your private session notes.");return ok;};
  return <section className="rounded-2xl border border-[var(--surface-border)] p-4 space-y-3" aria-label="Private session goals">
    <div><h4 className="flex items-center gap-2 font-bold"><LockKeyhole className="size-4 text-emerald-500"/> My session checklist</h4><p className="text-xs text-secondary mt-1">Set your intentions, work through them, and reflect. Only you see this, on this browser.</p></div>
    {data.goals.length>0&&<><progress aria-label="Goals completed" className="w-full h-2 accent-emerald-600" max={data.goals.length} value={data.goals.filter(g=>g.done).length}/><ul className="space-y-1">{data.goals.map(g=><li key={g.id} className="flex gap-2 items-center"><label className="flex min-h-10 items-center gap-2 flex-1 min-w-0"><input type="checkbox" checked={g.done} onChange={e=>write({...data,goals:data.goals.map(item=>item.id===g.id?{...item,done:e.target.checked}:item)})}/><span className={"break-words "+(g.done?"line-through text-secondary":"")}>{g.label}</span></label><button type="button" className={soft} aria-label={"Remove goal "+g.label} onClick={()=>write({...data,goals:data.goals.filter(x=>x.id!==g.id)})}><Trash2 size={16}/></button></li>)}</ul></>}
    <form className="flex gap-2 items-end" onSubmit={e=>{e.preventDefault();const label=draft.trim();if(label&&data.goals.length<20&&write({...data,goals:[...data.goals,{id:crypto.randomUUID(),label,done:false}]}))setDraft("");}}><label className="flex-1 min-w-0 text-sm">Add a small goal<input className={field} maxLength={120} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="e.g. Finish five equations"/></label><button className={soft} disabled={!draft.trim()||data.goals.length>=20}><Plus size={17}/>Add</button></form>
    <details className="rounded-xl border border-[var(--surface-border)] p-3"><summary className="min-h-10 cursor-pointer font-medium">End-of-session reflection</summary><label className="block text-sm">What did you achieve?<textarea className={field} maxLength={500} value={data.outcome} onChange={e=>write({...data,outcome:e.target.value})}/></label><label className="mt-2 block text-sm">What’s next?<textarea className={field} maxLength={500} value={data.next} onChange={e=>write({...data,next:e.target.value})}/></label><p className="mt-2 text-xs text-secondary">Saved as you type; reflection never adds study time.</p></details>
    {error&&<p role="alert" className="text-sm">{error}</p>}
  </section>;
}

export function CanopyCalendarButton({room,event}:{room:string;event:ScheduledStudy}){
  const owner=useAccountOwner();return owner?<CalendarPin owner={owner} room={room} event={event}/>:null;
}
function CalendarPin({owner,room,event}:{owner:string;room:string;event:ScheduledStudy}){
  const entries=usePlannerEntries(owner);
  const [notice,setNotice]=useState("");
  const key="canopy-event:"+room+":"+event.id;
  const scheduled=entries.some(e=>e.planKey===key&&e.status!=="skipped");
  return <div className="flex flex-wrap items-center gap-2"><button type="button" className={soft} disabled={scheduled} onClick={()=>{const slot=groupDeskSlot(room,event,Date.now());if(!slot){setNotice("This session has started or is no longer available.");return;}const result=addPrepSessions(owner,[slot],Date.now());setNotice(result===1?"Added to your personal plan. RSVP separately to tell the group.":result===0?"This overlaps your timetable. Open Plan to choose another personal study slot.":"Couldn’t save your plan.");}}><CalendarDays size={16}/>{scheduled?"On My Plan ✓":"Add to My Plan"}</button>{notice&&<span role="status" className="text-xs text-secondary">{notice}</span>}</div>;
}

export function CanopyDesk({subjects,rooms=[]}:{subjects:StudySubject[];rooms?:CanopyListItem[]}){
  const owner=useAccountOwner();
  return owner?<Desk key={owner} owner={owner} subjects={subjects} rooms={rooms}/>:null;
}
function Desk({owner,subjects,rooms}:{owner:string;subjects:StudySubject[];rooms:CanopyListItem[]}){
  const entries=usePlannerEntries(owner).filter(isDeskBlock);
  const [mode,setMode]=useState<DeskMode>("solo"),[title,setTitle]=useState(""),[subject,setSubject]=useState(""),[room,setRoom]=useState(""),[minutes,setMinutes]=useState<number>(25),[start,setStart]=useState(""),[notice,setNotice]=useState(""),[selected,setSelected]=useState("");
  const upcoming=entries.filter(e=>e.status!=="done"&&e.status!=="skipped"),past=entries.filter(e=>e.status==="done"||e.status==="skipped").slice(-12).reverse();
  function reserve(e:FormEvent){
    e.preventDefault();const slot=personalDeskSlot({mode,title,startsAt:start,minutes,subjectKey:subjects.some(s=>s.path===subject)?subject:undefined,room:mode!=="solo"&&rooms.some(r=>r.id===room&&!r.publicGroup)?room:undefined},Date.now());
    if(!slot){setNotice("Enter a goal and a future time within the next 60 days.");return;}
    const result=addPrepSessions(owner,[slot],Date.now());
    if(result===1){setNotice("Booked in My Plan. This is your own reservation, not a confirmed partner booking.");setTitle("");setStart("");}
    else setNotice(result===0?"That time clashes with your usual week or calendar. Choose another slot.":"Couldn’t save to your plan.");
  }
  function card(e:PlannerEntry){
    const today=e.date===dateKey(new Date()),finished=e.status==="done"||e.status==="skipped";
    return <li key={e.id} className="rounded-xl border border-[var(--surface-border)] p-3">
      <div className="flex flex-wrap justify-between items-center gap-2"><div><p className="font-semibold break-words">{e.title}</p><p className="text-xs text-secondary">{e.date} · {e.time} · {e.duration} min{finished?" · "+(e.status==="done"?"Done":"Skipped"):""}</p></div><div className="flex gap-2 flex-wrap">{e.sourceHref?.startsWith("/hub?view=canopy&room=")&&!finished&&<Link href={e.sourceHref} className={soft}>Open group</Link>}{today&&!finished&&<Link href={"/hub?view=focus&planId="+encodeURIComponent(e.id)} className={soft}>Open focus <ArrowRight size={16}/></Link>}<button type="button" className={soft} aria-expanded={selected===e.id} onClick={()=>setSelected(selected===e.id?"":e.id)}>{selected===e.id?"Close checklist":"Goals & reflection"}</button></div></div>
      {selected===e.id&&<div className="mt-3"><CanopySessionGoals key={e.id} owner={owner} scope={e.id}/></div>}
    </li>;
  }
  return <section className="hub-card overflow-hidden p-4 sm:p-6 space-y-4" aria-label="Canopy session desk">
    <header><p className="text-xs uppercase font-bold tracking-widest text-emerald-600">Study lounge</p><h3 className="mt-1 text-2xl font-bold">Make time to focus</h3><p className="mt-1 text-sm text-secondary">Drop in now or reserve time to work alongside someone you know. No camera or microphone needed.</p></header>
    <div className="grid gap-3 sm:grid-cols-3">
      <Link href="/hub?view=room" className="rounded-2xl border border-[var(--surface-border)] p-4 hover:border-emerald-500"><BookOpen className="size-6 text-emerald-500"/><strong className="block mt-2">Quiet solo room</strong><span className="text-xs text-secondary">Your own atmosphere and focus timer.</span></Link>
      <button type="button" className="text-left rounded-2xl border border-[var(--surface-border)] p-4 hover:border-emerald-500" onClick={()=>{setMode("buddy");setMinutes(50);}}><Heart className="size-6 text-pink-500"/><strong className="block mt-2">Study with a friend</strong><span className="text-xs text-secondary">Plan a session, set goals, check in afterwards.</span></button>
      <button type="button" className="text-left rounded-2xl border border-[var(--surface-border)] p-4 hover:border-emerald-500" onClick={()=>{setMode("group");setMinutes(25);}}><Users className="size-6 text-accent"/><strong className="block mt-2">Group focus</strong><span className="text-xs text-secondary">Reserve a slot for a private Canopy group.</span></button>
    </div>
    <form onSubmit={reserve} className="rounded-2xl border border-[var(--surface-border)] p-4 grid gap-3 sm:grid-cols-2">
      <h4 className="sm:col-span-2 flex gap-2 items-center font-bold"><CalendarDays size={19}/> Reserve a study session</h4>
      <fieldset className="sm:col-span-2"><legend className="text-sm font-semibold mb-2">Session type</legend><div className="flex flex-wrap gap-2">{deskModes.map(m=><button key={m} type="button" aria-pressed={m===mode} className={soft+(m===mode?" border-emerald-500 bg-emerald-500/10":"")} onClick={()=>setMode(m)}>{deskModeLabel[m]}</button>)}</div></fieldset>
      <label className="text-sm">What will you work on?<input className={field} required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Revise chapter 5"/></label>
      <label className="text-sm">Subject<select className={field} value={subject} onChange={e=>setSubject(e.target.value)}><option value="">Independent study</option>{subjects.map(s=><option key={s.path} value={s.path}>{s.name} · {s.board} · {s.level}</option>)}</select></label>
      {mode!=="solo"&&<label className="text-sm sm:col-span-2">Private group (optional)<select className={field} value={room} onChange={e=>setRoom(e.target.value)}><option value="">Arrange with a friend separately</option>{rooms.filter(r=>!r.publicGroup).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
      <label className="text-sm">Start (local time)<input required type="datetime-local" className={field} value={start} onChange={e=>setStart(e.target.value)}/></label>
      <label className="text-sm">Focus duration<select className={field} value={minutes} onChange={e=>setMinutes(Number(e.target.value))}>{deskDurations.map(m=><option key={m} value={m}>{m} minutes</option>)}</select></label>
      <div className="sm:col-span-2 flex flex-wrap items-center gap-2"><button className="hub-primary min-h-11"><Clock3 size={18}/> Reserve in My Plan</button><Link href="/hub?view=plan" className={soft}>Open calendar</Link></div>
      <p className="sm:col-span-2 text-xs text-secondary">Personal reservations are not sent as invitations. Arrange a shared session inside your private group, where members can RSVP. Automatic stranger matching and calls are not enabled.</p>
      {notice&&<p role="status" className="sm:col-span-2 text-sm font-semibold">{notice}</p>}
    </form>
    <div><h4 className="flex items-center gap-2 font-bold"><Clock3 size={18}/> Your booked sessions</h4>{upcoming.length?<ul className="mt-2 space-y-2">{upcoming.map(card)}</ul>:<p className="mt-2 text-sm text-secondary">No sessions booked. Reserve your first one above.</p>}</div>
    {past.length>0&&<details><summary className="min-h-11 cursor-pointer font-bold flex items-center gap-2"><CheckCircle2 size={18}/> Past sessions</summary><ul className="space-y-2">{past.map(card)}</ul></details>}
    <div className="flex flex-wrap gap-3 text-sm"><Link href="/hub?view=focus" className="hub-link">Start a focus timer</Link><Link href="/hub?view=progress" className="hub-link">Study statistics</Link><Link href="/hub?view=journal" className="hub-link">Study journal</Link></div>
  </section>;
}
