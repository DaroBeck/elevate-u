"use client";

import { BookOpenCheck, Check, Eye, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { NotebookNote } from "@/lib/notebook";
import { formatRecallInterval } from "@/lib/flashcardScheduler";
import { notebookAnswerLimit, rateNotebookRecall, type NotebookRecallCard, type NotebookRecallRating } from "@/lib/notebookRecall";
import { notebookDueReviewRefs, notebookReviewKey, notebookReviewSessionLimit, resolveNotebookReviewCard, selectFlashcardBatch, type NotebookReviewFilter, type NotebookReviewRef } from "@/lib/notebookReviewQueue";
import styles from "./NotebookReviewQueue.module.css";

type RatingCounts=Record<NotebookRecallRating,number>;
const emptyRatings=():RatingCounts=>({again:0,hard:0,remembered:0,easy:0});
const plural=(count:number,label:string)=>`${count} ${label}${count===1?"":"s"}`;
type Props={
  notes:readonly NotebookNote[];filters?:readonly NotebookReviewFilter[];
  onRate:(noteId:string,cardId:string,rating:NotebookRecallRating,ratedAt:number)=>boolean|Promise<boolean>;
  onClose:()=>void;
  onOpenNote?:(noteId:string)=>void;initialMode?:"due"|"cram";
};
type Session={refs:NotebookReviewRef[];index:number;stats:RatingCounts;skipped:number;mode:"due"|"cram"};

export function NotebookReviewQueue({notes,filters=[],onRate,onClose,onOpenNote,initialMode="due"}:Props){
  const modal=useRef<HTMLDialogElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  const summary=useRef<HTMLHeadingElement>(null);
  const lock=useRef(false);
  const navigated=useRef(false);
  const id=useId();
  const [scope,setScope]=useState("");
  const [mode,setMode]=useState(initialMode);
  const [batchSize,setBatchSize]=useState<number>(notebookReviewSessionLimit);
  const [newLimit,setNewLimit]=useState(10);
  const [now,setNow]=useState(0);
  const [session,setSession]=useState<Session>();
  const [handled,setHandled]=useState<ReadonlySet<string>>(()=>new Set<string>());
  const [revealed,setRevealed]=useState("");
  const [attempt,setAttempt]=useState<{key:string;text:string}>();
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const pageIndex=useMemo(()=>new Map(notes.map(note=>[note.id,note])),[notes]);
  const selectedScope=filters.find(filter=>filter.id===scope);
  const allowed=useMemo(()=>selectedScope?new Set(selectedScope.noteIds):undefined,[selectedScope]);
  const due=useMemo(()=>notebookDueReviewRefs(notes,now,allowed,undefined,mode==="cram"),[notes,now,allowed,mode]);
  const pending=useMemo(()=>due.filter(ref=>!handled.has(notebookReviewKey(ref))),[due,handled]);
  const refIndex=session?.refs.findIndex((ref,index)=>index>=session.index&&!!resolveNotebookReviewCard(pageIndex.get(ref.noteId),ref,now,session.mode==="cram"))??-1;
  const ref=refIndex>=0?session?.refs[refIndex]:undefined;
  const note=ref?pageIndex.get(ref.noteId):undefined;
  const current=ref?resolveNotebookReviewCard(note,ref,now,session?.mode==="cram"):undefined;
  const active=ref?notebookReviewKey(ref):"";
  const isRevealed=!!active&&revealed===active;
  const draft=attempt?.key===active?attempt.text:"";

  useEffect(()=>{
    const dialog=modal.current;
    if(!dialog)return;
    const opener=document.activeElement instanceof HTMLElement?document.activeElement:null;
    if(!dialog.open)dialog.showModal();
    heading.current?.focus();
    return ()=>{
      if(dialog.open)dialog.close();
      if(!navigated.current&&opener?.isConnected)opener.focus();
    };
  },[]);
  useEffect(()=>{
    const first=window.setTimeout(()=>setNow(Date.now()),0);
    const timer=window.setInterval(()=>setNow(Date.now()),15_000);
    return ()=>{window.clearTimeout(first);window.clearInterval(timer);};
  },[]);

  const complete=!!session&&!current;
  useEffect(()=>{if(complete)summary.current?.focus();},[complete]);

  function start(){
    const opening=Date.now();
    const refs=selectFlashcardBatch(notes,notebookDueReviewRefs(notes,opening,allowed,handled,mode==="cram"),batchSize,newLimit,mode);
    if(!refs.length){setNow(opening);return;}
    setNow(opening);setError("");setAttempt(undefined);setRevealed("");
    setSession({refs,index:0,stats:emptyRatings(),skipped:0,mode});
  }
  function dismiss(){
    if(lock.current)return;
    onClose();
  }
  function openSource(){
    if(!note||!onOpenNote||lock.current)return;
    navigated.current=true;
    modal.current?.close();
    onClose();onOpenNote(note.id);
  }
  function move(kind:NotebookRecallRating|"skipped",focusKey:string){
    setHandled(previous=>new Set([...previous,focusKey]));
    setSession(previous=>previous&&{...previous,index:refIndex+1,
      stats:kind==="skipped"?previous.stats:{...previous.stats,[kind]:previous.stats[kind]+1},
      skipped:previous.skipped+(kind==="skipped"?1:0)});
    setError("");setRevealed("");setAttempt(undefined);setNow(Date.now());
  }
  async function rate(rating:NotebookRecallRating){
    if(!ref||!current||!isRevealed||lock.current)return;
    const ratedAt=Date.now();
    if(!resolveNotebookReviewCard(pageIndex.get(ref.noteId),ref,ratedAt,session?.mode==="cram"))return;
    if(session?.mode==="cram"){move(rating,active);return;}
    lock.current=true;setSaving(true);setError("");
    try{
      const saved=await onRate(ref.noteId,ref.cardId,rating,ratedAt);
      if(!saved){setError("Couldn’t save this rating. The card is still in the queue.");return;}
      move(rating,active);
    }catch{setError("Couldn’t save this rating. The card is still in the queue.");}
    finally{lock.current=false;setSaving(false);}
  }
  const reviewed=session?session.stats.again+session.stats.hard+session.stats.remembered+session.stats.easy:0;
  const unavailable=session?Math.max(0,session.refs.length-reviewed-session.skipped):0;
  return <dialog ref={modal} className={styles.queue} aria-labelledby={id}
    onCancel={event=>{event.preventDefault();dismiss();}}
    onKeyDown={event=>{
      if(event.key==="Escape"){event.preventDefault();event.stopPropagation();dismiss();return;}
      if((event.ctrlKey||event.metaKey)&&["k","f"].includes(event.key.toLowerCase())){event.stopPropagation();return;}
      if(!isRevealed||event.repeat||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||
         (event.target instanceof Element&&event.target.closest("input,textarea,select,[contenteditable]")))return;
      const value=event.key==="1"?"again":event.key==="2"?"hard":event.key==="3"?"remembered":event.key==="4"?"easy":undefined;
      if(value){event.preventDefault();event.stopPropagation();void rate(value);}
    }}>
    <header className={styles.header}><div><p>My Notebook</p><h2 id={id} ref={heading} tabIndex={-1}><BookOpenCheck size={20} aria-hidden="true"/> Review Study Cards</h2></div>
      <button type="button" className={styles.iconButton} aria-label="Close Study Cards review" disabled={saving} onClick={dismiss}><X size={18} aria-hidden="true"/></button>
    </header>
    {!session&&<section className={styles.setup} aria-label="Review settings">
      <p>Review what is due first, or practise any cards without changing review dates.</p>
      <label>Practice mode<select value={mode} onChange={e=>{setMode(e.target.value as "due"|"cram");setHandled(new Set());}}><option value="due">Spaced review · saves next due date</option><option value="cram">Practice all · leaves schedule unchanged</option></select></label>
      <label>Cards per round<select value={batchSize} onChange={e=>setBatchSize(Number(e.target.value))}>{[5,12,20,30,60].map(size=><option key={size} value={size}>{size} cards</option>)}</select></label>
      {mode==="due"&&<label>New cards per round<select value={newLimit} onChange={e=>setNewLimit(Number(e.target.value))}>{[0,5,10,20,30,60].map(size=><option key={size} value={size}>{size===0?"Reviews only":size}</option>)}</select></label>}
      {!!filters.length&&<label>Review from<select value={selectedScope?.id??""} onChange={event=>setScope(event.target.value)}>
        <option value="">All notebooks</option>{filters.map(filter=><option value={filter.id} key={filter.id}>{filter.label}</option>)}
      </select></label>}
      <p className={styles.count} aria-live="polite">{plural(pending.length,"card")} {mode==="cram"?"available":"due"}</p>
      {!pending.length&&<p>{notes.some(note=>note.archivedAt===null&&!!note.recall?.length)
        ? "Nothing due for this selection. Try another shelf or come back later."
        : "Create Study Cards from a notebook page. They’ll appear here when you’re ready to review."}</p>}
      {!!pending.length&&<button type="button" className={styles.primary} onClick={start} disabled={!selectFlashcardBatch(notes,pending,batchSize,newLimit,mode).length}>Start {mode==="cram"?"practice":"review"} · {plural(selectFlashcardBatch(notes,pending,batchSize,newLimit,mode).length,"card")}</button>}
    </section>}
    {session&&current&&note&&ref&&<ActiveCard key={active}
      note={note} card={current} cram={session.mode==="cram"} index={refIndex+1} total={session.refs.length} now={now} draft={draft}
      onDraft={text=>setAttempt({key:active,text})} revealed={isRevealed} onReveal={()=>setRevealed(active)}
      onRate={rate} onSkip={()=>move("skipped",active)} onOpenNote={onOpenNote?openSource:undefined} saving={saving} error={error}/>}
    {complete&&session&&<section className={styles.summary} aria-label="Review summary">
      <h3 ref={summary} tabIndex={-1}><Check size={18} aria-hidden="true"/> Review complete</h3>
      <p>{plural(reviewed,"card")} {session.mode==="cram"?"practised; your review dates have not changed.":"rated."} {session.skipped>0&&`${plural(session.skipped,"card")} skipped; those cards are still due. `}{unavailable>0&&`${plural(unavailable,"card")} couldn’t be reviewed because their source changed or was removed.`}</p>
      {!!reviewed&&<dl>
        <div><dt>Good</dt><dd>{session.stats.remembered}</dd></div>
        <div><dt>Easy</dt><dd>{session.stats.easy}</dd></div>
        <div><dt>Hard</dt><dd>{session.stats.hard}</dd></div>
        <div><dt>Again</dt><dd>{session.stats.again}</dd></div>
      </dl>}
      <div className={styles.actions}>
        {!!selectFlashcardBatch(notes,pending,batchSize,newLimit,mode).length&&<button type="button" className={styles.primary} onClick={start}>Review next {plural(selectFlashcardBatch(notes,pending,batchSize,newLimit,mode).length,"card")}</button>}
        <button type="button" className={styles.button} onClick={()=>setSession(undefined)}>Back to settings</button>
        <button type="button" className={styles.button} onClick={dismiss}>Done</button>
      </div>
    </section>}
  </dialog>;
}

type CardProps={
  note:NotebookNote;card:NotebookRecallCard; cram:boolean;index:number;total:number;now:number;draft:string;
  onDraft:(text:string)=>void;revealed:boolean;onReveal:()=>void;onRate:(rating:NotebookRecallRating)=>void;
  onSkip:()=>void;onOpenNote?:()=>void;saving:boolean;error:string;
};
function ActiveCard({note,card,cram,index,total,now,draft,onDraft,revealed,onReveal,onRate,onSkip,onOpenNote,saving,error}:CardProps){
  const prompt=useRef<HTMLHeadingElement>(null);
  const answer=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{
    if(revealed)answer.current?.focus();
    else prompt.current?.focus();
  },[revealed]);
  const interval=(value:NotebookRecallRating)=>cram?"Practice only":formatRecallInterval(now,rateNotebookRecall(card,value,now).dueAt);
  return <section className={styles.card} aria-label="Current study card">
    <div className={styles.cardMeta}>
      <span role="status">Card {index} of {total}</span>
      {onOpenNote?<button className={styles.source} type="button" onClick={onOpenNote} disabled={saving}>From: {note.title}</button>:<span>From: {note.title}</span>}
    </div>
    <h3 className={styles.prompt} tabIndex={-1} ref={prompt}>{card.prompt}</h3>
    {!revealed?<><label>Try your answer <small>Optional. This attempt is not saved.</small>
      <textarea rows={3} maxLength={notebookAnswerLimit} value={draft} onChange={event=>onDraft(event.target.value)}/></label>
      <button type="button" className={styles.primary} onClick={onReveal}><Eye size={17} aria-hidden="true"/> Reveal answer</button>
    </>:<>
      <div className={styles.answer}><h4 tabIndex={-1} ref={answer}>Answer</h4><p>{card.answer}</p></div>
      {draft&&<div className={styles.answer}><h4>Your attempt</h4><p>{draft}</p></div>}
      <div className={styles.ratings} role="group" aria-label="How well did you remember?">
        <button type="button" className={styles.button} disabled={saving} onClick={()=>onRate("again")}>Again <small>{interval("again")}</small></button>
        <button type="button" className={styles.button} disabled={saving} onClick={()=>onRate("hard")}>Hard <small>{interval("hard")}</small></button>
        <button type="button" className={styles.primary} disabled={saving} onClick={()=>onRate("remembered")}>Good <small>{interval("remembered")}</small></button>
        <button type="button" className={styles.button} disabled={saving} onClick={()=>onRate("easy")}>Easy <small>{interval("easy")}</small></button>
      </div>
      <p className={styles.hint}>Keyboard: 1 for Again, 2 for Hard, 3 for Good, 4 for Easy.</p>
    </>}
    {saving&&<p role="status" className={styles.hint}>Saving rating…</p>}
    {error&&<p role="alert" className={styles.error}>{error}</p>}
    <button type="button" className={styles.button} disabled={saving} onClick={onSkip}>Skip without rating</button>
  </section>;
}
