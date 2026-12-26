"use client";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { bankStorageKey } from "@/lib/questionBankStorage";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { scopedStudyKey, studyScopeChanged } from "@/lib/accountStudyScope";
import { livePaperResume, parseExactResume, type ExactResume } from "@/lib/exactStudyResume";
import { practiceCourseLabel, practiceResumeChanged, readPracticeResumes, type PracticeResume } from "@/lib/questionPracticeResume";
import { paperAttemptKey } from "@/lib/paperChecklist";

const changed="elevateu:exact-resume";
const key=()=>scopedStudyKey("eu-exact-resume:v1"); // Outside the account sync namespace, including for guests.
function read(): string | null {try{return localStorage.getItem(key());}catch{return null;}}
function questionResume(owner: string | null) { try { return owner ? localStorage.getItem(bankStorageKey(owner, "exact-resume")) : null; } catch { return null; } }
function readForProfile(owner: string | null) {
  const raw = read();
  const general = parseExactResume(raw)?.kind === "question" ? null : raw;
  const question = questionResume(owner);
  const at = (value: string | null) => { try { return Number(JSON.parse(value ?? "{}").at) || 0; } catch { return 0; } };
  return question && (!general || at(question) >= at(general)) ? question : general;
}
function subscribe(cb:()=>void){
  const events=[changed,practiceResumeChanged,studyScopeChanged,"storage"];
  events.forEach(x=>window.addEventListener(x,cb));
  return ()=>events.forEach(x=>window.removeEventListener(x,cb));
}
export function rememberExactStudy(kind:ExactResume["kind"],path:string,id:string,label:string,owner: string | null = null) {
  if(kind==="practice")return; // Sessions are discovered from their durable owner-scoped records.
  const param=kind==="paper"?"attempt":kind==="checklist"?"topic":"item";
  const raw=JSON.stringify({kind,href:path+"?"+new URLSearchParams({[param]:id}),label:label.slice(0,160),at:Date.now()});
  if(!parseExactResume(raw) || kind === "question" && !owner)return;
  try{localStorage.setItem(kind === "question" && owner ? bankStorageKey(owner, "exact-resume") : key(),raw);window.dispatchEvent(new Event(changed));}catch{/* Browser storage may be unavailable. */}
}
export function forgetExactPaper(path:string,id:string){
  const item=parseExactResume(read());
  if(item?.kind!=="paper" || item.href!==path+"?"+new URLSearchParams({attempt:id}))return;
  try{localStorage.removeItem(key());window.dispatchEvent(new Event(changed));}catch{/* Browser storage may be unavailable. */}
}
const emptyResumes = "[]";
const emptyResumeSnapshot = () => emptyResumes;
function readSessionSnapshot(owner: string | null) {
  try { return owner ? JSON.stringify(readPracticeResumes(localStorage,owner)) : emptyResumes; } catch { return emptyResumes; }
}
export function usePracticeResumes(): PracticeResume[] {
  const owner = useAccountOwner();
  const raw = useSyncExternalStore(subscribe,()=>readSessionSnapshot(owner),emptyResumeSnapshot);
  return JSON.parse(raw) as PracticeResume[];
}
export function useExactStudyResume(now: number) {
  const owner = useAccountOwner();
  const raw = useSyncExternalStore(subscribe,()=>readForProfile(owner),()=>null);
  const sessions = usePracticeResumes();
  const item=parseExactResume(raw);
  // A real saved session takes priority over a loose link to a single question.
  if(sessions.length && (!item || item.kind==="question" || item.kind==="practice")) return sessions[0];
  if(!item)return;
  if(item.kind==="paper"){
    const [path,query]=item.href.split("?");
    try{
      if(!livePaperResume(localStorage.getItem(paperAttemptKey(path.slice(1).replace(/\/past-papers$/,""),new URLSearchParams(query).get("attempt")??"")),now))return sessions[0];
    }catch{return;}
  }
  return item;
}
export function ExactResumeLink({now}: {now:number}){
  const item=useExactStudyResume(now);
  const sessions=usePracticeResumes();
  if(!item && !sessions.length)return null;
  return <div className="mt-3 space-y-2 text-sm">
    {item && item.kind!=="practice" && <p><Link className="hub-link min-h-11" href={item.href}>Resume {item.label}</Link> <span className="text-xs text-secondary">· On this browser</span></p>}
    {sessions.length>0 && <section aria-label="Unfinished Question Bank sessions" className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3">
      <h2 className="text-sm font-semibold">Unfinished Question Bank sessions <span className="text-secondary">({sessions.length})</span></h2>
      <p className="mt-1 text-xs text-secondary">Saved on this browser. Timed exams keep running while you’re away.</p>
      <ul className="mt-2 divide-y divide-[var(--surface-border)]">
        {sessions.map(session=><li key={session.href} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <div className="min-w-0"><p className="text-xs font-semibold break-words">{practiceCourseLabel(session.path)}</p>
            <p className="text-xs text-secondary">{session.label} · {new Date(session.startedAt).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"})}{session.flags>0&&` · ${session.flags} flagged`}{session.deadline!==undefined&&(session.deadline<=now?" · Time expired":" · Timer running")}</p></div>
          <Link href={session.href} className="hub-link min-h-11" aria-label={`Resume ${practiceCourseLabel(session.path)}, ${session.label}`}>{session.deadline!==undefined&&session.deadline<=now?"Review expired exam":"Resume session"}</Link>
        </li>)}
      </ul>
    </section>}
  </div>;
}
