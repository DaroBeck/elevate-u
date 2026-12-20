"use client";

import { ArrowRight, Check, Clock3, Plus } from "lucide-react";
import Link from "next/link";
import { firstDeskTask } from "@/lib/deskFirstVisit";
import type { HubCourseAvailabilityMap } from "@/lib/studyCoursePicker";
import type { StudySubject } from "@/lib/studyWorkspace";

export function FirstDeskStart({ subject, availability, open, controls, choose, readyRef, chooserRef }: {
  subject?: StudySubject;
  availability: HubCourseAvailabilityMap;
  open: boolean;
  controls: string;
  choose: () => void;
  readyRef: React.RefObject<HTMLAnchorElement | null>;
  chooserRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const task = subject && firstDeskTask(subject, availability);
  return <>
    <ol className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-secondary" aria-label="Getting started">
      <li aria-current={!subject ? "step" : undefined} className="flex items-center gap-1.5">
        {subject ? <Check className="size-3.5 text-accent" aria-hidden="true" /> : <span aria-hidden="true" className="text-accent">1.</span>} Add your course
      </li>
      <li aria-current={subject ? "step" : undefined}><span className={subject ? "text-accent" : ""} aria-hidden="true">2.</span> Start studying</li>
    </ol>
    <h2 id="today-action-title" className="mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">
      {subject ? `Start with ${subject.name}` : "Set up your study desk"}
    </h2>
    {task ? <>
      <p className="mt-2 break-words text-sm font-medium text-secondary">{task.context}</p>
      <p className="mt-2 text-sm">{task.task}</p>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-secondary"><Clock3 className="size-3.5" aria-hidden="true" /> About 5 min</p>
      <Link ref={readyRef} href={task.href} className="hub-primary mt-4">{task.button}<ArrowRight className="size-4 shrink-0" aria-hidden="true"/></Link>
    </> : <>
      <p className="mt-2 text-sm text-secondary">Choose one subject, your exam board and any course options. Then try one short task.</p>
      <button ref={chooserRef} className="hub-primary mt-4" type="button" onClick={choose} aria-expanded={open} aria-controls={open ? controls : undefined}>
        <Plus className="size-4" aria-hidden="true"/>{open ? "Close course picker" : "Find my course"}
      </button>
    </>}
  </>;
}
