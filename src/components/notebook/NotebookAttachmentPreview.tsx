"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import type { NotebookAttachment } from "../../lib/notebookAttachments";
import { maxNotebookPdfPreviewPages, notebookPdfNoteHref, type NotebookPdfMarkInput } from "../../lib/notebookPdfMarks";
import { NotebookPdfAnnotationControls, NotebookPdfHighlights } from "./NotebookPdfAnnotations";
import { NotebookPdfTextTools } from "./NotebookPdfTextTools";
import styles from "./NotebookAttachments.module.css";

function ImagePreview({file}:{file:NotebookAttachment}) {
  const [status,setStatus]=useState<{src:string; failed?:boolean}>();
  useEffect(()=>{
    const src=URL.createObjectURL(file.blob);
    // Wait until after this commit; if the viewer changes, cleanup revokes the old blob.
    const frame=requestAnimationFrame(()=>setStatus({src}));
    return ()=>{cancelAnimationFrame(frame);URL.revokeObjectURL(src);};
  },[file.blob]);
  if(!status)return <p role="status">Loading image…</p>;
  if(status.failed)return <p role="status">This image couldn’t be displayed. You can still download the file.</p>;
  // Blob bytes are verified by the local attachment reader; they never go through a server image optimizer.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={styles.image} src={status.src} alt={file.caption||file.name} decoding="async" onError={()=>setStatus({...status,failed:true})}/>;
}

type PreviewProps={
  file:NotebookAttachment; noteId?:string; initialPage?:number; disabled?:boolean;
  onSaveMark?:(draft:NotebookPdfMarkInput,id?:string)=>Promise<void>;
  onDeleteMark?:(id:string)=>Promise<void>;
  onQuote?:(page:number,text:string)=>void;
};
function PdfPreview({file,noteId,initialPage=1,disabled,onSaveMark,onDeleteMark,onQuote}:PreviewProps) {
  const [doc,setDoc]=useState<PDFDocumentProxy>();
  const [requested,setNumber]=useState(initialPage);
  const [bytes]=useState(file.blob);
  const [drawing,setDrawing]=useState(false);
  const [zoom,setZoom]=useState(100);
  const [drawNotice,setDrawNotice]=useState("");
  const [draft,setDraft]=useState<(NotebookPdfMarkInput&{id?:string})>();
  const previewPages=Math.min(doc?.numPages??0,maxNotebookPdfPreviewPages);
  const number=previewPages?Math.min(requested,previewPages):requested;
  const marks=file.pdfMarks??[];
  const onPage=marks.filter(mark=>mark.page===number);
  const addMark=(entry:NotebookPdfMarkInput,id?:string)=>onSaveMark?onSaveMark(entry,id):Promise.reject(new Error("These marks are read-only."));
  const removeMark=(id:string)=>onDeleteMark?onDeleteMark(id):Promise.reject(new Error("These marks are read-only."));
  function go(next:number,keepDraft=false){
    if(!Number.isInteger(next)||next<1||next>previewPages||next===number)return;
    setError("");setDrawNotice("");setDrawing(false);if(!keepDraft)setDraft(undefined);setNumber(next);
  }
  const [error,setError]=useState("");
  const [drawn,setDrawn]=useState(0);
  const canvas=useRef<HTMLCanvasElement>(null);
  const controls=useRef<HTMLElement>(null);

  useEffect(()=>{
    let stopped=false;
    let destroy:undefined|(()=>Promise<void>);
    void (async()=>{
      try {
        const [pdfjs,buffer]=await Promise.all([import("pdfjs-dist"),bytes.arrayBuffer()]);
        if(stopped)return;
        pdfjs.GlobalWorkerOptions.workerSrc="/api/topic-practice/renderer?v="+encodeURIComponent(pdfjs.version);
        const task=pdfjs.getDocument({
          data:new Uint8Array(buffer), stopAtErrors:true, useSystemFonts:true,
          enableXfa:false, useWasm:false, useWorkerFetch:false,
          maxImageSize:12_000_000, canvasMaxAreaInBytes:24_000_000,
        });
        destroy=()=>task.destroy();
        const loaded=await task.promise;
        if(!stopped)setDoc(loaded);
      }catch {
        if(!stopped)setError("This PDF couldn’t be previewed. It may be protected, damaged or unavailable offline. You can still download it.");
      }
    })();
    return()=>{stopped=true;void destroy?.().catch(()=>undefined);};
  },[bytes]);

  useEffect(()=>{
    if(!doc)return;
    let stopped=false;
    let render:RenderTask|undefined;
    void (async()=>{
      try {
        const page=await doc.getPage(number);
        const element=canvas.current;
        if(stopped||!element)return;
        const raw=page.getViewport({scale:1});
        if(!Number.isFinite(raw.width+raw.height)||raw.width<1||raw.height<1)throw new Error("Invalid page geometry.");
        const scale=Math.min(2,1700/raw.width,1900/raw.height,Math.sqrt(2_600_000/(raw.width*raw.height)));
        const viewport=page.getViewport({scale});
        element.width=Math.max(1,Math.ceil(viewport.width));
        element.height=Math.max(1,Math.ceil(viewport.height));
        // Only paint PDF drawing operators. No annotation/HTML layer, embedded links,
        // embedded media, forms, document actions or PDF JavaScript are installed.
        render=page.render({canvas:element,viewport,background:"#fff"});
        await render.promise;
        page.cleanup();
        if(!stopped)setDrawn(number);
      }catch {
        if(!stopped)setError("This page couldn’t be previewed. You can still download the original PDF.");
      }
    })();
    return()=>{stopped=true;render?.cancel();};
  },[doc,number]);

  const ready=drawn===number&&!error;
  const href=noteId?notebookPdfNoteHref(noteId,file.id,number):null;
  const reference=href&&typeof location!=="undefined"?`${file.name}, p. ${number}\n${location.origin+href}`:"";
  return <>
    {previewPages>0&&<nav ref={controls} className={styles.pdfControls} aria-label="PDF attachment pages">
      <button type="button" className={styles.button} disabled={number<=1} onClick={()=>go(number-1)}>Previous page</button>
      <span aria-live="polite">Page {number} of {doc?.numPages}</span>
      <button type="button" className={styles.button} disabled={number>=previewPages} onClick={()=>go(number+1)}>Next page</button>
      <div className={styles.zoomControls} role="group" aria-label="PDF zoom">
        <button type="button" className={styles.button} aria-label="Zoom PDF out" disabled={zoom<=75} onClick={()=>setZoom(v=>Math.max(75,v-25))}>−</button>
        <button type="button" className={styles.button} aria-label="Fit PDF to width" onClick={()=>setZoom(100)}>{zoom}%</button>
        <button type="button" className={styles.button} aria-label="Zoom PDF in" disabled={zoom>=200} onClick={()=>setZoom(v=>Math.min(200,v+25))}>+</button>
      </div>
      <form className={styles.pageJump} onSubmit={event=>{
        event.preventDefault();
        const field=event.currentTarget.elements.namedItem("page") as HTMLInputElement;
        go(field.valueAsNumber);
      }}>
        <input type="number" name="page" aria-label="Go to PDF page" key={number} defaultValue={number} min={1} max={previewPages} required/>
        <button type="submit" className={styles.button}>Go</button>
      </form>
    </nav>}
    {doc&&doc.numPages>maxNotebookPdfPreviewPages&&<p className={styles.muted}>Preview shows the first {maxNotebookPdfPreviewPages} pages. Download for the rest.</p>}
    {error ? <p role="status">{error}</p>:!ready&&<p role="status">Loading PDF page…</p>}
    {doc&&<NotebookPdfTextTools doc={doc} page={number} onQuote={onQuote?text=>onQuote(number,text):undefined} onJump={next=>{go(next);controls.current?.scrollIntoView({block:"nearest"});}}/>}
    <NotebookPdfAnnotationControls page={number} pages={previewPages} marks={marks} ready={ready} disabled={disabled||!onSaveMark||!onDeleteMark}
      pageReference={reference} drawing={drawing} onDrawing={active=>{setDrawing(active);setDrawNotice("");}} draft={draft}
      onDraft={next=>{setDraft(next);if(next)setDrawNotice("");}} onJump={next=>{go(next,true);controls.current?.scrollIntoView({block:"nearest"});}} onSave={addMark} onDelete={removeMark}>
      {drawNotice&&<p role="status" className={styles.muted}>{drawNotice}</p>}
      <div className={styles.pdfViewport} tabIndex={zoom>100?0:undefined} aria-label={zoom>100?"Scrollable PDF preview":undefined}>
      <div className={styles.pdfSheet} hidden={!ready} style={{width:zoom+"%",maxWidth:42*zoom/100+"rem"}}>
        <canvas className={styles.pdf} ref={canvas} role="img" aria-label={`${file.name}, page ${number}`}/>
        {ready&&<NotebookPdfHighlights key={number+":"+drawing} active={drawing} existing={onPage}
          proposed={draft?.page===number?draft.region:undefined} proposedColor={draft?.color}
          onRegion={region=>{setDrawing(false);setDrawNotice("");setDraft({page:number,title:"",text:"",color:"amber",region});}}
          onShort={()=>setDrawNotice("Drag a slightly larger area to highlight it.")}/>}
      </div></div>
    </NotebookPdfAnnotationControls>
  </>;
}
export function NotebookAttachmentPreview(props:PreviewProps) {
  return props.file.type==="application/pdf"?<PdfPreview {...props}/>:<ImagePreview file={props.file}/>;
}
