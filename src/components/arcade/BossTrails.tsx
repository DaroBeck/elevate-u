"use client";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, Compass, Flag, Lightbulb, Lock, Map as MapIcon, Mountain, RotateCcw, Search, ShieldCheck, Swords, Trophy } from "lucide-react";
import { arcadePilotCourses,getArcadeQuestions,type ArcadeQuestion } from "@/lib/arcadeQuestions";
import { addTrailEvidence, buildSubjectTrails, emptyTrailEvidence, independentTrailEvidence, trailCheckpointEvidence, trailMastery, trailProgress, trailRecord, trickyTrailCheckpoints, type SubjectTrail, type TrailCheckpoint, type TrailEvidence, type TrailRecord, type TrailSupportAction } from "@/lib/bossTrails";
import { useBossTrails,saveTrailCheckpoint,saveTrailSupport,saveTrailReview } from "./bossTrailStorage";
import type { StudySubject } from "@/lib/studyWorkspace";

const card="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-strong)]";
const muted="text-xs text-secondary";
const titleFor=(subject:StudySubject)=>[subject.name,subject.board,subject.level].filter(Boolean).join(" · ");
const difficultyLabel={1:"Foundation",2:"Application",3:"Advanced"} as const;
const checkpointPlace=(checkpoint:TrailCheckpoint)=>checkpoint.boss?"Summit":checkpoint.question.difficulty===1?"Base camp":checkpoint.question.difficulty===2?"The ridge":"High pass";
type Prompt=Pick<ArcadeQuestion,"prompt"|"choices"|"correctIndex"|"explanation">;
type Status="choosing"|"correct"|"incorrect";

/** Original decorative landscape; progress is also communicated with real text. */
function TrailLandscape({solved,total}:{solved:number;total:number}){
  const progress=solved/Math.max(1,total);
  return <svg aria-hidden="true" viewBox="0 0 260 120" className="h-24 w-full max-w-64 shrink-0 sm:h-28" fill="none">
    <defs><linearGradient id="boss-sky" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#7C9CCA" stopOpacity=".32"/><stop offset="1" stopColor="#D9B9A0" stopOpacity=".12"/></linearGradient><linearGradient id="boss-mountain" x2="1" y2="1"><stop stopColor="#839FCA"/><stop offset="1" stopColor="#566C8B"/></linearGradient></defs>
    <rect x="1" y="1" width="258" height="118" rx="15" fill="url(#boss-sky)"/>
    <circle cx="210" cy="24" r="12" fill="#E9C798" fillOpacity=".92"/>
    <path d="M2 106 57 57l26 25 24-25 30 20 39-44 81 73z" fill="#8D9DAF" fillOpacity=".55"/>
    <path d="M21 109 87 34l37 38 38-63 84 100z" fill="url(#boss-mountain)"/>
    <path d="m87 34 15 15-13-5-8 9-7-5zm75-25 31 34-13-7-11-7-13 11-10-3z" fill="#F4EEDF"/>
    <path d="M2 112 55 90l40 20 55-12 38 13 70-15v23H2z" fill="#568D79" fillOpacity=".82"/>
    <path d="M35 104C58 85 78 104 91 83s40-8 49-26 42-16 43-31" stroke="#EAD8AA" strokeOpacity=".8" strokeWidth="3.5" strokeDasharray="4 5" strokeLinecap="round"/>
    <path d="M35 104C58 85 78 104 91 83s40-8 49-26 42-16 43-31" stroke="#F5D28C" strokeWidth="4" strokeLinecap="round" pathLength="100" strokeDasharray={`${Math.round(progress*100)} 100`}/>
    <g stroke="#F3E6C9" strokeWidth="1.5" fill="#496E64"><circle cx="35" cy="104" r="4"/><circle cx="91" cy="83" r="4"/><circle cx="140" cy="57" r="4"/></g>
    <path d="M183 26V9l13 5-13 6" stroke="#E7CC94" strokeWidth="2" fill={progress===1?"#F5D28C":"#C6AC88"}/>
  </svg>;
}
function ChallengeQuestion({checkpoint,review,initialEvidence,reviewNumber,onSupport,onDone}:{checkpoint:TrailCheckpoint;review:boolean;initialEvidence:TrailEvidence;reviewNumber:number;onSupport:(action:TrailSupportAction)=>boolean;onDone:(answer:number,method:number|undefined,evidence:TrailEvidence)=>boolean}){
  const q=checkpoint.question;
  const [phase,setPhase]=useState<"method"|"answer">(q.method?"method":"answer");
  const [choice,setChoice]=useState<number>();
  const [status,setStatus]=useState<Status>("choosing");
  const [confirmedMethod,setConfirmedMethod]=useState<number>();
  const [evidence,setEvidence]=useState(initialEvidence);
  const [hint,setHint]=useState<0|1|2>(0);
  const [failedSave,setFailedSave]=useState(false);
  const prompt:Prompt=phase==="method"&&q.method?q.method:q;
  // Rotate displayed choices during review without changing the stored answer index.
  const optionOrder=useMemo(()=>{const indices=Array.from({length:prompt.choices.length},(_,index)=>index);if(!review||indices.length<2)return indices;const offset=(reviewNumber+(phase==="method"?1:0))%(indices.length-1)+1;return [...indices.slice(offset),...indices.slice(0,offset)];},[phase,prompt.choices.length,review,reviewNumber]);
  function support(action:TrailSupportAction){
    if(!onSupport(action)){setFailedSave(true);return false;}
    setFailedSave(false);setEvidence(current=>addTrailEvidence(current,action));return true;
  }
  function check(){
    if(choice===undefined||status!=="choosing")return;
    if(choice===prompt.correctIndex){setStatus("correct");if(phase==="method")setConfirmedMethod(choice);}
    else if(support(phase==="method"?"method-miss":"answer-miss"))setStatus("incorrect");
  }
  function revealHint(){
    if(hint===0){if(support(phase==="method"?"method-help":"answer-help"))setHint(1);}else setHint(2);
  }
  function advance(){
    if(status!=="correct"||choice===undefined)return;
    if(phase==="method"){setPhase("answer");setChoice(undefined);setStatus("choosing");setHint(0);return;}
    setFailedSave(!onDone(choice,confirmedMethod,evidence));
  }
  return <div className={`${card} min-w-0 p-4 sm:p-5 ${checkpoint.boss?"ring-1 ring-amber-500/50":""}`}>
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
      <div className="flex items-center gap-2"><span className={`grid size-11 place-items-center rounded-xl ${checkpoint.boss?"bg-amber-500/15 text-amber-500":"bg-emerald-500/10 text-emerald-600"}`}>{checkpoint.boss?<Swords className="size-5"/>:<Flag className="size-5"/>}</span><div><p className={muted}>{review?"Review round · ":""}{checkpointPlace(checkpoint)} · {difficultyLabel[q.difficulty]} checkpoint</p><h3 className="font-bold">{checkpoint.title}</h3></div></div>
      {q.method&&<span className="rounded-full border border-[var(--surface-border)] px-3 py-1 text-xs font-semibold">{phase==="method"?"1 of 2 · Method":"2 of 2 · Answer"}</span>}
    </div>
    <p className="whitespace-pre-line break-words text-base font-semibold leading-relaxed">{q.prompt}</p>
    {phase==="method"&&q.method&&<div className="mt-4 rounded-xl border border-[var(--surface-border)] bg-[var(--hub-soft-surface)] p-3"><p className="flex items-center gap-2 text-xs font-bold"><Lightbulb className="size-4 text-amber-500"/>Method checkpoint</p><p className="mt-1 whitespace-pre-line text-sm">{q.method.prompt}</p></div>}
    {phase==="answer"&&q.method&&<details className="mt-4 rounded-xl bg-emerald-500/10 p-3 text-sm"><summary className="cursor-pointer font-semibold"><ShieldCheck className="mr-1 inline size-4 text-emerald-600"/> Method confirmed · view your reasoning</summary><p className="mt-2 font-medium">{q.method.choices[q.method.correctIndex]}</p><p className="mt-1 text-secondary">{q.method.explanation}</p></details>}
    {!q.method&&<p className="mt-3 text-xs text-secondary">This authored question uses an answer checkpoint. The worked explanation will follow.</p>}
    <fieldset className="mt-4 space-y-2">
      <legend className="sr-only">{phase==="method"?"Choose a method":"Choose an answer"}</legend>
      {optionOrder.map(index=>{
        const option=prompt.choices[index],selected=index===choice,correct=status==="correct"&&selected,incorrect=status==="incorrect"&&selected;
        const cls=correct?"border-emerald-500 bg-emerald-500/10":incorrect?"border-amber-500 bg-amber-500/10":selected?"border-[var(--color-accent)] bg-[var(--hub-soft-surface)]":"border-[var(--surface-border)] bg-[var(--hub-soft-surface)]";
        return <label key={index} className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border p-3 focus-within:ring-2 focus-within:ring-[var(--color-accent)] ${cls}`}>
          <input type="radio" name={`choice-${q.id}-${phase}`} checked={selected} disabled={status!=="choosing"} onChange={()=>setChoice(index)} className="mt-0.5 size-4 shrink-0 accent-[var(--color-accent)]"/>
          <span className="min-w-0 flex-1 whitespace-pre-line break-words text-sm">{option}</span>
          {correct?<CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-label="Correct"/>:null}
        </label>;
      })}
    </fieldset>
    {status==="choosing"&&<div className="mt-3 rounded-xl border border-[var(--surface-border)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="flex items-center gap-2 text-sm font-semibold"><Lightbulb className="size-4 text-amber-500"/>Trail supplies</p>{hint<2&&<button type="button" className="hub-soft text-xs" onClick={revealHint}>{hint===0?"Get a clue":"Reveal worked clue"}</button>}</div>
      <p className="mt-1 text-xs text-secondary">Optional help is recorded as supported practice, never as a penalty.</p>
      {hint>=1&&<p role="status" className="mt-2 text-sm">{phase==="method"?"Identify the quantity you need, then choose the operation or rule that connects the given information to it.":"Try explaining your reasoning before selecting an option. Check the question's quantities, units and any conditions; rule out answers that contradict them."}</p>}
      {hint===2&&<div role="status" className="mt-3 rounded-lg bg-amber-500/10 p-3 text-sm"><p className="font-semibold">Worked clue</p><p className="mt-1 whitespace-pre-line leading-relaxed">{prompt.explanation}</p><p className="mt-2 font-medium">{phase==="method"?"Method: ":"Answer: "}{prompt.choices[prompt.correctIndex]}</p></div>}
    </div>}
    {status!=="choosing"&&<div role="status" className={`mt-4 rounded-xl border p-3 ${status==="correct"?"border-emerald-500/50 bg-emerald-500/10":"border-amber-500/50 bg-amber-500/10"}`}><p className="font-semibold text-sm">{status==="correct"?(phase==="method"?"Correct method":"Checkpoint solved"):"Not quite. Keep going."}</p><p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{prompt.explanation}</p>{status==="incorrect"&&<p className="mt-2 text-xs font-medium">Try it again using this reasoning. Your route remains intact.</p>}</div>}
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {status==="choosing"?<button type="button" className="hub-primary" onClick={check} disabled={choice===undefined}>{phase==="method"?"Check method":"Check answer"}<ArrowRight className="size-4"/></button>:status==="incorrect"?<button type="button" className="hub-soft" onClick={()=>{setChoice(undefined);setStatus("choosing");}}><RotateCcw className="size-4"/>Try again</button>:<button type="button" className="hub-primary" onClick={advance}>{phase==="method"?"Continue to answer":review?"Next review checkpoint":"Complete checkpoint"}<ArrowRight className="size-4"/></button>}
      <span className={muted}>{independentTrailEvidence(evidence)?"Take your time · no countdown":"Supported practice · no penalty"}</span>
    </div>
    {failedSave&&<p role="status" className="mt-2 text-sm text-secondary">Couldn&apos;t save this action. Try again; your earlier progress is still saved.</p>}
  </div>;
}
function TrailPath({trail,solved,currentIndex,review}:{trail:SubjectTrail;solved:readonly string[];currentIndex:number;review:boolean}){
  const done=new Set(solved);
  return <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3" aria-label="Trail path">
    {trail.checkpoints.map((item,index)=>{
      const complete=done.has(item.question.id),current=index===currentIndex,locked=!complete&&!current;
      return <li key={item.question.id} className={`flex min-w-0 items-center gap-3 rounded-xl border p-3 ${current?"border-[var(--color-accent)] bg-[var(--hub-soft-surface)]":"border-[var(--surface-border)]"}`} aria-current={current?"step":undefined}>
        <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full ${complete?"bg-emerald-500/15 text-emerald-600":current?"bg-[var(--surface-strong)] text-[var(--color-accent)]":"bg-[var(--surface-strong)] text-secondary"}`}>{complete&&!review?<Check className="size-5"/>:locked&&!review?<Lock className="size-4"/>:item.boss?<Swords className="size-5"/>:<span className="text-xs font-bold">{index+1}</span>}</span>
        <div className="min-w-0 flex-1"><p className="text-[10px] font-semibold uppercase tracking-wide text-secondary">{checkpointPlace(item)}</p><p className="text-xs font-bold">{item.title}</p><p className={muted}>{review&&current?"Reviewing":complete?"Solved":current?"Current":locked?"Locked":"Available"}</p></div>
      </li>;
    })}
  </ol>;
}
function TrailJournal({trail,record,onReview}:{trail:SubjectTrail;record:TrailRecord;onReview:(ids:string[])=>void}){
  const solved=trail.checkpoints.flatMap((c,index)=>record.solved.includes(c.question.id)?[{...c,index}]:[]);
  if(!solved.length)return null;
  const date=(value:number)=>new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric"}).format(value);
  return <section className={`${card} p-4 sm:p-5`}><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h3 className="flex items-center gap-2 font-bold"><BookOpen className="size-5 text-[var(--color-accent)]"/>Trail journal</h3><p className="mt-1 text-xs text-secondary">Your completed checkpoints and worked methods, not an exam grade.</p></div><span className="rounded-full bg-[var(--hub-soft-surface)] px-3 py-1 text-xs font-semibold">{solved.length} saved</span></div>
    <ul className="space-y-2">{solved.map(({question:q,title,index})=>{
      const original=trailCheckpointEvidence(record,q.id),independent=record.firstTry.includes(q.id),latest=record.reviews&&Object.hasOwn(record.reviews,q.id)?record.reviews[q.id]:undefined;
      return <li key={q.id} className="rounded-xl border border-[var(--surface-border)] bg-[var(--hub-soft-surface)] p-3"><details><summary className="cursor-pointer rounded focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]"><span className="text-sm font-semibold">{index+1}. {title}</span><span className={`ml-2 inline-flex rounded-full px-2 py-1 text-[11px] font-medium ${latest?.lastIndependent||(!latest&&independent)?"bg-emerald-500/10":"bg-amber-500/10"}`}>{latest?.lastIndependent?"Independent on review":latest?"Revisit again":independent?"Independent first pass":"Solved with support"}</span><p className="mt-1 line-clamp-2 text-xs text-secondary">{q.prompt}</p></summary>
        <div className="mt-3 border-t border-[var(--surface-border)] pt-3 text-sm"><p className="whitespace-pre-line font-medium">{q.prompt}</p>{q.method&&<div className="mt-3 rounded-lg bg-[var(--surface-strong)] p-3"><p className="text-xs font-semibold text-secondary">Correct method: {q.method.choices[q.method.correctIndex]}</p><p className="mt-1 whitespace-pre-line">{q.method.explanation}</p></div>}<p className="mt-3 font-semibold">Correct answer: {q.choices[q.correctIndex]}</p><p className="mt-1 whitespace-pre-line">{q.explanation}</p><div className="mt-3 flex flex-wrap gap-2 text-xs"><span className="rounded-full border border-[var(--surface-border)] px-2 py-1">First pass: {independent?"Independent":"Supported"}</span>{Object.hasOwn(record.evidence??{},q.id)&&<><span className="rounded-full border border-[var(--surface-border)] px-2 py-1">{original.methodMisses+original.answerMisses} retry attempts</span>{(original.methodHelp||original.answerHelp)&&<span className="rounded-full border border-[var(--surface-border)] px-2 py-1">Clue used</span>}</>}{latest&&<span className="rounded-full border border-[var(--surface-border)] px-2 py-1">{latest.rounds} reviews · last {date(latest.lastAt)}</span>}</div></div></details><button type="button" className="hub-soft mt-2 text-xs" onClick={()=>onReview([q.id])}><RotateCcw className="size-3.5"/>Review checkpoint {index+1}</button></li>;
    })}</ul>
  </section>;
}
function ActiveTrail({owner,trail,onBack}:{owner:string;trail:SubjectTrail;onBack:()=>void}){
  const records=useBossTrails(owner),record=trailRecord(records,trail),progress=trailProgress(trail,record),mastery=trailMastery(trail,record);
  const [reviewIds,setReviewIds]=useState<string[]>([]),[reviewIndex,setReviewIndex]=useState(0),[reviewDone,setReviewDone]=useState(false),[reviewIndependent,setReviewIndependent]=useState(0);
  const replay=reviewIds.length>0;
  const currentIndex=replay?trail.checkpoints.findIndex(c=>c.question.id===reviewIds[reviewIndex]):progress.nextIndex;
  const checkpoint=currentIndex>=0?trail.checkpoints[currentIndex]:undefined;
  function beginReview(ids:string[]){if(!ids.length)return;setReviewIds(ids);setReviewIndex(0);setReviewIndependent(0);setReviewDone(false);}
  function endReview(){setReviewIds([]);setReviewDone(false);}
  return <div className="space-y-4">
    <div className="flex flex-wrap gap-2"><button type="button" className="hub-soft" onClick={onBack}><ArrowLeft className="size-4"/>All subject trails</button>{replay&&<button type="button" className="hub-soft" onClick={endReview}>Leave review</button>}</div>
    <section className="hub-card overflow-hidden p-4 sm:p-5" style={{background:"radial-gradient(ellipse at 100% 0%, color-mix(in srgb,#4fa48a 20%,transparent),transparent 65%),var(--hub-soft-surface)"}}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1"><p className="text-xs font-semibold tracking-wide text-secondary">{trail.full?"BOSS TRAIL":"PRACTICE TRAIL"}</p><h2 className="mt-1 text-xl font-bold">{trail.topic}</h2><p className="mt-1 text-sm text-secondary">{trail.full?"Start at base camp, traverse the ridge and unlock the final summit challenge.":"This topic has some authored questions, but not all three difficulty levels yet."}</p><span className="mt-3 inline-flex rounded-full border border-[var(--surface-border)] bg-[var(--hub-soft-surface)] px-3 py-1 text-xs font-bold tabular-nums">{progress.solved}/{progress.total} solved</span></div>
        <TrailLandscape solved={progress.solved} total={progress.total}/>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--surface-border)]" role="progressbar" aria-label="Completed checkpoints" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.solved}><div className="h-full rounded-full bg-emerald-500 motion-safe:transition-all" style={{width:(progress.solved/Math.max(1,progress.total)*100)+"%"}}/></div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"><div className={`${card} p-2.5`}><p className="text-sm font-bold tabular-nums">{progress.firstTry}</p><p className={muted}>Independent first pass</p></div><div className={`${card} p-2.5`}><p className="text-sm font-bold tabular-nums">{mastery.independent}</p><p className={muted}>Latest practice independent</p></div><div className={`${card} p-2.5`}><p className="text-sm font-bold tabular-nums">{mastery.tricky}</p><p className={muted}>Ready for a revisit</p></div></div>
      <div className="mt-4"><TrailPath trail={trail} solved={record?.solved??[]} currentIndex={reviewDone?-1:currentIndex} review={replay}/></div>
    </section>
    {progress.complete&&!replay?<section className={`${card} p-5 text-center`}>
      <Trophy className="mx-auto size-12 text-amber-500"/><h3 className="mt-2 text-xl font-bold">{trail.full?"Boss conquered!":"Practice trail completed"}</h3><p className="mt-2 text-sm text-secondary">All {progress.total} checkpoints are solved. Your route is saved on this browser. Come back to recall these ideas without clues.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">{mastery.tricky>0&&<button type="button" className="hub-primary" onClick={()=>beginReview(trickyTrailCheckpoints(trail,record).map(c=>c.question.id))}><Compass className="size-4"/>Revisit {mastery.tricky} tricky checkpoint{mastery.tricky===1?"":"s"}</button>}<button type="button" className={mastery.tricky>0?"hub-soft":"hub-primary"} onClick={()=>beginReview(trail.checkpoints.map(c=>c.question.id))}><RotateCcw className="size-4"/>Review the trail</button></div>
    </section>:reviewDone?<section className={`${card} p-5 text-center`}><CheckCircle2 className="mx-auto size-10 text-emerald-500"/><h3 className="mt-3 font-bold">Review complete</h3><p className="mt-1 text-sm text-secondary">You revisited {reviewIds.length} checkpoint{reviewIds.length===1?"":"s"}; {reviewIndependent} without clues or incorrect attempts. Your original checkpoint record is unchanged.</p><button type="button" className="hub-soft mt-3" onClick={endReview}>Return to trail</button></section>:checkpoint?<>
      {replay&&<p className="flex items-center gap-2 text-sm font-semibold"><RotateCcw className="size-4"/>Review {reviewIndex+1} of {reviewIds.length} · Choices are rearranged. Completed reviews save automatically.</p>}
      <ChallengeQuestion key={checkpoint.question.id+(replay?"-review":"-first")} checkpoint={checkpoint} review={replay} initialEvidence={replay?emptyTrailEvidence:trailCheckpointEvidence(record,checkpoint.question.id)} reviewNumber={record?.reviews?.[checkpoint.question.id]?.rounds??0} onSupport={action=>replay||saveTrailSupport(owner,trail,checkpoint.question.id,action)} onDone={(answer,method,evidence)=>{
      if(replay){if(!saveTrailReview(owner,trail,checkpoint.question.id,answer,method,evidence))return false;if(independentTrailEvidence(evidence))setReviewIndependent(value=>value+1);if(reviewIndex+1===reviewIds.length)setReviewDone(true);else setReviewIndex(i=>i+1);return true;}
      return saveTrailCheckpoint(owner,trail,checkpoint.question.id,answer,method,!independentTrailEvidence(evidence));
    }}/></>:null}
    {!replay&&record&&<TrailJournal trail={trail} record={record} onReview={beginReview}/>}
    <p className="text-center text-xs leading-relaxed text-secondary">These are authored multiple-choice study questions. Method checkpoints test a chosen method when one is provided; they do not automatically mark handwritten or free-form working. Independent practice is a personal study indicator, not a predicted grade or public XP.</p>
  </div>;
}
export function BossTrails({owner,subjects}:{owner:string;subjects:readonly StudySubject[]}){
  return <BossTrailsInside key={owner} owner={owner} subjects={subjects}/>;
}
type TrailFilter="all"|"active"|"completed"|"bosses"|"revisit";
const filters:{key:TrailFilter;label:string}[]=[{key:"all",label:"All trails"},{key:"active",label:"In progress"},{key:"completed",label:"Completed"},{key:"bosses",label:"Boss routes"},{key:"revisit",label:"Revisit"}];
function BossTrailsInside({owner,subjects}:{owner:string;subjects:readonly StudySubject[]}){
  const records=useBossTrails(owner);
  const courses=useMemo(()=>[...new Map([...subjects,...arcadePilotCourses].map(s=>[s.path,s])).values()], [subjects]);
  const supported=useMemo(()=>new Map(courses.map(course=>[course.path,buildSubjectTrails(course.path,getArcadeQuestions(course.path))])),[courses]);
  const defaultCourse=courses.find(course=>(supported.get(course.path)?.length??0)>0)?.path??"";
  const [chosen,setChosen]=useState("");
  const [topic,setTopic]=useState("");
  const [filter,setFilter]=useState<TrailFilter>("all"),[search,setSearch]=useState("");
  const coursePath=chosen||defaultCourse,course=courses.find(c=>c.path===coursePath),trails=supported.get(coursePath)??[];
  const selected=trails.find(trail=>trail.topic===topic);
  const entries=trails.map(trail=>{const record=trailRecord(records,trail);return {trail,progress:trailProgress(trail,record),mastery:trailMastery(trail,record),started:Boolean(record&&(record.solved.some(id=>trail.checkpoints.some(c=>c.question.id===id))||trail.checkpoints.some(c=>Object.hasOwn(record.evidence??{},c.question.id))))};});
  const completeCount=entries.filter(e=>e.progress.complete).length;
  const bossCount=trails.filter(trail=>trail.full).length;
  const revisit=entries.reduce((sum,e)=>sum+e.mastery.tricky,0);
  const visible=entries.filter(({trail,progress,mastery,started})=>trail.topic.toLowerCase().includes(search.trim().toLowerCase())&&(filter==="all"||filter==="active"&&started&&!progress.complete||filter==="completed"&&progress.complete||filter==="bosses"&&trail.full||filter==="revisit"&&mastery.tricky>0));
  return <section className="space-y-4" aria-label="Boss battles and subject trails">
    <header className="hub-card overflow-hidden p-4 sm:p-6" style={{background:"radial-gradient(ellipse at 100% 0%, color-mix(in srgb,#9674c6 18%,transparent),transparent 65%),var(--hub-soft-surface)"}}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-xl"><p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-secondary"><Mountain className="size-4"/>REVISION ARCADE</p><h2 className="mt-2 text-2xl font-bold">Boss battles &amp; subject trails</h2><p className="mt-1 text-sm leading-relaxed text-secondary">Follow a topic from base camp to the summit. Unlock harder challenges, take clues whenever you need them and return for a fresh recall round.</p></div>
        <div className={`${card} p-3 sm:min-w-40`}><p className="text-sm font-bold tabular-nums">{completeCount}/{trails.length} trails solved</p><p className={muted}>{bossCount} full boss routes</p><p className="mt-1 text-xs text-secondary">{revisit} checkpoints to revisit</p></div>
      </div>
      <label className="mt-4 grid max-w-xl gap-1.5 text-sm font-semibold">Exact course<select value={coursePath} className="min-h-11 w-full rounded-xl border border-[var(--surface-border-strong)] bg-[var(--hub-soft-surface)] px-3 text-sm" onChange={e=>{setChosen(e.target.value);setTopic("");setFilter("all");setSearch("");}}>
        {!courses.length&&<option value="">No course selected</option>}
        {courses.map(s=><option key={s.path} value={s.path}>{titleFor(s)}{!(supported.get(s.path)?.length)?" · no authored trail yet":""}</option>)}
      </select></label>
    </header>
    {selected?<ActiveTrail key={coursePath+"|"+selected.topic} owner={owner} trail={selected} onBack={()=>setTopic("")}/>:trails.length?<section className="hub-card p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h3 className="flex items-center gap-2 font-bold"><MapIcon className="size-5 text-[var(--color-accent)]"/>Choose your trail</h3><p className="mt-1 text-xs text-secondary">{course?titleFor(course):""} · Complete checkpoints in order.</p></div><span className={muted}>{visible.length} of {trails.length} topics</span></div>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filter trails">{filters.map(f=><button type="button" key={f.key} aria-pressed={filter===f.key} className={filter===f.key?"hub-primary":"hub-soft"} onClick={()=>setFilter(f.key)}>{f.label}</button>)}</div>
      <label className="mb-4 flex min-h-11 items-center gap-2 rounded-xl border border-[var(--surface-border)] bg-[var(--hub-soft-surface)] px-3"><Search className="size-4 text-secondary"/><span className="sr-only">Find a trail</span><input className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)]" type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find a topic…"/></label>
      {visible.length===0?<div className="rounded-xl border border-[var(--surface-border)] p-4 text-sm"><p className="font-semibold">No matching trails</p><p className="mt-1 text-secondary">Try another filter or search.</p><button className="hub-soft mt-3" type="button" onClick={()=>{setFilter("all");setSearch("");}}>Show all trails</button></div>:<ul className="grid gap-3 sm:grid-cols-2">{visible.map(({trail,progress,mastery,started})=><li key={trail.topic} className={`${card} p-4`}>
          <div className="flex items-start gap-3"><span className={`grid size-12 shrink-0 place-items-center rounded-xl ${trail.full?"bg-amber-500/10 text-amber-500":"bg-[var(--hub-soft-surface)] text-[var(--color-accent)]"}`}>{trail.full?<Swords className="size-6"/>:<Flag className="size-6"/>}</span>
            <div className="min-w-0 flex-1"><p className="text-sm font-bold">{trail.topic}</p><p className={`mt-1 ${muted}`}>{trail.full?"Full boss trail":"Practice only · limited question coverage"} · {progress.total} checkpoints</p></div>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5 text-[11px]">{trail.checkpoints.map(({question,boss})=><span key={question.id} title={boss?"Final boss":difficultyLabel[question.difficulty]} className={`rounded-full border border-[var(--surface-border)] px-2 py-1 ${boss?"bg-amber-500/10":"bg-[var(--hub-soft-surface)]"}`}>{boss?"Boss":difficultyLabel[question.difficulty]}</span>)}</div>
          <div className="mt-4 flex items-center justify-between gap-1 text-xs"><span className="text-secondary">{progress.complete?"Solved":started?"In progress":"Not started"}{mastery.tricky>0?` · ${mastery.tricky} to revisit`:""}</span><span className="font-semibold tabular-nums">{progress.solved}/{progress.total}</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--surface-border)]"><div className="h-full rounded-full bg-emerald-500" style={{width:(progress.solved/Math.max(1,progress.total)*100)+"%"}}/></div>
          <button type="button" className="hub-soft mt-3 w-full justify-between" onClick={()=>setTopic(trail.topic)}>{progress.complete?"View completed trail":started?"Continue trail":"Begin trail"}<ChevronRight className="size-4"/></button>
        </li>)}</ul>}
      <p className="mt-4 text-xs leading-relaxed text-secondary">Only topics with all three authored levels get a real final boss. Other topics show the practice checkpoints actually available.</p>
    </section>:<section className="hub-card p-5"><h3 className="font-bold">No authored trails for this course yet</h3><p className="mt-1 text-sm text-secondary">This feature uses curated questions for exact courses, so there&apos;s no generated filler or automatic exam marking. Choose a supported course from the list.</p></section>}
  </section>;
}
