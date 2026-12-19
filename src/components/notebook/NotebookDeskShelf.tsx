"use client";

import { BookOpenText, LibraryBig, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { libraryHref } from "@/lib/deskNavigation";
import type { NotebookSubjectShelf } from "@/lib/notebookSubjectShelves";
import styles from "./NotebookDeskShelf.module.css";

export function NotebookDeskShelves({ shelves, current, onChoose }: {
  shelves: readonly NotebookSubjectShelf[]; current?: string; onChoose:(shelf:NotebookSubjectShelf)=>void;
}) {
  const shelf=shelves.find(s=>s.sectionId && s.sectionId===current);
  const subjects=shelves.filter(s=>s.kind==="subject");
  return <nav aria-label="Notebook shelves" className={styles.shelves}>
    <p className={styles.shelfHeading}>Desk shelves</p>
    <div className={styles.shelfButtons}><button type="button" aria-pressed={shelf?.kind==="general"} onClick={()=>onChoose(shelves[0])}>General</button></div>
    {subjects.length>0
      ? <label className={styles.stack}><small>My subjects</small><select className={styles.shelfChoice} value={shelf?.kind==="subject"?shelf.key:""} onChange={e=>{const chosen=subjects.find(s=>s.key===e.target.value);if(chosen)onChoose(chosen);}}>
        <option value="" disabled>Choose a subject</option>
        {subjects.map(s=><option key={s.key} value={s.key}>{s.title} ({s.noteCount})</option>)}
      </select></label>
      : <small>Add a subject to My Desk to give it a shelf here.</small>}
    {Boolean(shelf?.linkedElsewhereCount)&&<small>{shelf?.linkedElsewhereCount} linked {shelf?.linkedElsewhereCount===1?"page":"pages"} filed elsewhere</small>}
  </nav>;
}

const resources=[
  {name:"Revision Notes",suffix:"revision-notes",caption:"Keep the official notes open while you write."},
  {name:"Past Papers",suffix:"past-papers",caption:"Find a paper and save your finished working here."},
  {name:"Question Bank",suffix:"question-bank",caption:"Link an exact question to your next practice note."},
  {name:"Learning Checklist",suffix:"learning-checklist",caption:"Keep a note beside your syllabus checklist."},
] as const;

export function NotebookLibrary({ shelves, course, onChoose, onWrite, onAddSource, onClose, revisionLink }: {
  shelves:readonly NotebookSubjectShelf[];
  course?:string;
  onChoose:(path:string)=>void;
  onWrite:(title:string,source:{href:string;title:string})=>void;
  onAddSource?:(href:string,title:string)=>void;
  onClose:()=>void;
  revisionLink?:(path:string)=>ReactNode;
}) {
  const subject=shelves.find(s=>s.key===course);
  const choices=shelves.filter(s=>s.kind==="subject");
  return <section aria-label="Library on your Desk" className={styles.library}>
    <header><div><LibraryBig size={20} aria-hidden="true"/></div><div><h3>Library on your Desk</h3><p>Find a resource or give it a page in your notebook.</p></div><button type="button" className={styles.closeLibrary} aria-label="Close Library links" onClick={onClose}><X size={18} aria-hidden="true"/></button></header>
    {choices.length>0&&<label className={styles.stack}><small>Subject resources</small><select className={styles.shelfChoice} value={subject?.key??""} onChange={e=>onChoose(e.target.value)}><option value="" disabled>Choose a subject</option>{choices.map(s=><option key={s.key} value={s.key}>{s.title}</option>)}</select></label>}
    {subject&&<div className={styles.libraryGrid}>
      {resources.map(item=><article className={styles.linkCard} key={item.suffix}><strong>{item.name}</strong><small>{item.caption}</small><div>
        {item.suffix==="revision-notes"&&revisionLink ? revisionLink(subject.key) : <Link href={subject.key+"/"+item.suffix} prefetch={false}><BookOpenText size={14} aria-hidden="true"/> Open</Link>}
        <button type="button" onClick={()=>onWrite(item.name,{href:subject.key+"/"+item.suffix,title:item.name})}>New linked page</button>
        {onAddSource&&<button type="button" onClick={()=>onAddSource(subject.key+"/"+item.suffix,item.name)}>Link to this page</button>}
      </div></article>)}
    </div>}
    <div className={styles.shelfButtons}><Link href={libraryHref}>Browse the full Library</Link></div>
  </section>;
}
