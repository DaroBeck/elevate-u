"use client";

import {useAccountOwner} from "@/components/auth/AccountStatus";
import {NOTEBOOK_LIMITS} from "@/lib/notebook";
import {
  clearQuickNoteDraft, keepQuickNoteDraft, loadQuickNoteDraft, newQuickNoteDraft, quickNoteLength,
  quickNoteSubjectDefault, saveNotebookQuickNote, type QuickNoteDraft,
} from "@/lib/notebookQuickCapture";
import {notebookSubjectShelfTitle,type NotebookShelfSubject} from "@/lib/notebookSubjectShelves";
import {NotebookPen,X} from "lucide-react";
import Link from "next/link";
import {useEffect,useId,useRef,useState,useSyncExternalStore,type FormEvent} from "react";

const noSubscription=()=>()=>{};
const clientReady=()=>true;
const serverReady=()=>false;

export function QuickNoteCapture({scope,subjects}:{scope:string;subjects:readonly NotebookShelfSubject[]}){
  const owner=useAccountOwner();
  const hydrated=useSyncExternalStore(noSubscription,clientReady,serverReady);
  const ready=hydrated&&owner===scope;
  const opener=useRef<HTMLButtonElement>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const writing=useRef<HTMLTextAreaElement>(null);
  const id=useId();
  const [draft,setDraft]=useState<QuickNoteDraft>();
  const [open,setOpen]=useState(false);
  const [error,setError]=useState("");
  const [saved,setSaved]=useState<{id:string;folder:string}>();
  const visible=open&&ready;
  useEffect(()=>{
    const node=dialog.current, trigger=opener.current;
    if(!visible||!node)return;
    if(!node.open)node.showModal();
    writing.current?.focus({preventScroll:true});
    return ()=>{node.close();trigger?.focus({preventScroll:true});};
  },[visible]);

  function begin(){
    if(!ready)return;
    const query=new URLSearchParams(window.location.search);
    const inferred=quickNoteSubjectDefault(query.get("course")??query.get("subject")??query.get("revisionCourse"),subjects);
    setDraft(draft??loadQuickNoteDraft(scope)??newQuickNoteDraft(inferred));
    setError("");setSaved(undefined);setOpen(true);
  }
  function edit(next:Partial<QuickNoteDraft>){
    if(!draft)return;
    const changed={...draft,...next};
    setDraft(changed);
    keepQuickNoteDraft(scope,changed);
    setError("");
  }
  function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!draft||!ready)return;
    const result=saveNotebookQuickNote(scope,draft,subjects);
    if(!result.ok){setError(result.error);return;}
    clearQuickNoteDraft(scope,draft.id);
    const subject=subjects.find(s=>s.path===draft.coursePath);
    setSaved({id:result.noteId,folder:subject?notebookSubjectShelfTitle(subject):"General"});
    setDraft(undefined);setOpen(false);
  }

  const field="min-h-11 w-full rounded-lg border border-[var(--surface-border)] bg-[var(--color-primary)] px-3 py-2 text-sm";
  return <div className="mb-2 flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1">
    {saved&&<p role="status" className="min-w-0 max-w-full break-words text-xs text-secondary">
      Saved to {saved.folder}. <Link href={"/hub?view=notebook&noteId="+encodeURIComponent(saved.id)} scroll={false} className="whitespace-nowrap font-semibold text-accent underline">Open note</Link>
    </p>}
    <button type="button" ref={opener} className="hub-soft min-h-11 shrink-0" aria-haspopup="dialog" disabled={!ready} onClick={begin}>
      <NotebookPen size={16} aria-hidden="true"/>Quick note
    </button>
    {visible&&draft&&<dialog ref={dialog} aria-labelledby={id+"-title"} className="fixed inset-0 m-auto max-h-[90dvh] w-[min(29rem,calc(100%-1.5rem))] overflow-y-auto rounded-2xl border border-[var(--surface-border)] bg-[var(--color-primary-light)] p-4 text-foreground shadow-2xl backdrop:bg-black/55 sm:p-5"
      onCancel={event=>{event.preventDefault();setOpen(false);}}>
      <form className="space-y-3" onSubmit={submit} onKeyDown={event=>{
        if(event.key==="Enter"&&(event.metaKey||event.ctrlKey)){event.preventDefault();event.currentTarget.requestSubmit();}
      }}>
        <div className="flex items-center justify-between gap-2">
          <h2 id={id+"-title"} className="text-lg font-bold">Quick note</h2>
          <button type="button" className="hub-soft size-11 justify-center" aria-label="Close quick note" onClick={()=>setOpen(false)}><X size={17} aria-hidden="true"/></button>
        </div>
        <div className="space-y-1"><label htmlFor={id+"-note"} className="block text-sm font-semibold">Note</label><textarea id={id+"-note"} ref={writing} value={draft.body} onChange={event=>edit({body:event.target.value})} required maxLength={quickNoteLength} rows={5}
          className={field+" resize-y font-normal"} placeholder="Write something to remember…"/></div>
        <label className="block space-y-1 text-sm font-semibold">Title <span className="font-normal text-secondary">(optional)</span>
          <input type="text" maxLength={NOTEBOOK_LIMITS.title} value={draft.title} onChange={event=>edit({title:event.target.value})} className={field+" font-normal"} placeholder="Uses the first line if you leave it blank"/>
        </label>
        <label className="block space-y-1 text-sm font-semibold">Save to
          <select value={draft.coursePath} onChange={event=>edit({coursePath:event.target.value})} className={field+" font-normal"}>
            <option value="">General</option>
            {draft.coursePath&&!subjects.some(s=>s.path===draft.coursePath)&&<option value={draft.coursePath} disabled>Choose another shelf</option>}
            {subjects.map(s=><option key={s.path} value={s.path}>{notebookSubjectShelfTitle(s)}</option>)}
          </select>
        </label>
        {error&&<p role="alert" className="break-words text-sm text-secondary">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button className="hub-soft min-h-11" type="button" onClick={()=>setOpen(false)}>Close</button>
          <button className="hub-soft min-h-11 border-accent/40 bg-accent/15 font-semibold text-accent" type="submit" disabled={!draft.body.trim()}>Save note</button>
        </div>
      </form>
    </dialog>}
  </div>;
}
