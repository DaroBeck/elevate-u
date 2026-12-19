"use client";

import { Download, FileImage, FileText, FolderUp, Paperclip, Pencil, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import {
  addNotebookAttachments, attachmentLimits, deleteNotebookAttachment, deleteNotebookAttachmentPdfMark, displayAttachmentSize, exportNotebookAttachmentPack,
  importNotebookAttachmentPack, listNotebookAttachments, notebookAttachmentTypes, prepareNotebookAttachment,
  saveNotebookAttachmentPdfMark, updateNotebookAttachment, type NotebookAttachment, type NotebookAttachmentFile,
} from "../../lib/notebookAttachments";
import type {NotebookPdfQuote} from "@/lib/notebookCitations";
import { readNotebookPdfNoteHref, type NotebookPdfMark, type NotebookPdfMarkInput } from "../../lib/notebookPdfMarks";
import { NotebookAttachmentPreview } from "./NotebookAttachmentPreview";
import styles from "./NotebookAttachments.module.css";

type Props={scope:string; noteId:string; disabled?:boolean;onQuote?:(quote:NotebookPdfQuote)=>void};
const channelName="elevateu:my-notebook:attachment-change";
const formatError=(error:unknown)=>error instanceof Error?error.message:"Couldn’t open notebook attachments.";

function download(blob:Blob,name:string) {
  const objectUrl=URL.createObjectURL(blob);
  const anchor=document.createElement("a");
  anchor.href=objectUrl;anchor.download=name;
  document.body.append(anchor);anchor.click();anchor.remove();
  window.setTimeout(()=>URL.revokeObjectURL(objectUrl),4000);
}

function AttachmentPanel({scope,noteId,disabled=false,onQuote}:Props) {
  const [files,setFiles]=useState<NotebookAttachment[]>([]);
  const [pending,setPending]=useState(true);
  const [busy,setBusy]=useState(false);
  const [drag,setDrag]=useState(false);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const [editing,setEditing]=useState<string>();
  const [deleting,setDeleting]=useState<string>();
  const [preview,setPreview]=useState<string>();
  const [previewPage,setPreviewPage]=useState(1);
  const upload=useRef<HTMLInputElement>(null);
  const pack=useRef<HTMLInputElement>(null);
  const live=useRef(false);
  const chained=useRef(false);
  const dragLevel=useRef(0);
  const eventBus=useRef<BroadcastChannel|undefined>(undefined);

  useEffect(()=>{
    live.current=true;
    let current=true;
    const refresh=async()=>{
      if(chained.current)return;
      try{
        const rows=await listNotebookAttachments(scope,noteId);
        if(current&&!chained.current)setFiles(rows);
      }catch(error){
        if(current&&!chained.current)setError(formatError(error));
      }finally{
        if(current&&!chained.current)setPending(false);
      }
    };
    const channel=typeof BroadcastChannel==="function"?new BroadcastChannel(channelName):undefined;
    eventBus.current=channel;
    if(channel)channel.onmessage=(message:MessageEvent)=>{
      if(message.data?.scope===scope&&message.data?.noteId===noteId)void refresh();
    };
    window.addEventListener("focus",refresh);
    const marker=readNotebookPdfNoteHref(new URLSearchParams(location.search),noteId);
    const frame=marker?requestAnimationFrame(()=>{setPreview(marker.attachmentId);setPreviewPage(marker.page);}):undefined;
    void refresh();
    return()=>{live.current=false;current=false;if(frame!==undefined)cancelAnimationFrame(frame);channel?.close();eventBus.current=undefined;window.removeEventListener("focus",refresh);};
  },[scope,noteId]);

  const selected=files.find(x=>x.id===preview);
  const total=files.reduce((acc,file)=>acc+file.size,0);
  const usedSetting=files.length>=attachmentLimits.countPerPage||total>=attachmentLimits.bytesPerPage;
  async function operation(run:()=>Promise<void>,changed=false) {
    if(chained.current)return;
    chained.current=true;setBusy(true);setNotice("");setError("");
    try {
      await run();
      if(changed&&live.current){
        const rows=await listNotebookAttachments(scope,noteId);
        if(live.current){setFiles(rows);eventBus.current?.postMessage({scope,noteId});}
      }
    }catch(error){
      if(live.current)setError(formatError(error));
    }finally{
      chained.current=false;
      if(live.current){setBusy(false);setPending(false);}
    }
  }
  async function applyMarks(fileId:string,operation:Promise<NotebookPdfMark[]>) {
    const pdfMarks=await operation;
    if(!live.current)return;
    setFiles(current=>current.map(file=>file.id===fileId?{...file,pdfMarks}:file));
    eventBus.current?.postMessage({scope,noteId});
  }
  async function choose(incoming:File[]) {
    if(disabled||!incoming.length)return;
    await operation(async()=>{
      if(incoming.length+files.length>attachmentLimits.countPerPage)throw new Error("Choose fewer files. A page can hold up to 12 attachments.");
      if(incoming.reduce((n,x)=>n+x.size,0)+total>attachmentLimits.bytesPerPage)throw new Error("These files exceed the 24 MB limit for this page.");
      const loaded:NotebookAttachmentFile[]=[];
      for(const file of incoming){
        try{loaded.push(await prepareNotebookAttachment(file,file.name));}
        catch(error){throw new Error(`${file.name.slice(0,90)||"Attachment"}: ${formatError(error)} No files were added.`);}
      }
      await addNotebookAttachments(scope,noteId,loaded);
      if(live.current)setNotice(loaded.length===1?"Attachment added.":`${loaded.length} attachments added.`);
    },true);
  }
  function readUpload(event:ChangeEvent<HTMLInputElement>) {
    const selected=Array.from(event.target.files??[]);
    event.target.value="";
    void choose(selected);
  }
  async function readPack(event:ChangeEvent<HTMLInputElement>) {
    const raw=event.target.files?.[0];event.target.value="";
    if(!raw||disabled)return;
    await operation(async()=>{
      const unpacked=await importNotebookAttachmentPack(raw);
      await addNotebookAttachments(scope,noteId,unpacked);
      if(live.current)setNotice(`Imported ${unpacked.length} ${unpacked.length===1?"file":"files"} as new attachments.`);
    },true);
  }
  function onDrag(event:DragEvent,action:"enter"|"over"|"leave"|"drop") {
    if(!Array.from(event.dataTransfer.types).includes("Files"))return;
    event.preventDefault();
    if(action==="over")event.dataTransfer.dropEffect=disabled||busy||usedSetting?"none":"copy";
    if(disabled||busy||usedSetting)return;
    if(action==="enter"){dragLevel.current++;setDrag(true);}
    if(action==="leave"&&--dragLevel.current<=0){dragLevel.current=0;setDrag(false);}
    if(action==="drop"){
      dragLevel.current=0;setDrag(false);
      void choose(Array.from(event.dataTransfer.files));
    }
  }
  function saveFields(event:FormEvent<HTMLFormElement>,file:NotebookAttachment) {
    event.preventDefault();
    const fields=new FormData(event.currentTarget);
    void operation(async()=>{
      await updateNotebookAttachment(scope,noteId,file.id,fields.get("file-name"),fields.get("file-caption"));
      if(live.current){setEditing(undefined);setNotice("Attachment details saved.");}
    },true);
  }

  return <section className={styles.region} aria-label="Notebook attachments">
    <header className={styles.heading}>
      <div><h3><Paperclip size={17} aria-hidden="true"/> Attachments</h3><p className={styles.muted}>Files stay in this browser. They aren’t shared or synced.</p></div>
      {files.length>0&&<span className={styles.count}>{files.length} / {attachmentLimits.countPerPage} files · {displayAttachmentSize(total)}</span>}
    </header>
    {!disabled&&<div className={styles.drop} data-drag={drag} onDragEnter={e=>onDrag(e,"enter")} onDragOver={e=>onDrag(e,"over")} onDragLeave={e=>onDrag(e,"leave")} onDrop={e=>onDrag(e,"drop")}>
      <button className={styles.button} type="button" disabled={busy||pending||usedSetting} onClick={()=>upload.current?.click()}><FolderUp size={17} aria-hidden="true"/> Add files</button>
      <input ref={upload} type="file" accept="image/png,image/jpeg,image/gif,image/webp,application/pdf,.png,.jpg,.jpeg,.gif,.webp,.pdf" aria-label="Attach images or PDFs" onChange={readUpload} multiple hidden/>
      <span>{usedSetting?"This page has reached its attachment limit.":"Or drop images or PDFs here. Up to 8 MB each and 24 MB per page."}</span>
    </div>}
    {pending&&<p role="status" className={styles.muted}>Opening attachments…</p>}
    {!pending&&files.length===0&&!error&&<p className={styles.muted}>No attachments on this page yet.</p>}
    {error&&<p role="alert" className={styles.error}>{error}</p>}
    {notice&&<p role="status" className={styles.muted}>{notice}</p>}
    {busy&&<p role="status" className={styles.muted}>Working with local files…</p>}
    {files.length>0&&<ul className={styles.list}>
      {files.map(file=>{
        const Icon=file.type==="application/pdf"?FileText:FileImage;
        return <li key={file.id} className={styles.item}>
          <div className={styles.file}>
            <Icon size={18} aria-hidden="true"/>
            <div><strong>{file.name}</strong><span>{notebookAttachmentTypes[file.type].name} · {displayAttachmentSize(file.size)}{file.pdfMarks?.length? ` · ${file.pdfMarks.length} ${file.pdfMarks.length===1?"page mark":"page marks"}`:""}</span></div>
          </div>
          {file.caption&&<p className={styles.caption}>{file.caption}</p>}
          <div className={styles.actions}>
            <button type="button" className={styles.button} aria-pressed={preview===file.id} aria-label={`${preview===file.id?"Hide preview of":"Preview"} ${file.name}`} onClick={()=>{setPreviewPage(1);setPreview(preview===file.id?undefined:file.id);}}>{preview===file.id?"Hide preview":"Preview"}</button>
            <button type="button" className={styles.button} aria-label={`Download ${file.name}`} onClick={()=>download(file.blob,file.name)}><Download size={15} aria-hidden="true"/> Download</button>
            {!disabled&&<>
              <button type="button" className={styles.button} aria-expanded={editing===file.id} aria-label={`Edit details for ${file.name}`} disabled={busy} onClick={()=>{setEditing(editing===file.id?undefined:file.id);setDeleting(undefined);}}><Pencil size={15} aria-hidden="true"/> Edit</button>
              <button type="button" className={styles.button} aria-expanded={deleting===file.id} aria-label={`Remove ${file.name}`} disabled={busy} onClick={()=>{setDeleting(deleting===file.id?undefined:file.id);setEditing(undefined);}}><Trash2 size={15} aria-hidden="true"/> Remove</button>
            </>}
          </div>
          {editing===file.id&&<form className={styles.edit} onSubmit={event=>saveFields(event,file)}>
            <label>File name<input name="file-name" defaultValue={file.name} required maxLength={100}/></label>
            <label>Caption <span className={styles.muted}>(optional)</span><input name="file-caption" defaultValue={file.caption} maxLength={220}/></label>
            <div className={styles.actions}><button type="submit" className={styles.button} disabled={busy}>Save details</button><button type="button" className={styles.button} onClick={()=>setEditing(undefined)}>Cancel</button></div>
          </form>}
          {deleting===file.id&&<div className={styles.confirm}><p>Remove this attachment from this browser? You can’t undo this.</p>
            <button type="button" className={styles.button} disabled={busy} onClick={()=>void operation(async()=>{
              await deleteNotebookAttachment(scope,noteId,file.id);
              if(live.current){setDeleting(undefined);if(preview===file.id)setPreview(undefined);setNotice("Attachment removed.");}
            },true)}>Remove attachment</button>
            <button type="button" className={styles.button} onClick={()=>setDeleting(undefined)}>Cancel</button>
          </div>}
          {selected?.id===file.id&&<div className={styles.preview} aria-label={`Preview: ${file.name}`} role="region">
            <div className={styles.previewHeader}><strong>{file.name}</strong><button type="button" className={styles.button} aria-label="Close attachment preview" onClick={()=>setPreview(undefined)}><X size={16} aria-hidden="true"/></button></div>
            <NotebookAttachmentPreview key={file.id} file={file} noteId={noteId} initialPage={previewPage} disabled={disabled}
              onSaveMark={(value:NotebookPdfMarkInput,id?:string)=>applyMarks(file.id,saveNotebookAttachmentPdfMark(scope,noteId,file.id,value,id))}
              onDeleteMark={id=>applyMarks(file.id,deleteNotebookAttachmentPdfMark(scope,noteId,file.id,id))}
              onQuote={onQuote?(page,text)=>onQuote({page,text,attachmentId:file.id,filename:file.name}):undefined}/>
          </div>}
        </li>;
      })}
    </ul>}
    <div className={styles.packs}>
      <div className={styles.actions}>
        <button type="button" className={styles.button} disabled={!files.length||busy} onClick={()=>void operation(async()=>{
          download(await exportNotebookAttachmentPack(files),"elevateu-attachments.json");
          if(live.current)setNotice("Attachment pack exported.");
        })}><Download size={15} aria-hidden="true"/> Export attachment pack</button>
        {!disabled&&<><button type="button" className={styles.button} disabled={busy||pending||usedSetting} onClick={()=>pack.current?.click()}>Import attachment pack</button><input type="file" ref={pack} accept=".json,application/json" aria-label="Import attachment pack file" onChange={e=>void readPack(e)} hidden/></>}
      </div>
      <p className={styles.muted}>A full workspace backup includes attachments. Export a pack to keep or move just this page’s files and PDF marks.</p>
    </div>
  </section>;
}

export function NotebookAttachments(props:Props) {
  return <AttachmentPanel key={`${props.scope.length}:${props.scope}:${props.noteId}`} {...props}/>;
}
