"use client";

import Link from "next/link";
import { ArrowRight, Clock3, Plus } from "lucide-react";
import { hubFirstStep } from "@/lib/hubFirstStep";
import type { HubCourseAvailabilityMap } from "@/lib/studyCoursePicker";
import { todayStudyAction } from "@/lib/todayStudyAction";
import type { Mistake, StudySubject, StudyVisit } from "@/lib/studyWorkspace";
import { useQuickRunway } from "./ExamRunway";

export function TodayStudyAction({ userId, subjects, visits, mistakes, now, today, availability, onAdd }: {
  userId: string; subjects: readonly StudySubject[]; visits: readonly StudyVisit[]; mistakes: readonly Mistake[]; now: number; today: string;
  availability: HubCourseAvailabilityMap; onAdd: () => void;
}) {
  const guide = useQuickRunway(userId, subjects);
  const step = hubFirstStep({ subjects, latest: visits[0], availability,
    recommendation: todayStudyAction({ subjects, visits, mistakes, now, today, ...guide }) });
  if (step.kind === "add") return <>
    <h2 id="today-action-title" className="mt-1 text-2xl font-extrabold tracking-tight sm:text-4xl">Start with one subject</h2>
    <p className="mt-2 text-sm text-secondary">Pick your course and exam board to get a useful next step.</p>
    <button className="hub-primary mt-4" type="button" onClick={onAdd} aria-haspopup="dialog"><Plus className="size-4" aria-hidden="true" />Add a subject</button>
  </>;

  return <>
    <h2 id="today-action-title" className="mt-1 text-2xl font-extrabold tracking-tight sm:text-4xl">{step.title}</h2>
    <p className="mt-2 break-words text-sm text-secondary">{step.context}</p>
    {step.detail && <p className="mt-2 text-sm">{step.detail}</p>}
    {step.minutes && <p className="mt-2 flex items-center gap-1 text-xs text-secondary"><Clock3 className="size-3.5" aria-hidden="true" />About {step.minutes} min</p>}
    <Link className="hub-primary mt-4" href={step.href}><span className="min-w-0 break-words">{step.label}</span><ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>
  </>;
}
