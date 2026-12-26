"use client";
import { useRef, useState } from "react";
import { bankDigest, digest, reviewBulkRelease, type BulkBank, type BulkReview } from "@/lib/questionBankBulkRelease";
import { createReleaseZip, cropZipLimits, readValidatedZip, webpSize } from "@/lib/questionBankBulkZip";

const input="min-h-11 w-full rounded-xl border border-[var(--surface-border)] bg-primary px-3 py-2 text-sm";
const button="min-h-11 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-primary disabled:opacity-50";
const indexMax=16*1024**2;
const download=(blob:Blob,name:string)=>{
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30_000);
};
type Prepared={review:BulkReview; index:Uint8Array<ArrayBuffer>; zip:Uint8Array<ArrayBuffer>; manifest:Uint8Array<ArrayBuffer>};
export default function BulkRelease({route,baseline,topics}:{route:string;baseline:BulkBank;topics:Record<string,string[]>}) {
  const [index,setIndex]=useState<File>();
  const [zip,setZip]=useState<File>();
  const [state,setState]=useState<Prepared>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [confirmed,setConfirmed]=useState(false);
  const generation=useRef(0);
  function reset(){generation.current++;setBusy(false);setState(undefined);setError("");setConfirmed(false);}
  async function inspect(){
    if(!index||!zip)return;
    const current=++generation.current;
    setBusy(true);setError("");setConfirmed(false);setState(undefined);
    try{
      if(index.size>indexMax||zip.size>cropZipLimits.archive||!index.size||!zip.size)throw new Error("Index must be at most 16 MB, ZIP at most 64 MB, both non-empty.");
      const indexBytes=new Uint8Array(await index.arrayBuffer()), zipBytes=new Uint8Array(await zip.arrayBuffer());
      const candidate:unknown=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(indexBytes));
      const entries=await readValidatedZip(zipBytes);
      const review=reviewBulkRelease(baseline,candidate,entries,topics);
      // Decode every actual image too; dimensions read from headers alone
      // cannot prove the compressed pixel data is valid.
      if(!review.issues.some(i=>i.severity==="block")){
        for(const item of entries){
          if(current!==generation.current)return;
          try{
            const image=await createImageBitmap(new Blob([item.bytes],{type:"image/webp"}));
            const dimensions=webpSize(item.bytes);
            const matches=dimensions?.[0]===image.width&&dimensions[1]===image.height;
            image.close();
            if(!matches)throw new Error("Dimension mismatch");
          }catch{review.issues.push({route,question:item.name,severity:"block",message:"Browser could not decode this WebP or its dimensions differ."});}
        }
      }
      if(current!==generation.current)return;
      const manifest=new TextEncoder().encode(JSON.stringify({format:"elevateu-bank-release-v1",route,baseline:await bankDigest(baseline),indexSHA256:await digest(indexBytes),zipSHA256:await digest(zipBytes),counts:{added:review.added,changed:review.changed,removed:review.removed,imagesNew:review.imagesNew,imagesReplace:review.imagesReplace},reviewedAt:new Date().toISOString()},null,2));
      if(current===generation.current)setState({review,index:indexBytes,zip:zipBytes,manifest});
    }catch(e){if(current===generation.current)setError(e instanceof Error?e.message:"Could not validate the upload.");}
    finally{if(current===generation.current)setBusy(false);}
  }
  const review=state?.review, blockers=review?.issues.filter(i=>i.severity==="block").length??0, warnings=review?.issues.filter(i=>i.severity==="review").length??0;
  return <section className="space-y-4 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-5">
    <header><h2 className="text-xl font-bold">Bulk question-bank release</h2><p className="mt-1 text-sm text-secondary">Choose a replacement <strong>JSON bank index</strong> for this exact bank and a ZIP containing only the new or corrected WebP crops. Files are read in your browser and never uploaded to an unconfigured service. All existing routes sharing the crop prefix stay together.</p></header>
    <button type="button" className="min-h-11 font-semibold text-accent underline underline-offset-4" onClick={()=>download(new Blob([JSON.stringify(baseline,null,2)],{type:"application/json"}),"current-bank-index.json")}>Download current index as starting point</button>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm font-semibold">Updated index (.json)<input className={input} type="file" accept=".json,application/json" disabled={busy} onChange={e=>{reset();setIndex(e.target.files?.[0]);}}/></label>
      <label className="grid gap-1 text-sm font-semibold">New images (.zip)<input className={input} type="file" accept=".zip,application/zip" disabled={busy} onChange={e=>{reset();setZip(e.target.files?.[0]);}}/></label>
    </div>
    <p className="text-xs text-secondary">Limits: 16 MB index, 64 MB ZIP, 192 MB expanded image data; 7,500 flat image filenames. No folders, arbitrary patches, executable files, new unverified source editions or silent deletions.</p>
    <button className={button} disabled={!index||!zip||busy} onClick={inspect}>{busy?"Checking index and decoding images…":"Validate and compare"}</button>
    {error&&<p role="alert" className="rounded-lg border border-red-500/50 p-3 text-sm">{error}</p>}
    {review&&<div className="space-y-3" aria-live="polite">
      <h3 className="font-bold">Before / after</h3>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.entries({"Added questions":review.added,"Changed questions":review.changed,"Removed questions":review.removed,"Unchanged questions":review.unchanged,"New images":review.imagesNew,"Existing images replaced":review.imagesReplace,"Blocking issues":blockers,"Review notes":warnings}).map(([label,count])=><div key={label} className="rounded-lg border border-[var(--surface-border)] p-2"><dt className="text-xs text-secondary">{label}</dt><dd className="text-xl font-bold">{count.toLocaleString("en-GB")}</dd></div>)}</dl>
      {review.changes.length>0&&<details><summary className="cursor-pointer font-semibold">Changed identities ({review.changes.length})</summary><ul className="max-h-72 space-y-1 overflow-y-auto text-xs">{review.changes.slice(0,200).map((c,i)=><li key={c.route+c.id+i} className="break-all border-b border-[var(--surface-border)] py-1">{c.kind}: {c.id}{c.fields.length?" · "+c.fields.join(", "):""}</li>)}</ul></details>}
      {review.issues.length>0&&<ul className="max-h-80 space-y-2 overflow-y-auto">{review.issues.slice(0,200).map((i,n)=><li className="break-words rounded-lg border border-[var(--surface-border)] p-2 text-sm" key={n}><strong>{i.severity==="block"?"Blocked":"Review"} · {i.question}</strong><br/>{i.message}</li>)}</ul>}
      {(review.changes.length>200||review.issues.length>200)&&<button className="min-h-11 text-sm font-semibold text-accent underline" onClick={()=>download(new Blob([JSON.stringify(review,null,2)],{type:"application/json"}),"bank-review-report.json")}>Download full report (first 200 entries shown)</button>}
      {blockers===0&&<div className="space-y-2 rounded-xl border border-accent/40 p-3">
        <p className="text-sm font-semibold">Ready to stage, not published</p>
        <p className="text-sm text-secondary">The validated bundle contains the exact index, ZIP and a fingerprint of the baseline. Hosting and repository publication require the configured release environment; this browser cannot write to GitHub or R2. One bundle replaces separate manual transfers.</p>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={event=>setConfirmed(event.target.checked)}/>I reviewed the change list and any warnings. I have permission to use these images.</label>
        <button className={button} disabled={!confirmed} onClick={()=>state&&download(createReleaseZip([{name:"release.json",bytes:state.manifest},{name:"index.json",bytes:state.index},{name:"new-images.zip",bytes:state.zip}]),"elevateu-bank-release.zip")}>Download validated release bundle</button>
      </div>}
    </div>}
  </section>;
}
