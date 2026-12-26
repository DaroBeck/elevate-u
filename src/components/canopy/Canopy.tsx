"use client";

import {CanopyDesk,CanopyGroupShelf,CanopySessionGoals,CanopyUpcoming} from "./CanopyDesk";
import {PlantPicture} from "@/components/studyTimer/FocusPlant";
import { OpenTimerButton } from "@/components/studyTimer/OpenTimerButton";
import { CanopyBlockedGroups, CanopyPlan, CanopySafety } from "./CanopyCollaboration";

import { CanopyStudy } from "./CanopyStudy";
import { CanopyRoomKinds, CanopyWorldPanel } from "./CanopyWorld";
import { BoardsTab } from "@/components/studyTimer/BoardsTab";
import { GroupsTab } from "@/components/studyTimer/GroupsTab";
import { CANOPY_SAMPLE_INVITE, canopyDemoRequest } from "@/lib/canopyDemo";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { useGrove } from "@/components/hub/groveStorage";
import type { StudySubject } from "@/lib/studyWorkspace";
import { SignInButton, useAuth } from "@clerk/nextjs";
import Link from "next/link";
import { Check, Link2, LockKeyhole, Search, Sprout, Trees, Users } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { canopyDurations, canopyPreviewDurations, canopyInvitePattern, parseCanopyInvite, remainingTime, visibleTimer, type CanopyDirectoryGroup, type CanopyListItem, type CanopyRoom, type TimerAction } from "@/lib/canopy";

type Result = {left?:boolean; reported?:boolean; groups?:CanopyDirectoryGroup[];error?: string; room?:CanopyRoom; rooms?:CanopyListItem[]; code?:string; serverTime:number};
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

export function Canopy({ available, demo=false, initialRoom, subjects }: { available:boolean; demo?:boolean; initialRoom?:string; subjects:StudySubject[] }) {
  const owner=useAccountOwner();
  if(demo&&!available) return owner===null?<p className="hub-card p-4">Checking your account…</p>:<CanopyWorkspace key={"browser-demo:"+owner} status="signed-in" demo demoOwner={owner} initialRoom={initialRoom} subjects={subjects} />;
  if (!available) return <CanopyLanding subjects={subjects} />;
  return <ClerkCanopy initialRoom={initialRoom} subjects={subjects} />;
}

// Keep the Hub entry available without mounting room hooks or consuming an invite
// when account and storage support aren't ready on this deployment.
function CanopyLanding({subjects}:{subjects:StudySubject[]}) {
  return <section className="space-y-4" aria-labelledby="canopy-title">
    <header className="hub-garden hub-card relative overflow-hidden p-5 sm:p-8">
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-lg">
          <h2 id="canopy-title" className="text-3xl font-bold tracking-tight sm:text-4xl">Canopy</h2>
          <p className="mt-2 text-sm leading-relaxed text-secondary">Study groups that keep each other going. See who’s studying right now, what they’re on, and how your day stacks up.</p>
        </div>
        <Link href="/sign-up" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--site-action)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
          <LockKeyhole className="size-3.5" aria-hidden="true" /> Create a free account to open a shared room
        </Link>
      </div>
      <Trees className="absolute bottom-3 right-3 size-20 text-emerald-400 opacity-20 sm:size-28" aria-hidden="true" />
    </header>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="hub-card p-4 sm:p-5"><GroupsTab /></div>
      <div className="hub-card p-4 sm:p-5"><h3 className="sr-only">Group board</h3><BoardsTab /></div>
    </div>
    <CanopyDesk subjects={subjects}/>
    <CanopyRoomKinds/>
    <div className="hub-card p-5">
      <h3 className="font-bold">How Canopy works</h3>
      <p className="mt-2 text-sm text-secondary">Shared room storage is not available on this deployment yet. You can still use your own Focus Timer and Garden.</p>
      <ul className="mt-3 grid gap-3 text-sm leading-6 text-secondary sm:grid-cols-3">
        <li><strong className="block text-foreground">Join or start a group</strong>Find a public group for your subject and year, or make a private one and share the code.</li>
        <li><strong className="block text-foreground">Press play</strong>Pick a quiet library, shared Pomodoro or subject room. Track your own study time.</li>
        <li><strong className="block text-foreground">Climb the board</strong>Work on shared group goals and grow a private communal garden through opted-in, completed study sessions.</li>
      </ul>
      <div className="mt-5 flex flex-wrap gap-3">
        <OpenTimerButton className={button}>Start a solo focus session</OpenTimerButton>
        <Link className="hub-link min-h-11" href="/hub?view=garden" scroll={false}>Open Garden</Link>
      </div>
    </div>
  </section>;
}

function ClerkCanopy({ initialRoom, subjects }: { initialRoom?:string; subjects:StudySubject[] }) {
  // Use the same live Clerk session as the header, not a value captured when the Hub rendered.
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const status = !isLoaded ? "loading" : isSignedIn ? "signed-in" : "signed-out";
  return <CanopyWorkspace key={userId ?? "guest"} initialRoom={initialRoom} status={status} getToken={getToken} subjects={subjects} />;
}

function CanopyWorkspace({ status, initialRoom, getToken, subjects=[], demo=false,demoOwner="visitor" }: {
  demo?:boolean;
  demoOwner?:string;
  status: "loading" | "signed-out" | "signed-in";
  initialRoom?:string;
  subjects?:StudySubject[];
  getToken?: (options?: {skipCache?:boolean}) => Promise<string | null>;
}) {
  const signedIn = status === "signed-in";
  const owner=useAccountOwner();
  const pendingInviteKey=demo ? "canopy-demo:"+demoOwner+":"+recentInvite : recentInvite;
  const inviteKey=useCallback((roomId:string)=>(demo?"canopy-demo:"+demoOwner+":":"")+"canopy-invite:"+roomId,[demo,demoOwner]);
  const [id,setId]=useState(initialRoom);
  const [groupView,setGroupView]=useState<"board"|"log"|"timer"|"garden"|"league"|"members"|"safety">("board");
  const [room,setRoom]=useState<CanopyRoom>();
  const [suggestedSubject,setSuggestedSubject]=useState<string>();
  const [rooms,setRooms]=useState<CanopyListItem[]>();
  const [name,setName]=useState("");
  const [entry,setEntry]=useState<"private"|"public"|"join"|"find">();
  const [query,setQuery]=useState("");
  const [directory,setDirectory]=useState<CanopyDirectoryGroup[]>();
  const [finding,setFinding]=useState(false);
  const [minutes,setMinutes]=useState<number>();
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
  const directoryRevision=useRef(0);

  const openRoom=useCallback((next?:string)=>{
    revision.current++;
    directoryRevision.current++;
    setFinding(false);
    guardedId.current=next;
    setId(next);
    setGroupView("board");setSuggestedSubject(undefined);
    setMinutes(undefined);
    setEntry(undefined);setDirectory(undefined);
    setInvite(next ? storage(inviteKey(next)) || "" : "");
    setRoom(undefined);
    setNetwork("");
    setProblem("");
    setNotice("");
    window.history.replaceState(null,"",roomUrl(next));
  },[inviteKey]);

  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      const fragment=new URLSearchParams(location.hash.slice(1)).get("invite") ?? storage(pendingInviteKey);
      if (fragment && canopyInvitePattern.test(fragment)) {
        setCode(fragment);
        setEntry("join");
        storage(pendingInviteKey,fragment);
        if (location.hash) window.history.replaceState(null,"",roomUrl(initialRoom));
      }
      if (initialRoom) setInvite(storage(inviteKey(initialRoom)) || "");
    });
    return ()=>cancelAnimationFrame(frame);
  },[initialRoom,inviteKey,pendingInviteKey]);

  const request=useCallback(async (suffix:string, init:RequestInit = {})=>{
    if(demo) return canopyDemoRequest(suffix,init,demoOwner);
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
  },[demo,demoOwner,getToken]);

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
      if (result.left) { openRoom(); setNotice("You’ve left the group."); }
      if (result.reported) setNotice(demo?"Demo report saved on this browser only. No report was sent.":"Report saved privately in this preview. Reports are not monitored here. For urgent concerns, speak to a trusted adult.");
    } catch(error) {
      if (!signal.aborted && requestRevision===revision.current) setNetwork(error instanceof Error ? error.message : "Couldn’t check the room.");
    }
  },[id,request,openRoom,demo]);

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
    if (saving.current) return false;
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
        storage(pendingInviteKey,"");
        setCode("");
      }
      if (result.code) {
        setInvite(result.code);
        const key=result.room?.id ?? guardedId.current;
        if (key) storage(inviteKey(key),result.code);
      }
      setNetwork("");
      if (result.left) { openRoom(); setNotice("You’ve left the group."); }
      if (result.reported) setNotice(demo?"Demo report saved on this browser only. No report was sent.":"Report saved privately in this preview. Reports are not monitored here. For urgent concerns, speak to a trusted adult.");
      return true;
    } catch(error) {setProblem(error instanceof Error ? error.message : "Canopy couldn’t save that."); return false;}
    finally {saving.current=false; setBusy(false);}
  }

  const timer=room && visibleTimer(room,now);
  const inviteHref=invite && typeof window!=="undefined" ? location.origin+roomUrl()+"#invite="+invite : "";
  const grove=useGrove();
  const roomTrees=room && !demo ? grove.filter(tree=>tree.room===room.id).length : 0;
  async function copy(value:string, label:string) {
    try { await navigator.clipboard.writeText(value); setNotice(label+" copied."); }
    catch {setNotice("Select the "+label.toLowerCase()+" above to copy it.");}
  }
  function create(event:FormEvent) {event.preventDefault();void mutate({action:"create",name,publicGroup:entry==="public"});}
  async function findGroups(term:string) {
    const attempt=++directoryRevision.current;
    setFinding(true);setProblem("");
    try {
      const raw=await request("?find="+encodeURIComponent(term));
      const result=await raw.json() as Result;
      if(!raw.ok)throw new Error(result.error||"Couldn’t find groups.");
      if (attempt===directoryRevision.current) setDirectory(result.groups??[]);
    } catch(e){if (attempt===directoryRevision.current) setProblem(e instanceof Error?e.message:"Couldn’t find groups.");}
    finally{if (attempt===directoryRevision.current) setFinding(false);}
  }
  function choose(next:typeof entry) {
    const target=next===entry?undefined:next;
    setEntry(target);setProblem("");
    if(target==="find") void findGroups(query);
    else { directoryRevision.current++;setFinding(false); }
  }
  function join(event:FormEvent) {
    event.preventDefault();
    const token=parseCanopyInvite(code);
    if(!token){setProblem("Paste a Canopy invite link or its 24-character code.");return;}
    void mutate({action:"join",code:token});
  }
  function run(action:TimerAction) {void mutate({action,room:id,minutes});}

  return <section aria-labelledby="canopy-title" className="space-y-4">
    <header className="hub-garden hub-card relative overflow-hidden p-5 sm:p-8">
      <div className="relative z-10 max-w-xl">
        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[.18em] text-secondary"><LockKeyhole className="size-3.5" aria-hidden="true"/>{demo?"Browser demo":"Private preview"}</p>
        <h2 id="canopy-title" className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Canopy</h2>
        <p className="mt-2 max-w-[32ch] text-sm leading-relaxed text-secondary sm:max-w-md">Make a study group, log what you work on, and drop in whenever you’re ready to focus.</p>
      </div>
      <Trees aria-hidden="true" className="absolute bottom-3 right-3 size-20 text-emerald-400 opacity-20 sm:bottom-4 sm:right-8 sm:size-28"/>
    </header>
    {demo&&<p className="hub-card border-amber-500/40 p-4 text-sm" role="note"><strong>Try Canopy on this browser.</strong> Groups, codes, activity and reports here are examples saved on this browser. A friend on another device won’t receive your invite or updates.</p>}
    {status === "loading" ? <p className="hub-card p-5 text-sm" role="status">Checking your sign-in…</p> :
      !signedIn ? <div className="hub-card p-5"><h3 className="font-bold">Sign in to study with friends</h3><p className="mt-1 text-sm text-secondary">Use your ElevateU account to create or join a study group.</p>
        <CanopyDesk subjects={subjects}/>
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
              <p className="text-xs font-semibold text-secondary">{room.publicGroup?"PUBLIC STUDY GROUP · PREVIEW":"INVITE-ONLY STUDY GROUP"}</p>
              <h3 className="mt-1 break-words text-2xl font-bold">{room.name}</h3>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-secondary"><Trees className="size-4 text-emerald-500" aria-hidden="true"/>{roomTrees ? `${roomTrees} previously earned ${roomTrees===1?"tree":"trees"} in your grove` : "Grow together through genuine shared study"} · <Link className="hub-link text-sm" href="/hub?view=garden" scroll={false}>See your grove</Link></p>
              <nav className="mt-3 flex flex-wrap gap-2" aria-label="Study group sections">
                {([["board","Activity"],["log","My study"],["timer","Shared timer"],["garden","Group garden"],["league","Canopy XP"],["members","Members & invite"],["safety","Safety & exit"]] as const).filter(([key])=>!room.publicGroup||(key!=="garden"&&key!=="league")).map(([key,title])=><button type="button" key={key} className={button+(groupView===key?" border-emerald-500/60 bg-emerald-500/10":"")} aria-pressed={groupView===key} onClick={()=>setGroupView(key)}>{title}</button>)}
              </nav>
            </header>
            {(groupView==="board"||groupView==="garden"||groupView==="league")&&<CanopyWorldPanel key={"world:"+room.id} room={room} view={groupView} request={request} demo={demo} onStudy={subject=>{setSuggestedSubject(subject);setGroupView("log");}} onTimer={duration=>{setMinutes(duration);setGroupView("timer");}} onGarden={()=>setGroupView("garden")} onLeague={()=>setGroupView("league")}/>}
            {groupView==="board" && owner && <div className="hub-card p-4"><CanopySessionGoals key={room.id} owner={owner} scope={"room:"+room.id}/></div>}
            {groupView==="board" && !room.publicGroup && <CanopyPlan key={"plan:"+room.id} room={room} busy={busy} mutate={mutate} />}
            {(groupView==="board"||groupView==="log")&&<CanopyStudy key={"study:"+room.id+":"+(suggestedSubject??"")} room={room.id} view={groupView} subjects={subjects} suggestedSubject={suggestedSubject} privateGroup={!room.publicGroup} demo={demo} request={request} openGroup={openRoom} />}
            {groupView==="timer"&&
            <section className="hub-card min-w-0 p-5 text-center sm:p-7">
              <h4 className="text-xl font-bold">Focus together</h4><p className="mt-1 text-sm text-secondary">The countdown is shared. Log your own session if you want it to count towards your study time.</p><button type="button" className="hub-link mt-1 min-h-11 text-sm" onClick={()=>setGroupView("log")}>Open my study log</button>
              {!room.publicGroup && <div className="mx-auto mt-4 max-w-md rounded-lg border border-[var(--surface-border)] p-3 text-left">
                <h5 className="text-sm font-semibold">Session agenda</h5>
                <p className="mt-1 break-words text-sm text-secondary">{room.collaboration ? room.collaboration.agenda || "No agenda has been set." : "Shared planning storage isn’t connected for this group."}</p>
                {room.collaboration && <button type="button" className="hub-link mt-1 min-h-10 text-sm" onClick={()=>setGroupView("board")}>{room.host?"Set agenda in Activity":"View group plan"}</button>}
              </div>}
              <p className="mt-2 text-sm text-secondary" role="status">{labels[timer.status]}</p>
              {!room.publicGroup&&<div className="mx-auto max-w-sm rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-2 mt-3"><PlantPicture className="mx-auto h-28 w-auto" species={0} stage={Math.max(0,Math.min(4,Math.floor(4*(1-remainingTime(timer,now)/Math.max(1,room.durationMs)))))} /><p className="text-xs text-secondary">A shared focus seed · countdown only. Record your own study in My study to contribute to your garden.</p></div>}
              <p role="timer" aria-label="Focus time remaining" className="mx-auto my-4 flex h-36 w-36 items-center justify-center rounded-full border-4 border-emerald-400/35 bg-emerald-400/5 text-4xl font-bold tabular-nums">
                {asTime(remainingTime(timer,now))}
              </p>
              {room.host && timer.status==="ready" && <label className="mx-auto mb-4 block max-w-44 text-sm">Session length<select className={field} value={minutes??room.durationMs/60000} onChange={e=>setMinutes(Number(e.target.value))}>{(demo?canopyPreviewDurations:canopyDurations).map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label>}
              {room.host && timer.status!=="finished" ? <div className="flex flex-wrap justify-center gap-2">
                {timer.status==="ready" && <button className={button} onClick={()=>run("start")} disabled={busy}>Start focus</button>}
                {timer.status==="running" && <button className={button} onClick={()=>run("pause")} disabled={busy}>Pause</button>}
                {timer.status==="paused" && <button className={button} onClick={()=>run("resume")} disabled={busy}>Resume</button>}
                {timer.status!=="ready" && <button className={button} onClick={()=>run("finish")} disabled={busy}>Finish early</button>}
              </div> : !room.host && timer.status!=="finished" && <p className="text-sm text-secondary">The host controls the shared timer.</p>}
              {timer.status==="finished" && <><p className="flex items-center justify-center gap-2 text-sm font-semibold"><Check className="size-4" aria-hidden="true"/> Focus session ended</p>{room.host&&<button type="button" className={button+" mt-3"} onClick={()=>run("reset")} disabled={busy}>Set up another session</button>}</>}
              <div className="mt-5 flex items-center justify-center gap-2 text-sm text-secondary"><Sprout className="size-5 text-emerald-500" aria-hidden="true"/>{room.publicGroup?"Log your own focus session to keep track of your study.":"Your group garden grows from your own shared, completed stopwatch sessions. The countdown alone does not count as study."}</div>
            </section>}
            {groupView==="safety"&&<CanopySafety key={"safety:"+room.id} room={room} busy={busy} mutate={mutate} />}
            {groupView==="members"&&<section className="hub-card min-w-0 p-5" aria-label="Group members">
              <h3 className="flex items-center gap-2 font-bold"><Users className="size-4" aria-hidden="true"/>Group members <span className="text-xs text-secondary">{room.members.length}/8</span></h3>
              <ul className="mt-3 space-y-2">{room.members.map(m=><li className="text-sm" key={m.seat}>{m.seat===1?"Host":`Study buddy ${m.seat-1}`}{m.you?" (you)":""}</li>)}</ul>
              {room.host && <div className="mt-5 border-t border-[var(--surface-border)] pt-4">
                {inviteHref && <div className="grid gap-3 md:grid-cols-2">
                  <div className="min-w-0"><label className="text-xs font-semibold">Invite link<input className={field} readOnly value={inviteHref} onFocus={e=>e.target.select()} /></label><button type="button" className={button+" mt-2"} onClick={()=>void copy(inviteHref,"Invite link")}><Link2 className="size-4" aria-hidden="true"/> Copy invite link</button></div>
                  <div className="min-w-0"><label className="text-xs font-semibold">Invite code<input className={field+" font-mono"} readOnly value={invite} onFocus={e=>e.target.select()} /></label><button type="button" className={button+" mt-2"} onClick={()=>void copy(invite,"Invite code")}>Copy invite code</button></div>
                </div>}
                <button className={(inviteHref?"hub-link mt-3 text-xs":button)+" block"} disabled={busy} onClick={()=>void mutate({action:"new-invite",room:id})}>{inviteHref?"Replace invite link":"Get an invite link or code"}</button>
                {room.publicGroup&&<button type="button" className="hub-link mt-3 block min-h-10 text-sm" disabled={busy} onClick={()=>void mutate({action:"make-private",room:id})}>Remove from public directory</button>}
                <p className="mt-2 text-xs leading-relaxed text-secondary">{demo?"Demo invites work only in this browser.":"Share invites privately. Replacing an invite keeps existing members but invalidates the old link and code."}</p>
              </div>}
            </section>}
          </> : !network ? <p className="hub-card p-4 text-sm" role="status">Loading your group…</p> : null}
        </div> : <>
          <CanopyRoomKinds/>
          <div className="grid gap-3 sm:grid-cols-2">
            <section className="hub-card min-w-0 p-5">
              <h3 className="text-lg font-bold">Create a group</h3>
              <p className="mt-1 text-sm text-secondary">Create an invite-only group for friends, or list one so other members can find it. Choose the room type inside your group.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className={button} aria-expanded={entry==="private"} onClick={()=>choose("private")}><LockKeyhole className="size-4" aria-hidden="true"/> Create private group</button>
                <button type="button" className={button} aria-expanded={entry==="public"} onClick={()=>choose("public")}><Users className="size-4" aria-hidden="true"/> Create public group</button>
              </div>
              {(entry==="private"||entry==="public")&&<form onSubmit={create} className="mt-4 border-t border-[var(--surface-border)] pt-4">
                <label className="block text-sm">Group name<input className={field} placeholder="After-school focus" required minLength={2} maxLength={48} value={name} onChange={e=>setName(e.target.value)} /></label>
                <p className="mt-2 text-xs text-secondary">{demo?"Try this flow with sample groups. Avoid putting real personal details in the name.":entry==="public"?"Anyone signed in on this private preview can see the name and join. Don’t put personal details in the name.":"Only someone with your link or code can join. Get either from Members & invite."}</p>
                <button type="submit" className={button+" mt-3"} disabled={busy}>Create {entry} group now</button>
              </form>}
            </section>
            <section className="hub-card min-w-0 p-5">
              <h3 className="text-lg font-bold">Join a group</h3>
              <p className="mt-1 text-sm text-secondary">Use a friend’s invite, or browse groups that are open to join.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className={button} aria-expanded={entry==="join"} onClick={()=>choose("join")}><Link2 className="size-4" aria-hidden="true"/> Use invite link or code</button>
                <button type="button" className={button} aria-expanded={entry==="find"} onClick={()=>choose("find")}><Search className="size-4" aria-hidden="true"/> Find public groups</button>
              </div>
              {entry==="join"&&<form onSubmit={join} className="mt-4 border-t border-[var(--surface-border)] pt-4">
                <label className="block text-sm">Invite link or code<input className={field} required maxLength={250} autoComplete="off" spellCheck={false} placeholder="Paste a link or code" value={code} onChange={e=>setCode(e.target.value)} /></label>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className={button} disabled={busy}>Join with invite</button>
                  {demo&&<button type="button" className={button} onClick={()=>setCode(CANOPY_SAMPLE_INVITE)}>Use sample invite</button>}
                </div>
              </form>}
            </section>
          </div>
          {entry==="find"&&<section className="hub-card p-5" aria-labelledby="canopy-directory">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div><h3 id="canopy-directory" className="text-lg font-bold">Find a public group</h3><p className="text-sm text-secondary">Invite-only groups won’t appear here.</p></div>
              <form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();void findGroups(query);}}>
                <label className="text-sm">Group name<input className={field} type="search" value={query} onChange={e=>setQuery(e.target.value)} maxLength={48}/></label>
                <button type="submit" className={button} disabled={finding}>Search groups</button>
              </form>
            </div>
            {finding?<p role="status" className="mt-4 text-sm text-secondary">Finding groups…</p>:directory?.length?<ul className="mt-4 grid gap-2 sm:grid-cols-2">{directory.map(g=><li key={g.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--surface-border)] p-3">
              <div className="min-w-0"><p className="break-words font-semibold">{g.name}</p><p className="text-sm text-secondary">{g.members}/8 members</p></div>
              <button type="button" className={button+" text-xs"} disabled={busy||(!g.joined&&g.members>=8)} onClick={()=>g.joined?openRoom(g.id):void mutate({action:"join-public",room:g.id})}>{g.joined?"Open group":g.members>=8?"Group full":"Join group"}</button>
            </li>)}</ul>:!problem&&<p className="mt-4 text-sm text-secondary">No public groups match that search.</p>}
          </section>}
          {rooms&&<CanopyUpcoming rooms={rooms} request={request} onOpen={openRoom}/>}
          <CanopyDesk subjects={subjects} rooms={rooms??[]}/>
          <CanopyBlockedGroups request={request} onUnblocked={()=>{setDirectory(undefined);if(entry==="find")void findGroups(query);}} />
          {owner&&rooms?<CanopyGroupShelf owner={owner} rooms={rooms} onOpen={openRoom}/>:<p className="hub-card p-4 text-sm text-secondary">Loading your groups…</p>}
        </>}
      </>}
  </section>;
}
