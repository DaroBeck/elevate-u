"use client";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { bankStorageKey } from "@/lib/questionBankStorage";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { scopedStudyKey, studyScopeChanged } from "@/lib/accountStudyScope";
import { livePaperResume, parseExactResume, type ExactResume } from "@/lib/exactStudyResume";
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
  const events=[changed,studyScopeChanged,"storage"];
  events.forEach(x=>window.addEventListener(x,cb));
  return ()=>events.forEach(x=>window.removeEventListener(x,cb));
}
export function rememberExactStudy(kind:ExactResume["kind"],path:string,id:string,label:string,owner: string | null = null) {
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
export function useExactStudyResume(now: number) {
  const owner = useAccountOwner();
  const item=parseExactResume(useSyncExternalStore(subscribe,()=>readForProfile(owner),()=>null));
  if(!item)return;
  if(item.kind==="paper"){
    const [path,query]=item.href.split("?");
    try{
      if(!livePaperResume(localStorage.getItem(paperAttemptKey(path.slice(1).replace(/\/past-papers$/,""),new URLSearchParams(query).get("attempt")??"")),now))return;
    }catch{return;}
  }
  return item;
}
export function ExactResumeLink({now}: {now:number}){
  const item=useExactStudyResume(now);
  if(!item)return null;
  return <p className="mt-3 text-sm"><Link className="hub-link min-h-11" href={item.href}>Resume {item.label}</Link> <span className="text-xs text-secondary">· On this browser</span></p>;
}
