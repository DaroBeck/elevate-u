"use client";
import Link from "next/link";
import {useEffect,useState} from "react";

type Item={id:string;ref:string;href:string};
export function FinishedPaperBankLinks({archive,source}:{archive:string;source:string}) {
  const [rows,setRows]=useState<Item[]|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/hub/paper-question-bank?"+new URLSearchParams({course:"/"+archive,source}),{signal:controller.signal})
      .then(r=>{if(!r.ok)throw Error("Unavailable");return r.json();})
      .then(items=>{if(!controller.signal.aborted)setRows(items);})
      .catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>controller.abort();
  },[archive,source]);
  return <details className="rounded-lg border border-[var(--surface-border)] p-3">
    <summary className="min-h-11 cursor-pointer font-semibold">Retry a question in Question Bank</summary>
    {failed?<p className="text-sm text-secondary">Couldn’t check this paper’s index. Try again later.</p>:rows===null?<p className="text-sm text-secondary">Finding indexed questions…</p>:rows.length?<nav aria-label="Retry indexed questions" className="flex flex-wrap gap-2">
      {rows.map(row=><Link prefetch={false} key={row.id} href={row.href} className="inline-flex min-h-11 items-center rounded-lg border border-[var(--surface-border)] px-3 text-sm hover:border-accent focus-visible:outline-2 focus-visible:outline-accent">Q{row.ref}</Link>)}
    </nav>:<p className="text-sm text-secondary">No exact indexed match for this paper yet. <Link className="text-accent underline" href={"/"+archive+"/question-bank"}>Browse this subject’s questions</Link>.</p>}
    {!!rows?.length&&<p className="mt-2 text-xs text-secondary">Each link starts a fresh retry of that original question, without spoilers.</p>}
  </details>;
}
