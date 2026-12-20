"use client";

import { useEffect, useState, type FormEvent } from "react";
import { BookOpenCheck, Download, Eye, Layers, Plus, RotateCcw, Trash2 } from "lucide-react";
import { addNotebookRecall, editNotebookRecall, notebookAnswerLimit, notebookPromptLimit, personalFlashcardTsv, orderNotebookRecall, parseRecallPairs, rateNotebookRecall, type NotebookRecallCard, type NotebookRecallRating } from "@/lib/notebookRecall";
import styles from "./NotebookRecall.module.css";

type Props={cards:NotebookRecallCard[];onChange:(cards:NotebookRecallCard[])=>void;sourceText?:string;draftAnswer?:string;onClearDraft?:()=>void;disabled?:boolean};
const timing=new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short"});
const dueLabel=(card:NotebookRecallCard,now:number)=>card.dueAt<=now?"Ready to review":timing.format(card.dueAt);
function exportCards(cards:NotebookRecallCard[]){
  const link=document.createElement("a"), url=URL.createObjectURL(new Blob([personalFlashcardTsv(cards)],{type:"text/tab-separated-values;charset=utf-8"}));
  link.href=url;link.download="notebook-study-cards.tsv";link.click();setTimeout(()=>URL.revokeObjectURL(url),500);
}

export function NotebookRecall({cards,onChange,sourceText,draftAnswer,onClearDraft,disabled}:Props){
  const [view,setView]=useState<"cards"|"review">("cards");
  const [now,setNow]=useState(()=>Date.now());
  const [queue,setQueue]=useState<string[]>([]);
  const [revealed,setRevealed]=useState(false);
  const [answer,setAnswer]=useState("");
  const [editing,setEditing]=useState<string|undefined>(draftAnswer?"new":undefined);
  const [confirm,setConfirm]=useState<string>();
  const [notice,setNotice]=useState("");
  const [bulk,setBulk]=useState(false);
  const [pairs,setPairs]=useState("");
  const [reviewed,setReviewed]=useState(0);
  const [initialCount,setInitialCount]=useState(0);
  useEffect(()=>{
    const tick=()=>setNow(Date.now());
    const clock=setInterval(tick,20_000);
    window.addEventListener("focus",tick);
    return ()=>{clearInterval(clock);window.removeEventListener("focus",tick);};
  },[]);
  const current=queue.length ? cards.find(card=>card.id===queue[0]) : undefined;
  const active=cards.find(card=>card.id===editing);
  const due=orderNotebookRecall(cards,now);
  function onSave(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const fields=new FormData(e.currentTarget);
    const question=String(fields.get("prompt")??""),solution=String(fields.get("answer")??"");
    if(active){
      const next=editNotebookRecall(active,question,solution);
      if(!next){setNotice("Enter both a question and an answer.");return;}
      onChange(cards.map(card=>card.id===next.id?{...next,personal:fields.has("personal")?true:undefined}:card));setEditing(undefined);setNotice("Study card updated.");
    }else{
      const next=addNotebookRecall(cards,question,solution);
      if(next.error){setNotice(next.error);return;}
      onChange(next.cards.map(card=>card.id===next.card?.id&&fields.has("personal")?{...card,personal:true}:card));setEditing(undefined);onClearDraft?.();setNotice("Study card added.");
    }
  }
  function start(all:boolean){
    const ids=orderNotebookRecall(cards,Date.now(),all).map(card=>card.id);
    setQueue(ids);setInitialCount(ids.length);setReviewed(0);setRevealed(false);setAnswer("");setView("review");setNotice("");
  }
  function next(){
    setQueue(q=>q.slice(1));setAnswer("");setRevealed(false);
  }
  function rate(value:NotebookRecallRating){
    if(!current||!revealed||disabled)return;
    const stamp=Date.now(), updated=rateNotebookRecall(current,value,stamp);
    onChange(cards.map(card=>card.id===updated.id?updated:card));setNow(stamp);setReviewed(n=>n+1);next();
  }
  function importPairs(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const result=parseRecallPairs(pairs);let next=cards, added=0;
    for(const item of result.pairs){
      const fresh=addNotebookRecall(next,item.prompt,item.answer);
      if(fresh.card){next=fresh.cards;added++;}
    }
    if(!added){setNotice("No new cards found. Use one question :: answer per line.");return;}
    onChange(next);setPairs("");setBulk(false);
    setNotice(`Added ${added} ${added===1?"card":"cards"}. ${result.skipped+result.pairs.length-added? "Other lines were incomplete, duplicates or beyond the deck limit.":""}`.trim());
  }
  return <section className={styles.panel} aria-label="Notebook study cards" onKeyDown={e=>{
    if(view!=="review"||!current||!revealed||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||(e.target instanceof HTMLElement&&e.target.matches("input,textarea,button,select,[contenteditable]")))return;
    if(e.key==="1"||e.key==="2"||e.key==="3"){e.preventDefault();rate(e.key==="1"?"again":e.key==="2"?"hard":"remembered");}
  }}>
    <header className={styles.heading}><div><h3><BookOpenCheck size={19} aria-hidden="true"/> Study cards</h3><p>Make cards from your own notes. Answer first, then rate the recall.</p></div><span>{due.length} due · {cards.length} total</span></header>
    {notice&&<p role="status" className={styles.notice}>{notice}</p>}
    {view==="review"?<div className={styles.review}>
      <div className={styles.actions}><button type="button" className={styles.action} onClick={()=>setView("cards")}>Back to cards</button>{current&&<span>Card {initialCount-queue.length+1} of {initialCount}</span>}</div>
      {current?<><div className={styles.question}>{current.prompt}</div>
        {!revealed?<><label className={styles.label}>Try your answer <small>Optional. Not saved.</small><textarea rows={3} value={answer} onChange={e=>setAnswer(e.target.value)} maxLength={notebookAnswerLimit}/></label>
          <button type="button" className={styles.primary} onClick={()=>setRevealed(true)}><Eye size={17} aria-hidden="true"/> Reveal answer</button></>
          : <><div className={styles.solution}><strong>Answer</strong><p>{current.answer}</p></div>{answer&&<div className={styles.solution}><strong>Your attempt</strong><p>{answer}</p></div>}
            <div className={styles.ratings} role="group" aria-label="How well did you remember?">
              <button type="button" className={styles.action} onClick={()=>rate("again")}>Again<small>In 10 minutes</small></button>
              <button type="button" className={styles.action} onClick={()=>rate("hard")}>Hard<small>Tomorrow</small></button>
              <button type="button" className={styles.primary} onClick={()=>rate("remembered")}>Remembered<small>{dueLabel(rateNotebookRecall(current,"remembered",now),now)}</small></button>
            </div></>}
        <button type="button" className={styles.action} onClick={next}>Skip without rating</button>
      </>:<div className={styles.empty}><RotateCcw size={20} aria-hidden="true"/><h4>{reviewed?"Review complete":"Nothing due right now"}</h4><p>{reviewed?`${reviewed} ${reviewed===1?"card":"cards"} rated. Due dates are saved with this note.`:"Create a card or choose Practice all to revisit earlier ones."}</p></div>}
    </div>:<>
      <div className={styles.actions}>
        {!disabled&&<><button type="button" className={styles.primary} onClick={()=>start(false)} disabled={!due.length}><BookOpenCheck size={17} aria-hidden="true"/> Review due</button>
        <button type="button" className={styles.action} onClick={()=>start(true)} disabled={!cards.length}>Practice all</button>
        <button type="button" className={styles.action} onClick={()=>{setEditing("new");setBulk(false);}}><Plus size={16} aria-hidden="true"/> New card</button>
        <button type="button" className={styles.action} aria-expanded={bulk} onClick={()=>{setBulk(!bulk);setEditing(undefined);}}><Layers size={16} aria-hidden="true"/> Import pairs</button></>}
        <button type="button" className={styles.action} onClick={()=>exportCards(cards)} disabled={!cards.some(card=>card.personal)}><Download size={16} aria-hidden="true"/> Export original cards</button>
      </div>
      {editing&&<form className={styles.form} onSubmit={onSave} key={editing}>
        <label className={styles.label}>Question<input name="prompt" autoFocus={Boolean(draftAnswer&&!active)} required maxLength={notebookPromptLimit} defaultValue={active?.prompt}/></label>
        <label className={styles.label}>Answer<textarea name="answer" required maxLength={notebookAnswerLimit} rows={3} defaultValue={active?.answer??draftAnswer}/></label>
        <label><input name="personal" type="checkbox"/> These are my own words, not copied material. Allow export of this card.</label>
        <div className={styles.actions}><button type="submit" className={styles.primary}>Save card</button><button type="button" className={styles.action} onClick={()=>{setEditing(undefined);onClearDraft?.();}}>Cancel</button></div>
      </form>}
      {bulk&&<form className={styles.form} onSubmit={importPairs}>
        <label className={styles.label}>Question and answer pairs<textarea rows={5} value={pairs} placeholder="What is osmosis? :: The net movement of water across a partially permeable membrane." maxLength={80_000} onChange={e=>setPairs(e.target.value)}/></label>
        <p>Separate the question and answer with a space, two colons and a space. Use one card per line.</p>
        <div className={styles.actions}>{sourceText&&<button type="button" className={styles.action} onClick={()=>setPairs(sourceText.slice(0,80_000))}>Use text from this page</button>}<button type="submit" className={styles.primary}>Import cards</button></div>
      </form>}
      {cards.length?<ul className={styles.cards}>{cards.map(card=><li key={card.id}><div><strong>{card.prompt}</strong><span>{dueLabel(card,now)}</span></div>
        {!disabled&&<div className={styles.actions}>{confirm===card.id?<><button type="button" className={styles.action} onClick={()=>{onChange(cards.filter(item=>item.id!==card.id));setConfirm(undefined);setNotice("Study card removed.");}}>Delete card</button><button type="button" className={styles.action} onClick={()=>setConfirm(undefined)}>Keep card</button></>:<>
          <button type="button" className={styles.action} onClick={()=>{setEditing(card.id);setBulk(false);}} aria-label={`Edit card: ${card.prompt}`}>Edit</button>
          <button type="button" className={styles.action} onClick={()=>setConfirm(card.id)} aria-label={`Remove card: ${card.prompt}`}><Trash2 size={15} aria-hidden="true"/></button></>}</div>}
      </li>)}</ul>:<div className={styles.empty}><Layers size={20} aria-hidden="true"/><h4>No study cards yet</h4><p>Start with a short question on one idea, definition or mark you keep missing.</p></div>}
    </>}
  </section>;
}
