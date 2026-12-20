"use client";
import Link from "next/link";
import { BookOpen, ChevronLeft, ChevronRight, Link2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { correctionPaperTarget } from "@/lib/notebookPaperCorrections";
import { notebookPaperPage, readNotebookReaderPage, saveNotebookReaderPage } from "@/lib/notebookReaderPosition";
import { pdfViewport } from "@/lib/pdfViewport";
import { officialPaperLink } from "@/lib/studyWorkspace";

const button="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-[var(--surface-border)] px-2 text-sm font-semibold text-accent disabled:opacity-40";
type Resource = {href:string;title:string};
export function notebookPaperReference(href:string,page:number) {
  const target=correctionPaperTarget(href);
  return target && notebookPaperPage(page) ? target.href+"&paperPage="+page : undefined;
}
export function NotebookPaperReader({scope,source,onSave}:{scope:string;source:Resource;onSave:(href:string,title:string)=>boolean}) {
  const target=correctionPaperTarget(source.href);
  if(!target)return null;
  return <PaperReader key={scope+":"+source.href} scope={scope} canonical={target.href} source={source} onSave={onSave}/>;
}
function PaperReader({scope,canonical,source,onSave}:{scope:string;canonical:string;source:Resource;onSave:(href:string,title:string)=>boolean}) {
  const position="paper:"+canonical;
  const [resource,setResource]=useState<{href:string;inline:boolean}>();
  const [done,setDone]=useState(false);
  const [page,setPage]=useState(1);
  const [doc,setDoc]=useState<PDFDocumentProxy>();
  const [mode,setMode]=useState<"loading"|"pages"|"fallback">("loading");
  const [painted,setPainted]=useState(0);
  const [saved,setSaved]=useState(0);
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const controller=new AbortController();
    const params=new URL(source.href,"https://notebook.invalid").searchParams;
    let initial=notebookPaperPage(params.get("paperPage"));
    if(!initial)try{initial=readNotebookReaderPage(window.localStorage,scope,position);}catch{ /* optional storage */ }
    let stopped=false;
    async function load(){
      try{
        const response=await fetch("/api/papers/notebook-question?"+new URLSearchParams({source:canonical}),{signal:controller.signal});
        if(!response.ok)throw new Error();
        const value=await response.json(),href=officialPaperLink(value.href);
        if(href&&!stopped){setPage(initial??1);setResource({href,inline:value.inline===true&&/\.pdf(?:$|#)/i.test(href)});}
      }catch{ /* catalogue link remains available */ }
      finally{if(!stopped)setDone(true);}
    }
    void load();
    return()=>{stopped=true;controller.abort();};
  },[scope,position,canonical,source.href]);

  useEffect(()=>{
    if(!resource?.inline)return;
    let stopped=false;
    let cleanup:(()=>Promise<void>)|undefined;
    // Official servers can disallow cross-origin PDF access; never proxy them or
    // put protected note assets in this viewer. Try the native PDF read instead.
    const timeout=window.setTimeout(()=>{
      if(!stopped){stopped=true;setMode("fallback");void cleanup?.().catch(()=>undefined);}
    },6000);
    void (async()=>{
      try{
        // Older Chromium and Safari lack newer collection APIs required by the modern PDF.js build.
        const pdf=await import("pdfjs-dist/legacy/build/pdf.mjs");
        if(stopped)return;
        pdf.GlobalWorkerOptions.workerSrc="/api/topic-practice/renderer?variant=legacy&v="+encodeURIComponent(pdf.version);
        const task=pdf.getDocument({url:resource.href.split("#")[0],withCredentials:false,stopAtErrors:true,useSystemFonts:true,
          enableXfa:false,useWasm:false,useWorkerFetch:false,maxImageSize:12_000_000,canvasMaxAreaInBytes:24_000_000});
        cleanup=()=>task.destroy();
        const loaded=await task.promise;
        if(!stopped){setDoc(loaded);setMode("pages");}
      }catch{if(!stopped)setMode("fallback");}
      finally{window.clearTimeout(timeout);}
    })();
    return()=>{stopped=true;window.clearTimeout(timeout);void cleanup?.().catch(()=>undefined);};
  },[resource]);

  const number = doc ? Math.min(page,doc.numPages) : page;
  useEffect(()=>{
    if(!doc || mode!=="pages")return;
    let stopped=false;
    let render:RenderTask|undefined;
    void (async()=>{
      try{
        const pdfPage=await doc.getPage(number);
        const element=canvas.current;
        if(!element||stopped)return;
        const natural=pdfPage.getViewport({scale:1});
        if(!Number.isFinite(natural.width+natural.height)||natural.width<1||natural.height<1)throw new Error();
        const viewport=pdfPage.getViewport({scale:Math.min(2,1700/natural.width,1900/natural.height)});
        element.width=Math.ceil(viewport.width);element.height=Math.ceil(viewport.height);
        render=pdfPage.render({canvas:element,viewport,background:"#fff"});
        await render.promise;
        pdfPage.cleanup();
        if(!stopped)setPainted(number);
      }catch{if(!stopped)setMode("fallback");}
    })();
    return()=>{stopped=true;render?.cancel();};
  },[doc,mode,number]);

  function go(value:number){
    const chosen=notebookPaperPage(value);
    if(chosen===undefined || doc&&chosen>doc.numPages)return;
    setPage(chosen);setSaved(0);
    try{saveNotebookReaderPage(window.localStorage,scope,position,chosen);}catch{ /* browser storage unavailable */ }
  }
  return <div className="grid min-w-0 gap-3" aria-label="Question paper reader">
    <header className="grid min-w-0 gap-1">
      <h3 className="flex items-center gap-2 break-words text-sm font-bold"><BookOpen size={16} aria-hidden="true"/>{source.title}</h3>
      <Link className="inline-flex min-h-11 items-center text-sm text-accent underline" href={canonical} prefetch={false}>Open paper in the archive</Link>
    </header>
    {!done?<p role="status" className="text-sm text-secondary">Finding the original question paper…</p>:
      !resource?<p role="status" className="text-sm text-secondary">This question paper couldn’t open here. Use the archive to find the original.</p>:
      !resource.inline?<DocumentLink className="text-sm text-accent underline" href={resource.href}>Open the question paper at the exam board</DocumentLink>:<>
        <div className="flex flex-wrap items-center gap-2">
          <DocumentLink href={pdfViewport(resource.href,number)} className="inline-flex min-h-11 items-center text-sm text-accent underline">Open PDF separately</DocumentLink>
          <button type="button" className={button} disabled={mode==="loading"} onClick={()=>{
            const link=notebookPaperReference(canonical,number);
            if(link&&onSave(link,source.title.replace(/ · PDF page \d+$/u,"")+" · PDF page "+number))setSaved(number);
          }}><Link2 size={15} aria-hidden="true"/>{saved===number?"Page reference saved":"Save page reference"}</button>
        </div>
        {mode==="loading"?<p role="status" className="text-sm text-secondary">Opening the PDF reader…</p>:<>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Question paper page controls">
            <button type="button" className={button} aria-label="Previous paper page" disabled={number===1} onClick={()=>go(number-1)}><ChevronLeft size={17} aria-hidden="true"/></button>
            <form className="flex items-center gap-1" onSubmit={event=>{event.preventDefault();go(Number(new FormData(event.currentTarget).get("paperPage")));}}>
              <input aria-label="Paper PDF page" className={button+" w-16 text-foreground"} type="number" name="paperPage" key={number} min={1} max={doc?.numPages??9999} step={1} required inputMode="numeric" defaultValue={number}/>
              <button type="submit" className={button}>Go</button>
            </form>
            <button type="button" className={button} aria-label="Next paper page" disabled={number>=(doc?.numPages??9999)} onClick={()=>go(number+1)}><ChevronRight size={17} aria-hidden="true"/></button>
            <span role="status" className="text-sm text-secondary">Page {number}{doc ? " of "+doc.numPages : ""}</span>
          </div>
          {mode==="pages"?<div className="max-h-[70dvh] overflow-auto rounded-lg bg-[var(--surface-strong)] p-1">
            {painted!==number&&<p role="status" className="p-2 text-sm text-secondary">Rendering page {number}…</p>}
            <canvas key={number} ref={canvas} role="img" aria-label={"Question paper, page "+number} style={{ visibility:painted===number?"visible":"hidden" }} className="mx-auto block h-auto w-full"/>
          </div>:<><p className="text-xs text-secondary">Use these page buttons to remember or save a page. Scrolling inside your browser’s PDF viewer won’t change the saved page.</p>
            <iframe key={number} src={pdfViewport(resource.href,number)} title="Official question paper PDF" referrerPolicy="no-referrer" className="block h-[min(65dvh,42rem)] w-full min-w-0 rounded-lg border border-[var(--surface-border)] bg-white"/>
          </>}
        </>}
      </>}
  </div>;
}
