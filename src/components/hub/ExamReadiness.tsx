"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { useQuestionScores } from "@/components/topical/questionScores";
import { scopedStudyKey,studyScopeChanged,getStudyAccountScope } from "@/lib/accountStudyScope";
import { checklistKey,checklistChange,paperAttemptKey } from "@/lib/paperChecklist";
import { hasReadinessTimedCompletion,readinessComponents,readinessConfidence,readinessRecentQuestions,readinessTimedPapers,selectReadinessOutline,type ReadinessMetadata } from "@/lib/examReadiness";
import type { StudySubject } from "@/lib/studyWorkspace";

function read(key:string):unknown {try{return JSON.parse(localStorage.getItem(key)??"null");}catch{return null;}}
function CourseReadiness({subject,now}:{subject:StudySubject;now:number}){
  const owner=useAccountOwner();
  const scores=useQuestionScores();
  const [metadata,setMetadata]=useState<ReadinessMetadata|null>();
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/hub/exam-readiness?"+new URLSearchParams({course:subject.path}),{signal:controller.signal})
      .then(r=>r.ok?r.json():null).then(data=>{if(!controller.signal.aborted)setMetadata(data);})
      .catch(()=>{if(!controller.signal.aborted)setMetadata(null);});
    return ()=>controller.abort();
  },[subject.path]);
  useEffect(()=>{
    const refresh=()=>setRevision(n=>n+1);
    refresh();
    for(const event of ["storage","focus","elevateu:subject-checklist",checklistChange,studyScopeChanged])window.addEventListener(event,refresh);
    return ()=>{for(const event of ["storage","focus","elevateu:subject-checklist",checklistChange,studyScopeChanged])window.removeEventListener(event,refresh);};
  },[]);
  const course=subject.path,archive=course.slice(1),defaults=subject.defaults;
  const scopeMatches=owner==="visitor"?!getStudyAccountScope():!!owner&&owner===getStudyAccountScope();
  const outline=metadata&&selectReadinessOutline(metadata.outlines,defaults);
  const ready=revision>0&&scopeMatches;
  const confidence=ready&&outline?readinessConfidence(outline,read(scopedStudyKey("elevateu:subject-checklist:v1:"+course))):undefined;
  const recent=metadata&&readinessRecentQuestions(metadata.questions,scores,now,defaults);
  const timed=ready&&owner&&metadata?readinessTimedPapers(metadata.papers,key=>read(paperAttemptKey(archive,key)),read(scopedStudyKey(checklistKey(archive))),now,defaults,owner!=="visitor",key=>hasReadinessTimedCompletion(localStorage,owner,archive,key,now)):undefined;
  const components=metadata&&ready&&owner?readinessComponents(metadata,scores,p=>readinessTimedPapers([p],key=>read(paperAttemptKey(archive,key)),read(scopedStudyKey(checklistKey(archive))),now,defaults,owner!=="visitor",key=>hasReadinessTimedCompletion(localStorage,owner,archive,key,now)).completed>0,now,defaults):[];
  return <article className="rounded-xl border border-[var(--surface-border)] p-3">
    <h3 className="font-semibold"><Link href={course} className="hover:underline">{subject.name}</Link></h3>
    <p className="text-xs text-secondary">{[subject.level,subject.board,defaults?.tier,defaults?.format,defaults?.specCode].filter(Boolean).join(" · ")}</p>
    {metadata===undefined?<p className="mt-2 text-sm text-secondary">Loading course evidence…</p>:metadata===null?<p className="mt-2 text-sm text-secondary">Course evidence unavailable. Try again later.</p>:<dl className="mt-3 grid gap-3 sm:grid-cols-3">
      <div><dt className="text-sm font-semibold">Syllabus confidence</dt><dd className="mt-1">{confidence?<>{confidence.confident} of {confidence.total} confident <span className="block text-xs text-secondary">{confidence.learning} learning · {confidence.practice} needs work · {confidence.unrated} unrated</span></>:<span className="text-xs text-secondary">{!ready?revision>0?"Account-linked checklist ratings unavailable on this device.":"Personal ratings loading…":metadata.outlines.length?"Select an exact course option in My Subjects.":"Checklist outline unavailable."}</span>}</dd><Link href={course+"/learning-checklist"} className="hub-link min-h-10">Open checklist</Link></div>
      <div><dt className="text-sm font-semibold">Recent questions</dt><dd className="mt-1">{recent?.marked?<>{recent.awarded}/{recent.max} marks <span className="block text-xs text-secondary">{recent.marked} distinct questions · last 30 days</span></>:<span className="text-xs text-secondary">{recent?.available?"No matching marks in the last 30 days.":"No matching indexed questions available."}</span>}</dd><Link href={course+"/question-bank"} className="hub-link min-h-10">Question bank</Link></div>
      <div><dt className="text-sm font-semibold">Timed papers</dt><dd className="mt-1">{timed?.available?<>{timed.completed} completed <span className="block text-xs text-secondary">Distinct current papers with matching timed-session evidence on this device.</span></>:<span className="text-xs text-secondary">{!ready?"Account-linked timed evidence unavailable on this device.":"No matching current papers available."}</span>}</dd><Link href={course+"/past-papers"} className="hub-link min-h-10">Past papers</Link></div>
    </dl>}
    {components&&components.length>0&&<details className="mt-4 rounded-lg border border-[var(--surface-border)] p-3" open>
      <summary className="cursor-pointer font-semibold">By paper or module ({components.length})</summary>
      <p className="my-2 text-xs text-secondary">Separate exact component codes and tiers; only recorded evidence is counted. No grade or topic confidence is inferred for an individual paper.</p>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{components.map(c=><article key={c.key} className="rounded-lg border border-[var(--surface-border)] p-3 text-sm">
        <h4 className="font-semibold">{c.label}</h4><p className="text-xs text-secondary">{[c.code,c.tier,c.format,c.qualification==="as-level"?"AS Level":c.qualification==="a-level"?"A Level":undefined].filter(Boolean).join(" · ")}</p>
        <dl className="mt-2 space-y-1">
          <div><dt className="text-xs text-secondary">Questions · last 30 days</dt><dd>{c.recent.marked? <>{c.recent.awarded}/{c.recent.max} marks · {c.recent.marked} distinct parts</>:c.recent.available?"No marks recorded":"No indexed questions"}</dd></div>
          <div><dt className="text-xs text-secondary">Timed past papers</dt><dd>{c.timed.available?`${c.timed.completed}/${c.timed.available} completed`:"No matching paper records"}</dd></div>
        </dl></article>)}</div>
    </details>}
  </article>;
}
export function ExamReadiness({subjects,now}:{subjects:readonly StudySubject[];now:number}){
  const [selected,setSelected]=useState("");
  const subject=subjects.find(s=>s.path===selected)??subjects[0];
  if(!subject)return null;
  return <section id="progress-readiness" className="hub-card mb-4 p-4 sm:p-5" aria-labelledby="readiness-heading">
    <h2 id="readiness-heading" className="font-bold">Exam readiness</h2>
    <p className="mt-1 text-sm text-secondary">Three separate measures to guide revision, not an overall readiness percentage or a predicted grade.</p>
    <label className="my-3 block text-sm font-semibold">Subject<select value={subject.path} onChange={e=>setSelected(e.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-[var(--surface-border)] bg-primary px-3">{subjects.map(s=><option key={s.path} value={s.path}>{s.name} · {s.level} · {s.board}</option>)}</select></label>
    <CourseReadiness key={subject.path} subject={subject} now={now}/>
  </section>;
}
