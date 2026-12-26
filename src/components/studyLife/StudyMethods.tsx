"use client";
import Link from "next/link";
import {formatRecallInterval} from "@/lib/flashcardScheduler";
import {rateNotebookRecall} from "@/lib/notebookRecall";
import { BookOpen, Brain, Clock, FileText, Layers, PenLine, ChevronRight, Check, RotateCcw, Plus, Trash2, NotebookPen, Eye, EyeOff, CalendarPlus, ArrowRight } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { StudySubject } from "@/lib/studyWorkspace";
import {
  blankBlock, blankCue, blurtKeyPoints, emptyMethodDraft, interleavePlan, keepMethodDraft, methodIds, methodRateCard,
  methodRatings, methodReviewCards, methodTitles, parseMethodDrafts, readMethodDrafts, resetMethodDraft, saveMethodNotebook,
  STUDY_METHODS_EVENT, type MethodId, type MethodReviewRef, type SelfCheck, type StudyMethodDraft, type MethodAuthoredInput,
} from "@/lib/studyMethods";
import { addStudyInboxTask } from "@/lib/studyInboxStorage";
import { loadNotebook, notebookStorageKeys } from "@/lib/notebookStorage";
import styles from "./StudyMethods.module.css";

type Props={owner:string;subjects:readonly StudySubject[]};
type WorkProps=Props&{draft:StudyMethodDraft;patch:(patch:Partial<StudyMethodDraft>)=>boolean};
const cards = [
  {id:"cornell",icon:NotebookPen,tag:"Structure",desc:"Turn your notes into cue questions, then hide the answers and recall them.",when:"After learning a lesson",colour:"cornell"},
  {id:"recall",icon:Brain,tag:"Retrieve",desc:"Write from memory before opening your own explanation.",when:"Check your understanding",colour:"recall"},
  {id:"spaced",icon:Clock,tag:"Repeat",desc:"Review due personal flashcards on the same spaced schedule as My Notebook.",when:"Little and often",colour:"spaced"},
  {id:"blurt",icon:PenLine,tag:"Recall sprint",desc:"Close the reference, write everything you remember, then check your key points.",when:"Spot gaps quickly",colour:"blurt"},
  {id:"exam",icon:FileText,tag:"Apply",desc:"Prepare, attempt, mark, and correct real questions from your exact course.",when:"Exam technique",colour:"exam"},
  {id:"interleave",icon:Layers,tag:"Mix it up",desc:"Alternate different topics in short study blocks rather than repeating one skill.",when:"Switch between skills",colour:"interleave"},
] as const;
const nativeEvent = "elevateu:study-methods-notebook";
const methodPlanLink="/hub?view=plan";
const noteHref = (id:string)=>"/hub?view=notebook&noteId="+encodeURIComponent(id);
const subscribeDraft=(listener:()=>void)=>{
  window.addEventListener("storage",listener);window.addEventListener(STUDY_METHODS_EVENT,listener);
  return ()=>{window.removeEventListener("storage",listener);window.removeEventListener(STUDY_METHODS_EVENT,listener);};
};
const subscribeNative=(listener:()=>void)=>{
  window.addEventListener("storage",listener);window.addEventListener(nativeEvent,listener);
  return ()=>{window.removeEventListener("storage",listener);window.removeEventListener(nativeEvent,listener);};
};
const readNative=(owner:string)=>{
  try{
    const keys=notebookStorageKeys(owner);
    return window.localStorage.getItem(keys.key)??window.localStorage.getItem(keys.recovery)??"";
  }catch{return "";}
};
const serverDraft=()=>"";
const serverNotebook=()=>null;
function notifyNative(){window.dispatchEvent(new Event(nativeEvent));}
function useNativeNotebook(owner:string){
  const raw=useSyncExternalStore(subscribeNative,useCallback(()=>readNative(owner),[owner]),serverNotebook);
  return useMemo(()=>raw===null?null:loadNotebook(owner),[owner,raw]);
}
function SubjectSelect({subjects,value,onChange,label="Course context (optional)"}:{subjects:readonly StudySubject[];value:string;onChange:(value:string)=>void;label?:string}){
  return <label className={styles.field}>{label}<select value={value} onChange={e=>onChange(e.target.value)}>
    <option value="">General / no specific course</option>
    {!!value&&!subjects.some(s=>s.path===value)&&<option value={value} disabled>Course no longer on your desk</option>}
    {subjects.map(s=><option key={s.path} value={s.path}>{s.name} · {s.board} · {s.level}</option>)}
  </select></label>;
}
function RatingButtons({value,onChange}:{value?:SelfCheck;onChange:(value:SelfCheck)=>void}){
  return <div className={styles.ratingButtons} aria-label="Self-assessment">
    {methodRatings.map(item=><button key={item.value} type="button" title={item.description} className={styles.rating} aria-pressed={value===item.value} onClick={()=>onChange(item.value)}>
      {item.label}
    </button>)}
  </div>;
}
function labelRating(value?:SelfCheck){return methodRatings.find(r=>r.value===value)?.label??"Not self-checked";}
function Info({children}:{children:React.ReactNode}){return <p className={styles.info}>{children}</p>;}
function SaveTools({owner,subjects,draft,patch,method,sections,originalCards,disabled=false}:WorkProps&{
  method:MethodId;sections:MethodAuthoredInput["sections"];originalCards?:MethodAuthoredInput["originalCards"];disabled?:boolean;
}){
  const [saved,setSaved]=useState<{noteId:string;cards:number;fingerprint:string}|null>(null),[message,setMessage]=useState(""),[error,setError]=useState("");
  const [duration,setDuration]=useState(25);
  const label=(draft.topic.trim()||draft.examGoal.trim()||"Study session").slice(0,120);
  const fingerprint=JSON.stringify([draft.subject,label,sections,draft.ownCards]);
  function save(){
    setError("");setMessage("");
    if(disabled)return;
    const id=draft.id||crypto.randomUUID();
    const outcome=saveMethodNotebook(owner,{id,method,title:label,subject:draft.subject,sections,
      ...(draft.ownCards&&originalCards?.length?{originalCards}:{})},subjects);
    if(!outcome.ok){setError(outcome.error);return;}
    patch({id:outcome.captureId});setSaved({...outcome,fingerprint});notifyNative();setMessage(outcome.cards?outcome.cards+" personal study cards are ready on the Notebook page.":"Your own writing has been saved.");
  }
  function plan(){
    setError("");setMessage("");
    const title=(methodTitles[method]+" · "+label).replace(/\s+/gu," ").slice(0,100);
    const subjectKey=subjects.some(s=>s.path===draft.subject)?draft.subject:undefined;
    const result=addStudyInboxTask(owner,{title,duration,...(subjectKey?{subjectKey}:{}),...(saved?.fingerprint===fingerprint?{sourceHref:noteHref(saved.noteId)}:{})});
    if(result.ok)setMessage("Added to your Study Inbox. Choose a free time in the Planner when ready.");
    else setError(result.message);
  }
  return <div className={styles.saveTools}>
    <div className={styles.saveActions}>
      <button className={styles.primary} type="button" onClick={save} disabled={disabled}><NotebookPen size={17}/> Save to My Notebook</button>
      {saved&&<Link href={noteHref(saved.noteId)} className={styles.secondary}>Open last saved note <ChevronRight size={15}/></Link>}
      <label className={styles.inlineLabel}>Work block<select value={duration} onChange={e=>setDuration(Number(e.target.value))}>{[10,15,25,45,60].map(m=><option key={m} value={m}>{m} min</option>)}</select></label>
      <button type="button" className={styles.secondary} onClick={plan}><CalendarPlus size={16}/> Add to Study Inbox</button>
    </div>
    {originalCards?.length?<label className={styles.checkLine}><input type="checkbox" checked={draft.ownCards} onChange={e=>patch({ownCards:e.target.checked})}/> These cue/answer pairs are my own writing; also make personal Study Cards from them.</label>:null}
    {message&&<p className={styles.success} role="status"><Check size={16}/>{message} {message.includes("Study Inbox")&&<Link href={methodPlanLink}>Open Planner</Link>}</p>}
    {error&&<p className={styles.error} role="alert">{error}</p>}
  </div>;
}
function Cornell(props:WorkProps){
  const {draft,patch}=props;
  const ready=draft.cueRows.some(row=>row.cue.trim()&&row.notes.trim());
  const valid=draft.cueRows.filter(row=>row.cue.trim()&&row.notes.trim());
  const completed=valid.filter(row=>row.rating).length;
  function edit(id:string,value:Partial<(typeof draft.cueRows)[number]>){patch({cueRows:draft.cueRows.map(row=>row.id===id?{...row,...value}:row)});}
  const sections:MethodAuthoredInput["sections"]=draft.cueRows.filter(row=>row.cue.trim()||row.notes.trim()||row.answer.trim()).map(row=>({heading:row.cue.trim()||"Lesson note",text:[
    row.notes&&"Notes: "+row.notes,row.answer&&"My recall: "+row.answer,row.rating&&"Self-check: "+labelRating(row.rating),
  ].filter(Boolean).join("\n")}));
  if(draft.summary.trim())sections.push({heading:"Summary",text:draft.summary});
  return <><Info>Write a cue question on the left and your own explanation on the right. Start recall to hide the notes, write an answer without looking, and rate what you remembered.</Info>
    <div className={styles.toolbar}>
      <span className={styles.counter}>{completed}/{valid.length} cues self-checked</span>
      <button type="button" className={styles.secondary} onClick={()=>patch(draft.started?{started:false}:{started:true,cueRows:draft.cueRows.map(row=>({...row,revealed:false,rating:undefined,answer:""}))})} disabled={!draft.started&&!ready}>
        {draft.started?<><PenLine size={16}/> Edit notes</>:<><EyeOff size={16}/> Start recall</>}
      </button>
    </div>
    {!draft.started?<div className={styles.cornellTable}>
      <div className={styles.cornellHead}><strong>1. Cue / question</strong><strong>2. Notes / explanation</strong><span/></div>
      {draft.cueRows.map((row,index)=><div className={styles.cornellRow} key={row.id}>
        <label><span className={styles.srOnly}>Cue {index+1}</span><textarea rows={3} value={row.cue} maxLength={400} placeholder="e.g. What is diffusion?" onChange={e=>edit(row.id,{cue:e.target.value})}/></label>
        <label><span className={styles.srOnly}>Notes for cue {index+1}</span><textarea rows={3} value={row.notes} maxLength={2800} placeholder="Your own explanation, worked example or facts" onChange={e=>edit(row.id,{notes:e.target.value})}/></label>
        <button type="button" className={styles.iconButton} title="Remove cue row" aria-label={"Remove cue "+(index+1)} disabled={draft.cueRows.length===1} onClick={()=>patch({cueRows:draft.cueRows.filter(item=>item.id!==row.id)})}><Trash2 size={17}/></button>
      </div>)}
      <button type="button" className={styles.secondary} disabled={draft.cueRows.length>=16} onClick={()=>patch({cueRows:[...draft.cueRows,blankCue(crypto.randomUUID())]})}><Plus size={16}/> Add cue</button>
    </div>:<div className={styles.recallStack}>{valid.map((row,index)=><article className={styles.reviewCard} key={row.id}>
      <span className={styles.pill}>Cue {index+1}</span><h4>{row.cue}</h4>
      <label className={styles.field}>What can you recall?<textarea rows={3} maxLength={3600} value={row.answer} onChange={e=>edit(row.id,{answer:e.target.value})} placeholder="Answer from memory, in your own words."/></label>
      <button type="button" className={styles.secondary} onClick={()=>edit(row.id,{revealed:!row.revealed})}>{row.revealed?<EyeOff size={16}/>:<Eye size={16}/>} {row.revealed?"Hide reference":"Reveal my notes"}</button>
      {row.revealed&&<div className={styles.reveal}><p className={styles.eyebrow}>Compare with my notes</p><p>{row.notes}</p><RatingButtons value={row.rating} onChange={value=>edit(row.id,{rating:value})}/></div>}
    </article>)}</div>}
    <label className={styles.field}>3. Summarise the lesson in your own words<textarea rows={3} maxLength={6000} value={draft.summary} placeholder="What is the main idea? What would you tell a classmate?" onChange={e=>patch({summary:e.target.value})}/></label>
    <SaveTools {...props} method="cornell" sections={sections} originalCards={valid.map(row=>({prompt:row.cue,answer:row.notes}))} disabled={!sections.some(s=>s.text.trim())}/>
  </>;
}
function ActiveRecall(props:WorkProps){
  const {draft,patch}=props;
  const sections=[
    {heading:"Prompt",text:draft.prompt},{heading:"My reference explanation",text:draft.reference},
    {heading:"My answer from memory",text:draft.response},{heading:"Self-check",text:draft.rating?labelRating(draft.rating):""},
    {heading:"What to work on next",text:draft.reflection},
  ].filter(s=>s.text.trim());
  return <><Info>Set an original question and reference answer. Hide them, answer from memory, and then compare. Rate your recall yourself; ElevateU does not mark this as an exam.</Info>
    {!draft.started?<div className={styles.twoCols}><label className={styles.field}>Prompt / question<textarea rows={4} maxLength={400} value={draft.prompt} onChange={e=>patch({prompt:e.target.value})} placeholder="Something you want to remember."/></label><label className={styles.field}>Reference answer (your own notes)<textarea rows={4} maxLength={2800} value={draft.reference} onChange={e=>patch({reference:e.target.value})} placeholder="What a complete explanation should include."/></label><button type="button" className={styles.primary} disabled={!draft.prompt.trim()||!draft.reference.trim()} onClick={()=>patch({started:true,revealed:false,rating:undefined,response:""})}><EyeOff size={16}/> Hide answer and retrieve</button></div>:<article className={styles.reviewCard}>
      <div className={styles.toolbar}><span className={styles.pill}>Retrieval practice</span><button type="button" className={styles.secondary} onClick={()=>patch({started:false,revealed:false,rating:undefined})}>Edit prompt</button></div>
      <h4>{draft.prompt}</h4>
      <label className={styles.field}>Answer without looking<textarea rows={5} maxLength={12000} value={draft.response} onChange={e=>patch({response:e.target.value})} placeholder="Write as much as possible before revealing."/></label>
      <button type="button" className={styles.secondary} onClick={()=>patch({revealed:!draft.revealed})}>{draft.revealed?<EyeOff size={16}/>:<Eye size={16}/>} {draft.revealed?"Hide reference answer":"Reveal reference answer"}</button>
      {draft.revealed&&<div className={styles.reveal}><p className={styles.eyebrow}>Your reference answer</p><p>{draft.reference}</p><RatingButtons value={draft.rating} onChange={value=>patch({rating:value})}/><label className={styles.field}>Next time I’ll…<textarea rows={2} maxLength={6000} value={draft.reflection} onChange={e=>patch({reflection:e.target.value})}/></label>
      <button className={styles.secondary} type="button" onClick={()=>patch({response:"",revealed:false,rating:undefined})}><RotateCcw size={16}/> Retrieve again</button></div>}
    </article>}
    <div className={styles.resourceLinks}><Link href="/flashcards">My personal flashcards <ArrowRight size={15}/></Link><Link href="/hub?view=arcade&game=recall">Play Recall Arcade <ArrowRight size={15}/></Link></div>
    <SaveTools {...props} method="recall" sections={sections} originalCards={draft.prompt.trim()&&draft.reference.trim()?[{prompt:draft.prompt,answer:draft.reference}]:[]} disabled={!draft.prompt.trim()&&!draft.response.trim()}/>
  </>;
}
function CardReview({refCard,onRate}:{refCard:MethodReviewRef;onRate:(value:SelfCheck)=>void}){
  const [reveal,setReveal]=useState(false),[response,setResponse]=useState(""),[stamp]=useState(()=>Date.now());
  return <article className={styles.reviewCard}>
    <div className={styles.toolbar}><span className={styles.pill}>{refCard.noteTitle}</span><Link href={noteHref(refCard.noteId)} className={styles.textLink}>Open source page <ChevronRight size={14}/></Link></div>
    <h4>{refCard.card.prompt}</h4>
    <label className={styles.field}>Recall before revealing (optional)<textarea rows={3} value={response} maxLength={4000} onChange={e=>setResponse(e.target.value)} placeholder="Think of the answer or write it here. This is not saved as a mark."/></label>
    <button type="button" className={styles.primary} onClick={()=>setReveal(!reveal)}>{reveal?<EyeOff size={16}/>:<Eye size={16}/>} {reveal?"Hide answer":"Reveal answer"}</button>
    {reveal&&<div className={styles.reveal}><p className={styles.eyebrow}>Original personal flashcard</p><p>{refCard.card.answer}</p>
      <RatingButtons onChange={onRate}/><p className={styles.muted}>Next review: {methodRatings.map(rating=>rating.label+" · "+formatRecallInterval(stamp,rateNotebookRecall(refCard.card,rating.value,stamp).dueAt)).join(" · ")}</p>
    </div>}
  </article>;
}
function Spaced({owner,draft,subjects}:WorkProps){
  const native=useNativeNotebook(owner);
  const [showEarly,setShowEarly]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
  const [now,setNow]=useState(()=>Date.now());
  const queues=useMemo(()=>native?.ok?methodReviewCards(native.state,draft.subject,now):null,[native,draft.subject,now]);
  const card=queues?.due[0]??(showEarly?queues?.all[0]:undefined);
  const due=queues?.due.length??0;
  function rate(value:SelfCheck){
    if(!card)return;
    setError("");setMessage("");
    const result=methodRateCard(owner,card,value);
    if(result.ok){notifyNative();setNow(Date.now());setShowEarly(false);setMessage("Saved. This card next appears on "+new Date(result.nextDue).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"})+".");}
    else {setError(result.error);notifyNative();setNow(Date.now());}
  }
  return <><Info>Short recall sessions spread across time are more useful than rereading the same cards repeatedly. This station reads your original Notebook Study Cards and updates the same review dates.</Info>
    <div className={styles.metricRow}><div><strong>{native?.ok?due:"—"}</strong><span>Due now</span></div><div><strong>{native?.ok?queues?.all.length: "—"}</strong><span>Personal cards</span></div><div><strong>{queues?.next?new Date(queues.next).toLocaleDateString("en-GB",{day:"numeric",month:"short"}):"—"}</strong><span>Next review date</span></div></div>
    {native&&!native.ok&&<p className={styles.error} role="alert">{native.error}</p>}
    {native?.ok&&card?<CardReview key={card.noteId+":"+card.card.id+":"+card.card.attempts} refCard={card} onRate={rate}/>:<div className={styles.empty}>
      <h4>{native?.ok?queues?.all.length?"Caught up!":"No personal cards in this course yet":"Loading personal cards…"}</h4>
      {native?.ok&&queues?.all.length?<p>Take a break or choose an early review. You don’t need to clear another queue.</p>:<p>Create your own cue cards from Cornell or active recall, or open personal flashcards.</p>}
      {native?.ok&&queues?.all.length? <button type="button" className={styles.secondary} onClick={()=>setShowEarly(true)}>Review one early</button>:null}
    </div>}
    {showEarly&&!due&&card&&<button type="button" className={styles.secondary} onClick={()=>setShowEarly(false)}>Stop early review</button>}
    {message&&<p role="status" className={styles.success}>{message}</p>}{error&&<p role="alert" className={styles.error}>{error}</p>}
    <div className={styles.resourceLinks}><Link href={"/flashcards"+(subjects.some(s=>s.path===draft.subject)?"?course="+encodeURIComponent(draft.subject):"")}>Personal flashcards <ArrowRight size={15}/></Link><Link href="/hub?view=notebook">My Notebook <ArrowRight size={15}/></Link><button type="button" className={styles.secondary} onClick={()=>setNow(Date.now())}><RotateCcw size={15}/> Refresh due cards</button></div>
  </>;
}
function Blurting(props:WorkProps){
  const {draft,patch}=props;
  const [now,setNow]=useState(0);
  useEffect(()=>{
    if(!draft.blurtEndsAt||draft.blurtDone)return;
    const tick=()=>setNow(Date.now());
    const start=window.setTimeout(tick,0),interval=window.setInterval(tick,250);
    return ()=>{window.clearTimeout(start);window.clearInterval(interval);};
  },[draft.blurtEndsAt,draft.blurtDone]);
  const elapsed=draft.blurtEndsAt>0&&now>0&&now>=draft.blurtEndsAt;
  const seconds=draft.blurtEndsAt&&now?Math.max(0,Math.ceil((draft.blurtEndsAt-now)/1000)):draft.blurtMinutes*60;
  const points=blurtKeyPoints(draft.keyPoints);
  const sections=[{heading:"My timed recall",text:draft.response},{heading:"My checklist",text:points.map((point,i)=>(draft.checked.includes(i)?"Recalled: ":"Revisit: ")+point).join("\n")},
    {heading:"What's missing / next practice",text:draft.reflection}].filter(s=>s.text.trim());
  function finish(){patch({blurtDone:true,blurtEndsAt:0});}
  return <><Info>Set your own key ideas before starting. The reference list disappears during the timed recall. Afterwards, tick off what you actually recalled; no keyword check or suggested grade is invented.</Info>
    {!draft.started?<div className={styles.reviewCard}>
      <label className={styles.field}>My reference key ideas (one per line)<textarea rows={5} placeholder={"e.g. Definition\nMechanism\nAn example"} value={draft.keyPoints} maxLength={6000} onChange={e=>patch({keyPoints:e.target.value,checked:[]})}/></label>
      <fieldset className={styles.inlineFieldset}><legend>Recall time</legend>{[3,5,10].map(m=><label key={m} className={styles.checkLine}><input type="radio" name="blurt-duration" checked={draft.blurtMinutes===m} onChange={()=>patch({blurtMinutes:m})}/>{m} min</label>)}</fieldset>
      <button type="button" className={styles.primary} onClick={()=>{setNow(Date.now());patch({started:true,blurtDone:false,blurtEndsAt:Date.now()+draft.blurtMinutes*60000,response:"",checked:[],reflection:""});}}><Clock size={16}/> Start timed blurt</button>
    </div>:<div className={styles.reviewCard}>
      {!draft.blurtDone&&<div className={styles.timer}><Clock size={20}/><strong>{String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0")}</strong><span>{elapsed?"Time's up · compare your work":"Reference is hidden"}</span></div>}
      <label className={styles.field}>Everything I remember<textarea rows={9} maxLength={12000} value={draft.response} readOnly={draft.blurtDone||elapsed} onChange={e=>patch({response:e.target.value})} placeholder="Don't tidy it yet; get the knowledge out of your head."/></label>
      {!draft.blurtDone?<button type="button" className={styles.primary} onClick={finish}><Check size={16}/> {elapsed?"Review my recall":"Finish and compare"}</button>:<>
        <div className={styles.reveal}><p className={styles.eyebrow}>Self-check against my key ideas</p>
          {points.length?<><p className={styles.counter}>{draft.checked.length}/{points.length} self-identified as recalled</p>{points.map((point,index)=><label className={styles.checkLine} key={index}><input type="checkbox" checked={draft.checked.includes(index)} onChange={e=>patch({checked:e.target.checked?[...draft.checked,index]:draft.checked.filter(i=>i!==index)})}/>{point}</label>)}</>:<p>No reference list provided. Compare your memory with your own notes in My Notebook.</p>}
          <label className={styles.field}>What was missing or uncertain?<textarea rows={3} value={draft.reflection} maxLength={6000} onChange={e=>patch({reflection:e.target.value})}/></label>
        </div>
        <button type="button" className={styles.secondary} onClick={()=>patch({started:false,blurtDone:false,blurtEndsAt:0})}><RotateCcw size={15}/> Prepare another blurt</button>
      </>}
    </div>}
    <SaveTools {...props} method="blurt" sections={sections} disabled={!draft.blurtDone||!draft.response.trim()}/>
  </>;
}
const examSteps=[
  {id:"prepare",title:"Prepare",body:"Choose a paper or question bank topic and check the official instructions."},
  {id:"attempt",title:"Attempt without spoilers",body:"Sit the question or paper in your chosen mode; only use permitted resources."},
  {id:"mark",title:"Mark against the actual scheme",body:"Use the official mark scheme or the Question Bank's existing marking features."},
  {id:"fix",title:"Correct and revisit",body:"Write what you missed, add the question to Mistake Bank, and plan a later retry."},
];
function ExamPractice(props:WorkProps){
  const {draft,patch,subjects}=props;
  const course=subjects.find(s=>s.path===draft.subject);
  const sections=[{heading:"Practice mode",text:draft.examMode==="timed"?"Timed":draft.examMode==="open"?"Open book":"Untimed"},{heading:"My goal",text:draft.examGoal},
    {heading:"Workflow check",text:examSteps.map(step=>(draft.examChecks.includes(step.id)?"Done: ":"Not yet: ")+step.title).join("\n")},
    {heading:"Corrections and next step",text:draft.reflection}];
  return <><Info>Use actual papers and official marking criteria. This checklist keeps your process and corrections in one place; grades and marks belong to the past-paper or Question Bank tools.</Info>
    <label className={styles.field}>Today’s practice goal<input maxLength={120} value={draft.examGoal} onChange={e=>patch({examGoal:e.target.value})} placeholder="e.g. 3 equilibrium calculation questions or Paper 1"/></label>
    <fieldset className={styles.inlineFieldset}><legend>Practice mode</legend>{(["timed","untimed","open"] as const).map(m=><label className={styles.checkLine} key={m}><input type="radio" name="method-exam-mode" checked={draft.examMode===m} onChange={()=>patch({examMode:m})}/>{m==="open"?"Open book":m[0].toUpperCase()+m.slice(1)}</label>)}</fieldset>
    {course?<div className={styles.resourceLinks}><Link href={course.path+"/past-papers"}>Past papers <ArrowRight size={15}/></Link><Link href={course.path+"/question-bank"}>Question Bank <ArrowRight size={15}/></Link><Link href="/hub?view=mistakes">Mistake Bank <ArrowRight size={15}/></Link></div>:<Info>Choose a saved course to open the exact paper and question bank list. <Link href="/hub?view=subjects">My subjects</Link></Info>}
    <ol className={styles.examSteps}>{examSteps.map((step,index)=><li key={step.id}>
      <span className={styles.stepNumber}>{index+1}</span><div><strong>{step.title}</strong><p>{step.body}</p></div>
      <label className={styles.checkLine}><input type="checkbox" checked={draft.examChecks.includes(step.id)} onChange={e=>patch({examChecks:e.target.checked?[...draft.examChecks,step.id]:draft.examChecks.filter(id=>id!==step.id)})}/><span>Done</span></label>
    </li>)}</ol>
    <label className={styles.field}>Corrections and next step<textarea rows={5} value={draft.reflection} maxLength={6000} onChange={e=>patch({reflection:e.target.value})} placeholder="What went wrong? Why? What will I practise next?"/></label>
    <SaveTools {...props} method="exam" sections={sections} disabled={!draft.examGoal.trim()&&!draft.reflection.trim()&&!draft.examChecks.length}/>
  </>;
}
function Interleave({owner,subjects,draft,patch}:WorkProps){
  const [preview,setPreview]=useState(false),[result,setResult]=useState<string[]>([]);
  const plan=interleavePlan(draft.blocks,draft.rounds,subjects);
  function update(id:string,change:Partial<(typeof draft.blocks)[number]>){setPreview(false);setResult([]);patch({blocks:draft.blocks.map(block=>block.id===id?{...block,...change}:block)});}
  function queue(){
    if(!preview||!plan.ok)return;
    const outcomes=plan.blocks.map(block=>{
      const res=addStudyInboxTask(owner,{title:block.title,duration:block.minutes,...(block.subject?{subjectKey:block.subject}:{})});
      return block.title+" — "+(res.ok?"Added":res.message);
    });
    setResult(outcomes);
  }
  return <><Info>Choose different skills or topics. Each cycle returns to the first topic after working through the others. These are unscheduled work blocks; when you add them to Study Inbox, choose times in Planner that fit your week.</Info>
    <div className={styles.interleaveRows}>{draft.blocks.map((block,index)=><article className={styles.reviewCard} key={block.id}>
      <div className={styles.toolbar}><span className={styles.pill}>Topic {index+1}</span><button type="button" className={styles.iconButton} disabled={draft.blocks.length<=2} aria-label={"Remove block "+(index+1)} onClick={()=>{setPreview(false);setResult([]);patch({blocks:draft.blocks.filter(b=>b.id!==block.id)});}}><Trash2 size={17}/></button></div>
      <div className={styles.interleaveFields}><SubjectSelect subjects={subjects} value={block.subject} label="Course" onChange={value=>update(block.id,{subject:value})}/>
      <label className={styles.field}>Topic / skill<input maxLength={80} value={block.topic} onChange={e=>update(block.id,{topic:e.target.value})} placeholder="e.g. Differentiation"/></label>
      <label className={styles.field}>Minutes<select value={block.minutes} onChange={e=>update(block.id,{minutes:Number(e.target.value)})}>{[5,10,15,20,25,30,40,45,60].map(n=><option key={n} value={n}>{n}</option>)}</select></label></div>
      {block.subject&&subjects.some(s=>s.path===block.subject)&&<Link href={block.subject+"/question-bank"} className={styles.textLink}>Open course Question Bank <ChevronRight size={15}/></Link>}
    </article>)}</div>
    <div className={styles.toolbar}><button type="button" className={styles.secondary} disabled={draft.blocks.length>=6} onClick={()=>{setPreview(false);setResult([]);patch({blocks:[...draft.blocks,blankBlock(crypto.randomUUID())]});}}><Plus size={16}/> Add topic</button>
      <label className={styles.inlineLabel}>Cycles<select value={draft.rounds} onChange={e=>{setPreview(false);setResult([]);patch({rounds:Number(e.target.value)});}}>{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label>
      <button type="button" className={styles.primary} disabled={!plan.ok} onClick={()=>{setResult([]);setPreview(true);}}>Preview mixed session</button>
    </div>
    {!plan.ok&&<p className={styles.muted}>{plan.error}</p>}
    {preview&&plan.ok&&<div className={styles.reviewCard}>
      <div className={styles.toolbar}><h4>Mixed session plan</h4><span className={styles.pill}>{plan.minutes} min total · {plan.blocks.length} blocks</span></div>
      <ol className={styles.planList}>{plan.blocks.map(block=><li key={block.title}><span className={styles.stepNumber}>{block.cycle}.{block.index}</span><div><strong>{block.topic}</strong><span>{subjects.find(s=>s.path===block.subject)?.name??"General"}</span></div><span>{block.minutes} min</span></li>)}</ol>
      <button type="button" className={styles.primary} disabled={!!result.length} onClick={queue}><CalendarPlus size={16}/> Add these blocks to Study Inbox</button>
      {result.length>0&&<><ul className={styles.resultList} aria-live="polite">{result.map((outcome,index)=><li key={index}>{outcome}</li>)}</ul><Link href={methodPlanLink} className={styles.textLink}>Open Planner / Study Inbox <ArrowRight size={15}/></Link></>}
    </div>}
  </>;
}
function MethodsDesk({owner,subjects}:Props){
  const [method,setMethod]=useState<MethodId>("cornell"),[error,setError]=useState(""),[confirmReset,setConfirmReset]=useState(false);
  const raw=useSyncExternalStore(subscribeDraft,useCallback(()=>readMethodDrafts(owner),[owner]),serverDraft);
  const loaded=useMemo(()=>parseMethodDrafts(raw),[raw]);
  const draft=loaded?.[method]??emptyMethodDraft();
  const patch=(changes:Partial<StudyMethodDraft>)=>{
    if(!keepMethodDraft(owner,method,changes)){setError("Could not save your study draft on this browser. Your earlier draft has not been overwritten.");return false;}
    setError("");return true;
  };
  const select=(next:MethodId)=>{if(methodIds.includes(next)){setMethod(next);setConfirmReset(false);setError("");}};
  const props={owner,subjects,draft,patch};
  const active=cards.find(item=>item.id===method)!;
  return <div className={styles.page}>
    <header className={styles.hero}><div><span className={styles.eyebrow}>MY DESK · PRACTICAL STUDY</span><h2>Study Methods</h2><p>Choose how to learn today. Build your own notes, retrieve without looking, and schedule a real follow-up.</p></div><div className={styles.heroIcon} aria-hidden><BookOpen size={42}/><Brain size={26}/></div></header>
    <nav className={styles.methodGrid} aria-label="Choose a study method">{cards.map(item=><button key={item.id} type="button" aria-pressed={method===item.id} className={[styles.methodCard,styles[item.colour]].join(" ")} onClick={()=>select(item.id)}>
      <div className={styles.cardHead}><item.icon size={21}/><span>{item.tag}</span></div><strong>{methodTitles[item.id]}</strong><p>{item.desc}</p><small>{item.when}</small>
    </button>)}</nav>
    <section className={styles.workspace} aria-label={methodTitles[method]+" workspace"} key={method}>
      <div className={styles.workHeader}><div><span className={styles.eyebrow}>YOUR STUDY STATION</span><h3><active.icon size={23}/>{methodTitles[method]}</h3></div><p>{active.when}</p></div>
      {method!=="interleave"&&<div className={styles.contextRow}><SubjectSelect subjects={subjects} value={draft.subject} onChange={value=>patch({subject:value})}/>
      {method!=="spaced"&&<label className={styles.field}>Topic / session title<input value={draft.topic} maxLength={120} placeholder="e.g. Photosynthesis" onChange={e=>patch({topic:e.target.value})}/></label>}</div>}
      {error&&<p className={styles.error} role="alert">{error}</p>}
      {!loaded&&<p className={styles.error} role="alert">The saved draft could not be read safely. It has not been replaced.</p>}
      {method==="cornell"&&<Cornell {...props}/>}
      {method==="recall"&&<ActiveRecall {...props}/>}
      {method==="spaced"&&<Spaced {...props}/>}
      {method==="blurt"&&<Blurting {...props}/>}
      {method==="exam"&&<ExamPractice {...props}/>}
      {method==="interleave"&&<Interleave {...props}/>}
      <div className={styles.footer}><span>Drafts are private to this profile and stored in this browser. Study cards and Notebook pages have their existing storage and backup controls.</span>
        <button type="button" className={styles.reset} onClick={()=>setConfirmReset(!confirmReset)}><RotateCcw size={15}/> Reset current draft</button></div>
      {confirmReset&&<div className={styles.confirm} role="group" aria-label="Confirm reset"><p>Clear this method’s unsaved draft? Your saved Notebook pages, cards and Study Inbox tasks won’t be removed.</p>
      <button className={styles.secondary} type="button" onClick={()=>setConfirmReset(false)}>Keep draft</button><button className={styles.reset} type="button" onClick={()=>{if(resetMethodDraft(owner,method)){setConfirmReset(false);setError("");}else setError("Could not reset the draft safely.");}}>Clear draft</button></div>}
    </section>
    <div className={styles.bottomLinks}><Link href="/hub?view=notebook">My Notebook <ArrowRight size={15}/></Link><Link href={methodPlanLink}>Planner & Study Inbox <ArrowRight size={15}/></Link><Link href="/hub?view=arcade">Revision Arcade <ArrowRight size={15}/></Link></div>
  </div>;
}
export function StudyMethods(props:Props){
  return props.owner?<MethodsDesk key={props.owner} {...props}/>:<div className={styles.empty}>Your study workspace will appear when your profile is ready.</div>;
}
