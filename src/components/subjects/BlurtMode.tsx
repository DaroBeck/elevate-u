"use client";

import { NotebookStudyCaptureButton } from "@/components/notebook/NotebookStudyCaptureButton";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { useEffect, useRef, useState } from "react";
import { blurtSeconds, reviewBlurt, type BlurtTopic } from "@/lib/blurtMode";

type Phase="setup"|"writing"|"review";
const choices=[60,120,180,300];
const control="min-h-11 rounded-lg border border-[var(--surface-border)] bg-primary-light px-3 text-sm";
const action="min-h-11 rounded-lg border border-accent px-4 text-sm font-semibold text-accent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent";

export function BlurtMode({topics,subjectPath}:{topics:readonly BlurtTopic[];subjectPath:string}) {
  const [phase,setPhase]=useState<Phase>("setup");
  const [selected,setSelected]=useState(topics[0]?.id??"custom");
  const [custom,setCustom]=useState("");
  const [seconds,setSeconds]=useState(120);
  const [remaining,setRemaining]=useState(120);
  const [deadline,setDeadline]=useState(0);
  const [draft,setDraft]=useState("");
  const [timedOut,setTimedOut]=useState(false);
  const write=useRef<HTMLTextAreaElement>(null);
  const review=useRef<HTMLHeadingElement>(null);
  const topic=topics.find(t=>t.id===selected);
  const name=topic?.title??custom.trim();
  const points=topic?.points??[];
  const results=phase==="review"?reviewBlurt(draft,points):[];
  useEffect(()=>{
    const requested = new URLSearchParams(window.location.search).get("topic");
    if(requested && topics.some(topic => topic.id===requested)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read the exact activity source after hydration
      setSelected(requested);
    }
  },[topics]);
  useEffect(()=>{
    if(phase==="review") { review.current?.focus(); return; }
    if(phase!=="writing") return;
    write.current?.focus();
    const timer=window.setInterval(()=>{
      const left=blurtSeconds(deadline,Date.now());
      setRemaining(left);
      if (!left) { window.clearInterval(timer); setTimedOut(true); setPhase("review"); }
    },200);
    return ()=>window.clearInterval(timer);
  },[phase,deadline]);
  function start() {
    if(!name)return;
    setDraft("");setTimedOut(false);setRemaining(seconds);setDeadline(Date.now()+seconds*1000);setPhase("writing");
  }
  return <section className="mt-6 grid gap-4 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-6" aria-label="Blurt practice">
    <p className="text-sm text-secondary">Close your notes and write everything you remember. Your writing stays on this page unless you choose to save it to My Notebook.</p>
    {phase==="setup" ? <>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-semibold">Topic<select className={control} value={selected} onChange={e=>setSelected(e.target.value)}>
          {topics.map(item=><option key={item.id} value={item.id}>{item.title}{item.points.length?" (notes check available)":""}</option>)}
          <option value="custom">Enter my own topic</option>
        </select></label>
        <label className="grid gap-1 text-sm font-semibold">Timer<select className={control} value={seconds} onChange={e=>setSeconds(Number(e.target.value))}>
          {choices.map(value=><option key={value} value={value}>{value/60} {value===60?"minute":"minutes"}</option>)}
        </select></label>
      </div>
      {selected==="custom" && <label className="grid gap-1 text-sm font-semibold">Your topic<input className={control} value={custom} maxLength={100} placeholder="e.g. Cell structure" onChange={e=>setCustom(e.target.value)} /></label>}
      <p className="text-sm text-secondary">{points.length ? "After the timer, compare your recall with key points from our notes." : "No checkable ElevateU notes are available for this topic yet. You can still do a timed blurt, then compare it with your own notes."}</p>
      <button type="button" className={action+" justify-self-start disabled:opacity-50"} onClick={start} disabled={!name}>Start blurt</button>
    </> : phase==="writing" ? <>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold">{name}</h2>
        <p role="timer" aria-label="Remaining time" className="font-mono text-lg tabular-nums">{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,"0")}</p></div>
      <label className="grid gap-1 text-sm font-semibold">What can you remember?
        <textarea ref={write} rows={9} maxLength={12000} className={control+" resize-y py-3 font-normal"} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Write freely. You can use short notes or bullet points." />
      </label>
      <button type="button" className={action+" justify-self-start"} onClick={()=>setPhase("review")}>Finish and review</button>
    </> : <>
      <h2 tabIndex={-1} ref={review} className="text-xl font-semibold focus:outline-none">{timedOut?"Time’s up: review your blurt":"Review your blurt"}</h2>
      <details className="rounded-lg border border-[var(--surface-border)] p-3" open><summary className="cursor-pointer font-semibold">Your recall</summary><p className="mt-2 whitespace-pre-wrap break-words text-sm">{draft.trim()||"Nothing written this time."}</p></details>
      {results.length ? <>
        <p className="text-sm text-secondary">{topic?.sourceUrl ? <DocumentLink className="font-semibold underline" href={topic.sourceUrl}>{topic.source}</DocumentLink> : topic?.source}: the check looks for matching words, not whether an explanation is correct. Compare each point with what you wrote. The check may miss a point you explained using different words.</p>
        <ul className="grid gap-2">{[...results].sort((a,b)=>Number(a.status==="mentioned")-Number(b.status==="mentioned")).map(result=><li key={result.point} className={"rounded-lg border p-3 text-sm "+(result.status==="revisit"?"border-amber-500/60":"border-[var(--surface-border)]")}>
          <strong>{result.status==="revisit"?"Revisit this point":"Matching words found"}</strong><p>{result.point}</p>
        </li>)}</ul>
      </> : <p className="text-sm text-secondary">No automatic check for this topic yet. Compare your recall with your notes and highlight facts, examples or explanations you missed.</p>}
      <div className="flex flex-wrap items-start gap-2">
        <NotebookStudyCaptureButton
          className={action+" inline-flex items-center justify-center gap-1.5 disabled:opacity-50"}
          disabled={!draft.trim()}
          capture={{kind:"blurt",subjectPath,topic:name,topicId:topic?.id,recall:draft,timerSeconds:seconds,timedOut,
            pointCount:results.length,mentionCount:results.filter(result=>result.status==="mentioned").length}}
        >Save my blurt to Notebook</NotebookStudyCaptureButton>
        <button type="button" className={action} onClick={()=>setPhase("setup")}>Try another blurt</button>
      </div>
    </>}
  </section>;
}
