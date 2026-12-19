"use client";

import { ClipboardCopy, FilePlus2, FileText, Search, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import {
  notebookPdfQuery, notebookPdfTextLimits, readNotebookPdfPageText, searchNotebookPdfText,
  type NotebookPdfSearchResult, type NotebookPdfTextPage,
} from "../../lib/notebookPdfText";
import styles from "./NotebookAttachments.module.css";

type Panel="find"|"text";
type PageContent={page:number; value?:NotebookPdfTextPage; error?:string};

const limitExplanation={
  time:"Stopped at the search time limit.",
  text:"Stopped at the text capture limit.",
  results:"Stopped at the result limit.",
} as const;

export function NotebookPdfTextTools({doc,page,onJump,onQuote}:{doc:PDFDocumentProxy;page:number;onJump:(page:number)=>void;onQuote?:(text:string)=>void}) {
  const [panel,setPanel]=useState<Panel>();
  const [query,setQuery]=useState("");
  const [sentQuery,setSentQuery]=useState("");
  const [scan,setScan]=useState<{checked:number;planned:number}>();
  const [result,setResult]=useState<NotebookPdfSearchResult>();
  const [read,setRead]=useState<PageContent>();
  const [retry,setRetry]=useState(0);
  const [message,setMessage]=useState("");
  const searchJob=useRef<AbortController|undefined>(undefined);
  const textarea=useRef<HTMLTextAreaElement>(null);
  const keyword=useRef<HTMLInputElement>(null);
  const current=read?.page===page?read:undefined;

  useEffect(()=>()=>{searchJob.current?.abort();},[doc]);
  useEffect(()=>{
    if(panel!=="text")return;
    const task=new AbortController();
    void readNotebookPdfPageText(doc,page,task.signal).then(value=>{
      if(!task.signal.aborted)setRead({page,value});
    }).catch(error=>{
      if(!task.signal.aborted)setRead({page,error:error instanceof Error?error.message:"This page’s text couldn’t be read."});
    });
    return()=>task.abort();
  },[doc,page,panel,retry]);

  function toggle(which:Panel){
    const next=which===panel?undefined:which;
    if(which==="find"||next!=="find"){searchJob.current?.abort();setScan(undefined);}
    setPanel(next);setMessage("");
    if(next==="find")requestAnimationFrame(()=>keyword.current?.focus());
  }
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const term=notebookPdfQuery(query);
    if(!term)return;
    searchJob.current?.abort();
    const aborter=new AbortController();
    searchJob.current=aborter;
    setResult(undefined);setMessage("");setSentQuery(term);
    setScan({checked:0,planned:Math.min(notebookPdfTextLimits.pages,doc.numPages)});
    try{
      const found=await searchNotebookPdfText(doc,term,aborter.signal,(checked,planned)=>{
        if(!aborter.signal.aborted&&searchJob.current===aborter)setScan({checked,planned});
      });
      if(!aborter.signal.aborted&&searchJob.current===aborter)setResult(found);
    }catch{
      if(!aborter.signal.aborted&&searchJob.current===aborter)setMessage("Couldn’t read this PDF’s text. You can still use the preview or download the file.");
    }finally{if(searchJob.current===aborter)setScan(undefined);}
  }
  function stop(){
    const search=searchJob.current;
    searchJob.current=undefined;
    search?.abort();
    setScan(undefined);setMessage("Search cancelled.");
  }
  function selectedText(){
    const raw=current?.value?.text, field=textarea.current;
    if(!raw||!field)return;
    const from=field.selectionStart,to=field.selectionEnd;
    return {field,from,to,selected:from!==to?raw.slice(from,to):raw};
  }
  async function copy(){
    const picked=selectedText();
    if(!picked)return;
    const {field,from,to,selected}=picked;
    try{
      await navigator.clipboard.writeText(selected);
      setMessage(from!==to?"Selected text copied.":"Page text copied.");
    }catch{
      field.focus();if(from===to)field.select();else field.setSelectionRange(from,to);
      setMessage("Copy the highlighted text with your browser or keyboard.");
    }
  }

  return <section className={styles.pdfTextTools} aria-label="PDF text tools">
    <div className={styles.actions}>
      <button type="button" className={styles.button} aria-expanded={panel==="find"} onClick={()=>toggle("find")}><Search size={16} aria-hidden="true"/> Find in PDF</button>
      <button type="button" className={styles.button} aria-expanded={panel==="text"} onClick={()=>toggle("text")}><FileText size={16} aria-hidden="true"/> Page text</button>
    </div>
    {panel==="find"&&<>
      <form className={styles.findPdf} onSubmit={event=>void submit(event)}>
        <input ref={keyword} type="search" aria-label="Find text in this PDF" maxLength={notebookPdfTextLimits.queryChars} value={query} placeholder="Find a word or phrase…" onChange={event=>setQuery(event.currentTarget.value)} required/>
        <button type="submit" className={styles.button} disabled={!notebookPdfQuery(query)}>Find</button>
        {scan&&<button type="button" className={styles.button} onClick={stop}><X size={15} aria-hidden="true"/> Cancel search</button>}
      </form>
      <p className={styles.muted}>Searches embedded text in up to the first {notebookPdfTextLimits.pages} pages. Scans and images aren’t OCRed.</p>
      {scan&&<p role="status" className={styles.muted}>Searching locally… {scan.checked} / {scan.planned} pages checked.</p>}
      {result&&<>
        <p role="status" className={styles.muted}>
          {result.matches.length?`“${sentQuery}” found on ${result.matches.length} ${result.matches.length===1?"page":"pages"}.`:
            !result.textPages?"No readable text in the checked pages. Scans and images aren’t OCRed.":`No matches for “${sentQuery}” in the checked text.`}
          {" "}{result.checked} of {result.available} pages checked.
          {result.stopped?` ${limitExplanation[result.stopped]}`:""}
          {result.shortened?` Text was shortened on ${result.shortened} ${result.shortened===1?"page":"pages"}.`:""}
          {result.failed?` ${result.failed} ${result.failed===1?"page couldn’t be read":"pages couldn’t be read"}.`:""}
        </p>
        {result.matches.length>0&&<ol className={styles.pdfFindList}>
          {result.matches.map(match=><li key={match.page}>
            <button className={styles.button} type="button" onClick={()=>onJump(match.page)} aria-label={`Go to search result on page ${match.page}`}>Page {match.page} · {match.limited?"at least ":""}{match.count} {match.count===1?"match":"matches"}</button>
            <p>{match.before}<mark>{match.matched}</mark>{match.after}</p>
          </li>)}
        </ol>}
      </>}
    </>}
    {panel==="text"&&<>
      {!current&&<p role="status" className={styles.muted}>Reading embedded text on page {page}…</p>}
      {current?.error&&<div className={styles.actions}><p role="status" className={styles.muted}>{current.error}</p>
        <button className={styles.button} type="button" onClick={()=>{setRead(undefined);setRetry(n=>n+1);}}>Try again</button></div>}
      {current?.value&&!current.value.text&&<p role="status" className={styles.muted}>No readable text on page {page}. It may be scanned or image-only. ElevateU hasn’t run OCR.</p>}
      {current?.value?.text&&<>
        <label className={styles.reference}>Text from page {page}
          <textarea aria-label={`Text from page ${page}`} className={styles.readPdf} ref={textarea} rows={7} readOnly value={current.value.text}/>
        </label>
        <div className={styles.actions}>
          <button type="button" className={styles.button} onClick={()=>void copy()}><ClipboardCopy size={16} aria-hidden="true"/> Copy text</button>
          {onQuote&&<button type="button" className={styles.button} onClick={()=>{const picked=selectedText();if(picked?.selected.trim())onQuote(picked.selected.trim().slice(0,1800));}}><FilePlus2 size={16} aria-hidden="true"/> Quote in this note</button>}
          <p className={styles.muted}>{current.value.limited?"Only the first part of this page could be shown. ":""}Select text first to copy or quote only that section. Quotes include a link back to the PDF page.</p>
        </div>
      </>}
    </>}
    {message&&panel&&<p role="status" className={styles.muted}>{message}</p>}
  </section>;
}
