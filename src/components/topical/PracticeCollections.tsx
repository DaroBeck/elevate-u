"use client";

import { useEffect, useRef, useState } from "react";
import { addStudyInboxTask } from "@/lib/studyInboxStorage";
import { minutesForMarks } from "@/lib/questionBankPaper";
import type { BankQuestionRef } from "@/lib/questionBankIndex";
import { collectionStudyMode, deletePracticeCollection, privateCollectionHref, readPracticeCollections, resolveCollectionIds, sharedCollectionHref, validCollectionName, writePracticeCollection, type CollectionStudyMode, type PracticeCollection } from "@/lib/practiceCollections";
import Link from "next/link";
import {DirectPlanDialog} from "@/components/hub/DirectPlanDialog";
const button = "inline-flex min-h-11 items-center justify-center rounded-lg border border-[var(--surface-border)] px-3 text-sm font-medium hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50";

export function PracticeCollections({owner,course,eligible,selected,suggested,onStart,onLoad}:{
  owner:string; course:string; eligible:BankQuestionRef[]; selected:BankQuestionRef[]; suggested:BankQuestionRef[];
  onStart:(rows:BankQuestionRef[],timed:boolean,extra?:number)=>void; onLoad:(ids:string[])=>void;
}){
  const [items,setItems]=useState<PracticeCollection[]>([]);
  const [name,setName]=useState("");
  const [editing,setEditing]=useState<string>();
  const [notice,setNotice]=useState("");
  const [shared,setShared]=useState<string[]>();
  const [wanted,setWanted]=useState<string>();
  const [wantedMode,setWantedMode]=useState<CollectionStudyMode>();
  const [extra,setExtra]=useState("0");
  const plannedCard=useRef<HTMLElement>(null);
  useEffect(()=>{
    if(wanted&&wantedMode) plannedCard.current?.scrollIntoView({block:"start"});
  },[wanted,wantedMode,items]);
  const [scheduled,setScheduled]=useState<{item:PracticeCollection;duration:number}>();
  const [confirmDelete,setConfirmDelete]=useState<string>();
  const allowed=new Set(eligible.map(q=>q.id));
  const rowMap=new Map(eligible.map(q=>[q.id,q]));
  function reload(){try{setItems(readPracticeCollections(localStorage,owner,course));}catch{setNotice("Your collections couldn’t be loaded.");}}
  useEffect(()=>{
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-local account store and URL are read after hydration
    reload();
    const query=new URLSearchParams(window.location.search);
    const request=query.getAll("collectionQuestion");
    if(request.length)setShared(request);
    setWanted(query.getAll("collection").length===1?query.get("collection")??undefined:undefined);
    setWantedMode(collectionStudyMode(query));
    const changed=(e:StorageEvent)=>{if(!e.key||e.key.includes(":practice-collection:"))reload();};
    window.addEventListener("storage",changed);
    return ()=>window.removeEventListener("storage",changed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[owner,course]);
  function save(rows:BankQuestionRef[],schedule=false){
    if(!validCollectionName(name)||!rows.length)return;
    const ids=rows.map(q=>q.id);
    if(ids.some(id=>!allowed.has(id))){setNotice("Some questions are not currently eligible. Remove them before saving.");return;}
    const item={id:crypto.randomUUID(),course,name:name.trim(),ids,createdAt:Date.now()};
    if(writePracticeCollection(localStorage,owner,item)){reload();setName("");setNotice("Collection saved on this device.");if(schedule)setScheduled({item,duration:minutesForMarks(rows.reduce((sum,q)=>sum+q.marks,0),1.35)});}
    else setNotice("Couldn’t save your collection. Existing collections are unchanged.");
  }
  function rename(item:PracticeCollection){
    if(!validCollectionName(name))return;
    if(writePracticeCollection(localStorage,owner,{...item,name:name.trim()})){reload();setName("");setEditing(undefined);setNotice("Collection renamed.");}
    else setNotice("Couldn’t rename this collection.");
  }
  function share(ids:string[]){
    const path=sharedCollectionHref(course,ids);
    if(!path){setNotice("This set is too long for a share link. Use a smaller practice set.");return;}
    navigator.clipboard.writeText(window.location.origin+path).then(()=>setNotice("Link copied. It contains question references only, not your name, scores or answers."),()=>setNotice("Couldn’t copy the link. Try again in a secure browser."));
  }
  function plan(item:PracticeCollection,rows:BankQuestionRef[],mode:CollectionStudyMode){
    const href=privateCollectionHref(course,item.id,mode);
    if(!href||rows.length!==item.ids.length)return;
    const duration=Math.min(480,Math.max(5,minutesForMarks(rows.reduce((total,q)=>total+q.marks,0),1.35)));
    const result=addStudyInboxTask(owner,{title:item.name,subjectKey:course,duration,sourceHref:href,resourceKind:"collection"});
    setNotice(result.ok?"Added to Study Inbox. Schedule it from Plan.":result.message);
  }
  function actions(ids:string[],item?:PracticeCollection){
    const resolved=resolveCollectionIds(ids,allowed);
    const rows=resolved.ids.flatMap(id=>rowMap.get(id)??[]);
    const blocked=resolved.unavailable>0;
    return <div className="space-y-2">
      {blocked&&<p className="text-xs text-secondary">{resolved.unavailable} questions unavailable or protected. No substitutions are made. Change access or mock protection to practise the complete set.</p>}
      <div className="flex flex-wrap gap-2">
        <button className={button} type="button" disabled={blocked||!rows.length} onClick={()=>onStart(rows,false)}>Practise</button>
        <button className={button} type="button" disabled={blocked||!rows.length} onClick={()=>onStart(rows,true)}>Timed exam</button>
        <button className={button} type="button" disabled={blocked||!rows.length} onClick={()=>onLoad(resolved.ids)}>Load into practice set</button>
        <button className={button} type="button" disabled={blocked||!rows.length} onClick={()=>share(resolved.ids)}>Copy share link</button>
        {item&&<><button className={button} type="button" disabled={blocked||!rows.length} onClick={()=>plan(item,rows,"practice")}>Add untimed to Study Inbox</button><button className={button} type="button" disabled={blocked||!rows.length} onClick={()=>plan(item,rows,"exam")}>Add timed to Study Inbox</button>
        <button className={button} type="button" disabled={blocked||!rows.length} onClick={()=>setScheduled({item,duration:minutesForMarks(rows.reduce((sum,q)=>sum+q.marks,0),1.35)})}>Schedule in calendar</button></>}
      </div>
    </div>;
  }
  const plannedItem=items.find(item=>item.id===wanted);
  const planned=plannedItem&&wantedMode?resolveCollectionIds(plannedItem.ids,allowed):undefined;
  const plannedRows=planned?.ids.flatMap(id=>rowMap.get(id)??[])??[];
  const plannedMinutes=Math.ceil(minutesForMarks(plannedRows.reduce((sum,q)=>sum+q.marks,0),1.35)*(1+Math.max(0,Math.min(100,Number(extra)||0))/100));
  const ordered=wanted?[...items].sort((a,b)=>Number(b.id===wanted)-Number(a.id===wanted)):items;
  return <details open={wanted||shared?true:undefined} className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3" >
    <summary className="min-h-10 cursor-pointer font-semibold">Practice collections ({items.length})</summary>
    <p className="text-xs text-secondary">Named sets keep the exact questions, not your scores or working. Saved on this browser.</p>
    {plannedItem&&wantedMode&&planned&&<section ref={plannedCard} aria-label="Scheduled practice" className="scroll-mt-32 my-3 space-y-2 rounded-xl border border-accent/40 bg-accent/5 p-3">
      <h3 className="font-semibold">{plannedItem.name} · {wantedMode==="exam"?"Timed exam":"Untimed practice"}</h3>
      <p className="text-sm text-secondary">{plannedItem.ids.length} exact questions from your plan. {wantedMode==="exam"?"Answers and reports stay hidden until submission. The timer starts only when you press Start and is based on the marks in this set, not the calendar block.":"Work at your own pace and mark as you go."}</p>
      {planned.unavailable>0?<p role="status" className="text-sm text-secondary">{planned.unavailable} questions unavailable or protected. The planned set has not been changed.</p>:<>
        {wantedMode==="exam"&&<label className="flex flex-wrap items-center gap-2 text-sm">Extra time <input type="number" min={0} max={100} step={5} value={extra} onChange={e=>setExtra(e.target.value)} className="w-20 rounded-md border border-[var(--surface-border)] bg-primary px-2 py-1"/> % · {plannedMinutes} min</label>}
        <button type="button" className={button+" bg-accent/15 text-accent"} disabled={!plannedRows.length} onClick={()=>onStart(plannedRows,wantedMode==="exam",Number(extra)||0)}>Start {wantedMode==="exam"?"timed exam":"untimed practice"}</button>
      </>}
    </section>}
    {shared&&<div className="my-3 rounded-lg border border-accent/40 p-3"><h3 className="font-semibold">Shared practice collection · {new Set(shared).size} questions</h3>{actions(shared)}</div>}
    {wanted&&!items.some(item=>item.id===wanted)&&<section ref={plannedCard} className="scroll-mt-32 mt-2 text-sm text-secondary"><p>This collection isn’t available on this device or account. No alternative questions were selected.</p><Link href="/hub?view=plan" className="text-accent underline">Back to Study Plan</Link></section>}
    <div className="my-3 flex flex-wrap items-end gap-2">
      <label className="min-w-40 flex-1 text-sm font-medium">{editing?"Rename collection":"New collection name"}
        <input className="mt-1 block min-h-11 w-full rounded-lg border border-[var(--surface-border)] bg-primary px-3" maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Difficult integration" /></label>
      {editing?<><button type="button" className={button} disabled={!validCollectionName(name)} onClick={()=>{const item=items.find(i=>i.id===editing);if(item)rename(item);}}>Save name</button><button type="button" className={button} onClick={()=>{setEditing(undefined);setName("");}}>Cancel</button></>:<>
        <button type="button" className={button} disabled={!validCollectionName(name)||!selected.length} onClick={()=>save(selected)}>Save practice set ({selected.length})</button>
        <button type="button" className={button} disabled={!validCollectionName(name)||!selected.length} onClick={()=>save(selected,true)}>Save set and schedule</button>
        <button type="button" className={button} disabled={!validCollectionName(name)||!suggested.length} onClick={()=>save(suggested)}>Save current selection ({suggested.length})</button>
      </>}
    </div>
    {notice&&<p role="status" className="text-sm text-accent">{notice} {notice.startsWith("Added to Study Inbox")&&<Link className="underline" href="/hub?view=plan">Go to Plan</Link>}</p>}
    <ul className="grid gap-2">{ordered.map(item=><li key={item.id} className="rounded-lg border border-[var(--surface-border)] p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2"><h3 className="mr-auto font-semibold break-words">{item.name} <span className="text-xs text-secondary">· {item.ids.length} questions</span></h3>
      <button type="button" className={button} onClick={()=>{setEditing(item.id);setName(item.name);}}>Rename</button>
      {confirmDelete===item.id?<><button type="button" className={button} onClick={()=>{if(deletePracticeCollection(localStorage,owner,item.id)){reload();setNotice("Collection deleted. Your attempts are unchanged.");}else setNotice("Couldn’t delete collection.");setConfirmDelete(undefined);}}>Confirm delete</button><button type="button" className={button} onClick={()=>setConfirmDelete(undefined)}>Cancel</button></>:<button type="button" className={button} onClick={()=>setConfirmDelete(item.id)}>Delete</button>}</div>
      {actions(item.ids,item)}
    </li>)}</ul>
    {scheduled&&<DirectPlanDialog owner={owner} course={course} resource={{kind:"collection",label:scheduled.item.name,href:privateCollectionHref(course,scheduled.item.id)!}} duration={scheduled.duration} onClose={()=>setScheduled(undefined)} stillAvailable={()=>{try{return readPracticeCollections(localStorage,owner,course).some(item=>item.id===scheduled.item.id&&item.ids.every(id=>allowed.has(id)));}catch{return false;}}}/>}
  </details>;
}
