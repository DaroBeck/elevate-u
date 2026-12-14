"use client";

import { CanopyStudy } from "./CanopyStudy";
import type { StudySubject } from "@/lib/studyWorkspace";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { Check, Clock, Link2, LockKeyhole, Sprout, Trees, Users } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { canopyDurations, canopyInvitePattern, remainingTime, visibleTimer, type CanopyListItem, type CanopyRoom, type TimerAction } from "@/lib/canopy";

type Result = {error?: string; room?:CanopyRoom; rooms?:CanopyListItem[]; code?:string; serverTime:number};
const button = "hub-soft min-h-11 justify-center";
const field = "mt-1.5 min-h-11 w-full rounded-xl border border-[var(--surface-border)] bg-primary-light px-3 text-sm";
const labels = {ready:"Ready to focus",running:"Focus in progress",paused:"Paused",finished:"Session finished"} as const;
const recentInvite = "elevateu-canopy-pending";
function roomUrl(room?: string) {
  return "/hub?view=canopy" + (room ? "&room=" + room : "");
}
function asTime(ms: number) {
  const seconds = Math.ceil(ms/1000);
  return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")}`;
}
function storage(key:string,value?:string) {
  try {
    if (value === "") sessionStorage.removeItem(key);
    else if (value !== undefined) sessionStorage.setItem(key,value);
    else return sessionStorage.getItem(key);
  } catch { /* allow browsers that disable storage */ }
}

export function Canopy({ available, initialRoom, subjects }: { available:boolean; initialRoom?:string; subjects:StudySubject[] }) {
  if (!available) return <CanopyWorkspace initialRoom={initialRoom} status="unavailable" />;
  return <ClerkCanopy initialRoom={initialRoom} subjects={subjects} />;
}

function ClerkCanopy({ initialRoom, subjects }: { initialRoom?:string; subjects:StudySubject[] }) {
  // Use the same live Clerk session as the header, not a value captured when the Hub rendered.
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const status = !isLoaded ? "loading" : isSignedIn ? "signed-in" : "signed-out";
  return <CanopyWorkspace key={userId ?? "guest"} initialRoom={initialRoom} status={status} getToken={getToken} subjects={subjects} />;
}

function CanopyWorkspace({ status, initialRoom, getToken, subjects=[] }: {
  status: "unavailable" | "loading" | "signed-out" | "signed-in";
  initialRoom?:string;
  subjects?:StudySubject[];
  getToken?: (options?: {skipCache?:boolean}) => Promise<string | null>;
}) {
  const signedIn = status === "signed-in";
  const [id,setId]=useState(initialRoom);
  const [groupView,setGroupView]=useState<"board"|"log"|"timer"|"members">("board");
  const [room,setRoom]=useState<CanopyRoom>();
  const [rooms,setRooms]=useState<CanopyListItem[]>();
  const [name,setName]=useState("");
  const [minutes,setMinutes]=useState(25);
  const [code,setCode]=useState("");
  const [invite,setInvite]=useState("");
  const [notice,setNotice]=useState("");
  const [problem,setProblem]=useState("");
  const [network,setNetwork]=useState("");
  const [busy,setBusy]=useState(false);
  const [now,setNow]=useState(0);
  const skew=useRef(0);
  const revision=useRef(0);
  const saving=useRef(false);
  const guardedId=useRef(initialRoom);

  const openRoom=useCallback((next?:string)=>{
    revision.current++;
    guardedId.current=next;
    setId(next);
    setGroupView("board");
    setInvite(next ? storage("canopy-invite:"+next) || "" : "");
    setRoom(undefined);
    setNetwork("");
    setProblem("");
    setNotice("");
    window.history.replaceState(null,"",roomUrl(next));
  },[]);

  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      const fragment=new URLSearchParams(location.hash.slice(1)).get("invite") ?? storage(recentInvite);
      if (fragment && canopyInvitePattern.test(fragment)) {
        setCode(fragment);
        storage(recentInvite,fragment);
        if (location.hash) window.history.replaceState(null,"",roomUrl(initialRoom));
      }
      if (initialRoom) setInvite(storage("canopy-invite:"+initialRoom) || "");
    });
    return ()=>cancelAnimationFrame(frame);
  },[initialRoom]);

  const request=useCallback(async (suffix:string, init:RequestInit = {})=>{
    const token = await getToken?.();
    if (!token) throw new Error("Canopy couldn’t connect to your sign-in. Try again in a moment.");
    const headers = new Headers(init.headers);
    headers.set("Authorization", "Bearer " + token);
    const send = () => fetch("/api/canopy" + suffix, {...init, headers, cache:"no-store", redirect:"error"});
    let raw = await send();
    if (raw.status !== 401) return raw;

    // A preview session can outlive its cached token; renew it once, then stop.
    const fresh = await getToken?.({skipCache:true});
    if (fresh && fresh !== token) {
      headers.set("Authorization","Bearer " + fresh);
      raw = await send();
      if (raw.status !== 401) return raw;
    }
    const info: {supportCode?:string} = await raw.json().catch(()=>({}));
    const support = info.supportCode ? " (" + info.supportCode + ")" : "";
    throw new Error("Canopy couldn’t verify your sign-in. Try again or refresh this page." + support);
  },[getToken]);

  const load=useCallback(async(signal:AbortSignal)=>{
    if (saving.current || document.hidden) return;
    const requestRevision=++revision.current;
    const start=Date.now();
    try {
      const raw=await request(id ? "?room="+id : "",{signal});
      const result = await raw.json() as Result;
      if (signal.aborted || requestRevision!==revision.current || id!==guardedId.current) return;
      if (!raw.ok) {
        if (raw.status===404) setRoom(undefined);
        throw new Error(result.error || "Canopy isn’t available right now.");
      }
      skew.current=result.serverTime-Math.round((start+Date.now())/2);
      setNow(Date.now()+skew.current);
      if (result.room) setRoom(result.room);
      if (result.rooms) setRooms(result.rooms);
      setNetwork("");
    } catch(error) {
      if (!signal.aborted && requestRevision===revision.current) setNetwork(error instanceof Error ? error.message : "Couldn’t check the room.");
    }
  },[id,request]);

  useEffect(()=>{
    if (!signedIn) return;
    const controller=new AbortController();
    const sync=()=>{void load(controller.signal);};
    sync();
    const polling=id ? window.setInterval(sync,3500) : undefined;
    document.addEventListener("visibilitychange",sync);
    window.addEventListener("online",sync);
    return ()=>{controller.abort(); window.clearInterval(polling); document.removeEventListener("visibilitychange",sync); window.removeEventListener("online",sync);};
  },[id,load,signedIn]);

  useEffect(()=>{
    if (room?.status!=="running") return;
    const timer=window.setInterval(()=>setNow(Date.now()+skew.current),250);
    return ()=>window.clearInterval(timer);
  },[room?.status]);

  async function mutate(payload:object) {
    if (saving.current) return;
    saving.current=true;
    revision.current++;
    const start=Date.now();
    setBusy(true); setProblem(""); setNotice("");
    try {
      const raw=await request("",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const result=await raw.json() as Result;
      if (!raw.ok) throw new Error(result.error || "Canopy couldn’t save that.");
      skew.current=result.serverTime-Math.round((start+Date.now())/2);
      setNow(Date.now()+skew.current);
      if (result.room) {
        if (result.room.id!==guardedId.current) openRoom(result.room.id);
        setRoom(result.room);
        storage(recentInvite,"");
        setCode("");
      }
      if (result.code) {
        setInvite(result.code);
        const key=result.room?.id ?? guardedId.current;
        if (key) storage("canopy-invite:"+key,result.code);
      }
      setNetwork("");
    } catch(error) {setProblem(error instanceof Error ? error.message : "Canopy couldn’t save that.");}
    finally {saving.current=false; setBusy(false);}
  }

  const timer=room && visibleTimer(room,now);
  const inviteHref=invite && typeof window!=="undefined" ? location.origin+roomUrl()+"#invite="+invite : "";
  const planted=timer?.status==="finished" && timer.remainingMs===0 && (room?.members.length ?? 0)>1;
  async function copy() {
    try { await navigator.clipboard.writeText(inviteHref); setNotice("Invite link copied."); }
    catch {setNotice("Select the invite link above to copy it.");}
  }
  function create(event:FormEvent) {event.preventDefault();void mutate({action:"create",name,minutes});}
  function join(event:FormEvent) {
    event.preventDefault();
    const token=(code.match(/(?:^|#invite=)([a-f0-9]{24})$/i)?.[1] ?? code).trim();
    void mutate({action:"join",code:token});
  }
  function run(action:TimerAction) {void mutate({action,room:id});}

  return <section aria-labelledby="canopy-title" className="space-y-4">
    <header className="hub-garden hub-card relative overflow-hidden p-5 sm:p-8">
      <div className="relative z-10 max-w-xl">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[.18em] text-secondary"><LockKeyhole className="size-3.5" aria-hidden="true"/>Private preview</p>
        <h2 id="canopy-title" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Canopy</h2>
        <p className="mt-2 max-w-[32ch] text-sm leading-relaxed text-secondary sm:max-w-md">Make a study group, log what you work on, and drop in whenever you’re ready to focus.</p>
      </div>
      <Trees aria-hidden="true" className="absolute bottom-3 right-3 size-20 text-emerald-400 opacity-20 sm:bottom-4 sm:right-8 sm:size-28"/>
    </header>
    {status === "unavailable" ? <p className="hub-card p-5 text-sm">This preview doesn’t have sign-in or storage connected yet.</p> :
      status === "loading" ? <p className="hub-card p-5 text-sm" role="status">Checking your sign-in…</p> :
      !signedIn ? <div className="hub-card p-5"><h3 className="font-bold">Sign in to study with friends</h3><p className="mt-1 text-sm text-secondary">Use your ElevateU account to create or join a private room.</p>
        <SignInButton mode="modal" forceRedirectUrl={roomUrl(initialRoom)}><button type="button" className={button+" mt-3 inline-flex"}>Sign in</button></SignInButton>
      </div> :
      <>
        {network && <div className="hub-card flex flex-wrap items-center gap-3 p-4 text-sm"><p role="status">{network}{room && " The timer is showing the last synced state."}</p><button type="button" className={button} onClick={()=>void load(new AbortController().signal)}>Try again</button></div>}
        {problem && <p className="hub-card p-4 text-sm" role="alert">{problem}</p>}
        {notice && <p className="text-sm font-semibold" role="status">{notice}</p>}
        {id ? <div className="space-y-3">
          <button className={button} onClick={()=>openRoom()} disabled={busy}>← Your groups</button>
          {room && timer ? <>
            <header className="hub-card p-4 sm:p-5">
              <p className="text-xs font-semibold text-secondary">INVITE-ONLY STUDY GROUP</p>
              <h3 className="mt-1 break-words text-2xl font-bold">{room.name}</h3>
              <nav className="mt-3 flex flex-wrap gap-2" aria-label="Study group sections">
                {([["board","Activity"],["log","My study"],["timer","Shared timer"],["members","Members & invite"]] as const).map(([key,title])=><button type="button" key={key} className={button+(groupView===key?" border-emerald-500/60 bg-emerald-500/10":"")} aria-pressed={groupView===key} onClick={()=>setGroupView(key)}>{title}</button>)}
              </nav>
            </header>
            {groupView==="board"&&<div className="hub-card flex flex-wrap items-center justify-between gap-3 p-4">
              <div><h4 className="font-semibold">{timer.status==="running"?"A shared session is running":"Drop in and study at your pace"}</h4>
                <p className="text-sm text-secondary">{timer.status==="running"?"Join the countdown, or track your own study time.":"No countdown or scheduled start. Your own stopwatch tracks your time."}</p></div>
              <div className="flex flex-wrap gap-2"><button type="button" className={button} onClick={()=>setGroupView("log")}>Drop in</button>{timer.status==="running"&&<button type="button" className={button} onClick={()=>setGroupView("timer")}>Open shared timer</button>}</div>
            </div>}
            {(groupView==="board"||groupView==="log")&&<CanopyStudy key={room.id} room={room.id} view={groupView} subjects={subjects} request={request} openGroup={openRoom} />}
            {groupView==="timer"&&
            <section className="hub-card min-w-0 p-5 text-center sm:p-7">
              <h4 className="text-xl font-bold">Focus together</h4><p className="mt-1 text-sm text-secondary">The group shares this countdown. Use My study if you want to log your own time separately.</p>
              <p className="mt-2 text-sm text-secondary" role="status">{labels[timer.status]}</p>
              <p role="timer" aria-label="Focus time remaining" className="mx-auto my-4 flex h-36 w-36 items-center justify-center rounded-full border-4 border-emerald-400/35 bg-emerald-400/5 text-4xl font-bold tabular-nums">
                {asTime(remainingTime(timer,now))}
              </p>
              {room.host && timer.status!=="finished" ? <div className="flex flex-wrap justify-center gap-2">
                {timer.status==="ready" && <button className={button} onClick={()=>run("start")} disabled={busy}>Start focus</button>}
                {timer.status==="running" && <button className={button} onClick={()=>run("pause")} disabled={busy}>Pause</button>}
                {timer.status==="paused" && <button className={button} onClick={()=>run("resume")} disabled={busy}>Resume</button>}
                {timer.status!=="ready" && <button className={button} onClick={()=>run("finish")} disabled={busy}>Finish early</button>}
              </div> : !room.host && timer.status!=="finished" && <p className="text-sm text-secondary">The host controls the shared timer.</p>}
              {timer.status==="finished" && <><p className="flex items-center justify-center gap-2 text-sm font-semibold"><Check className="size-4" aria-hidden="true"/> Focus session ended</p>{room.host&&<button type="button" className={button+" mt-3"} onClick={()=>run("reset")} disabled={busy}>Set up another session</button>}</>}
              <div className="mt-5 flex items-center justify-center gap-2 text-sm text-secondary"><Sprout className="size-5 text-emerald-500" aria-hidden="true"/>{planted?"You grew a tree together!":"Finish the full countdown with a friend to grow a tree."}</div>
            </section>}
            {groupView==="members"&&<section className="hub-card min-w-0 p-5" aria-label="Group members">
              <h3 className="flex items-center gap-2 font-bold"><Users className="size-4" aria-hidden="true"/>Group members <span className="text-xs text-secondary">{room.members.length}/8</span></h3>
              <ul className="mt-3 space-y-2">{room.members.map(m=><li className="text-sm" key={m.seat}>{m.seat===1?"Host":`Study buddy ${m.seat-1}`}{m.you?" (you)":""}</li>)}</ul>
              {room.host && <div className="mt-5 border-t border-[var(--surface-border)] pt-4">
                {inviteHref && <><label className="text-xs font-semibold">Private invite link<input className={field} readOnly value={inviteHref} onFocus={e=>e.target.select()} /></label><button className={button+" mt-2"} onClick={()=>void copy()}><Link2 className="size-4" aria-hidden="true"/> Copy invite link</button></>}
                <button className={(inviteHref?"hub-link mt-3 text-xs":button)+" block"} disabled={busy} onClick={()=>void mutate({action:"new-invite",room:id})}>{inviteHref?"Replace invite link":"Get a new invite link"}</button>
                <p className="mt-2 text-xs leading-relaxed text-secondary">Share privately. Replacing the link keeps existing members but invalidates the old invite.</p>
              </div>}
            </section>}
          </> : !network ? <p className="hub-card p-4 text-sm" role="status">Loading your group…</p> : null}
        </div> : <>
          <div className="grid gap-3 sm:grid-cols-2">
            <form onSubmit={create} className="hub-card min-w-0 p-5">
              <h3 className="font-bold">Create a group</h3>
              <label className="mt-3 block text-sm">Group name<input className={field} placeholder="After-school focus" required minLength={2} maxLength={48} value={name} onChange={e=>setName(e.target.value)} /></label>
              <fieldset className="mt-3"><legend className="text-sm">Shared timer length</legend><div className="mt-2 flex flex-wrap gap-2">{canopyDurations.map(n=><label className={button+" cursor-pointer text-xs"} key={n}><input type="radio" name="canopy-duration" value={n} checked={n===minutes} onChange={()=>setMinutes(n)} />{n} min</label>)}</div></fieldset>
              <button className={button+" mt-4"} disabled={busy}><Clock className="size-4" aria-hidden="true"/>Create private group</button>
            </form>
            <form onSubmit={join} className="hub-card min-w-0 p-5">
              <h3 className="font-bold">Join a friend</h3>
              <label className="mt-3 block text-sm">Invite link or code<input className={field} required maxLength={250} placeholder="Paste your invite here" value={code} onChange={e=>setCode(e.target.value)} /></label>
              <button className={button+" mt-4"} disabled={busy}>Join private group</button>
              <p className="mt-3 text-xs leading-relaxed text-secondary">These groups are invite-only. Study logs are private until you choose to share them.</p>
            </form>
          </div>
          {!!rooms?.length && <div className="hub-card p-5"><h3 className="font-bold">Your groups</h3><ul className="mt-2 space-y-1">{rooms.map(r=><li key={r.id}><button onClick={()=>openRoom(r.id)} className="hub-link min-h-11 gap-2 break-all text-sm"><strong>{r.name}</strong><span className="text-xs text-secondary">{labels[r.status]}</span></button></li>)}</ul></div>}
        </>}
      </>}
  </section>;
}
