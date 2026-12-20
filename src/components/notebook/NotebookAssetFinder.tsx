"use client";

import { FileImage, FileText, Search } from "lucide-react";
import { useEffect,useMemo,useState } from "react";
import { listNotebookAttachmentMetadata, displayAttachmentSize, type NotebookAttachmentMetadata } from "@/lib/notebookAttachments";
import { findNotebookAssets } from "@/lib/notebookAssetFinder";
import styles from "./NotebookAssetFinder.module.css";

type Props={scope:string; notes:readonly {id:string;title:string}[]; onOpen:(noteId:string,attachmentId:string,page?:number)=>void};
export function NotebookAssetFinder({scope,notes,onOpen}:Props){
  const [files,setFiles]=useState<NotebookAttachmentMetadata[]>();
  const [problem,setProblem]=useState("");
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState<"all"|"pdf"|"images"|"marked">("all");
  const [max,setMax]=useState(35);
  const activeIds=useMemo(()=>notes.map(n=>n.id).sort().join("|"),[notes]);
  useEffect(()=>{
    let active=true;
    void listNotebookAttachmentMetadata(scope,new Set(activeIds.split("|").filter(Boolean))).then(data=>{
      if(active)setFiles(data);
    }).catch(error=>{
      if(active)setProblem(error instanceof Error?error.message:"Couldn’t read attachment metadata.");
    });
    return()=>{active=false;};
  },[scope,activeIds]);
  const labels=new Map(notes.map(note=>[note.id,note.title]));
  const results=findNotebookAssets(files??[],query,filter);
  return <section aria-label="Notebook file finder" className={styles.finder}>
    <p>Search the names, captions and PDF marks on your active notebook pages. Use Find in PDF to search a document’s full text.</p>
    <label className={styles.search}><Search size={17} aria-hidden="true"/><input autoFocus type="search" placeholder="Try a filename or a PDF note…" aria-label="Search notebook files and marks" value={query} maxLength={180} onChange={e=>{setQuery(e.target.value);setMax(35);}}/></label>
    <div role="group" aria-label="Attachment kind" className={styles.tabs}>
      {(["all","pdf","images","marked"] as const).map(kind=><button key={kind} type="button" aria-pressed={filter===kind} onClick={()=>{setFilter(kind);setMax(35);}}>{{all:"All files",pdf:"PDFs",images:"Images",marked:"Marked PDFs"}[kind]}</button>)}
    </div>
    {problem?<p role="alert">{problem}</p>:!files?<p role="status">Reading local file names…</p>:<>
      <p role="status">{results.length} {results.length===1?"match":"matches"}</p>
      {results.length?<ul className={styles.results}>{results.slice(0,max).map((row,index)=>{
        const Icon=row.file.type==="application/pdf"?FileText:FileImage;
        return <li key={row.file.id+":"+row.file.noteId+":"+(row.page??0)+":"+index}><button type="button" onClick={()=>onOpen(row.file.noteId,row.file.id,row.page)}>
          <Icon size={18} aria-hidden="true"/><span><strong>{row.heading}</strong><small>{labels.get(row.file.noteId)??"Notebook page"} · {row.page?`${row.file.name}, page ${row.page}`:displayAttachmentSize(row.file.size)}</small>{row.snippet&&<small>{row.snippet}</small>}</span>
        </button></li>;
      })}</ul>:<p>{query?"No names or marks match. Try a shorter phrase.":"No files match this view yet."}</p>}
      {results.length>max&&<button className={styles.more} type="button" onClick={()=>setMax(v=>v+35)}>Show more</button>}
    </>}
  </section>;
}
