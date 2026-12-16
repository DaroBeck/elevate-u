"use client";

import { useState } from "react";
import { Download, FileArchive } from "lucide-react";
import { archiveSittingKey, compareArchiveSittings, isExamSitting } from "@/lib/paperPractice";
import { paperPackHref } from "@/lib/paperPack";
import { pastPaperKey, type PastPaper } from "@/lib/pastPapers";

const button = "inline-flex min-h-11 items-center gap-1.5 rounded-md px-1.5 text-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent";
export function PaperPackLink({ course, paper }: { course:string; paper:PastPaper }) {
  return <a className={button} href={paperPackHref(course,"paper",pastPaperKey(paper))} aria-label={`Download paper pack for ${paper.title}, ${paper.session}`}>
    <Download className="size-3.5 shrink-0" aria-hidden="true" /> Paper pack
  </a>;
}

export function PaperPackDownloads({ course, papers }: { course:string; papers:PastPaper[] }) {
  const [choice,setChoice] = useState("archive:");
  if (!papers.length) return null;
  const [kind,...selected] = choice.split(":");
  const scope = kind === "year" ? "year" : kind === "sitting" ? "sitting" : "archive";
  const value = selected.join(":");
  const years = [...new Set(papers.filter(p=>isExamSitting(archiveSittingKey(p))).map(p=>p.year))].sort((a,b)=>b-a);
  const sittings = [...new Set(papers.map(archiveSittingKey))].sort((a,b)=>compareArchiveSittings(a,b,"newest"));
  return <details className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3">
    <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold"><FileArchive className="size-4 text-accent" aria-hidden="true" /> Download paper packs</summary>
    <p className="mt-2 text-sm text-secondary">Packs include available ElevateU-hosted PDFs. The file list has links for documents hosted elsewhere or too large to include.</p>
    <div className="mt-3 flex flex-wrap items-end gap-2">
      <label className="grid gap-1 text-sm">Choose a sitting, year or full archive
        <select value={choice} onChange={e=>setChoice(e.target.value)} className="min-h-11 max-w-full rounded-lg border border-[var(--surface-border)] bg-primary px-3 text-base">
          <option value="archive:">Full archive</option>
          <optgroup label="Years">{years.map(year=><option key={year} value={`year:${year}`}>{year} · all sittings</option>)}</optgroup>
          <optgroup label="Individual sittings and materials">{sittings.map(sitting=><option key={sitting} value={`sitting:${sitting}`}>{sitting}</option>)}</optgroup>
        </select>
      </label>
      <a className={button} href={paperPackHref(course,scope,value)}>Download ZIP</a>
      <a className={button} href={paperPackHref(course,scope,value,true)}>Download file list</a>
    </div>
  </details>;
}
