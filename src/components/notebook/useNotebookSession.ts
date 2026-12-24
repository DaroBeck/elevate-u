"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { initialNotebookState, type NotebookState } from "@/lib/notebook";
import { loadNotebook, notebookStorageKeys, saveNotebook } from "@/lib/notebookStorage";
import { registerNotebookQuickWriter } from "@/lib/notebookQuickCapture";

export type NotebookSaveStatus =
  | { kind:"loading"|"saved"|"dirty"|"recovered" }
  | { kind:"error"; message:string; cannotLoad?:boolean };

export function useNotebookSession(scope:string) {
  const [state,setState]=useState<NotebookState>();
  const [externalVersion,setExternalVersion]=useState(0);
  const [status,setStatus]=useState<NotebookSaveStatus>({kind:"loading"});
  const stateRef=useRef<NotebookState|undefined>(undefined);
  const revision=useRef(0);
  const pending=useRef(false);
  const tick=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);

  const refresh=useCallback(()=>{
    const result=loadNotebook(scope);
    if(!result.ok){
      setStatus({kind:"error",message:result.error,cannotLoad:!stateRef.current});
      return;
    }
    clearTimeout(tick.current);
    if(stateRef.current&&revision.current===result.revision&&!pending.current)return;
    pending.current=false;
    revision.current=result.revision;
    stateRef.current=result.state ?? initialNotebookState();
    setExternalVersion(v=>v+1);
    setState(stateRef.current);
    setStatus({kind:result.recovered?"recovered":"saved"});
  },[scope]);

  const flush=useCallback((quiet=false)=>{
    clearTimeout(tick.current);
    const active=stateRef.current;
    if(!pending.current || !active)return true;
    const result=saveNotebook(active,scope,revision.current);
    if(!result.ok){
      if(!quiet)setStatus({kind:"error",message:result.error});
      return false;
    }
    pending.current=false;
    revision.current=result.revision;
    if(!quiet)setStatus({kind:"saved"});
    return true;
  },[scope]);

  useEffect(()=>{
    const frame=requestAnimationFrame(refresh);
    const hide=()=>{flush(true);};
    const show=()=>{if(!pending.current)refresh();};
    const warn=(e:BeforeUnloadEvent)=>{if(!flush(true)){e.preventDefault();e.returnValue="";}};
    // Next's same-tab links do not trigger beforeunload. Block the leaving click
    // when a conflict or storage refusal would otherwise strand the open draft.
    const guardLink=(e:MouseEvent)=>{
      if(!pending.current||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||!(e.target instanceof Element))return;
      const anchor=e.target.closest<HTMLAnchorElement>("a[href]");
      if(!anchor||anchor.hasAttribute("download")||(anchor.target&&anchor.target!=="_self")||anchor.getAttribute("href")?.startsWith("#"))return;
      if(!flush()){e.preventDefault();e.stopPropagation();}
    };
    document.addEventListener("click",guardLink,true);
    window.addEventListener("pagehide",hide);
    window.addEventListener("beforeunload",warn);
    window.addEventListener("focus",show);
    const storage=(e:StorageEvent)=>{if(e.key===notebookStorageKeys(scope).key&&!pending.current)refresh();};
    window.addEventListener("storage",storage);
    return ()=>{
      cancelAnimationFrame(frame);
      document.removeEventListener("click",guardLink,true);
      window.removeEventListener("pagehide",hide);
      window.removeEventListener("beforeunload",warn);
      window.removeEventListener("focus",show);
      window.removeEventListener("storage",storage);
      flush(true);
    };
  },[refresh,flush,scope]);

  // Used by portable restores: apply to the visible workspace only after the
  // browser accepted the complete note snapshot. Existing draft edits flush first.
  const commit=useCallback((next:(latest:NotebookState)=>NotebookState,options?:{forgetPrevious?:boolean})=>{
    if(!stateRef.current||!flush())return false;
    // A clean tab can receive another tab's localStorage write before the
    // asynchronous storage event reaches React. Never run a visible action
    // against a stale snapshot or merely replay a closure against a new page.
    const latest=loadNotebook(scope);
    if(!latest.ok){setStatus({kind:"error",message:latest.error});return false;}
    if(latest.revision!==revision.current){
      revision.current=latest.revision;
      stateRef.current=latest.state;
      setState(latest.state);
      setExternalVersion(v=>v+1);
      setStatus({kind:"error",message:"This notebook changed in another tab. The latest saved pages are open; check the page before trying again."});
      return false;
    }
    const candidate=next(stateRef.current);
    if(candidate===stateRef.current)return true;
    const result=saveNotebook(candidate,scope,revision.current,undefined,options);
    if(!result.ok){setStatus({kind:"error",message:result.error});return false;}
    revision.current=result.revision;
    stateRef.current=candidate;
    setState(candidate);
    setStatus({kind:"saved"});
    return true;
  },[flush,scope]);
  function update(next:(latest:NotebookState)=>NotebookState, immediate=false) {
    if(immediate)return commit(next);
    if(!stateRef.current)return false;
    const changed=next(stateRef.current);
    if(changed===stateRef.current)return true;
    stateRef.current=changed;
    setState(changed);
    pending.current=true;
    setStatus(s=>s.kind==="error"?s:{kind:"dirty"});
    clearTimeout(tick.current);
    tick.current=setTimeout(()=>flush(),650);
    return true;
  }
  useEffect(()=>registerNotebookQuickWriter(scope,commit),[scope,commit]);
  return {state,status,update,commit,flush,refresh,externalVersion};
}
