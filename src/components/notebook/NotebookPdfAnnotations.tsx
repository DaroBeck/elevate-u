"use client";

import { Check, Highlighter, Link2, NotebookPen, Trash2, X } from "lucide-react";
import { useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import {
  makeNotebookPdfRegion, notebookPdfMarkColors, notebookPdfMarkLimits, notebookPdfPoint,
  type NotebookPdfMark, type NotebookPdfMarkColor, type NotebookPdfMarkInput, type NotebookPdfRegion,
} from "../../lib/notebookPdfMarks";
import styles from "./NotebookAttachments.module.css";

type PencilProps={
  active:boolean;
  existing:NotebookPdfMark[];
  proposed?:NotebookPdfRegion;
  proposedColor?:NotebookPdfMarkColor;
  onRegion:(rectangle:NotebookPdfRegion)=>void;
  onShort:()=>void;
};
const axis=notebookPdfMarkLimits.axis;

export function NotebookPdfHighlights({active,existing,proposed,proposedColor="amber",onRegion,onShort}:PencilProps) {
  const pointer=useRef<{id:number;origin:[number,number]}|undefined>(undefined);
  const [draft,setDraft]=useState<NotebookPdfRegion>();
  function record(event:PointerEvent<SVGSVGElement>,state:"start"|"move"|"finish"|"cancel"){
    if(!active)return;
    const current=event.currentTarget;
    if(state==="start"){
      if(!event.isPrimary||event.button!==0||pointer.current)return;
      event.preventDefault();
      try{current.setPointerCapture(event.pointerId);}catch{/* Some devices release immediately. */}
      pointer.current={id:event.pointerId,origin:notebookPdfPoint(event.clientX,event.clientY,current.getBoundingClientRect())};
      return;
    }
    if(!pointer.current||pointer.current.id!==event.pointerId)return;
    const rect=makeNotebookPdfRegion(pointer.current.origin,notebookPdfPoint(event.clientX,event.clientY,current.getBoundingClientRect()));
    if(state==="move"){setDraft(rect??undefined);return;}
    pointer.current=undefined;
    setDraft(undefined);
    if(current.hasPointerCapture(event.pointerId))current.releasePointerCapture(event.pointerId);
    if(state==="finish"){if(rect)onRegion(rect);else onShort();}
  }
  return <svg className={styles.pdfOverlay} data-drawing={active} preserveAspectRatio="none"
    viewBox={`0 0 ${axis} ${axis}`} aria-hidden="true" onPointerDown={event=>record(event,"start")} onPointerMove={event=>record(event,"move")}
    onPointerUp={event=>record(event,"finish")} onPointerCancel={event=>record(event,"cancel")} onLostPointerCapture={event=>record(event,"cancel")}>
    {existing.map(mark=>mark.region&&<rect key={mark.id} {...mark.region} fill={notebookPdfMarkColors[mark.color].fill} fillOpacity=".32"
      stroke={notebookPdfMarkColors[mark.color].fill} strokeOpacity=".78" strokeWidth="1" vectorEffect="non-scaling-stroke"/>)}
    {(draft||proposed)&&<rect {...(draft??proposed)} fill={notebookPdfMarkColors[proposedColor].fill} fillOpacity=".22"
      stroke={notebookPdfMarkColors[proposedColor].fill} strokeWidth="2" strokeDasharray="4 3" vectorEffect="non-scaling-stroke"/>}
  </svg>;
}

type MarkDraft=NotebookPdfMarkInput&{id?:string};
type ControlsProps={
  page:number;
  pages:number;
  marks:NotebookPdfMark[];
  disabled?:boolean;
  ready:boolean;
  onJump:(page:number)=>void;
  drawing:boolean;
  onDrawing:(drawing:boolean)=>void;
  draft?:MarkDraft;
  onDraft:(draft?:MarkDraft)=>void;
  onSave:(draft:NotebookPdfMarkInput,id?:string)=>Promise<void>;
  onDelete:(id:string)=>Promise<void>;
  pageReference:string;
  children?:ReactNode;
};
export function NotebookPdfAnnotationControls({page,pages,marks,disabled=false,ready,onJump,drawing,onDrawing,draft,onDraft,onSave,onDelete,pageReference,children}:ControlsProps){
  const [busy,setBusy]=useState(false);
  const [deleting,setDeleting]=useState<string>();
  const [message,setMessage]=useState("");
  const [copyFallback,setCopyFallback]=useState("");
  const input=useRef<HTMLInputElement>(null);
  const maxed=marks.length>=notebookPdfMarkLimits.count;
  const visible=marks.filter(mark=>mark.page<=pages);
  function editMark(mark:NotebookPdfMark) {
    setMessage("");setDeleting(undefined);onDrawing(false);onJump(mark.page);onDraft({...mark});
    requestAnimationFrame(()=>input.current?.focus());
  }
  function bookmark(){
    setMessage("");setDeleting(undefined);onDrawing(false);
    onDraft({page,title:"",text:"",color:"amber"});
    requestAnimationFrame(()=>input.current?.focus());
  }
  function jump(next:number){
    onDraft(undefined);onDrawing(false);setDeleting(undefined);setMessage("");onJump(next);
  }
  async function store(event:FormEvent){
    event.preventDefault();
    if(!draft||busy)return;
    setBusy(true);setMessage("");
    try{
      const {id,...entry}=draft;
      await onSave(entry,id);
      setMessage(id?"Page mark updated.":draft.region?"Highlight saved.":"Page note saved.");
      onDraft(undefined);
    }catch(error){setMessage(error instanceof Error?error.message:"The page mark couldn’t be saved.");}
    finally{setBusy(false);}
  }
  async function remove(id:string){
    if(busy)return;
    setBusy(true);setMessage("");
    try {
      await onDelete(id);if(draft?.id===id)onDraft(undefined);setDeleting(undefined);setMessage("Page mark removed.");
    }catch(error){setMessage(error instanceof Error?error.message:"The page mark couldn’t be removed.");}
    finally{setBusy(false);}
  }
  async function copy(){
    try{
      await navigator.clipboard.writeText(pageReference);
      setMessage("Reference copied. This link only opens a locally saved attachment.");
      setCopyFallback("");
    }catch{setCopyFallback(pageReference);setMessage("Select and copy the reference below.");}
  }
  return <section className={styles.pdfMarks} aria-label="PDF page marks">
    <div className={styles.previewHeader}>
      <h4>Page notes and highlights</h4><span className={styles.count}>{visible.length} {visible.length===1?"mark":"marks"}</span>
    </div>
    <p className={styles.muted}>Marks save beside this local PDF. The original file is not changed.</p>
    <div className={styles.actions}>
      {!disabled&&<>
        <button type="button" className={styles.button} disabled={!ready||maxed||busy} onClick={bookmark}><NotebookPen size={16} aria-hidden="true"/> Add page note</button>
        <button type="button" className={styles.button} disabled={!ready||maxed||busy} aria-pressed={drawing} onClick={()=>{setMessage("");setDeleting(undefined);onDraft(undefined);onDrawing(!drawing);}}><Highlighter size={16} aria-hidden="true"/>{drawing?"Cancel highlighting":"Highlight area"}</button>
      </>}
      <button type="button" className={styles.button} disabled={!pageReference||!ready} onClick={()=>void copy()}><Link2 size={16} aria-hidden="true"/> Copy page reference</button>
    </div>
    {drawing&&<p className={styles.muted} role="status">Drag a box over the page to highlight. You can also add a written page note without drawing.</p>}
    {copyFallback&&<label className={styles.reference}>Local page reference<textarea readOnly value={copyFallback} onFocus={e=>e.currentTarget.select()} rows={3}/></label>}
    {message&&<p className={styles.muted} role="status">{message}</p>}
    {children}
    {draft&&!disabled&&<form className={styles.edit} onSubmit={event=>void store(event)}>
      <h5>{draft.id?"Edit mark":draft.region?"New highlight":"New page note"} · page {draft.page}</h5>
      <label>Mark title<input ref={input} maxLength={notebookPdfMarkLimits.title} value={draft.title} placeholder={draft.region?"Highlighted area":`Page ${draft.page}`} onChange={event=>onDraft({...draft,title:event.currentTarget.value})}/></label>
      <label>Page note <span className={styles.muted}>(optional)</span><textarea rows={3} maxLength={notebookPdfMarkLimits.text} value={draft.text} onChange={event=>onDraft({...draft,text:event.currentTarget.value})}/></label>
      <label>Mark colour<select value={draft.color} onChange={event=>onDraft({...draft,color:event.currentTarget.value as NotebookPdfMarkColor})}>
        {Object.entries(notebookPdfMarkColors).map(([key,option])=><option key={key} value={key}>{option.label}</option>)}
      </select></label>
      <div className={styles.actions}><button type="submit" className={styles.button} disabled={busy}><Check size={15} aria-hidden="true"/> Save mark</button>
        <button type="button" className={styles.button} disabled={busy} onClick={()=>onDraft(undefined)}><X size={15} aria-hidden="true"/> Cancel</button></div>
    </form>}
    {visible.length>0&&<ul className={styles.pdfMarkList}>
      {visible.map(mark=><li className={styles.item} key={mark.id}>
        <div className={styles.previewHeader}>
          <strong className={styles.markTitle}><i style={{backgroundColor:notebookPdfMarkColors[mark.color].fill}} aria-hidden="true"/>{mark.title}</strong>
          <span className={styles.count}>{mark.region?"Highlight":"Note"} · p. {mark.page}</span>
        </div>
        {mark.text&&<p className={styles.markText}>{mark.text}</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.button} aria-label={`Jump to page ${mark.page}: ${mark.title}`} onClick={()=>jump(mark.page)}>Jump to page {mark.page}</button>
          {!disabled&&<>
            <button type="button" className={styles.button} aria-label={`Edit mark: ${mark.title}`} disabled={busy} onClick={()=>editMark(mark)}>Edit</button>
            <button type="button" className={styles.button} aria-label={`Remove mark: ${mark.title}`} aria-expanded={deleting===mark.id} disabled={busy} onClick={()=>setDeleting(deleting===mark.id?undefined:mark.id)}><Trash2 size={14} aria-hidden="true"/> Remove</button>
          </>}
        </div>
        {deleting===mark.id&&<div className={styles.confirm}><p>Remove this page mark?</p>
          <button className={styles.button} type="button" disabled={busy} onClick={()=>void remove(mark.id)}>Confirm removal</button>
          <button className={styles.button} type="button" disabled={busy} onClick={()=>setDeleting(undefined)}>Cancel</button>
        </div>}
      </li>)}
    </ul>}
    {visible.length===0&&<p className={styles.muted}>No marks on this PDF yet.</p>}
  </section>;
}
