"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { useActionState, useState } from "react";
import { ExternalLink } from "lucide-react";
import { publicReplacement, reportStates } from "@/lib/resourceInbox";
import { publishReplacement, updateReport, type StaffInboxResult } from "./actions";

const control="min-h-11 w-full rounded-xl border border-[var(--surface-border-strong)] bg-primary px-3 py-2 text-base";
const button="inline-flex min-h-11 items-center rounded-xl border border-[var(--surface-border-strong)] px-3 py-2 text-sm font-semibold hover:border-accent disabled:opacity-50";
export function Triage({id,status,note}:{id:string;status:string;note:string}){
  const [result,action,pending]=useActionState(updateReport.bind(null,id),null as StaffInboxResult);
  return <form action={action} className="grid gap-3">
    <label className="grid gap-1 text-sm font-semibold">Status
      <select name="status" className={control} defaultValue={status}>{reportStates.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
    </label>
    <label className="grid gap-1 text-sm font-semibold">Internal note
      <textarea name="note" rows={3} maxLength={1000} className={control} defaultValue={note} placeholder="What still needs checking?"/>
    </label>
    <button disabled={pending} className={button+" justify-self-start"}>{pending?"Saving…":"Save status and note"}</button>
    {result&&<p role={result.ok?"status":"alert"} className="text-sm">{result.message}</p>}
  </form>;
}

type LinkEvent={id:string;field:string;beforeUrl:string|null;afterUrl:string|null;operation:string;createdAt:string};
type LinkChoice={field:string;label:string;url?:string;override?:boolean};
export function RepairForm({id,docs,initialField,history}:{id:string;docs:LinkChoice[];initialField?:string;history?:LinkEvent[]}){
  const [result,action,pending]=useActionState(publishReplacement.bind(null,id),null as StaffInboxResult);
  const [field,setField]=useState(docs.some(doc=>doc.field===initialField)?initialField!:"");
  const [input,setInput]=useState("");
  const [opened,setOpened]=useState("");
  const [reviewed,setReviewed]=useState(false);
  const shown=docs.find(doc=>doc.field===field);
  const preview=publicReplacement(input);
  const current=publicReplacement(shown?.url) ?? (shown?.url && /^\/(?![\\/])/.test(shown.url)&&!shown.url.includes("\\")?shown.url:undefined);
  const revisions=history?.filter(row=>row.field===field);
  const latest=revisions?.[0];
  return <form action={action} className="grid gap-3">
    {docs.length===1&&shown?<div className="rounded-xl border border-[var(--surface-border)] p-3 text-sm"><input type="hidden" name="field" value={shown.field}/><strong>Reported file:</strong> {shown.label}</div>:
    <label className="grid gap-1 text-sm font-semibold">Choose the document
      <select className={control} name="field" required value={field} onChange={event=>{setField(event.target.value);setInput("");setOpened("");setReviewed(false);}}>
        <option value="">Choose a file</option>
        {docs.map(doc=><option key={doc.field} value={doc.field}>{doc.label}{doc.url?"":" (missing)"}</option>)}
      </select>
    </label>}
    {shown&&<div key={field} className="grid gap-3">
      <input type="hidden" name="current" value={shown.url??""}/>
      <input type="hidden" name="revision" value={latest?.id??""}/>
      <div className="grid gap-3 md:grid-cols-2" aria-label="Before and after link preview">
        <div className="min-w-0 rounded-xl border border-[var(--surface-border)] p-3 text-sm">
          <p className="font-semibold">Before · current {shown.label}</p>
          {current&&<DocumentLink href={current} className="inline-flex items-center gap-1 font-semibold text-accent underline">Open current file <ExternalLink size={14} aria-hidden="true"/></DocumentLink>}
          <p className="break-all text-xs text-secondary">{shown.url??"No current link"}</p>
        </div>
        <div className="min-w-0 rounded-xl border border-[var(--surface-border)] p-3 text-sm">
          <p className="font-semibold">After · proposed {shown.label}</p>
          <p className="break-all text-xs text-secondary">{preview??"Enter a public HTTPS URL below to preview the proposed link."}</p>
        </div>
      </div>
      <label className="grid gap-1 text-sm font-semibold">Replacement link
        <input className={control} type="url" name="url" maxLength={2048} value={input} onChange={event=>{setInput(event.target.value);setOpened("");setReviewed(false);}} placeholder="https://…"/>
      </label>
      {preview&&<div className="grid gap-2">
        <p className="text-sm text-secondary">Replacement host: <strong>{new URL(preview).hostname}</strong></p>
        <DocumentLink href={preview} className={button+" w-fit"} onClick={()=>{setOpened(preview);setReviewed(false);}}>Preview replacement <ExternalLink size={15} className="ml-2" aria-hidden="true"/></DocumentLink>
        {opened===preview&&<label key={opened} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="reviewed" value="yes" required className="size-4 accent-accent" checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/> I checked that this is the correct public file.</label>}
      </div>}
      <section className="rounded-xl border border-[var(--surface-border)] p-3 text-sm" aria-label="This file’s replacement history">
        <p className="font-semibold">This file’s history</p>
        {revisions?.length ? <ol className="mt-2 grid gap-2">
          {revisions.map(row=><li key={row.id} className="break-all text-xs text-secondary">
            <strong>{row.operation==="undo"?"Rollback":row.operation==="restore"?"Catalogue restore":"Replacement"}</strong>
            {" · "}{new Date(row.createdAt).toLocaleString("en-GB",{timeZone:"Europe/London"})}
            <p>Before: {row.beforeUrl??"No link"}</p><p>After: {row.afterUrl??"No link"}</p>
          </li>)}
        </ol>:<p className="text-xs text-secondary">{history?"No recorded changes for this file.":"History isn’t installed on this database. Existing inbox changes still work."}</p>}
        {latest&&latest.afterUrl===(shown.url??null)&&<div className="mt-2">
          <button className={button} type="submit" formNoValidate name="operation" value="undo" disabled={pending} onClick={e=>{if(!window.confirm("Restore the previous link shown in the latest history entry?"))e.preventDefault();}}>Undo latest change</button>
        </div>}
      </section>
      <div className="flex flex-wrap gap-2">
        <button className={button+" border-accent text-accent"} type="submit" name="operation" value="publish" disabled={pending||!preview||opened!==preview||!reviewed}>Publish replacement</button>
        {shown.override&&<button className={button} type="submit" formNoValidate name="operation" value="restore" disabled={pending} onClick={e=>{if(!window.confirm("Restore the original catalogue link and reopen this report?"))e.preventDefault();}}>Restore catalogue link</button>}
      </div>
    </div>}
    {result&&<p role={result.ok?"status":"alert"} className="text-sm">{result.message}</p>}
  </form>;
}
