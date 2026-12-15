"use client";

import Link from "next/link";
import { ArrowRight, Clock3, Compass } from "lucide-react";
import { todayStudyAction } from "@/lib/todayStudyAction";
import type { Mistake, StudySubject, StudyVisit } from "@/lib/studyWorkspace";
import { useQuickRunway } from "./ExamRunway";

export function TodayStudyAction({userId,subjects,visits,mistakes,now,today}:{
  userId:string; subjects:readonly StudySubject[]; visits:readonly StudyVisit[]; mistakes:readonly Mistake[]; now:number; today:string;
}){
  const guide=useQuickRunway(userId,subjects);
  const action=todayStudyAction({subjects,visits,mistakes,now,today,...guide});
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="today-action-title">
    <h2 id="today-action-title" className="flex items-center gap-2 font-bold"><Compass className="size-5 text-accent" aria-hidden="true"/> What should I do today?</h2>
    {action ? <div className="mt-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="min-w-0 break-words font-bold">{action.title}</h3>
        {action.minutes&&<span className="flex items-center gap-1 text-xs text-secondary"><Clock3 className="size-3.5" aria-hidden="true"/> About {action.minutes} min</span>}
      </div>
      <p className="mt-1 break-words text-sm text-secondary">{action.reason}</p>
      <p className="mt-2 text-sm">{action.instruction}</p>
      <Link className="hub-primary mt-3" href={action.href}>{action.button}<ArrowRight className="size-4" aria-hidden="true"/></Link>
    </div> : <>
      <p className="mt-2 text-sm text-secondary">Add a subject to get one next step based on your timetable, topic confidence and due retries.</p>
      <Link className="hub-link mt-2" href="/hub?view=subjects#browse-qualifications">Add a subject<ArrowRight className="size-4" aria-hidden="true"/></Link>
    </>}
  </section>;
}
