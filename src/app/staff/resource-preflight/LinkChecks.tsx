"use client";
import { useState } from "react";
import { checkPreflightLinks } from "./actions";
import type { LinkHealth } from "@/lib/resourcePreflight";
export default function LinkChecks({route,total}:{route:string;total:number}) {
  const [records,setRecords]=useState<LinkHealth[]>([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function run(reset=false) {
    if(busy)return;
    setBusy(true);setError("");
    try{
      const result=await checkPreflightLinks(route,reset?0:records.length);
      setRecords(previous=>reset?result.result:[...previous,...result.result]);
    }catch{setError("Check could not complete. No source marked as broken.");}
    finally{setBusy(false);}
  }
  return <section className="space-y-3 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
    <h2 className="text-xl font-bold">Source link preflight</h2>
    <p className="text-sm text-secondary">Checks existing catalogue links in batches of ten, using direct allowlisted publisher PDFs only. Redirects, rate limits and access blocks are not broken-link evidence. It does not fetch any uploaded URL.</p>
    <div className="flex flex-wrap items-center gap-3"><button disabled={busy||records.length>=total} onClick={()=>run()} className="min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-primary disabled:opacity-50">{busy?"Checking…":records.length?"Check next ten":"Check first ten"}</button>
      {records.length>0&&<button className="min-h-11 text-sm font-semibold text-accent underline" disabled={busy} onClick={()=>run(true)}>Restart checks</button>}
      <span className="text-sm text-secondary">{records.length}/{total} listed links checked</span></div>
    {error&&<p role="alert">{error}</p>}
    {records.length>0&&<><p className="text-sm font-semibold">{records.filter(r=>r.state==="missing").length} missing · {records.filter(r=>r.state==="reachable").length} reachable · {records.filter(r=>r.state==="unavailable").length} blocked/unavailable · {records.filter(r=>r.state==="unverified").length} unverified</p><ul className="max-h-96 space-y-2 overflow-y-auto">{records.map((r,i)=><li key={i} className="rounded-lg border border-[var(--surface-border)] p-2 text-sm"><strong>{r.label}</strong><br/><span className="break-all text-xs text-secondary">{r.url}</span><br/>{r.detail}</li>)}</ul></>}
  </section>;
}
