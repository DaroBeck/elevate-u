"use client";

import {useMemo,useState} from "react";
import { History, Minus, Pencil, Plus } from "lucide-react";
import type {NotebookNote,NotebookNoteVersion} from "@/lib/notebook";
import {diffNotebookVersion} from "@/lib/notebookVersionDiff";
import styles from "./NotebookVersionDiff.module.css";

export function NotebookVersionDiff({current,saved}:{current:NotebookNote;saved:NotebookNoteVersion}){
  const [showSame,setShowSame]=useState(false);
  const {rows,limited}=useMemo(()=>diffNotebookVersion(saved.content,current.content),[saved.content,current.content]);
  const added=rows.filter(r=>r.kind==="added").length,removed=rows.filter(r=>r.kind==="removed").length,formatted=rows.filter(r=>r.kind==="format").length;
  const visible=rows.filter(r=>showSame||r.kind!=="same");
  return <section aria-label="Saved version comparison" className={styles.panel}>
    <p><History size={16} aria-hidden="true"/> {new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short"}).format(saved.savedAt)}</p>
    {saved.title!==current.title&&<p>Title was <strong>{saved.title}</strong>; it is now <strong>{current.title}</strong>.</p>}
    <div className={styles.totals}><span><Plus size={14} aria-hidden="true"/>{added} added</span><span><Minus size={14} aria-hidden="true"/>{removed} removed</span><span><Pencil size={14} aria-hidden="true"/>{formatted} formatting changes</span></div>
    <label className={styles.toggle}><input type="checkbox" checked={showSame} onChange={e=>setShowSame(e.target.checked)}/> Show unchanged blocks</label>
    {visible.length?<ol className={styles.list}>{visible.map((r,i)=><li key={i} data-change={r.kind}><strong>{{same:"Unchanged",added:"Added",removed:"Removed",format:"Formatting changed"}[r.kind]}</strong><p>{r.text}</p></li>)}</ol>:<p>No changes to display.</p>}
    {limited&&<p>Comparison covers the first 225 blocks. The complete page is still saved.</p>}
    <small>Restoring changes the page’s title and text only. Your files, drawings, boards and study cards stay as they are.</small>
  </section>;
}
