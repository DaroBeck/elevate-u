"use client";

import { useEffect, useRef, useState } from "react";

export function TopicPracticePdfReader({href,label}:{href:string;label:string}) {
  const pages=useRef<HTMLDivElement>(null);
  const [status,setStatus]=useState<"loading"|"ready"|"fallback">("loading");
  useEffect(()=>{
    const container=pages.current;
    let stopped=false;
    const aborter=new AbortController();
    let destroy:(()=>Promise<void>)|undefined;
    void (async()=>{
      try{
        const [pdfjs,response]=await Promise.all([import("pdfjs-dist"),fetch(href,{signal:aborter.signal})]);
        if(stopped)return;
        if(!response.ok)throw new Error("PDF unavailable");
        pdfjs.GlobalWorkerOptions.workerSrc="/api/topic-practice/renderer?v="+encodeURIComponent(pdfjs.version);
        const task=pdfjs.getDocument({data:new Uint8Array(await response.arrayBuffer()),useSystemFonts:true,stopAtErrors:true});
        destroy=()=>task.destroy();
        const pdf=await task.promise;
        if(stopped)return;
        for(let number=1;number<=pdf.numPages;number++){
          const page=await pdf.getPage(number);
          if(stopped)return;
          const viewport=page.getViewport({scale:1.85});
          const canvas=document.createElement("canvas");
          canvas.width=Math.ceil(viewport.width);
          canvas.height=Math.ceil(viewport.height);
          canvas.className="mx-auto block h-auto w-full max-w-[750px] bg-white shadow-sm";
          canvas.setAttribute("role","img");
          canvas.setAttribute("aria-label",label+", page "+number);
          await page.render({canvas,viewport,background:"#fff"}).promise;
          if(stopped)return;
          container?.append(canvas);
          page.cleanup();
        }
        if(!stopped)setStatus("ready");
      }catch{
        if(!stopped){container?.replaceChildren();setStatus("fallback");}
      }
    })();
    return ()=>{stopped=true;aborter.abort();container?.replaceChildren();void destroy?.().catch(()=>undefined);};
  },[href,label]);
  return <>
    {status==="loading" && <p className="p-5 text-sm text-secondary" role="status">Loading PDF…</p>}
    <div ref={pages} className={status==="ready"?"max-h-[70dvh] space-y-3 overflow-y-auto bg-[var(--surface-strong)] p-2":"hidden"} tabIndex={status==="ready"?0:undefined} aria-label={label+" PDF pages"}/>
    {status==="fallback" && <iframe src={href+"#view=FitH"} title={label+" PDF"} className="block h-[65dvh] min-h-96 w-full border-0 bg-white" />}
  </>;
}
