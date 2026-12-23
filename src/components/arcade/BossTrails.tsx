"use client";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronRight, Flag, Lightbulb, Lock, Map as MapIcon, Mountain, RotateCcw, ShieldCheck, Swords, Trophy } from "lucide-react";
import { arcadePilotCourses,getArcadeQuestions,type ArcadeQuestion } from "@/lib/arcadeQuestions";
import { buildSubjectTrails, trailProgress, trailRecord, type SubjectTrail, type TrailCheckpoint } from "@/lib/bossTrails";
import { useBossTrails,saveTrailCheckpoint } from "./bossTrailStorage";
import type { StudySubject } from "@/lib/studyWorkspace";

const card="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface-strong)]";
const muted="text-xs text-secondary";
const titleFor=(subject:StudySubject)=>[subject.name,subject.board,subject.level].filter(Boolean).join(" · ");
const difficultyLabel={1:"Foundation",2:"Application",3:"Advanced"} as const;
type Prompt=Pick<ArcadeQuestion,"prompt"|"choices"|"correctIndex"|"explanation">;
type Status="choosing"|"correct"|"incorrect";

function ChallengeQuestion({checkpoint,review,onDone}:{checkpoint:TrailCheckpoint;review:boolean;onDone:(answer:number,method:number|undefined,retried:boolean)=>boolean}){
  const q=checkpoint.question;
  const [phase,setPhase]=useState<"method"|"answer">(q.method?"method":"answer");
  const [choice,setChoice]=useState<number>();
  const [status,setStatus]=useState<Status>("choosing");
  const [confirmedMethod,setConfirmedMethod]=useState<number>();
  const [retried,setRetried]=useState(false);
  const [failedSave,setFailedSave]=useState(false);
  const prompt:Prompt=phase==="method"&&q.method?q.method:q;
  function check(){
    if(choice===undefined||status!=="choosing")return;
    if(choice===prompt.correctIndex){setStatus("correct");if(phase==="method")setConfirmedMethod(choice);}
    else{setStatus("incorrect");setRetried(true);}
  }
  function advance(){
    if(status!=="correct"||choice===undefined)return;
    if(phase==="method"){setPhase("answer");setChoice(undefined);setStatus("choosing");return;}
    setFailedSave(!onDone(choice,confirmedMethod,retried));
  }
  return <div className={`${card} min-w-0 p-4 sm:p-5 ${checkpoint.boss?"ring-1 ring-amber-500/50":""}`}>
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
      <div className="flex items-center gap-2"><span className={`grid size-10 place-items-center rounded-xl ${checkpoint.boss?"bg-amber-500/15 text-amber-500":"bg-emerald-500/10 text-emerald-600"}`}>{checkpoint.boss?<Swords className="size-5"/>:<Flag className="size-5"/>}</span><div><p className={muted}>{review?"Review round":difficultyLabel[q.difficulty]+" checkpoint"}</p><h3 className="font-bold">{checkpoint.title}</h3></div></div>
      {q.method&&<span className="rounded-full border border-[var(--surface-border)] px-3 py-1 text-xs font-semibold">{phase==="method"?"1 of 2 · Method":"2 of 2 · Answer"}</span>}
    </div>
    <p className="whitespace-pre-line text-base font-semibold leading-relaxed">{q.prompt}</p>
    {phase==="method"&&q.method&&<div className="mt-4 rounded-xl border border-[var(--surface-border)] bg-[var(--hub-soft-surface)] p-3"><p className="flex items-center gap-2 text-xs font-bold"><Lightbulb className="size-4 text-amber-500"/>Method checkpoint</p><p className="mt-1 whitespace-pre-line text-sm">{q.method.prompt}</p></div>}
    {phase==="answer"&&q.method&&<p className="mt-4 flex items-center gap-2 text-xs font-semibold text-secondary"><ShieldCheck className="size-4 text-emerald-600"/>Method confirmed. Now choose the answer.</p>}
    {!q.method&&<p className="mt-3 text-xs text-secondary">This authored question uses an answer checkpoint. The worked explanation will follow.</p>}
    <fieldset className="mt-4 space-y-2">
      <legend className="sr-only">{phase==="method"?"Choose a method":"Choose an answer"}</legend>
      {prompt.choices.map((option,index)=>{
        const selected=index===choice,correct=status==="correct"&&selected,incorrect=status==="incorrect"&&selected;
        const cls=correct?"border-emerald-500 bg-emerald-500/10":incorrect?"border-amber-500 bg-amber-500/10":selected?"border-[var(--color-accent)] bg-[var(--hub-soft-surface)]":"border-[var(--surface-border)] bg-[var(--hub-soft-surface)]";
        return <label key={index} className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border p-3 focus-within:ring-2 focus-within:ring-[var(--color-accent)] ${cls}`}>
          <input type="radio" name={`choice-${q.id}-${phase}`} checked={selected} disabled={status!=="choosing"} onChange={()=>setChoice(index)} className="mt-0.5 size-4 shrink-0 accent-[var(--color-accent)]"/>
          <span className="min-w-0 flex-1 whitespace-pre-line break-words text-sm">{option}</span>
          {correct?<CheckCircle2 className="size-5 shrink-0 text-emerald-600" aria-label="Correct"/>:null}
        </label>;
      })}
    </fieldset>
    {status!=="choosing"&&<div role="status" className={`mt-4 rounded-xl border p-3 ${status==="correct"?"border-emerald-500/50 bg-emerald-500/10":"border-amber-500/50 bg-amber-500/10"}`}><p className="font-semibold text-sm">{status==="correct"?(phase==="method"?"Correct method":"Checkpoint solved"):"Not quite. Keep going."}</p><p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{prompt.explanation}</p></div>}
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {status==="choosing"?<button type="button" className="hub-primary" onClick={check} disabled={choice===undefined}>{phase==="method"?"Check method":"Check answer"}<ArrowRight className="size-4"/></button>:status==="incorrect"?<button type="button" className="hub-soft" onClick={()=>{setChoice(undefined);setStatus("choosing");}}><RotateCcw className="size-4"/>Try again</button>:<button type="button" className="hub-primary" onClick={advance}>{phase==="method"?"Continue to answer":review?"Next review checkpoint":"Complete checkpoint"}<ArrowRight className="size-4"/></button>}
      <span className={muted}>{retried?"Reviewed and retried · no penalty":"Take your time · no countdown"}</span>
    </div>
    {failedSave&&<p role="status" className="mt-2 text-sm text-secondary">Couldn&apos;t save your checkpoint. Try completing it again; your earlier progress is still saved.</p>}
  </div>;
}
function TrailPath({trail,solved,currentIndex,review}:{trail:SubjectTrail;solved:readonly string[];currentIndex:number;review:boolean}){
  const done=new Set(solved);
  return <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3" aria-label="Trail path">
    {trail.checkpoints.map((item,index)=>{
      const complete=done.has(item.question.id),current=index===currentIndex,locked=!complete&&!current;
      return <li key={item.question.id} className={`flex min-w-0 items-center gap-2 rounded-xl border p-2.5 ${current?"border-[var(--color-accent)] bg-[var(--hub-soft-surface)]":"border-[var(--surface-border)]"}`} aria-current={current?"step":undefined}>
        <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-full ${complete?"bg-emerald-500/15 text-emerald-600":current?"bg-[var(--surface-strong)] text-[var(--color-accent)]":"bg-[var(--surface-strong)] text-secondary"}`}>{complete&&!review?<Check className="size-4"/>:locked&&!review?<Lock className="size-3.5"/>:item.boss?<Swords className="size-4"/>:<span className="text-xs font-bold">{index+1}</span>}</span>
        <div className="min-w-0 flex-1"><p className="text-xs font-bold">{item.title}</p><p className={muted}>{review?(current?"Reviewing":"Review path"):complete?"Solved":current?"Current":locked?"Locked":"Available"}</p></div>
      </li>;
    })}
  </ol>;
}
function ActiveTrail({owner,trail,onBack}:{owner:string;trail:SubjectTrail;onBack:()=>void}){
  const records=useBossTrails(owner),record=trailRecord(records,trail),progress=trailProgress(trail,record);
  const [replay,setReplay]=useState(false),[reviewIndex,setReviewIndex]=useState(0),[reviewDone,setReviewDone]=useState(false);
  const currentIndex=replay?reviewIndex:progress.nextIndex;
  const checkpoint=currentIndex>=0?trail.checkpoints[currentIndex]:undefined;
  return <div className="space-y-4">
    <button type="button" className="hub-soft" onClick={onBack}><ArrowLeft className="size-4"/>All subject trails</button>
    <section className="hub-card overflow-hidden p-4 sm:p-5" style={{background:"radial-gradient(ellipse at 100% 0%, color-mix(in srgb,#4fa48a 20%,transparent),transparent 65%),var(--hub-soft-surface)"}}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-semibold tracking-wide text-secondary">{trail.full?"BOSS TRAIL":"PRACTICE TRAIL"}</p><h2 className="mt-1 text-xl font-bold">{trail.topic}</h2><p className="mt-1 text-sm text-secondary">{trail.full?"Build from foundations to advanced applications and unlock the final boss.":"This topic has some authored questions, but not all three difficulty levels yet."}</p></div>
        <span className="rounded-full border border-[var(--surface-border)] bg-[var(--hub-soft-surface)] px-3 py-1 text-xs font-bold tabular-nums">{progress.solved}/{progress.total} solved</span>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--surface-border)]" role="progressbar" aria-label="Completed checkpoints" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.solved}><div className="h-full rounded-full bg-emerald-500" style={{width:(progress.solved/Math.max(1,progress.total)*100)+"%"}}/></div>
      <div className="mt-4"><TrailPath trail={trail} solved={record?.solved??[]} currentIndex={currentIndex} review={replay}/></div>
    </section>
    {progress.complete&&!replay?<section className={`${card} p-5 text-center`}>
      <Trophy className="mx-auto size-12 text-amber-500"/><h3 className="mt-2 text-xl font-bold">{trail.full?"Boss conquered!":"Practice trail completed"}</h3><p className="mt-2 text-sm text-secondary">All {progress.total} checkpoints are solved. Your progress is saved on this browser{trail.full?" — including the final challenge":""}.</p>
      <button type="button" className="hub-primary mt-4" onClick={()=>{setReplay(true);setReviewIndex(0);setReviewDone(false);}}><RotateCcw className="size-4"/>Review the trail</button>
    </section>:reviewDone?<section className={`${card} p-5 text-center`}><CheckCircle2 className="mx-auto size-10 text-emerald-500"/><h3 className="mt-3 font-bold">Review complete</h3><p className="mt-1 text-sm text-secondary">Replaying does not overwrite your original checkpoint record.</p><button type="button" className="hub-soft mt-3" onClick={()=>{setReplay(false);setReviewDone(false);}}>Return to trail</button></section>:checkpoint?<ChallengeQuestion key={checkpoint.question.id+(replay?"-review":"-first")} checkpoint={checkpoint} review={replay} onDone={(answer,method,retried)=>{
      if(replay){if(reviewIndex+1===trail.checkpoints.length)setReviewDone(true);else setReviewIndex(i=>i+1);return true;}
      return saveTrailCheckpoint(owner,trail,checkpoint.question.id,answer,method,retried);
    }}/>:null}
    <p className="text-center text-xs leading-relaxed text-secondary">These are authored multiple-choice study questions. Method checkpoints test a chosen method when one is provided; they do not automatically mark handwritten or free-form working.</p>
  </div>;
}
export function BossTrails({owner,subjects}:{owner:string;subjects:readonly StudySubject[]}){
  return <BossTrailsInside key={owner} owner={owner} subjects={subjects}/>;
}
function BossTrailsInside({owner,subjects}:{owner:string;subjects:readonly StudySubject[]}){
  const records=useBossTrails(owner);
  const courses=useMemo(()=>[...new Map([...subjects,...arcadePilotCourses].map(s=>[s.path,s])).values()], [subjects]);
  const supported=useMemo(()=>new Map(courses.map(course=>[course.path,buildSubjectTrails(course.path,getArcadeQuestions(course.path))])),[courses]);
  const defaultCourse=courses.find(course=>(supported.get(course.path)?.length??0)>0)?.path??"";
  const [chosen,setChosen]=useState("");
  const [topic,setTopic]=useState("");
  const coursePath=chosen||defaultCourse,course=courses.find(c=>c.path===coursePath),trails=supported.get(coursePath)??[];
  const selected=trails.find(trail=>trail.topic===topic);
  const completeCount=trails.filter(trail=>trailProgress(trail,trailRecord(records,trail)).complete).length;
  const bossCount=trails.filter(trail=>trail.full).length;
  return <section className="space-y-4" aria-label="Boss battles and subject trails">
    <header className="hub-card overflow-hidden p-4 sm:p-6" style={{background:"radial-gradient(ellipse at 100% 0%, color-mix(in srgb,#9674c6 18%,transparent),transparent 65%),var(--hub-soft-surface)"}}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-xl"><p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-secondary"><Mountain className="size-4"/>REVISION ARCADE</p><h2 className="mt-2 text-2xl font-bold">Boss battles &amp; subject trails</h2><p className="mt-1 text-sm leading-relaxed text-secondary">Follow a topic from its foundations to a final challenge. Learn from explanations, retry without penalty, and save the route you finish.</p></div>
        <div className={`${card} p-3 sm:min-w-40`}><p className="text-sm font-bold tabular-nums">{completeCount}/{trails.length} trails solved</p><p className={muted}>{bossCount} full boss routes</p></div>
      </div>
      <label className="mt-4 grid max-w-xl gap-1.5 text-sm font-semibold">Exact course<select value={coursePath} className="min-h-11 w-full rounded-xl border border-[var(--surface-border-strong)] bg-[var(--hub-soft-surface)] px-3 text-sm" onChange={e=>{setChosen(e.target.value);setTopic("");}}>
        {!courses.length&&<option value="">No course selected</option>}
        {courses.map(s=><option key={s.path} value={s.path}>{titleFor(s)}{!(supported.get(s.path)?.length)?" · no authored trail yet":""}</option>)}
      </select></label>
    </header>
    {selected?<ActiveTrail key={coursePath+"|"+selected.topic} owner={owner} trail={selected} onBack={()=>setTopic("")}/>:trails.length?<section className="hub-card p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h3 className="flex items-center gap-2 font-bold"><MapIcon className="size-5 text-[var(--color-accent)]"/>Choose your trail</h3><p className="mt-1 text-xs text-secondary">{course?titleFor(course):""} · Complete checkpoints in order.</p></div><span className={muted}>{trails.length} available topics</span></div>
      <ul className="grid gap-3 sm:grid-cols-2">{trails.map(trail=>{
        const progress=trailProgress(trail,trailRecord(records,trail));
        return <li key={trail.topic} className={`${card} p-4`}>
          <div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--hub-soft-surface)] text-[var(--color-accent)]">{trail.full?<Swords className="size-6"/>:<Flag className="size-6"/>}</span>
            <div className="min-w-0 flex-1"><p className="text-sm font-bold">{trail.topic}</p><p className={`mt-1 ${muted}`}>{trail.full?"Full boss trail":"Practice only · limited question coverage"} · {progress.total} checkpoints</p></div>
          </div>
          <div className="mt-4 flex items-center justify-between gap-1 text-xs"><span className="text-secondary">{progress.complete?"Solved":progress.solved>0?"In progress":"Not started"}</span><span className="font-semibold tabular-nums">{progress.solved}/{progress.total}</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--surface-border)]"><div className="h-full rounded-full bg-emerald-500" style={{width:(progress.solved/Math.max(1,progress.total)*100)+"%"}}/></div>
          <button type="button" className="hub-soft mt-3 w-full justify-between" onClick={()=>setTopic(trail.topic)}>{progress.complete?"View completed trail":progress.solved>0?"Continue trail":"Begin trail"}<ChevronRight className="size-4"/></button>
        </li>;
      })}</ul>
      <p className="mt-4 text-xs leading-relaxed text-secondary">Only topics with all three authored levels get a real final boss. Other topics show the practice checkpoints actually available.</p>
    </section>:<section className="hub-card p-5"><h3 className="font-bold">No authored trails for this course yet</h3><p className="mt-1 text-sm text-secondary">This feature uses curated questions for exact courses, so there&apos;s no generated filler or automatic exam marking. Choose a supported course from the list.</p></section>}
  </section>;
}
