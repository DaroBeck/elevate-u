"use client";

import { OpenTimerButton } from "@/components/studyTimer/OpenTimerButton";
import Link from "next/link";
import { ArrowRight, CalendarDays, FileText, NotebookPen, Sparkles } from "lucide-react";
import { revisionPicks } from "@/lib/revisionGuide";

export function RevisionGuide(props: Parameters<typeof revisionPicks>[0]) {
  const picks=revisionPicks(props);
  const icons={review:NotebookPen,plan:CalendarDays,paper:FileText};
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="revision-guide">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="revision-guide" className="flex items-center gap-2 font-bold"><Sparkles className="size-4 text-accent" aria-hidden="true" /> What to do next</h2>
      <OpenTimerButton className="hub-link">Start a focus sprint <ArrowRight className="size-4" aria-hidden="true" /></OpenTimerButton>
    </div>
    {picks.length ? <ul className="mt-3 grid gap-2">{picks.map(pick=>{
      const Icon=icons[pick.kind];
      return <li key={pick.kind}>
        <Link href={pick.href} className="hub-shortcut">
          <Icon className="size-5 shrink-0 text-accent" aria-hidden="true" />
          <span className="min-w-0 flex-1"><strong className="block break-words text-sm">{pick.title}</strong><span className="mt-0.5 block text-xs text-secondary">{pick.why}</span><span className="mt-1 block text-xs font-semibold text-accent">{pick.action}</span></span>
          <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      </li>;
    })}</ul> : <p className="mt-2 text-sm text-secondary">Add a subject to get your first suggestion, or start a short sprint for whatever you’re already working on.</p>}
  </section>;
}
