"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { addStudyMistake, findStudyMistake } from "@/components/study/studyStorage";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { PaperPdfView } from "@/components/pastpapers/PaperPdfView";
import { getStudyAccountScope } from "@/lib/accountStudyScope";
import { cleanPaperHref } from "@/lib/cleanRetry";
import { mistakeReviewHref } from "@/lib/paperQuestionRetry";
import { officialPaperLink } from "@/lib/studyWorkspace";
import { cleanPaperCorrections, correctionPaperTarget, paperCorrectionLength, paperCorrectionLimit, type NotebookPaperCorrection } from "@/lib/notebookPaperCorrections";
import type { NotebookPaperCapture } from "@/lib/notebookPaperCapture";

const button="min-h-11 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold text-accent hover:bg-accent/10";
const field="min-h-11 w-full rounded-lg border border-[var(--surface-border)] bg-primary p-2";
export function NotebookPaperCorrections({scope,work,corrections=[],onSaveCorrections,originalWork}:{
  scope:string;work:NotebookPaperCapture;corrections?:NotebookPaperCorrection[];originalWork?:ReactNode;
  onSaveCorrections:(value:NotebookPaperCorrection[])=>boolean|void;
}) {
  const target=correctionPaperTarget(work.source.href);
  const accountOwner=useAccountOwner();
  const [question,setQuestion]=useState("");
  const [original,setOriginal]=useState("");
  const [text,setText]=useState("");
  const [editing,setEditing]=useState<string>();
  const [status,setStatus]=useState("");
  const [retryLink,setRetryLink]=useState<string>();
  const [loading,setLoading]=useState(false);
  const [paper,setPaper]=useState<{href:string;inline:boolean}>();
  async function loadPaper() {
    if(!target)return;
    setLoading(true);setStatus("");
    try {
      const response=await fetch("/api/papers/notebook-question?"+new URLSearchParams({source:target.href}));
      if(!response.ok)throw new Error();
      const result=await response.json();
      const href=officialPaperLink(result.href);
      if(!href)throw new Error();
      setPaper({href,inline:result.inline===true&&/\.pdf(?:$|#)/i.test(href)});
    }catch{setStatus("The question paper couldn't open here. Use the original archive link.");}
    finally{setLoading(false);}
  }
  function save() {
    const id=editing??crypto.randomUUID();
    const row={id,question,text,...(original!==""&&{responseIndex:Number(original)})};
    const next=cleanPaperCorrections(editing?corrections.map(c=>c.id===id?row:c):[...corrections,row]);
    if(!next||!text.trim()){setStatus("Enter a question and a correction within the displayed limits.");return;}
    if(onSaveCorrections(next)===false){setStatus("Couldn’t save this correction. Your draft is still here.");return;}
    setEditing(undefined);setQuestion("");setText("");setOriginal("");setStatus("Correction saved separately from the original work.");
  }
  function retry(row:NotebookPaperCorrection) {
    setRetryLink(undefined);
    const owner=getStudyAccountScope();
    if(accountOwner!==scope||owner&&owner!==scope){setStatus("Switch back to this notebook’s account to add a retry.");return;}
    if(!target){setStatus("This saved work has no exact paper link to retry.");return;}
    const href=cleanPaperHref(target.archive,target.key);
    if(!href){setStatus("This exact paper couldn't be added to the Mistake Bank.");return;}
    const input={title:"Retry "+row.question+" · "+work.source.title,subject:"Past-paper corrections",
      question:row.question,notes:"",href,paperUrl:paper?.href,paperRetry:true};
    const ok=addStudyMistake(input);
    if(ok)setRetryLink(mistakeReviewHref(findStudyMistake(input)?.id));
    setStatus(ok?"Ready in your Mistake Bank. Your correction stays in this notebook.":"Couldn’t add this retry. The correction is still saved.");
  }
  return <div className="rounded-xl border border-[var(--surface-border)] p-3">
    <div className="grid min-w-0 gap-4 xl:grid-cols-2">
      <section className="min-w-0 space-y-2" aria-label="Original question paper">
        <h4 className="font-semibold">Original question paper</h4>
        <Link className="block text-accent underline" href={target?.href??work.source.href} prefetch={false}>Open original paper in the archive</Link>
        {!paper&&target&&<button type="button" className={button} disabled={loading} onClick={loadPaper}>{loading?"Opening…":"Show question paper beside corrections"}</button>}
        {paper&&<DocumentLink href={paper.href} className="block text-accent underline">Open original question paper in browser</DocumentLink>}
        {paper?.inline&&<div className="flex min-h-[27rem] flex-col"><PaperPdfView url={paper.href} label="Original question paper"/></div>}
        {paper&&!paper.inline&&<p className="text-sm text-secondary">This question paper opens on its publisher’s site.</p>}
      </section>
      <section className="min-w-0 space-y-3" aria-label="Original answers and corrections">
        <h4 className="font-semibold">My original answers and drawings</h4>
        {originalWork}
        <details className="space-y-3">
        <summary className="min-h-11 cursor-pointer font-semibold">Correct this attempt</summary>
        <p className="text-sm text-secondary">Corrections are stored separately. Your original answers and drawings stay unchanged.</p>
        {corrections.map(row=><article key={row.id} className="space-y-2 rounded-lg border border-[var(--surface-border)] p-3">
          <h5 className="font-semibold">{row.question}</h5><p className="whitespace-pre-wrap break-words text-sm">{row.text}</p>
          <div className="flex flex-wrap gap-2">
            <button className={button} type="button" onClick={()=>{setEditing(row.id);setQuestion(row.question);setText(row.text);setOriginal(row.responseIndex?.toString()??"");}}>Edit correction</button>
            {target&&<button className={button} type="button" onClick={()=>retry(row)}>Add question to Mistake Bank</button>}
          </div>
        </article>)}
        {(editing||corrections.length<paperCorrectionLimit)&&<div className="space-y-2">
          <label className="block text-sm">Relate to saved working (optional)
            <select className={field} value={original} onChange={event=>{
              const value=event.target.value;setOriginal(value);
              if(value&&!question.trim())setQuestion((work.responses[Number(value)]?.label??"").slice(0,40));
            }}>
              <option value="">Choose an original response</option>
              {work.responses.map((row,i)=><option key={i} value={i}>{row.label}{row.page?" · page "+row.page:""}</option>)}
            </select>
          </label>
          <label className="block text-sm">Question or part <input className={field} maxLength={40} placeholder="e.g. 4(b)" value={question} onChange={e=>setQuestion(e.target.value)}/></label>
          <label className="block text-sm">Correction <textarea className={field} maxLength={paperCorrectionLength} rows={4} value={text} onChange={e=>setText(e.target.value)}/></label>
          <button className={button} type="button" onClick={save}>Save correction</button>
        </div>}
        </details>
      </section>
    </div>
    {status&&<p className="mt-2 text-sm text-secondary" role="status">{status}{retryLink&&<> <Link href={retryLink} className="font-semibold text-accent underline">Open this retry in Mistake Bank</Link></>}</p>}
  </div>;
}
