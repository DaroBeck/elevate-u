"use client";

import { useAuth } from "@clerk/nextjs";
import { ArrowLeft, ArrowRight, Check, Clock3, Copy, Handshake, LockKeyhole, Sparkles, Swords, Target, Users } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { StudySubject } from "@/lib/studyWorkspace";
import { duelStatus, parseDuelInvite, type DuelDifficulty, type DuelMode, type DuelRow, type DuelView } from "@/lib/revisionDuels";
import type { DuelTransport } from "@/lib/revisionDuelDemo";

const button="hub-soft min-h-11 justify-center";
const field="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--surface-border)] bg-primary-light px-3 text-sm";
const strong="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--site-action)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50";
const modeLabel={duel:"Revision duel",cooperative:"Cooperative study"};
const difficultyLabel={mixed:"Mixed",warmup:"Warm-up",stretch:"Stretch"};
type Group={id:string;name:string};
type Props={owner:string;subjects:readonly StudySubject[];courses?:readonly StudySubject[];demo:boolean;available:boolean};
type ResponseData={error?:string;match?:DuelView;matches?:DuelRow[];groups?:Group[];code?:string;closed?:boolean;stored?:boolean};
const roundStatus=(row:DuelRow,local:boolean)=>local&&row.submitted&&!row.partnerJoined?"Pass to player two":local&&row.submitted&&!row.partnerSubmitted?"Player two’s turn":duelStatus(row);
const localModeKey=(owner:string)=>"elevateu:arcade-duels-local:"+encodeURIComponent(owner);

function courseLabel(path:string,courses:readonly StudySubject[]) {
  const found=courses.find(c=>c.path===path);
  return found?[found.name,found.level,found.board].filter(Boolean).join(" · "):path.split("/").filter(Boolean).map(x=>x.replaceAll("-"," ")).join(" · ");
}
function Landing({available,onLocal,onRemote}:{available:boolean;onLocal:()=>void;onRemote?:()=>void}) {
  return <section className="hub-card min-w-0 overflow-hidden p-5 sm:p-7">
    <p className="text-xs font-bold uppercase tracking-[.16em] text-secondary">Revision Arcade</p>
    <h2 className="mt-2 flex items-center gap-2 text-2xl font-bold sm:text-3xl"><Swords className="size-7 shrink-0 text-emerald-500" aria-hidden="true"/> Revision duels</h2>
    <p className="mt-2 max-w-xl text-sm leading-relaxed text-secondary">Challenge a friend on the same course or work towards a team score. Take your time; accuracy matters, not speed.</p>
    <div className="mt-5 grid gap-3 sm:grid-cols-2">
      <article className="rounded-2xl border border-[var(--surface-border)] p-4"><Swords className="mb-2 size-6 text-emerald-500" aria-hidden="true"/><h3 className="font-bold">Friendly duel</h3><p className="mt-1 text-sm text-secondary">Both answer the same original questions independently. Compare results only after both finish.</p></article>
      <article className="rounded-2xl border border-[var(--surface-border)] p-4"><Handshake className="mb-2 size-6 text-amber-500" aria-hidden="true"/><h3 className="font-bold">Cooperative mode</h3><p className="mt-1 text-sm text-secondary">Aim to cover every question together and find the topics you both need to revisit.</p></article>
    </div>
    <div className="mt-4 rounded-xl border border-[var(--surface-border)] p-4"><p className="flex gap-2 text-sm"><LockKeyhole className="size-5 shrink-0 text-emerald-500" aria-hidden="true"/><span>{available?"Remote matches use private invitations, not a public directory. You can restrict invitations to current members of an invite-only Canopy group.":"Remote matches need separately configured sign-in and match storage. No live multiplayer invitation can be generated on this deployment yet."}</span></p>
      <div className="mt-3 flex flex-wrap gap-2">{available&&onRemote&&<button type="button" className={strong} onClick={onRemote}>Open private matches</button>}<button type="button" className={button} onClick={onLocal}>Play on this device</button></div><p className="mt-2 text-xs text-secondary">Same-device mode is real pass-and-play: hand your device to a friend after answering. No fictional opponent or remote score.</p></div>
  </section>;
}

/** Real mode never imports the answer-key dataset. Its transport receives only
 * public questions and the review the server authorizes after both submit. */
function Remote({owner,subjects,courses,onBack}:{owner:string;subjects:readonly StudySubject[];courses:readonly StudySubject[];onBack:()=>void}) {
  const {isLoaded,isSignedIn,userId,getToken}=useAuth();
  const request=useCallback<DuelTransport>(async(suffix,init={})=>{
    const token=await getToken();
    if(!token)throw new Error("Your sign-in is unavailable. Refresh and try again.");
    const headers=new Headers(init.headers);headers.set("Authorization","Bearer "+token);
    return fetch("/api/revision-duels"+suffix,{...init,headers,cache:"no-store",redirect:"error"});
  },[getToken]);
  if(!isLoaded)return <p className="hub-card p-5 text-sm" role="status">Checking sign-in…</p>;
  if(!isSignedIn||userId!==owner)return <section className="hub-card p-5"><h3 className="font-bold">Sign in to use private matches</h3><p className="mt-1 text-sm text-secondary">Use your ElevateU account, then return to Revision Arcade. Same-device play remains available.</p><button type="button" className={button+" mt-3"} onClick={onBack}>Back</button></section>;
  return <Workspace key={"remote:"+owner} owner={owner} subjects={subjects} courses={courses} local={false} request={request} onBack={onBack}/>;
}

export function RevisionDuels({owner,subjects,courses=[],demo,available}:Props) {
  const [selected,setSelected]=useState<"landing"|"local"|"remote">(()=>demo&&!available?"local":"landing");
  const [local,setLocal]=useState<{owner:string;request:DuelTransport;courses:readonly StudySubject[]}>();
  const [problem,setProblem]=useState("");
  useEffect(()=>{
    if(selected!=="local")return;
    let active=true;
    void Promise.all([import("@/lib/revisionDuelDemo"),import("@/lib/arcadeQuestions")]).then(([transport,bank])=>{
      if(active)setLocal({owner,request:transport.localDuelTransport(owner,bank.getArcadeQuestions),courses:bank.arcadePilotCourses});
    }).catch(()=>{if(active)setProblem("Couldn’t load the local question rounds. Try again.");});
    return ()=>{active=false;};
  },[selected,owner]);
  // An incoming private invitation opens the remote workspace but still
  // requires the recipient to explicitly join.
  useEffect(()=>{
    if(!available||typeof window==="undefined")return;
    const invite=parseDuelInvite(window.location.href);if(!invite)return;
    const frame=requestAnimationFrame(()=>setSelected("remote"));return ()=>cancelAnimationFrame(frame);
  },[available]);
  if(selected==="remote"&&available)return <Remote owner={owner} subjects={subjects} courses={courses.length?courses:subjects} onBack={()=>setSelected("landing")}/>;
  if(selected==="local") {
    if(local?.owner===owner)return <Workspace key={"local:"+owner} owner={owner} subjects={subjects} courses={[...new Map([...local.courses,...courses].map(c=>[c.path,c])).values()]} local request={local.request} onBack={()=>setSelected("landing")}/>;
    return <section className="hub-card p-4"><p role="status" className="text-sm">{problem||"Loading same-device rounds…"}</p><button className={button+" mt-2"} type="button" onClick={()=>{setProblem("");setSelected("landing");}}>Back</button></section>;
  }
  return <Landing available={available} onLocal={()=>{setProblem("");setSelected("local");}} onRemote={()=>setSelected("remote")}/>;
}

function readDraft(key:string,total:number) {
  try {const raw=localStorage.getItem(key);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed)&&parsed.length===total&&parsed.every(n=>Number.isInteger(n)&&n>=-1))return parsed as number[];}}catch{/* optional storage */}
  return Array(total).fill(-1) as number[];
}
function Round({match,local,owner,busy,onSubmit}:{match:DuelView;local:boolean;owner:string;busy:boolean;onSubmit:(answers:number[])=>Promise<boolean>}) {
  const key=localModeKey(owner)+":draft:"+match.id+":"+match.seat;
  const [answers,setAnswers]=useState(()=>readDraft(key,match.questions.length).map((a,i)=>a<match.questions[i].choices.length?a:-1));
  const [index,setIndex]=useState(0);
  const question=match.questions[index],answered=answers.filter(n=>n>=0).length,all=answered===match.questions.length;
  function choose(choice:number) {
    const next=answers.map((n,i)=>i===index?choice:n);setAnswers(next);
    try{localStorage.setItem(key,JSON.stringify(next));}catch{/* optional */}
  }
  async function finish(event:FormEvent) {
    event.preventDefault();
    if(all&&await onSubmit(answers))try{localStorage.removeItem(key);}catch{/* optional */}
  }
  return <form className="hub-card min-w-0 space-y-4 p-4 sm:p-6" onSubmit={finish}>
    <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-bold uppercase tracking-widest text-secondary">{local?"Player "+match.seat:"Your round"}</p><h3 className="mt-1 text-xl font-bold">Question {index+1} of {match.questions.length}</h3></div><span className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1.5 text-sm font-semibold"><Target className="size-4 text-emerald-500" aria-hidden="true"/>{answered}/{match.questions.length} answered</span></div>
    <progress className="block h-2 w-full accent-emerald-600" max={match.questions.length} value={answered} aria-label="Questions answered"/>
    <nav className="flex flex-wrap gap-2" aria-label="Question navigation">{match.questions.map((q,i)=><button type="button" key={q.id} className={button+" min-w-11 "+(i===index?"border-emerald-500/50 bg-emerald-500/10":"")} aria-pressed={i===index} aria-label={"Question "+(i+1)+(answers[i]>=0?", answered":", unanswered")} onClick={()=>setIndex(i)}>{i+1}{answers[i]>=0&&<Check className="size-3 text-emerald-500" aria-hidden="true"/>}</button>)}</nav>
    <fieldset className="space-y-2">
      <legend className="mb-2 w-full">
        <span className="block text-xs font-semibold text-secondary">{question.topic} · {question.difficulty===1?"Warm-up":question.difficulty===2?"Standard":"Stretch"}</span>
        <span className="mt-2 block break-words text-lg font-semibold leading-relaxed">{question.prompt}</span>
      </legend>
      {question.choices.map((choice,i)=><label key={i} className={"flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm "+(answers[index]===i?"border-emerald-500/70 bg-emerald-500/10":"border-[var(--surface-border)] hover:bg-primary-light")}>
        <input type="radio" name={"question:"+question.id} checked={answers[index]===i} onChange={()=>choose(i)}/><span className="min-w-0 flex-1 break-words"><strong className="mr-2">{String.fromCharCode(65+i)}.</strong>{choice}</span>
      </label>)}
    </fieldset>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button type="button" className={button} disabled={index===0} onClick={()=>setIndex(i=>i-1)}><ArrowLeft className="size-4" aria-hidden="true"/> Previous</button>
      {index<match.questions.length-1&&<button type="button" className={button} onClick={()=>setIndex(i=>i+1)}>Next <ArrowRight className="size-4" aria-hidden="true"/></button>}
      <button className={strong} type="submit" disabled={!all||busy}>Submit & lock answers</button>
    </div>
    <p className="text-xs leading-relaxed text-secondary">No timer, no speed bonus. Your unfinished choices stay in this browser; change them until submission. Correct answers are revealed only after both players finish.</p>
  </form>;
}
function Review({match,local,onReplay,onSwitch}:{match:DuelView;local:boolean;onReplay:()=>void;onSwitch:()=>void}) {
  const review=match.review!;
  const tied=review.mine===review.partner;
  return <section className="hub-card min-w-0 p-4 sm:p-6" aria-label="Completed round">
    <p className="text-xs font-bold uppercase tracking-widest text-secondary">Round complete</p>
    <h3 className="mt-1 flex items-center gap-2 text-2xl font-bold"><Sparkles className="size-6 text-amber-500" aria-hidden="true"/>{match.mode==="cooperative"?"Team results":tied?"It's a tie":review.mine>review.partner?"Your round is on top":"Good round!"}</h3>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {match.mode==="cooperative"?<>
        <article className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4"><p className="text-sm text-secondary">Team coverage · at least one correct</p><p className="mt-2 text-3xl font-bold tabular-nums">{review.teamCovered}/{review.total}</p></article>
        <article className="rounded-xl border border-[var(--surface-border)] p-4"><p className="text-sm text-secondary">Both players got it right</p><p className="mt-2 text-3xl font-bold tabular-nums">{review.teamBoth}/{review.total}</p></article>
      </>:<>
        <article className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4"><p className="text-sm text-secondary">{local?"Player "+match.seat:"Your score"}</p><p className="mt-2 text-3xl font-bold tabular-nums">{review.mine}/{review.total}</p></article>
        <article className="rounded-xl border border-[var(--surface-border)] p-4"><p className="text-sm text-secondary">{local?"Other player":"Study partner"}</p><p className="mt-2 text-3xl font-bold tabular-nums">{review.partner}/{review.total}</p></article>
      </>}
    </div>
    <h4 className="mt-5 font-bold">Review the questions together</h4>
    <ol className="mt-3 space-y-3">{review.questions.map((row,i)=><li key={row.question.id} className="rounded-xl border border-[var(--surface-border)] p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2"><p className="text-xs font-semibold text-secondary">Q{i+1} · {row.question.topic}</p><span className={"rounded-full px-2 py-1 text-xs font-semibold "+(row.youCorrect?"bg-emerald-500/10 text-foreground":"bg-amber-500/10 text-foreground")}>{row.youCorrect?"You got it":"Revisit"}</span></div>
      <p className="mt-1 break-words font-semibold">{row.question.prompt}</p>
      <p className="mt-2 break-words text-sm"><strong>Your choice:</strong> {row.question.choices[row.yourChoice]}</p>
      <p className="mt-1 break-words text-sm"><strong>Correct answer:</strong> {row.question.choices[row.correctIndex]}</p>
      <p className="mt-2 break-words text-sm text-secondary">{row.explanation}</p>
      <p className="mt-2 text-xs text-secondary">{row.partnerCorrect?"Partner understood this question.":"Partner can revisit this question too."}</p>
    </li>)}</ol>
    <p className="mt-3 text-xs text-secondary">Only accuracy counts. No opponent answer choices or private notes are displayed. These original practice questions are not exam-board marks or predicted grades.</p>
    <div className="mt-4 flex flex-wrap gap-2"><button type="button" className={strong} onClick={onReplay}>Play another round</button>{local&&<button type="button" className={button} onClick={onSwitch}>Switch to other player’s review</button>}</div>
  </section>;
}

function Workspace({owner,subjects,courses,local,request,onBack}:{owner:string;subjects:readonly StudySubject[];courses:readonly StudySubject[];local:boolean;request:DuelTransport;onBack:()=>void}) {
  const [id,setId]=useState<string>();
  const [matches,setMatches]=useState<DuelRow[]>([]);
  const [match,setMatch]=useState<DuelView>();
  const [code,setCode]=useState("");
  const [joinCode,setJoinCode]=useState("");
  const [course,setCourse]=useState(subjects.find(s=>courses.some(c=>c.path===s.path))?.path??courses[0]?.path??"");
  const [mode,setMode]=useState<DuelMode>("duel");
  const [difficulty,setDifficulty]=useState<DuelDifficulty>("mixed");
  const [group,setGroup]=useState("");
  const [groups,setGroups]=useState<Group[]>([]);
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(true);
  const [problem,setProblem]=useState("");
  const [notice,setNotice]=useState("");
  const [confirmClose,setConfirmClose]=useState(false);
  const revision=useRef(0),currentId=useRef<string|undefined>(undefined),saving=useRef(false);
  const createRef=useRef<HTMLFormElement>(null);

  const refresh=useCallback(async(signal?:AbortSignal)=>{
    if(saving.current||signal?.aborted)return;
    const version=++revision.current,requested=currentId.current;
    try {
      const response=await request(requested?"?match="+requested:"",{signal});
      const result=await response.json() as ResponseData;
      if(signal?.aborted||version!==revision.current)return;
      if(!response.ok) {
        if(requested&&[401,403,404].includes(response.status)){setMatch(undefined);setCode("");}
        throw new Error(result.error??"Couldn’t load this revision round.");
      }
      if(result.match)setMatch(result.match);
      if(result.matches)setMatches(result.matches);
      setProblem("");
    }catch(err){if(!signal?.aborted&&version===revision.current)setProblem(err instanceof Error?err.message:"Couldn’t load the round.");}
    finally{if(!signal?.aborted&&version===revision.current)setLoading(false);}
  },[request]);

  useEffect(()=>{
    const controller=new AbortController(),sync=()=>{if(!document.hidden)void refresh(controller.signal);};
    sync(); const interval=window.setInterval(sync,5000);
    document.addEventListener("visibilitychange",sync);
    return ()=>{controller.abort();window.clearInterval(interval);document.removeEventListener("visibilitychange",sync);};
  },[id,refresh]);
  useEffect(()=>{
    if(local)return;
    const controller=new AbortController();
    void request("?groups=1",{signal:controller.signal}).then(async res=>{if(res.ok&&!controller.signal.aborted){const value=await res.json() as ResponseData;setGroups(value.groups??[]);}}).catch(()=>{/* group locking is optional */});
    const frame=requestAnimationFrame(()=>{
      const invite=parseDuelInvite(window.location.href);
      if(invite){setJoinCode(invite);window.history.replaceState(null,"",window.location.pathname+window.location.search);}
    });
    return ()=>{controller.abort();cancelAnimationFrame(frame);};
  },[request,local]);

  function open(next?:string) {
    revision.current++;currentId.current=next;setId(next);setMatch(undefined);setCode("");setConfirmClose(false);setProblem("");setNotice("");setLoading(true);
  }
  async function write(payload:object,message?:string) {
    if(saving.current)return false;
    saving.current=true;revision.current++;setBusy(true);setProblem("");setNotice("");
    try {
      const response=await request("",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const result=await response.json() as ResponseData;
      if(!response.ok)throw new Error(result.error??"Couldn’t save your round.");
      if(result.match) {
        if(result.match.id!==currentId.current){open(result.match.id);}
        setMatch(result.match);setLoading(false);
      }
      if(result.code)setCode(result.code);
      if(result.closed){
        const closedId=currentId.current;
        if(closedId)try{for(const seat of [1,2])localStorage.removeItem(localModeKey(owner)+":draft:"+closedId+":"+seat);}catch{/* optional */}
        open();setNotice("Round closed.");
      }
      if(result.stored===false)setNotice("Saved in this tab only. Device storage is unavailable; closing the tab may lose this round.");
      else if(message)setNotice(message);
      return true;
    }catch(err){setProblem(err instanceof Error?err.message:"Couldn’t save the round.");return false;}
    finally{saving.current=false;setBusy(false);}
  }
  function replay() {
    if(!match)return;
    setCourse(match.coursePath);setMode(match.mode);setDifficulty(match.difficulty);setGroup("");open();
    window.setTimeout(()=>createRef.current?.scrollIntoView({block:"start",behavior:"smooth"}),0);
  }
  async function copy(text:string) {
    try{await navigator.clipboard.writeText(text);setNotice("Invitation copied. Share it privately with your study partner.");}
    catch{setNotice("Select the invitation text above and copy it yourself.");}
  }
  const shareLink=code&&typeof window!=="undefined"?window.location.origin+"/hub?view=arcade&game=duels#duel="+code:"";
  const supported=courses.some(c=>c.path===course);
  const pinned=courses.filter(c=>subjects.some(s=>s.path===c.path));
  const others=courses.filter(c=>!pinned.some(s=>s.path===c.path));
  return <section className="space-y-3" aria-label="Revision duels">
    <div className="hub-card flex flex-wrap items-center justify-between gap-2 p-4">
      <div><p className="text-xs font-bold uppercase tracking-widest text-secondary">Revision Arcade · {local?"Same-device pass-and-play":"Remote private matches"}</p><h2 className="mt-1 text-2xl font-bold">Revision duels</h2></div>
      <div className="flex flex-wrap gap-2">{id&&<button type="button" className={button} disabled={busy} onClick={()=>open()}><ArrowLeft className="size-4" aria-hidden="true"/> My rounds</button>}<button type="button" className={button} disabled={busy} onClick={onBack}>Change mode</button></div>
    </div>
    {local&&<p className="hub-card border-amber-500/30 p-3 text-sm"><strong>Same-device pass-and-play.</strong> Two people play in turn on this browser. No remote peer, public rankings, XP or real account match is generated. Device storage keeps rounds locally; this mode isn’t designed to hide answers from someone inspecting the browser.</p>}
    {problem&&<div className="hub-card flex flex-wrap items-center justify-between gap-2 p-3 text-sm" role="alert">{problem}<button type="button" className="hub-link min-h-11" onClick={()=>void refresh()}>Refresh</button></div>}
    {notice&&<p className="text-sm font-semibold" role="status">{notice}</p>}
    {!id?<>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <form ref={createRef} className="hub-card space-y-3 p-4 sm:p-5" onSubmit={event=>{event.preventDefault();void write({action:"create",coursePath:course,mode,difficulty,...(!local&&group?{group}:{})},"Round created.");}}>
          <h3 className="text-lg font-bold">Start a round</h3><p className="text-sm text-secondary">Choose one exact course. Both players get an identical selection of up to five original practice questions.</p>
          <label className="block text-sm">Course<select className={field} required value={course} onChange={e=>{setCourse(e.target.value);setDifficulty("mixed");}}>
            {!courses.length&&<option value="">No pilot courses available yet</option>}
            {pinned.length>0&&<optgroup label="My courses">{pinned.map(c=><option key={c.path} value={c.path}>{courseLabel(c.path,courses)}</option>)}</optgroup>}
            {others.length>0&&<optgroup label="Other supported courses">{others.map(c=><option key={c.path} value={c.path}>{courseLabel(c.path,courses)}</option>)}</optgroup>}
          </select></label>
          <fieldset className="grid gap-2 sm:grid-cols-2"><legend className="mb-2 text-sm font-semibold">Round type</legend>{([["duel","Accuracy duel"],["cooperative","Cooperative"]] as const).map(([key,label])=><label key={key} className={"flex min-h-11 items-center gap-2 rounded-xl border p-3 text-sm "+(mode===key?"border-emerald-500/70 bg-emerald-500/10":"border-[var(--surface-border)]")}><input type="radio" name="duel-mode" checked={mode===key} onChange={()=>setMode(key)}/>{label}</label>)}</fieldset>
          <label className="block text-sm">Difficulty<select className={field} value={difficulty} onChange={e=>setDifficulty(e.target.value as DuelDifficulty)}>{Object.entries(difficultyLabel).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
          {!local&&groups.length>0&&<label className="block text-sm">Limit invite to a private Canopy group (optional)<select className={field} value={group} onChange={e=>setGroup(e.target.value)}><option value="">Anyone with the private invitation</option>{groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>}
          <button type="submit" disabled={busy||!supported} className={strong}>{local?"Start player one":"Create private match"}</button>
          <p className="text-xs text-secondary">{local?"Both people use this device.":"Creating a match permits the invited participant to see your eventual score and correct/not-correct per question, never your profile or private notes."}</p>
        </form>
        {!local?<form className="hub-card space-y-3 p-4 sm:p-5" onSubmit={event=>{event.preventDefault();const token=parseDuelInvite(joinCode);if(!token){setProblem("Paste a valid private invite code or link.");return;}void write({action:"join",code:token},"Joined private match.");}}>
          <h3 className="flex items-center gap-2 text-lg font-bold"><Users className="size-5" aria-hidden="true"/> Join a private match</h3><p className="text-sm text-secondary">Use the invitation a friend has chosen to share. We won’t search for public opponents or send invitations for you.</p>
          <label className="block text-sm">Invite code or link<input className={field} maxLength={300} required value={joinCode} onChange={e=>setJoinCode(e.target.value)} autoComplete="off" spellCheck={false} placeholder="Paste invite"/></label>
          <button className={button} disabled={busy}>Join & consent to shared results</button><p className="text-xs text-secondary">Your eventual score and correct/not-correct for the questions are available to this one study partner only after both submit.</p>
        </form>:<article className="hub-card p-4 sm:p-5"><h3 className="text-lg font-bold">How to pass and play</h3><ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-secondary"><li>Player one completes the round and locks their answers.</li><li>Hand your device to player two. They answer the same questions without seeing the first answers.</li><li>Review together when both finish. The goal is to understand the questions.</li></ol></article>}
      </div>
      <section className="hub-card p-4 sm:p-5"><h3 className="font-bold">Your rounds</h3><p className="mt-1 text-xs text-secondary">Rounds are available for 14 days. Close them sooner whenever you wish.</p>
        {loading?<p className="mt-3 text-sm" role="status">Checking rounds…</p>:matches.length===0?<p className="mt-3 text-sm text-secondary">No rounds yet. Start with a course you both know.</p>:<ul className="mt-3 grid gap-2 sm:grid-cols-2">{matches.map(row=><li key={row.id}><button type="button" disabled={busy} className={button+" w-full justify-between text-left"} onClick={()=>open(row.id)}><span className="min-w-0"><strong className="block break-words text-sm">{courseLabel(row.coursePath,courses)}</strong><span className="block text-xs text-secondary">{modeLabel[row.mode]} · {difficultyLabel[row.difficulty]}</span></span><span className="shrink-0 text-xs font-semibold">{roundStatus(row,local)}</span></button></li>)}</ul>}
      </section>
    </>:!match?loading?<p className="hub-card p-4 text-sm" role="status">Loading this round…</p>:<p className="hub-card p-4 text-sm text-secondary">This round isn’t available. Return to My rounds or refresh.</p>:<>
      <header className="hub-card p-4 sm:p-5"><p className="text-xs font-bold uppercase tracking-widest text-secondary">{modeLabel[match.mode]} · {difficultyLabel[match.difficulty]}</p><h3 className="mt-1 break-words text-xl font-bold">{courseLabel(match.coursePath,courses)}</h3><p className="mt-1 text-sm text-secondary">{match.questions.length} questions · {roundStatus(match,local)}{match.groupBound?" · Private Canopy membership required":""}</p>
        {!local&&match.seat===1&&!match.partnerJoined&&<div className="mt-3 rounded-xl border border-[var(--surface-border)] p-3">
          <h4 className="font-semibold">Your private invitation</h4><p className="mt-1 text-xs text-secondary">Share this once with someone you know. No public discovery, and you can play your part before they join.</p>
          {code?<><label className="mt-2 block text-sm">Invite link<input className={field} readOnly value={shareLink} onFocus={e=>e.target.select()}/></label><div className="mt-2 flex flex-wrap gap-2"><button type="button" className={button} onClick={()=>void copy(shareLink)}><Copy className="size-4" aria-hidden="true"/> Copy link</button><button type="button" className={button} onClick={()=>void copy(code)}>Copy code</button><button type="button" className={button} disabled={busy} onClick={()=>void write({action:"new-invite",match:match.id},"Old invitation replaced.")}>Replace code</button></div></>:<button type="button" className={button+" mt-2"} disabled={busy} onClick={()=>void write({action:"new-invite",match:match.id},"Fresh invitation created.")}>Get a fresh invite</button>}
        </div>}
      </header>
      {match.review?<Review match={match} local={local} onReplay={replay} onSwitch={()=>void write({action:"switch-seat",match:match.id})}/>:match.submitted?<section className="hub-card p-5 text-center sm:p-8">
        <LockKeyhole className="mx-auto size-10 text-emerald-500" aria-hidden="true"/><h3 className="mt-3 text-xl font-bold">Answers locked</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-secondary">{local?"Hand the device to player two. Neither player's answers will be revealed until both finish.":match.partnerJoined?"Your partner can take as long as they need. Results are held until they submit too.":"Send your private invitation. Results appear only after your partner joins and submits."}</p>
        {local?<button type="button" className={strong+" mt-4"} disabled={busy} onClick={()=>void write({action:"switch-seat",match:match.id})}>Hand over to player two</button>:<div className="mt-4 flex flex-wrap justify-center gap-2"><button type="button" className={button} onClick={()=>void refresh()}><Clock3 className="size-4" aria-hidden="true"/> Check status</button><button type="button" className={button} onClick={()=>open()}>Come back later</button></div>}
      </section>:<Round key={match.id+":"+match.seat} match={match} local={local} owner={owner} busy={busy} onSubmit={answers=>write({action:"submit",match:match.id,answers},"Your answers are locked.")}/>}
      <div className="hub-card p-3 sm:p-4"><p className="text-xs text-secondary">Participation is voluntary. Close the round if you no longer want to share results. This removes the match and both stored answers.</p>
        {confirmClose?<div className="mt-2 flex flex-wrap gap-2"><button type="button" className={button} disabled={busy} onClick={()=>void write({action:"leave",match:match.id})}>Close round and remove answers</button><button type="button" className={button} onClick={()=>setConfirmClose(false)}>Keep round</button></div>:<button type="button" className="hub-link mt-1 min-h-11 text-sm" onClick={()=>setConfirmClose(true)}>Close round</button>}
      </div>
    </>}
  </section>;
}
