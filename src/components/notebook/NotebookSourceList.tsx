"use client";

import Link from "next/link";
import { BookOpenText, Link2, X } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { correctionPaperTarget } from "@/lib/notebookPaperCorrections";
import { notebookSourceKindLabels, type NotebookSourceReference } from "@/lib/notebookSources";
import { notebookCourseFromResource } from "@/lib/notebookSubjectShelves";
import { notebookRevisionHref, notebookRevisionItemId, notebookRevisionPage } from "@/lib/notebookRevisionReference";
import { studyFormats, studyTiers } from "@/lib/studySubjectDefaults";
import styles from "./NotebookDeskShelf.module.css";

export function notebookReadBesideHref(href:string,noteId:string) {
  if(!href.split("?")[0].endsWith("/revision-notes"))return;
  const coursePath=notebookCourseFromResource(href);
  if(!coursePath)return;
  const q=new URL(href,"https://notebook.invalid").searchParams;
  return notebookRevisionHref({coursePath,noteId,variant:{
    tier:studyTiers.find(tier=>tier.toLowerCase()===q.get("tier")?.toLowerCase()),
    format:studyFormats.find(format=>format===q.get("format")),
  },itemId:notebookRevisionItemId(q.get("item")),page:notebookRevisionPage(q.get("notePage"))});
}

export function NotebookSourceList({noteId,sources,onAdd,onRemove,onBrowse,onReadPaper,readOnly}:{
  noteId:string;
  sources:readonly NotebookSourceReference[];
  onAdd:(href:string,title:string)=>boolean;
  onRemove:(href:string)=>void;
  onBrowse:()=>void;
  onReadPaper?:(source:NotebookSourceReference)=>void;
  readOnly?:boolean;
}){
  const [url,setUrl]=useState("");
  const [title,setTitle]=useState("");
  const [showForm,setShowForm]=useState(false);
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(onAdd(url,title)){setUrl("");setTitle("");setShowForm(false);}
  }
  return <details id="notebook-reading-list" className={styles.sources}><summary><Link2 size={16} aria-hidden="true"/><strong>Reading list</strong><span>{sources.length}</span></summary>
    <p>Keep links to the resources you used. The original files aren’t copied into this page.</p>
    {sources.length>0&&<ul>{sources.map(source=>{
      const reader=source.kind==="notes"?notebookReadBesideHref(source.href,noteId):undefined;
      return <li key={source.href}>
        <Link href={source.href} prefetch={false}><strong>{source.title}</strong><small>{notebookSourceKindLabels[source.kind]}</small></Link>
        {source.kind==="paper"&&onReadPaper&&correctionPaperTarget(source.href)&&<button type="button" className={styles.readHere} onClick={()=>onReadPaper(source)}><BookOpenText size={15} aria-hidden="true"/> Read here</button>}
        {reader&&<Link href={reader} prefetch={false} scroll={false} className={styles.readHere}><BookOpenText size={15} aria-hidden="true"/> Read here</Link>}
        {!readOnly&&<button type="button" aria-label={"Remove "+source.title+" from reading list"} title="Remove link" onClick={()=>onRemove(source.href)}><X size={16} aria-hidden="true"/></button>}
      </li>;
    })}</ul>}
    {!readOnly&&<div className={styles.shelfButtons}>
      <button type="button" onClick={onBrowse}>Choose from Library</button>
      <button type="button" aria-expanded={showForm} onClick={()=>setShowForm(!showForm)}>{showForm?"Hide paste link":"Paste an ElevateU link"}</button>
    </div>}
    {!readOnly&&showForm&&<form onSubmit={submit}>
      <label>ElevateU page link<input inputMode="url" required value={url} onChange={e=>setUrl(e.target.value)} placeholder="/gcse/biology/aqa/revision-notes"/></label>
      <label>Label (optional)<input maxLength={150} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Notes on cell structure"/></label>
      <button type="submit">Add to reading list</button>
    </form>}
  </details>;
}
