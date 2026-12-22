"use client";

import { OpenTimerButton } from "@/components/studyTimer/OpenTimerButton";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { useProtectedPapers } from "@/components/study/useProtectedPapers";
import { isProtectedMistake, reservation, paperIsReserved } from "@/lib/protectedPapers";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Play, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { checklistSnapshot, paperAttemptKey, paperScoresKey, notifyChecklistChanged } from "@/lib/paperChecklist";
import { pastPaperKey } from "@/lib/pastPapers";
import { eligibleQuickPaper, leastRecent, quickMinutes, quickPick, quickPaperTier, type QuickMinutes, type QuickPaper } from "@/lib/quickRevision";
import { studyLink, type Mistake, type StudySubject, type StudyVisit } from "@/lib/studyWorkspace";
import { useQuickRunway } from "./ExamRunway";
import { quickFocus } from "./FocusTimer";

function freshPaper(p:{path:string;paper:QuickPaper["paper"]}, now:number){
  const archive=p.path.slice(1), key=pastPaperKey(p.paper);
  try {
    if (localStorage.getItem(paperAttemptKey(archive,key))!==null) return false;
    const scores=JSON.parse(localStorage.getItem(paperScoresKey(archive))??"{}")??{};
    return !checklistSnapshot(localStorage,archive,[p.paper],scores,now).done.has(key);
  }catch{return false;}
}

export function QuickRevision({userId,subjects,visits,mistakes,now,today}:{
  userId:string;subjects:readonly StudySubject[];visits:readonly StudyVisit[];mistakes:readonly Mistake[];now:number;today:string;
}){
  const router=useRouter();
  const [minutes,setMinutes]=useState<QuickMinutes>(25);
  const [notice,setNotice]=useState("");
  const [tier,setTier]=useState("");
  const [results,setResults]=useState<{key:string;papers:QuickPaper[]}>();
  const protectedPapers=useProtectedPapers(userId);
  const eligibleMistakes=mistakes.filter(m=>!isProtectedMistake(protectedPapers,m));
  const guide=useQuickRunway(userId,subjects);
  const pick=quickPick({subjects,visits,mistakes:eligibleMistakes,now,today,minutes,...guide});
  const lookup=minutes===45&&pick?.kind==="questions" ? new URLSearchParams(leastRecent(subjects,visits).slice(0,6).map(s=>["course",s.path])).toString():"";
  useEffect(()=>{
    if(!lookup)return;
    const controller=new AbortController();
    fetch("/api/hub/quick-papers?"+lookup,{signal:controller.signal}).then(r=>r.ok?r.json():[])
      .then((data:unknown)=>{if(!controller.signal.aborted)setResults({key:lookup,papers:Array.isArray(data)?data:[]});})
      .catch(()=>{if(!controller.signal.aborted)setResults({key:lookup,papers:[]});});
    return ()=>controller.abort();
  },[lookup]);
  const isReserved=(p:QuickPaper)=>{const r=reservation(p.path,p.paper);return !!r&&paperIsReserved(protectedPapers,r);};
  const available=lookup&&results?.key===lookup?results.papers.filter(p=>subjects.some(s=>s.path===p.path)&&eligibleQuickPaper(p.paper,minutes)&&!isReserved(p)&&freshPaper(p,now)):[];
  const tiers=[...new Set(available.map(p=>quickPaperTier(p.paper)).filter(Boolean))];
  const fitting=available.find(p=>eligibleQuickPaper(p.paper,minutes,tier));
  const searching=Boolean(lookup&&results?.key!==lookup);
  function startPaper(at:number) {
    if(!fitting)return;
    if(quickFocus(userId,minutes)==="busy"){setNotice("Finish or stop the current focus timer first.");return;}
    const key=pastPaperKey(fitting.paper), archive=fitting.path.slice(1), seconds=fitting.paper.durationMinutes!*60;
    const href=studyLink(fitting.path+"/past-papers?"+new URLSearchParams({attempt:key}),fitting.path);
    if(!href||isReserved(fitting)||!freshPaper(fitting,at)){setNotice("This paper already has an attempt or saved score. Open the archive to choose another.");return;}
    try {
      localStorage.setItem(paperAttemptKey(archive,key),JSON.stringify({endsAt:at+seconds*1000,finishedAt:null,answers:"",totalSeconds:seconds,extraPercent:0}));
      notifyChecklistChanged();
      router.push(href);
    } catch { setNotice("This browser couldn’t save an attempt. Open the archive to start it there."); }
  }
  function startSprint(e:React.MouseEvent<HTMLAnchorElement>){
    if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
    const result=quickFocus(userId,minutes,true);
    if(result==="busy"){e.preventDefault();setNotice("Finish or stop the current focus timer first.");}
    else if(result==="unavailable"){e.preventDefault();setNotice("This browser couldn’t save the timer. You can still open the resource on its own.");}
    else setNotice("Focus timer started. Return to the Student Hub to see it.");
  }
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="quick-revision-title">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="quick-revision-title" className="flex items-center gap-2 font-bold"><Sparkles className="size-4 text-accent" aria-hidden="true"/> Quick session</h2>
      <Link href="/hub?view=plan" className="hub-link">See Study Plan</Link>
    </div>
    <p className="mt-1 text-sm text-secondary">Pick how much time you’ve got.</p>
    <div role="group" aria-label="Time available" className="my-3 flex flex-wrap gap-2">
      {quickMinutes.map(m=><button type="button" key={m} aria-pressed={minutes===m} className={"hub-soft"+(minutes===m?" !border-accent text-accent":"")} onClick={()=>{setMinutes(m);setNotice("");}}>{m} min</button>)}
    </div>
    {tiers.length>0&&<label className="mb-3 inline-flex flex-wrap items-center gap-2 text-sm text-secondary">Paper tier
      <select className="min-h-11 rounded-xl border border-[var(--surface-border)] bg-primary px-2 text-base" value={tier} onChange={e=>setTier(e.target.value)}>
        <option value="">Untiered only</option>{tiers.map(t=><option key={t} value={t}>{t[0].toUpperCase()+t.slice(1)}</option>)}
      </select>
    </label>}
    {pick ?
      <div className="min-w-0 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3">
        <p className="break-words text-sm font-bold">{fitting?[fitting.paper.session,fitting.paper.title,fitting.paper.code].filter(Boolean).join(" · "):pick.title}</p>
        <p className="mt-1 break-words text-xs text-secondary">{fitting?`${subjects.find(x=>x.path===fitting.path)?.name??"Saved subject"}${fitting.paper.variant?" · "+fitting.paper.variant:""} · ${fitting.paper.durationMinutes} min at standard time · Full paper`:pick.detail}</p>
        {searching&&<p className="mt-1 text-xs text-secondary" role="status">Checking for a full paper that fits…</p>}
        {lookup&&!searching&&!fitting&&<p className="mt-1 text-xs text-secondary">{tiers.length&&!tier?"Choose your tier to see a matching full paper.":"No available full paper with a verified time fits this session."}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          {fitting?<button type="button" className="hub-primary" onClick={()=>startPaper(Date.now())}><Play className="size-4" aria-hidden="true"/> Start at standard time</button>:
            <a className="hub-primary" href={pick.href} onClick={startSprint}><Play className="size-4" aria-hidden="true"/> Start {minutes}-min session</a>}
          {fitting?<Link className="hub-link" href={fitting.path+"/past-papers"}>Choose paper or extra time</Link>:
            <Link className="hub-link" href={pick.href}>Open without timer</Link>}
          {!fitting&&pick.source&&<DocumentLink className="hub-link" href={pick.source}>Topic outline</DocumentLink>}
        </div>
        {notice&&<p role="status" className="mt-2 text-xs text-secondary">{notice} <OpenTimerButton className="font-semibold underline">Open the timer</OpenTimerButton></p>}
      </div>:
      <p className="text-sm text-secondary"><Link href="/hub?view=subjects" className="font-semibold text-accent underline">Add a subject</Link> to get a timed suggestion, or <OpenTimerButton className="font-semibold text-accent underline">start a focus timer</OpenTimerButton> on your own.</p>}
  </section>;
}
