"use client";

import { useState } from "react";
import { NotebookPen } from "lucide-react";
import { notebookPaperCaptureHref, writeNotebookPaperCapture } from "@/lib/notebookPaperCapture";

export function SavePaperToNotebook({capture,className,label,scope}:{
  capture:()=>Parameters<typeof writeNotebookPaperCapture>[0]; className:string; label:string; scope?:string;
}) {
  const [status,setStatus]=useState("");
  const [pending,setPending]=useState(false);
  function save() {
    const result=writeNotebookPaperCapture(capture(),scope);
    if(result.ok){window.location.assign(notebookPaperCaptureHref);return;}
    setPending(result.reason==="pending");
    setStatus(result.reason==="pending" ? "You already have paper work waiting to open in My Notebook."
      : "Couldn’t transfer this work. Your current attempt is unchanged; download a copy if needed.");
  }
  return <>
    <button type="button" className={className} onClick={save}><NotebookPen className="size-4 shrink-0" aria-hidden="true"/>{label}</button>
    {status&&<p role="status" className="text-xs text-secondary">{status} {pending&&<a className="text-accent underline" href={notebookPaperCaptureHref}>Open My Notebook</a>}</p>}
  </>;
}
