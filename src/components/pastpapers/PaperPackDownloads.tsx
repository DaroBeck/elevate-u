"use client";

import { useState } from "react";
import { Download, FileArchive } from "lucide-react";
import { archiveSittingKey, compareArchiveSittings, isExamSitting } from "@/lib/paperPractice";
import { paperPackHref, type PackMode } from "@/lib/paperPack";
import { pastPaperKey, type PastPaper } from "@/lib/pastPapers";

const button = "inline-flex min-h-11 items-center gap-1.5 rounded-md px-1.5 text-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent";
export function PaperPackLink({ course, paper, questionsOnly = false }: { course:string; paper:PastPaper; questionsOnly?:boolean }) {
  const label = questionsOnly ? "Questions-only pack" : "Paper pack";
  return <a className={button} href={paperPackHref(course,"paper",pastPaperKey(paper),false,questionsOnly ? "questions" : "full")} aria-label={`Download ${label.toLowerCase()} for ${paper.title}, ${paper.session}`}>
    <Download className="size-3.5 shrink-0" aria-hidden="true" /> {label}
  </a>;
}

export function PaperPackDownloads({ course, papers, noSpoilers = false }: { course:string; papers:PastPaper[]; noSpoilers?:boolean }) {
  const [choice,setChoice] = useState("archive:");
  const [format,setFormat] = useState<PackMode>("full");
  const mode = noSpoilers ? "questions" : format;
  if (!papers.length) return null;
  const [kind,...selected] = choice.split(":");
  const scope = kind === "year" ? "year" : kind === "sitting" ? "sitting" : "archive";
  const value = selected.join(":");
  const years = [...new Set(papers.filter(p=>isExamSitting(archiveSittingKey(p))).map(p=>p.year))].sort((a,b)=>b-a);
  const sittings = [...new Set(papers.map(archiveSittingKey))].sort((a,b)=>compareArchiveSittings(a,b,"newest"));
  return <details className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3">
    <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold"><FileArchive className="size-4 text-accent" aria-hidden="true" /> Download paper packs</summary>
    <p className="mt-2 text-sm text-secondary">Each ZIP includes a manifest with file sizes where known, source links and which PDFs were included. Other public documents are linked only.</p>
    <div className="mt-3 flex flex-wrap items-end gap-2">
      <label className="grid gap-1 text-sm">Choose a sitting, year or full archive
        <select value={choice} onChange={e=>setChoice(e.target.value)} className="min-h-11 max-w-full rounded-lg border border-[var(--surface-border)] bg-primary px-3 text-base">
          <option value="archive:">Full archive</option>
          <optgroup label="Years">{years.map(year=><option key={year} value={`year:${year}`}>{year} · all sittings</option>)}</optgroup>
          <optgroup label="Individual sittings and materials">{sittings.map(sitting=><option key={sitting} value={`sitting:${sitting}`}>{sitting}</option>)}</optgroup>
        </select>
      </label>
      <label className="grid gap-1 text-sm">Pack contents
        <select value={mode} onChange={e=>setFormat(e.target.value==="questions" ? "questions" : "full")} disabled={noSpoilers}
          className="min-h-11 max-w-full rounded-lg border border-[var(--surface-border)] bg-primary px-3 text-base">
          <option value="full" hidden={noSpoilers}>Full pack (may contain answers)</option>
          <option value="questions">Questions only (no spoilers)</option>
        </select>
      </label>
      <a className={button} href={paperPackHref(course,scope,value,false,mode)}>Download {mode==="questions" ? "questions-only ZIP" : "full ZIP"}</a>
      <a className={button} href={paperPackHref(course,scope,value,true,mode)}>Download file manifest</a>
    </div>
    {mode==="questions" && <p className="mt-2 text-sm text-secondary">Question-paper PDFs only. Inserts and other supporting documents are not included.</p>}
  </details>;
}
