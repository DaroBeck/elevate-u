"use client";

import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { addToDeskLabel, deskSubjectsHref } from "@/lib/deskNavigation";
import { StudySubjectPicker } from "./StudySubjectPicker";
import { useStudy } from "./studyStorage";

export function DeskCoursePicker({ userId, accountPaths, className = "" }: { userId: string; accountPaths: readonly string[]; className?: string }) {
  const { subjects } = useStudy();
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState("");
  return <div className={className}>
    <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--surface-border-strong)] bg-primary-light px-4 text-sm font-semibold text-foreground hover:border-accent focus-visible:outline-2 focus-visible:outline-accent">
      <Plus className="size-4 text-accent" aria-hidden="true" /> {addToDeskLabel}
    </button>
    {added && <div className="mt-2 flex flex-wrap items-center gap-x-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-1 text-sm">
      <span role="status">{added} added to My Desk.</span>
      <Link href={deskSubjectsHref} className="inline-flex min-h-11 items-center gap-1 font-semibold text-accent hover:underline">View my desk <ArrowRight size={14} aria-hidden="true" /></Link>
    </div>}
    {open && <StudySubjectPicker userId={userId} saved={subjects} accountPaths={accountPaths} onClose={() => setOpen(false)}
      onAdd={subject => { setAdded(subject.name); setOpen(false); }} />}
  </div>;
}
