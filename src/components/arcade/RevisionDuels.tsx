"use client";

import { useAuth } from "@clerk/nextjs";
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock3, Copy, Flag, Handshake, LockKeyhole, RotateCcw, Sparkles, Swords, Target, Users } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { StudySubject } from "@/lib/studyWorkspace";
import { duelLengths, duelStatus, duelTopicSummary, eligibleDuelQuestions, parseDuelInvite, reviewMatches, type DuelDifficulty, type DuelMode, type DuelReviewFilter, type DuelRow, type DuelView, type LocalDuelRoundKind } from "@/lib/revisionDuels";
import type { DuelTransport } from "@/lib/revisionDuelDemo";
import type { ArcadeQuestion } from "@/lib/arcadeQuestions";

const button="hub-soft min-h-11 justify-center";
const field="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--surface-border)] bg-primary-light px-3 text-sm";
const strong="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--site-action)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50";
const modeLabel={duel:"Revision duel",cooperative:"Cooperative study"};
const difficultyLabel={mixed:"Mixed",warmup:"Warm-up",stretch:"Stretch"};
const roundKindLabel={fresh:"Fresh questions",retry:"Targeted retry",replay:"Same-question practice"};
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
  const [local,setLocal]=useState<{owner:string;request:DuelTransport;courses:readonly StudySubject[];getQuestions:(path:string)=>ArcadeQuestion[]}>();
  const [problem,setProblem]=useState("");
  useEffect(()=>{
    if(selected!=="local")return;
    let active=true;
    void Promise.all([import("@/lib/revisionDuelDemo"),import("@/lib/arcadeQuestions")]).then(([transport,bank])=>{
      if(active)setLocal({owner,request:transport.localDuelTransport(owner,bank.getArcadeQuestions),courses:bank.arcadePilotCourses,getQuestions:bank.getArcadeQuestions});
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
    if(local?.owner===owner)return <Workspace key={"local:"+owner} owner={owner} subjects={subjects} courses={[...new Map([...local.courses,...courses].map(c=>[c.path,c])).values()]} local getQuestions={local.getQuestions} request={local.request} onBack={()=>setSelected("landing")}/>;
    return <section className="hub-card p-4"><p role="status" className="text-sm">{problem||"Loading same-device rounds…"}</p><button className={button+" mt-2"} type="button" onClick={()=>{setProblem("");setSelected("landing");}}>Back</button></section>;
  }
  return <Landing available={available} onLocal={()=>{setProblem("");setSelected("local");}} onRemote={()=>setSelected("remote")}/>;
}

type RoundDraft={answers:number[];flags:number[];index:number};
function readDraft(key:string,total:number):RoundDraft {
  try {const raw=localStorage.getItem(key);if(raw){
    const parsed=JSON.parse(raw),answers=Array.isArray(parsed)?parsed:parsed?.answers;
    if(Array.isArray(answers)&&answers.length===total&&answers.every(n=>Number.isInteger(n)&&n>=-1)){
      const flags=Array.isArray(parsed?.flags)?[...new Set<number>(parsed.flags.filter((n:unknown)=>typeof n==="number"&&Number.isInteger(n)&&n>=0&&n<total))]:[];
      const index=Number.isInteger(parsed?.index)&&parsed.index>=0&&parsed.index<total?parsed.index:0;
      return {answers,flags,index};
    }
  }}catch{/* optional storage */}
  return {answers:Array(total).fill(-1) as number[],flags:[],index:0};
}
function Round({match,local,owner,busy,onSubmit}:{match:DuelView;local:boolean;owner:string;busy:boolean;onSubmit:(answers:number[])=>Promise<boolean>}) {
  const key=localModeKey(owner)+":draft:"+match.id+":"+match.seat;
  const [draft,setDraft]=useState(()=>{const value=readDraft(key,match.questions.length);return {...value,answers:value.answers.map((a,i)=>a<match.questions[i].choices.length?a:-1)};});
  const {answers,index,flags}=draft;
  const question=match.questions[index],answered=answers.filter(n=>n>=0).length,all=answered===match.questions.length;
  function update(next:RoundDraft){
    setDraft(next);
    try{localStorage.setItem(key,JSON.stringify(next));}catch{/* optional */}
  }
  const go=(next:number)=>update({...draft,index:next});
  function choose(choice:number) {
    update({...draft,answers:answers.map((n,i)=>i===index?choice:n)});
  }
  const nextUnanswered=answers.findIndex((answer,i)=>answer<0&&i!==index);
  const nextFlagged=flags.find(i=>i>index)??flags.find(i=>i!==index);
  const flagged=flags.includes(index);
  async function finish(event:FormEvent) {
    event.preventDefault();
    if(all&&await onSubmit(answers))try{localStorage.removeItem(key);}catch{/* optional */}
  }
  return <form className="hub-card min-w-0 space-y-4 p-4 sm:p-6" onSubmit={finish}>
    <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-bold uppercase tracking-widest text-secondary">{local?"Player "+match.seat:"Your round"}</p><h3 className="mt-1 text-xl font-bold">Question {index+1} of {match.questions.length}</h3></div><span className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1.5 text-sm font-semibold"><Target className="size-4 text-emerald-500" aria-hidden="true"/>{answered}/{match.questions.length} answered</span></div>
    <progress className="block h-2 w-full accent-emerald-600" max={match.questions.length} value={answered} aria-label="Questions answered"/>
    <nav className="flex flex-wrap gap-2" aria-label="Question navigation">{match.questions.map((q,i)=><button type="button" key={q.id} className={button+" min-w-11 "+(i===index?"border-emerald-500/50 bg-emerald-500/10":"")} aria-pressed={i===index} aria-label={"Question "+(i+1)+(answers[i]>=0?", answered":", unanswered")+(flags.includes(i)?", flagged":"")} onClick={()=>go(i)}>{i+1}{answers[i]>=0&&<Check className="size-3 text-emerald-500" aria-hidden="true"/>}{flags.includes(i)&&<Flag className="size-3 text-amber-500" aria-hidden="true"/>}</button>)}</nav>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" aria-pressed={flagged} className={button+(flagged?" border-amber-500/60 bg-amber-500/10":"")} onClick={()=>update({...draft,flags:flagged?flags.filter(i=>i!==index):[...flags,index].sort((a,b)=>a-b)})}><Flag className="size-4" aria-hidden="true"/> {flagged?"Remove flag":"Flag to revisit"}</button>
      {nextUnanswered>=0&&<button type="button" className={button} onClick={()=>go(nextUnanswered)}>Jump to unanswered</button>}
      {nextFlagged!==undefined&&<button type="button" className={button} onClick={()=>go(nextFlagged)}>Next flagged ({flags.length})</button>}
    </div>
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
      <button type="button" className={button} disabled={index===0} onClick={()=>go(index-1)}><ArrowLeft className="size-4" aria-hidden="true"/> Previous</button>
      {index<match.questions.length-1&&<button type="button" className={button} onClick={()=>go(index+1)}>Next <ArrowRight className="size-4" aria-hidden="true"/></button>}
      <button className={strong} type="submit" disabled={!all||busy}>Submit & lock answers</button>
    </div>
    <p className="text-xs leading-relaxed text-secondary">No timer, no speed bonus. Your unfinished answers, flags and position stay in this browser; they are separate for each turn. Correct answers are revealed only after both players finish.{flags.length>0?" You’ve flagged "+flags.length+" question"+(flags.length===1?"":"s")+" for a last look before submission.":""}</p>
  </form>;
}
function Review({match,local,busy,freshAvailable,onReplay,onSwitch,onRematch}:{match:DuelView;local:boolean;busy:boolean;freshAvailable:boolean;onReplay:()=>void;onSwitch:()=>void;onRematch:(kind:LocalDuelRoundKind)=>void}) {
  const review=match.review!;
  const [filter,setFilter]=useState<DuelReviewFilter>("all");
  const tied=review.mine===review.partner;
  const topics=duelTopicSummary(review);
  const bothMissed=review.total-review.teamCovered,oneCorrect=review.teamCovered-review.teamBoth;
  const filteredRows=review.questions.map((row,index)=>({row,index})).filter(({row})=>reviewMatches(row,filter));
  const retryCount=review.total-review.teamBoth;
  const filterOptions:readonly [DuelReviewFilter,string,number][]=[["all","All",review.total],["either","Either missed",retryCount],["bothMissed","Both missed",bothMissed],["bothCorrect","Both correct",review.teamBoth]];
  return <section className="hub-card min-w-0 p-4 sm:p-6" aria-label="Completed round">
    <p className="text-xs font-bold uppercase tracking-widest text-secondary">Round complete</p>
    <div className="mt-1 rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 via-transparent to-amber-500/10 p-4 sm:p-5">
      <h3 className="flex items-center gap-2 text-2xl font-bold"><Sparkles className="size-6 text-amber-500" aria-hidden="true"/>{match.mode==="cooperative"?"Team results":tied?"It's a tie":review.mine>review.partner?"Your round is on top":"Good round!"}</h3>
      <p className="mt-2 text-sm text-secondary">{review.teamBoth===review.total?"Every answer was correct for both players. Challenge yourselves with a different set next.":bothMissed>0?"You found "+bothMissed+" question"+(bothMissed===1?"":"s")+" to work through together. Start with those, then explain the answers only one of you knew.":"Between you, every question is covered! Share your methods on the ones only one of you knew."}</p>
      <div className="mt-4 flex h-3 overflow-hidden rounded-full border border-[var(--surface-border)]" aria-hidden="true">
        <span className="bg-emerald-500" style={{width:100*review.teamBoth/review.total+"%"}}/><span className="bg-sky-500" style={{width:100*oneCorrect/review.total+"%"}}/><span className="bg-amber-500" style={{width:100*bothMissed/review.total+"%"}}/>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold"><span><span className="mr-1 inline-block size-2 rounded-full bg-emerald-500"/>Both correct {review.teamBoth}</span><span><span className="mr-1 inline-block size-2 rounded-full bg-sky-500"/>One correct {oneCorrect}</span><span><span className="mr-1 inline-block size-2 rounded-full bg-amber-500"/>Both missed {bothMissed}</span></div>
    </div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {match.mode==="cooperative"?<>
        <article className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4"><p className="text-sm text-secondary">Team coverage · at least one correct</p><p className="mt-2 text-3xl font-bold tabular-nums">{review.teamCovered}/{review.total}</p></article>
        <article className="rounded-xl border border-[var(--surface-border)] p-4"><p className="text-sm text-secondary">Both players got it right</p><p className="mt-2 text-3xl font-bold tabular-nums">{review.teamBoth}/{review.total}</p></article>
      </>:<>
        <article className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4"><p className="text-sm text-secondary">{local?"Player "+match.seat:"Your score"}</p><p className="mt-2 text-3xl font-bold tabular-nums">{review.mine}/{review.total}</p></article>
        <article className="rounded-xl border border-[var(--surface-border)] p-4"><p className="text-sm text-secondary">{local?"Other player":"Study partner"}</p><p className="mt-2 text-3xl font-bold tabular-nums">{review.partner}/{review.total}</p></article>
      </>}
    </div>
    {match.mode==="cooperative"&&<p className="mt-3 text-sm text-secondary">Individual scores: {local?"Player "+match.seat:"You"} <strong>{review.mine}/{review.total}</strong> · {local?"Other player":"Study partner"} <strong>{review.partner}/{review.total}</strong>. Team coverage is not the sum of the two scores.</p>}
    <div className="mt-5">
      <h4 className="flex items-center gap-2 font-bold"><Target className="size-4 text-emerald-500" aria-hidden="true"/> Topic breakdown</h4>
      <p className="mt-1 text-xs text-secondary">A snapshot of this round, not a syllabus mastery grade.</p>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">{topics.map(topic=><li key={topic.topic} className="min-w-0 rounded-xl border border-[var(--surface-border)] p-3">
        <p className="break-words text-sm font-semibold">{topic.topic}</p><p className="mt-1 text-xs text-secondary">{topic.total} question{topic.total!==1?"s":""} · {topic.bothCorrect} both correct · {topic.oneCorrect} one correct · {topic.bothMissed} both missed</p>
        <p className="mt-2 text-xs font-semibold">{topic.bothMissed>0?"Learn together":topic.oneCorrect>0?"Teach each other":"Secure in this round"}</p>
      </li>)}</ul>
    </div>
    <h4 className="mt-5 flex items-center gap-2 font-bold"><BookOpen className="size-4 text-sky-500" aria-hidden="true"/> Review the questions together</h4>
    <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Filter round review">{filterOptions.map(([value,label,count])=><button key={value} type="button" aria-pressed={filter===value} className={button+(filter===value?" border-emerald-500/60 bg-emerald-500/10":"")} onClick={()=>setFilter(value)}>{label} ({count})</button>)}</div>
    {!filteredRows.length&&<p className="mt-3 rounded-xl border border-[var(--surface-border)] p-3 text-sm text-secondary" role="status">No questions in this review filter.</p>}
    <ol className="mt-3 space-y-3">{filteredRows.map(({row,index})=><li key={row.question.id} className="rounded-xl border border-[var(--surface-border)] p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-2"><p className="text-xs font-semibold text-secondary">Q{index+1} · {row.question.topic}</p><span className={"rounded-full px-2 py-1 text-xs font-semibold "+(row.youCorrect&&row.partnerCorrect?"bg-emerald-500/10 text-foreground":row.youCorrect||row.partnerCorrect?"bg-sky-500/10 text-foreground":"bg-amber-500/10 text-foreground")}>{row.youCorrect&&row.partnerCorrect?"Both understood":row.youCorrect||row.partnerCorrect?"Teach each other":"Learn together"}</span></div>
      <p className="mt-1 break-words font-semibold">{row.question.prompt}</p>
      <p className="mt-2 break-words text-sm"><strong>Your choice:</strong> {row.question.choices[row.yourChoice]}</p>
      <p className="mt-1 break-words text-sm"><strong>Correct answer:</strong> {row.question.choices[row.correctIndex]}</p>
      <p className="mt-2 break-words text-sm text-secondary">{row.explanation}</p>
      <p className="mt-2 text-xs text-secondary">{row.partnerCorrect?"Partner understood this question.":"Partner can revisit this question too."}</p>
    </li>)}</ol>
    <p className="mt-3 text-xs text-secondary">Only accuracy counts. No opponent answer choices or private notes are displayed. These original practice questions are not exam-board marks or predicted grades.</p>
    {local&&<aside className="mt-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4">
      <h4 className="font-bold">Keep the momentum</h4><p className="mt-1 text-sm text-secondary">Start a new round without overwriting either player’s results. A retry or replay deliberately repeats the earlier questions and is labelled as practice.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <button type="button" className={strong} disabled={busy||!freshAvailable} onClick={()=>onRematch("fresh")}><Swords className="size-4" aria-hidden="true"/> Fresh rematch</button>
        <button type="button" className={button} disabled={busy||retryCount===0} onClick={()=>onRematch("retry")}><Target className="size-4" aria-hidden="true"/> Targeted retry ({retryCount})</button>
        <button type="button" className={button} disabled={busy} onClick={()=>onRematch("replay")}><RotateCcw className="size-4" aria-hidden="true"/> Replay these questions</button>
        <button type="button" className={button} disabled={busy} onClick={onReplay}>Change round settings</button>
      </div>
      <p className="mt-2 text-xs text-secondary">{freshAvailable?"Fresh rematch excludes every question just seen.":"Not enough unseen questions remain in this exact selection for a fresh rematch. Change settings or choose a review round."} Targeted retry includes only questions either person missed.</p>
    </aside>}
    <div className="mt-4 flex flex-wrap gap-2">{!local&&<button type="button" className={strong} onClick={onReplay}>Play another round</button>}{local&&<button type="button" className={button} disabled={busy} onClick={onSwitch}>Switch to other player’s review</button>}</div>
  </section>;
}

function Workspace({owner,subjects,courses,local,getQuestions,request,onBack}:{owner:string;subjects:readonly StudySubject[];courses:readonly StudySubject[];local:boolean;getQuestions?:(path:string)=>ArcadeQuestion[];request:DuelTransport;onBack:()=>void}) {
  const [id,setId]=useState<string>();
  const [matches,setMatches]=useState<DuelRow[]>([]);
  const [match,setMatch]=useState<DuelView>();
  const [code,setCode]=useState("");
  const [joinCode,setJoinCode]=useState("");
  const [course,setCourse]=useState(subjects.find(s=>courses.some(c=>c.path===s.path))?.path??courses[0]?.path??"");
  const [mode,setMode]=useState<DuelMode>("duel");
  const [difficulty,setDifficulty]=useState<DuelDifficulty>("mixed");
  const [topic,setTopic]=useState("");
  const [length,setLength]=useState<number>(5);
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
    setCourse(match.coursePath);setMode(match.mode);setDifficulty(match.difficulty);setTopic(match.topic??"");setLength(duelLengths.some(n=>n===match.questions.length)?match.questions.length:3);setGroup("");open();
    window.setTimeout(()=>createRef.current?.scrollIntoView({block:"start",behavior:"smooth"}),0);
  }
  async function copy(text:string) {
    try{await navigator.clipboard.writeText(text);setNotice("Invitation copied. Share it privately with your study partner.");}
    catch{setNotice("Select the invitation text above and copy it yourself.");}
  }
  const shareLink=code&&typeof window!=="undefined"?window.location.origin+"/hub?view=arcade&game=duels#duel="+code:"";
  const questionPool=local?getQuestions?.(course)??[]:[];
  const topicCounts=[...new Set(questionPool.map(q=>q.topic))].sort().map(label=>({label,count:eligibleDuelQuestions(questionPool,difficulty,{topic:label}).length}));
  const eligibleCount=eligibleDuelQuestions(questionPool,difficulty,{topic:topic||undefined}).length;
  const supported=courses.some(c=>c.path===course)&&(!local||eligibleCount>=length);
  const freshAvailable=Boolean(local&&match&&eligibleDuelQuestions(getQuestions?.(match.coursePath)??[],match.difficulty,{topic:match.topic,excludeIds:match.questions.map(q=>q.id)}).length>=match.questions.length);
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
        <form ref={createRef} className="hub-card space-y-3 p-4 sm:p-5" onSubmit={event=>{event.preventDefault();if(!supported)return;void write({action:"create",coursePath:course,mode,difficulty,...(local?{length,...(topic?{topic}:{})}:{}),...(!local&&group?{group}:{})},"Round created.");}}>
          <h3 className="text-lg font-bold">Start a round</h3><p className="text-sm text-secondary">Choose one exact course. Both players get an identical selection of {local?"original practice questions, with the topic and length you choose.":"up to five original practice questions."}</p>
          <label className="block text-sm">Course<select className={field} required value={course} onChange={e=>{setCourse(e.target.value);setDifficulty("mixed");setTopic("");setLength(5);}}>
            {!courses.length&&<option value="">No pilot courses available yet</option>}
            {pinned.length>0&&<optgroup label="My courses">{pinned.map(c=><option key={c.path} value={c.path}>{courseLabel(c.path,courses)}</option>)}</optgroup>}
            {others.length>0&&<optgroup label="Other supported courses">{others.map(c=><option key={c.path} value={c.path}>{courseLabel(c.path,courses)}</option>)}</optgroup>}
          </select></label>
          <fieldset className="grid gap-2 sm:grid-cols-2"><legend className="mb-2 text-sm font-semibold">Round type</legend>{([["duel","Accuracy duel","Compare correct answers.",Swords],["cooperative","Cooperative","Cover every question as a team.",Handshake]] as const).map(([key,label,detail,Icon])=><label key={key} className={"flex min-h-16 cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm "+(mode===key?"border-emerald-500/70 bg-emerald-500/10":"border-[var(--surface-border)]")}><input className="mt-1" type="radio" name="duel-mode" checked={mode===key} onChange={()=>setMode(key)}/><span className="min-w-0"><span className="flex items-center gap-1.5 font-semibold"><Icon className="size-4 shrink-0" aria-hidden="true"/>{label}</span><span className="mt-1 block text-xs text-secondary" aria-hidden="true">{detail}</span></span></label>)}</fieldset>
          <label className="block text-sm">Difficulty<select className={field} value={difficulty} onChange={e=>{setDifficulty(e.target.value as DuelDifficulty);if(local)setLength(3);}}>{Object.entries(difficultyLabel).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
          {local&&<>
            <label className="block text-sm">Topic<select className={field} value={topic} onChange={e=>{setTopic(e.target.value);setLength(3);}}>
              <option value="">All available topics</option>{topicCounts.map(({label,count})=><option key={label} value={label} disabled={count===0}>{label} · {count} question{count!==1?"s":""}</option>)}
            </select></label>
            <fieldset><legend className="mb-2 text-sm font-semibold">Round length</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{duelLengths.map(n=><label key={n} className={"flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2 text-sm "+(length===n?"border-emerald-500/60 bg-emerald-500/10":"border-[var(--surface-border)]")+(n>eligibleCount?" opacity-50":"")}><input type="radio" name="duel-length" checked={length===n} disabled={n>eligibleCount} onChange={()=>setLength(n)}/>{n} Qs</label>)}</div></fieldset>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3" role="status">
              <p className="flex items-center gap-2 text-sm font-semibold"><Target className="size-4 text-emerald-500" aria-hidden="true"/> {eligibleCount} eligible original question{eligibleCount!==1?"s":""}</p>
              <p className="mt-1 text-xs text-secondary">{eligibleCount<3?"There aren't three questions in this exact selection yet. Pick another topic or difficulty.":eligibleCount<length?"Choose one of the available shorter round lengths.":length+" questions for each player · same question order · no countdown"}</p>
            </div>
          </>}
          {!local&&groups.length>0&&<label className="block text-sm">Limit invite to a private Canopy group (optional)<select className={field} value={group} onChange={e=>setGroup(e.target.value)}><option value="">Anyone with the private invitation</option>{groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>}
          <button type="submit" disabled={busy||!supported} className={strong}>{local?"Start player one":"Create private match"}</button>
          <p className="text-xs text-secondary">{local?"Both people use this device.":"Creating a match permits the invited participant to see your eventual score and correct/not-correct per question, never your profile or private notes."}</p>
        </form>
        {!local?<form className="hub-card space-y-3 p-4 sm:p-5" onSubmit={event=>{event.preventDefault();const token=parseDuelInvite(joinCode);if(!token){setProblem("Paste a valid private invite code or link.");return;}void write({action:"join",code:token},"Joined private match.");}}>
          <h3 className="flex items-center gap-2 text-lg font-bold"><Users className="size-5" aria-hidden="true"/> Join a private match</h3><p className="text-sm text-secondary">Use the invitation a friend has chosen to share. We won’t search for public opponents or send invitations for you.</p>
          <label className="block text-sm">Invite code or link<input className={field} maxLength={300} required value={joinCode} onChange={e=>setJoinCode(e.target.value)} autoComplete="off" spellCheck={false} placeholder="Paste invite"/></label>
          <button className={button} disabled={busy}>Join & consent to shared results</button><p className="text-xs text-secondary">Your eventual score and correct/not-correct for the questions are available to this one study partner only after both submit.</p>
        </form>:<article className="hub-card p-4 sm:p-5"><h3 className="text-lg font-bold">How to pass and play</h3><ol className="mt-3 space-y-3 text-sm text-secondary">{[["Choose a challenge","Pick your course, round style and exact question set."],["Player one","Answer, flag questions for a final look, then lock your choices."],["Pass the device","Player two sees the same questions, never player one's answers."],["Review together","Compare accuracy, identify topics to revisit and try an unseen rematch or a focused retry."]].map(([title,detail],index)=><li key={title} className="flex gap-3"><span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 font-bold text-foreground">{index+1}</span><span><strong className="block text-foreground">{title}</strong><span>{detail}</span></span></li>)}</ol><div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs text-secondary"><strong>Good to know:</strong> Fresh rematches avoid questions from the previous round. Replays and targeted retries are for learning, not comparing first-attempt scores.</div></article>}
      </div>
      <section className="hub-card p-4 sm:p-5"><h3 className="font-bold">Your rounds</h3><p className="mt-1 text-xs text-secondary">Rounds are available for 14 days. Close them sooner whenever you wish.</p>
        {loading?<p className="mt-3 text-sm" role="status">Checking rounds…</p>:matches.length===0?<p className="mt-3 text-sm text-secondary">No rounds yet. Start with a course you both know.</p>:<ul className="mt-3 grid gap-2 sm:grid-cols-2">{matches.map(row=><li key={row.id}><button type="button" disabled={busy} className={button+" w-full justify-between text-left"} onClick={()=>open(row.id)}><span className="min-w-0"><strong className="block break-words text-sm">{courseLabel(row.coursePath,courses)}</strong><span className="block text-xs text-secondary">{modeLabel[row.mode]} · {difficultyLabel[row.difficulty]}{row.questionCount?" · "+row.questionCount+" questions":""}{row.topic?" · "+row.topic:""}</span>{row.roundKind&&<span className="block text-xs font-semibold text-secondary">{roundKindLabel[row.roundKind]}</span>}</span><span className="shrink-0 text-xs font-semibold">{roundStatus(row,local)}</span></button></li>)}</ul>}
      </section>
    </>:!match?loading?<p className="hub-card p-4 text-sm" role="status">Loading this round…</p>:<p className="hub-card p-4 text-sm text-secondary">This round isn’t available. Return to My rounds or refresh.</p>:<>
      <header className="hub-card p-4 sm:p-5"><p className="text-xs font-bold uppercase tracking-widest text-secondary">{modeLabel[match.mode]} · {difficultyLabel[match.difficulty]}</p><h3 className="mt-1 break-words text-xl font-bold">{courseLabel(match.coursePath,courses)}</h3><p className="mt-1 text-sm text-secondary">{match.questions.length} questions · {roundStatus(match,local)}{match.topic?" · "+match.topic:""}{match.groupBound?" · Private Canopy membership required":""}</p>{match.roundKind&&<p className="mt-2 rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-semibold w-fit">{roundKindLabel[match.roundKind]}</p>}
        {!local&&match.seat===1&&!match.partnerJoined&&<div className="mt-3 rounded-xl border border-[var(--surface-border)] p-3">
          <h4 className="font-semibold">Your private invitation</h4><p className="mt-1 text-xs text-secondary">Share this once with someone you know. No public discovery, and you can play your part before they join.</p>
          {code?<><label className="mt-2 block text-sm">Invite link<input className={field} readOnly value={shareLink} onFocus={e=>e.target.select()}/></label><div className="mt-2 flex flex-wrap gap-2"><button type="button" className={button} onClick={()=>void copy(shareLink)}><Copy className="size-4" aria-hidden="true"/> Copy link</button><button type="button" className={button} onClick={()=>void copy(code)}>Copy code</button><button type="button" className={button} disabled={busy} onClick={()=>void write({action:"new-invite",match:match.id},"Old invitation replaced.")}>Replace code</button></div></>:<button type="button" className={button+" mt-2"} disabled={busy} onClick={()=>void write({action:"new-invite",match:match.id},"Fresh invitation created.")}>Get a fresh invite</button>}
        </div>}
      </header>
      {match.review?<Review key={match.id} match={match} local={local} busy={busy} freshAvailable={freshAvailable} onReplay={replay} onSwitch={()=>void write({action:"switch-seat",match:match.id})} onRematch={kind=>void write({action:"rematch",match:match.id,kind},"New round created. Earlier results are unchanged.")}/>:match.submitted?<section className="hub-card p-5 text-center sm:p-8">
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
