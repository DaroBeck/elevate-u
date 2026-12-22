"use client";

import { useProtectedPapers } from "@/components/study/useProtectedPapers";
import { isProtectedMistake } from "@/lib/protectedPapers";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Clock3, Plus } from "lucide-react";
import { alternativeHubSteps, hubFirstStep } from "@/lib/hubFirstStep";
import type { HubCourseAvailabilityMap } from "@/lib/studyCoursePicker";
import { dueStudyAlternatives, todayStudyAction } from "@/lib/todayStudyAction";
import type { Mistake, StudySubject, StudyVisit } from "@/lib/studyWorkspace";
import { useQuickRunway } from "./ExamRunway";

export function TodayStudyAction({ userId, subjects, visits, mistakes, now, today, availability, onAdd, pausedOnly, busy }: {
  userId: string; subjects: readonly StudySubject[]; visits: readonly StudyVisit[]; mistakes: readonly Mistake[]; now: number; today: string;
  availability: HubCourseAvailabilityMap; onAdd: () => void; pausedOnly?:boolean; busy?:boolean;
}) {
  const protectedPapers=useProtectedPapers(userId);
  const eligibleMistakes=mistakes.filter(m=>!isProtectedMistake(protectedPapers,m));
  const guide = useQuickRunway(userId, subjects);
  const first = hubFirstStep({ subjects, latest: visits[0], availability,
    recommendation: todayStudyAction({ subjects, visits, mistakes:eligibleMistakes, now, today, ...guide }) });
  const [selection, setSelection] = useState({ anchor: "", href: "" });
  if (first.kind === "add" && pausedOnly) return <>
    <h2 id="today-action-title" className="text-2xl font-extrabold">Your subjects are paused this week</h2>
    <p className="mt-2 text-sm text-secondary">Your history stays available. Resume a subject whenever you’re ready.</p>
    <Link className="hub-primary mt-4" href="/hub?view=subjects">Manage subjects</Link>
  </>;
  if (first.kind === "add") return <>
    <h2 id="today-action-title" className="mt-1 text-2xl font-extrabold tracking-tight sm:text-4xl">Start with one subject</h2>
    <p className="mt-2 text-sm text-secondary">Pick your course and exam board to get a useful next step.</p>
    <button className="hub-primary mt-4" type="button" onClick={onAdd} aria-haspopup="dialog"><Plus className="size-4" aria-hidden="true" />Add to my desk</button>
  </>;

  const choices = [first, ...alternativeHubSteps({ first, subjects, visits, availability, retries: dueStudyAlternatives(eligibleMistakes, now) })];
  const anchor = today + ":" + first.href;
  // Availability can arrive after the student has chosen an alternative.
  // Keep the chosen task, not its previous position in the list.
  const index = selection.anchor === anchor ? Math.max(0, choices.findIndex(step => step.href === selection.href)) : 0;
  const choice=choices[index];
  const step = busy && (choice.minutes??0)>10 ? { ...choice, minutes:10,
    detail: choice.href.includes("review=") ? "Spend 10 minutes retrying one question part. It’s fine to stop there." :
      "Spend 10 minutes on one question or one small section. Leave the rest for later." } : choice;

  return <>
    <div aria-live="polite">
      <h2 id="today-action-title" className="mt-1 text-2xl font-extrabold tracking-tight sm:text-4xl">{step.title}</h2>
    <p className="mt-2 break-words text-sm text-secondary">{step.context}</p>
    {step.detail && <p className="mt-2 text-sm">{step.detail}</p>}
    {step.minutes && <p className="mt-2 flex items-center gap-1 text-xs text-secondary"><Clock3 className="size-3.5" aria-hidden="true" />About {step.minutes} min</p>}
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <Link className="hub-primary" href={step.href}><span className="min-w-0 break-words">{step.label}</span><ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>
      <button type="button" className="hub-soft" onClick={() => setSelection({ anchor, href: choices[(index + 1) % choices.length].href })}>{index + 1 === choices.length ? "Back to first suggestion" : "Give me something else"}</button>
    </div>
  </>;
}
