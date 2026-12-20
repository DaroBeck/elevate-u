"use client";

import { useAccountOwner } from "@/components/auth/AccountStatus";
import { NOTEBOOK_STUDY_CAPTURE_URL, stageNotebookStudyCapture, type NotebookStudyCaptureInput } from "@/lib/notebookStudyCapture";
import { NotebookPen } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

const noSubscription=()=>()=>{};
const inBrowser=()=>true;
const renderingOnServer=()=>false;

export function NotebookStudyCaptureButton({capture,children,className,ariaLabel,disabled=false}:{
  capture:NotebookStudyCaptureInput; children:string; className?:string; ariaLabel?:string; disabled?:boolean;
}) {
  const scope=useAccountOwner();
  const ready=useSyncExternalStore(noSubscription,inBrowser,renderingOnServer);
  const router=useRouter();
  const [error,setError]=useState("");
  const [pending,setPending]=useState(false);
  function open() {
    const result=stageNotebookStudyCapture(capture,scope);
    if(!result.ok){setError(result.error);setPending("pending" in result&&result.pending===true);return;}
    setError("");router.push(NOTEBOOK_STUDY_CAPTURE_URL);
  }
  return <div className="grid max-w-full justify-items-start gap-1">
    <button type="button" className={className} disabled={disabled||!ready||scope===null} aria-label={ariaLabel} onClick={open}>
      <NotebookPen size={16} aria-hidden="true"/>{children}
    </button>
    {error&&<p role="alert" className="max-w-full break-words text-sm text-secondary">{error} {pending&&<Link href={NOTEBOOK_STUDY_CAPTURE_URL} className="underline text-accent" prefetch={false}>Open My Notebook</Link>}</p>}
  </div>;
}
