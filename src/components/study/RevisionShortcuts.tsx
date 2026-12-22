"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useState, useSyncExternalStore } from "react";
import { useStudy } from "@/components/study/studyStorage";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { parseShortcutHref, readShortcuts, toggleShortcut, type Shortcut } from "@/lib/revisionShortcuts";
const event="elevateu:revision-shortcuts";
function subscribe(update:()=>void){window.addEventListener(event,update);window.addEventListener("storage",update);return()=>{window.removeEventListener(event,update);window.removeEventListener("storage",update);};}
function useShortcuts(){
  const owner=useAccountOwner();
  const read=useCallback(()=>JSON.stringify(owner?readShortcuts(localStorage,owner):[]),[owner]);
  const raw=useSyncExternalStore(subscribe,read,()=> "[]");
  return {owner,items:JSON.parse(raw) as Shortcut[]};
}
export function RevisionShortcutButton({href,label}:{href:string;label:string}){
  const {owner,items}=useShortcuts();
  const [notice,setNotice]=useState("");
  const verified=parseShortcutHref(href);
  if(!owner||!verified)return null;
  const pinned=items.some(x=>x.href===verified);
  return <span className="inline-flex flex-wrap items-center gap-1"><button type="button" aria-pressed={pinned} className="inline-flex min-h-11 items-center rounded-lg border border-[var(--surface-border)] px-3 text-xs font-semibold hover:border-accent" onClick={()=>{const ok=toggleShortcut(localStorage,owner,{href:verified,label:label.slice(0,230)});if(ok){window.dispatchEvent(new Event(event));setNotice(pinned?"Removed":"Pinned to My Desk");}else setNotice("Could not save this shortcut");}}>{pinned?"★ Pinned shortcut":"☆ Pin to My Desk"}</button><span role="status" className="text-xs text-secondary">{notice}</span></span>;
}
export function CourseShortcutButton({courseName,title}:{courseName:string;title:string}){
  const path=usePathname(),params=useSearchParams();
  const defaults=useStudy().subjects.find(subject=>subject.path===path?.split("/").slice(0,4).join("/"))?.defaults;
  if(!path||path.endsWith("/question-bank"))return null;
  const query=new URLSearchParams();
  for(const key of ["tier","format","specCode","topic","item","focusPaper","paper","session"]){const value=params.get(key);if(value)query.set(key,value);}
  for (const key of ["tier","format","specCode"] as const) {const value=defaults?.[key];if(value&&!query.has(key))query.set(key,value);}
  return <RevisionShortcutButton href={path+(query.size?"?"+query:"")} label={[courseName,title===courseName?"":title,query.get("tier"),query.get("format")].filter(Boolean).join(" · ")}/>;
}
export function RevisionShortcuts(){
  const {owner,items}=useShortcuts();
  if(!owner)return null;
  return <section className="hub-card p-4"><h2 className="font-bold">Revision shortcuts</h2>
    {!items.length?<p className="mt-2 text-sm text-secondary">Pin a course resource or a filtered Question Bank view to keep it here.</p>:<ul className="mt-2 divide-y divide-[var(--surface-border)]">{items.map(item=><li key={item.href} className="flex items-center gap-2"><Link className="min-h-11 flex-1 py-2 text-sm font-medium hover:text-accent break-words" href={item.href}>{item.label}</Link><button type="button" className="min-h-11 rounded px-2 text-xs text-secondary hover:text-foreground" aria-label={"Remove shortcut "+item.label} onClick={()=>{if(toggleShortcut(localStorage,owner,item))window.dispatchEvent(new Event(event));}}>Remove</button></li>)}</ul>}
    <p className="mt-1 text-xs text-secondary">Saved on this browser for your current account.</p></section>;
}
