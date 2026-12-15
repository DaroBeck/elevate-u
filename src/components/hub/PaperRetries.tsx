"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { listPaperRetries, paperRetryHref } from "@/lib/paperReview";
import { mistakeIsDue, type Mistake } from "@/lib/studyWorkspace";

const dateLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function PaperRetries({ mistakes, now }: { mistakes: Mistake[]; now: number }) {
  const { entries, due } = listPaperRetries(mistakes, now);
  if (!entries.length) return null;
  return <section id="paper-retries" aria-labelledby="paper-retries-title" className="hub-card scroll-mt-32 p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="paper-retries-title" className="flex items-center gap-2 font-bold"><CalendarDays className="size-4 text-accent" aria-hidden="true" />Paper retries</h2>
      <span className="text-xs font-semibold text-secondary">{due} due · {entries.length - due} upcoming</span>
    </div>
    <ul className="mt-2 divide-y divide-[var(--surface-border)]">
      {entries.slice(0, 4).map(item => <li key={item.id}>
        <Link href={paperRetryHref(item.id)} className="flex min-h-11 items-center justify-between gap-2 py-2 text-sm hover:text-accent">
          <span className="min-w-0 break-words"><strong className="block">{item.title}</strong>
            <span className="text-xs text-secondary">{[item.subject, item.question && "Question " + item.question, mistakeIsDue(item, now) ? "Due now" : dateLabel.format(item.dueAt)].filter(Boolean).join(" · ")}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-xs font-semibold">{mistakeIsDue(item, now) ? "Start retry" : "Open retry"} <ArrowRight className="size-4" aria-hidden="true" /></span>
        </Link>
      </li>)}
    </ul>
    <Link href={paperRetryHref()} className="hub-link mt-1 min-h-11">See all in Mistake Bank</Link>
  </section>;
}
