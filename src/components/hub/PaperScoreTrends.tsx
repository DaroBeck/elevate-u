"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import Link from "next/link";
import { BarChart3, ExternalLink } from "lucide-react";
import { useState } from "react";
import type { SubjectPaperProgress } from "@/lib/paperChecklist";
import type { StudySubject } from "@/lib/studyWorkspace";
import { nextVerifiedBoundary, paperScoreGroups, paperScorePercent } from "@/lib/paperScoreTrends";

export function PaperScoreTrends({subjects,progress}:{subjects:readonly StudySubject[];progress:Readonly<Record<string,SubjectPaperProgress>>}) {
  const [selection,setSelection]=useState("");
  const scored=subjects.filter(s=>progress[s.path.slice(1)]?.scores.length);
  const subject=scored.find(s=>s.path===selection)??scored[0];
  const archive=subject?.path.slice(1)??"";
  const groups=paperScoreGroups(progress[archive]?.scores??[]);
  return <section className="hub-card min-w-0 p-4 sm:p-5" aria-labelledby="paper-score-trends">
    <div className="flex items-center gap-2"><BarChart3 size={17} className="text-accent" aria-hidden="true"/><h3 id="paper-score-trends" className="font-bold">Paper score trends</h3></div>
    <p className="mt-1 text-sm text-secondary">See your saved marks by subject and tier. Where there’s a verified boundary for that exact paper, see how many more marks it would have taken. This isn’t a predicted grade.</p>
    {!subject?<p className="mt-3 rounded-xl bg-[var(--surface-strong)] p-3 text-sm text-secondary">Record a score on a subject’s Past Papers page to start.</p>:<>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <label className="grid min-w-0 max-w-full gap-1 text-xs font-semibold text-secondary">Subject
          <select value={subject.path} onChange={e=>setSelection(e.target.value)} className="w-full min-h-11 rounded-xl border border-[var(--surface-border-strong)] bg-primary px-3 text-base text-foreground">
            {scored.map(s=><option key={s.path} value={s.path}>{s.name} · {s.level} · {s.board}</option>)}
          </select>
        </label>
        <Link href={subject.path+"/past-papers"} className="hub-link min-h-11">Open past papers</Link>
      </div>
      {groups.map(([tier,rows])=><section key={tier} className="mt-4">
        <h4 className="border-b border-[var(--surface-border)] pb-1 text-sm font-bold">{tier}</h4>
        <ul className="divide-y divide-[var(--surface-border)]">
          {rows.map(score=>{
            const percent=paperScorePercent(score);
            const boundary=nextVerifiedBoundary(archive,score);
            return <li key={score.key} className="min-w-0 space-y-1 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="break-words text-sm font-semibold">{score.label}</span>
                <span className="shrink-0 text-xs font-semibold tabular-nums">{score.value}{score.max?` / ${score.max}`:" marks"}{percent===undefined?"":` · ${percent}%`}</span>
              </div>
              {percent!==undefined&&<progress className="block h-1.5 w-full accent-accent" aria-label={score.label+" score percentage"} value={percent} max={100}/>}
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-secondary">
                {boundary?<>
                  {boundary.gap!==undefined?`${boundary.gap} ${boundary.gap===1?"mark":"marks"} to ${boundary.grade}`:"Highest published boundary reached"}
                  <span>· {boundary.kind==="notional"?"Notional paper boundary":"Single-paper qualification boundary"}</span>
                  <DocumentLink className="inline-flex min-h-8 items-center gap-1 font-semibold text-accent underline" href={boundary.source}>Board source <ExternalLink size={12} aria-hidden="true"/></DocumentLink>
                </>:"No verified boundary for this exact paper."}
              </p>
            </li>;
          })}
        </ul>
      </section>)}
    </>}
  </section>;
}
