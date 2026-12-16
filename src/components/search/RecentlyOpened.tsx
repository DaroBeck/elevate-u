"use client";

import Link from "next/link";
import { useStudy } from "@/components/study/studyStorage";
import { studyResumeHref } from "@/lib/studyWorkspace";

export function RecentlyOpened() {
  const { recent } = useStudy();
  if (!recent.length) return null;
  return <section aria-label="Recently opened">
    <p className="px-2 py-1 text-xs font-semibold text-secondary">Recently opened</p>
    <ul>{recent.slice(0, 5).map(visit => <li key={visit.subject.path}>
      <Link className="block rounded-lg px-2 py-2 text-sm text-foreground hover:bg-[var(--surface-strong)] focus-visible:outline-2 focus-visible:outline-accent" href={studyResumeHref(visit.subject, visit)}>
        {visit.subject.name} <span className="text-xs text-secondary">{visit.subject.level} · {visit.subject.board} · {visit.label}</span>
      </Link>
    </li>)}</ul>
  </section>;
}
