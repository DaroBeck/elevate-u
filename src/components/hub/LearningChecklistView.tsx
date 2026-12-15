"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useSyncExternalStore } from "react";
import type { LearningChecklist } from "@/lib/learningChecklist";
import { scopedStudyKey, studyScopeChanged } from "@/lib/accountStudyScope";
import { confidenceOptions, type Confidence, type Ratings } from "@/lib/topicReadiness";
import styles from "./LearningChecklistView.module.css";

const changed = "elevateu:learning-checklist-changed";
const empty = "{}";
function subscribe(callback: () => void) {
  window.addEventListener(changed,callback);
  window.addEventListener(studyScopeChanged,callback);
  window.addEventListener("storage",callback);
  return () => {
    window.removeEventListener(changed,callback);
    window.removeEventListener(studyScopeChanged,callback);
    window.removeEventListener("storage",callback);
  };
}

export function LearningChecklistView({ coursePath, heading, outlines }: {
  coursePath:string; heading:string; outlines:LearningChecklist[];
}) {
  const [variant,setVariant] = useState(outlines[0]?.id ?? "");
  const [query,setQuery] = useState("");
  const [only,setOnly] = useState("all");
  const [error,setError] = useState("");
  const key = () => scopedStudyKey("elevateu:learning-checklist:v1:" + coursePath);
  const snapshot = useSyncExternalStore(subscribe, () => {
    try { return window.localStorage.getItem(key()) ?? empty; } catch { return empty; }
  }, () => empty);
  let ratings:Ratings = {};
  try { const value = JSON.parse(snapshot); if(value && typeof value === "object" && !Array.isArray(value)) ratings=value; } catch { /* Ignore damaged local values. */ }
  const outline=outlines.find(o=>o.id===variant) ?? outlines[0];
  const rows=outline?.groups.flatMap(g=>g.rows) ?? [];
  const confident=rows.filter(row=>ratings[row.key]==="confident").length;
  function rate(row:string,value:string) {
    if(value && !confidenceOptions.some(([id])=>id===value)) return;
    const next = {...ratings};
    if(value) next[row]=value as Confidence;
    else delete next[row];
    try { window.localStorage.setItem(key(),JSON.stringify(next)); setError(""); window.dispatchEvent(new Event(changed)); }
    catch { setError("Could not save your rating in this browser."); }
  }
  return <article className={`${styles.sheet} mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6`}>
    <div className={styles.watermark} aria-hidden="true">
      {Array.from({length: 20}, (_,i) => <div key={i}><Image src="/branding/logo.png" width={90} height={32} alt="" loading="eager" /><span>ElevateU</span></div>)}
    </div>
    <div className={styles.screenOnly}><Link href={coursePath} className="text-sm font-semibold text-accent">Back to subject</Link></div>
    <header className="space-y-2"><p className="font-semibold text-secondary">{heading}</p>
      <h1 className="text-3xl font-bold">Personal Learning Checklist</h1>
      {outline && <p>{outline.label}{outline.code ? ` · ${outline.code}` : ""} · {confident} of {rows.length} confident</p>}
      <p className="text-sm text-secondary">Based on this course’s available topic and specification detail. Depth varies by course; check the official specification before exams. Ratings are saved in this browser.</p>
      {outline?.source && <a href={outline.source} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-accent underline">See the source for this outline</a>}
    </header>
    {!rows.length ? <p role="status">There isn’t a verified topic outline to show for this course yet.</p> : <>
      <div className={`${styles.screenOnly} flex flex-wrap items-end gap-3`}>
        {outlines.length>1 && <label className="grid gap-1 text-sm">Specification / option<select className="min-h-11 rounded-lg border px-2" value={outline?.id} onChange={e=>setVariant(e.target.value)}>{outlines.map(o=><option key={o.id} value={o.id}>{o.label}{o.code ? ` · ${o.code}` : ""}</option>)}</select></label>}
        <label className="grid gap-1 text-sm">Find a topic<input type="search" className="min-h-11 rounded-lg border px-2" value={query} onChange={e=>setQuery(e.target.value)} /></label>
        <label className="grid gap-1 text-sm">Show ratings<select className="min-h-11 rounded-lg border px-2" value={only} onChange={e=>setOnly(e.target.value)}><option value="all">All ratings</option><option value="">Not rated</option>{confidenceOptions.map(([id,text])=><option key={id} value={id}>{text}</option>)}</select></label>
        <button className="hub-primary" onClick={()=>window.print()}>Print / save PDF</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {outline?.groups.map(group=><section key={group.id} className="space-y-2">
        <h2 className="text-xl font-semibold">{group.title}</h2>
        <ul className="grid gap-1">{group.rows.map(row=>{
          const visible=(!query.trim() || `${group.title} ${row.number ?? ""} ${row.title}`.toLowerCase().includes(query.trim().toLowerCase())) && (only==="all" || only===(ratings[row.key]??""));
          return <li key={row.key} className={`${styles.row} ${visible?"":styles.filtered} grid gap-1 rounded-lg border border-[var(--surface-border)] p-2 text-sm sm:grid-cols-[1fr_10rem] sm:items-center`} style={{marginInlineStart:Math.min(3,row.depth)*.65+"rem"}}>
            <span className="break-words">{row.number && <span className="mr-2 text-secondary">{row.number}</span>}{row.title}</span>
            <select className={`${styles.screenOnly} min-h-11 rounded-md border px-2 text-base sm:text-sm`} aria-label={row.title+" confidence"} value={ratings[row.key]??""} onChange={e=>rate(row.key,e.target.value)}><option value="">Not rated</option>{confidenceOptions.map(([id,text])=><option key={id} value={id}>{text}</option>)}</select>
            <span className={styles.printRating}>{confidenceOptions.find(([id])=>id===ratings[row.key])?.[1] ?? "Not rated"}</span>
          </li>;
        })}</ul>
      </section>)}
    </>}
  </article>;
}
