"use client";

import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { reviewQueue, recentQuestionScores, topicsToRevisit } from "@/lib/hubReviewQueue";
import { summariseBankScores } from "@/lib/questionBankRoutes";
import type { RunwayEntry } from "@/lib/examRunway";
import type { Ratings } from "@/lib/topicReadiness";
import type { PlannerEntry } from "@/lib/studyPlanner";
import type { Mistake, StudySubject } from "@/lib/studyWorkspace";
import { useQuestionScores } from "@/components/topical/questionScores";
import { useBankTopicData } from "./bankTopicData";

export function ReviewQueue({entries,mistakes,today,now,paused,busy}:{
  entries: readonly PlannerEntry[]; mistakes: readonly Mistake[]; today: string; now: number; paused?: readonly string[]; busy?: boolean;
}) {
  const items = reviewQueue(entries,mistakes,{today,now,paused,busy});
  if (!items.length) return null;
  return <section id="paper-retries" className="hub-card scroll-mt-32 p-4 sm:p-5" aria-labelledby="review-queue-title">
    <h2 id="review-queue-title" className="flex items-center gap-2 font-bold"><RotateCcw className="size-4 text-accent" aria-hidden="true"/> Review queue</h2>
    <p className="mt-1 text-sm text-secondary">Pick one short review if you have time. Nothing starts a timer.</p>
    <ul className="mt-2 divide-y divide-[var(--surface-border)]">{items.map(item=>
      <li key={item.key}><Link href={item.href} className="flex min-h-11 items-center justify-between gap-2 py-2 text-sm hover:text-accent">
        <span className="min-w-0 break-words"><strong className="block">{item.title}</strong>
          <span className="block text-xs text-secondary">{item.source} · {item.source==="Saved retry"?"About ":""}{item.minutes} min{item.detail?" · "+item.detail:""}</span></span>
        <ArrowRight className="size-4 shrink-0" aria-hidden="true"/>
      </Link></li>)}</ul>
    <div className="flex flex-wrap gap-x-4"><Link className="hub-link min-h-11" href="/hub?view=plan">Study Plan</Link><Link className="hub-link min-h-11" href="/hub?view=mistakes">Saved &amp; retries</Link></div>
  </section>;
}

export function TopicsToRevisit({subjects,now,runway,confidence,paused}:{
  subjects: readonly StudySubject[]; now: number; runway: readonly RunwayEntry[]; confidence: Ratings; paused?: readonly string[];
}) {
  const scores = useQuestionScores();
  const recent = recentQuestionScores(scores,now);
  const paths = summariseBankScores(recent,now).filter(item=>!paused?.includes(item.route.path)).slice(0,6).map(x=>x.route.path);
  const data = useBankTopicData(paths);
  const list = topicsToRevisit({recent,data,runway,confidence,subjects,paused});
  if (!list.length) return null;
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="topics-revisit-title">
    <h2 id="topics-revisit-title" className="font-bold">Topics to revisit</h2>
    <p className="mt-1 text-sm text-secondary">From questions marked in the past 30 days or confidence ratings you saved. These aren’t predicted grades.</p>
    <ul className="mt-2 grid gap-2">{list.map(item=>
      <li key={item.key} className="rounded-xl border border-[var(--surface-border)] px-3 pt-2">
        <strong className="block break-words text-sm">{item.title}</strong>
        <p className="mt-1 text-xs text-secondary">{item.subject} · {item.source}</p>
        <p className="mt-0.5 text-xs text-secondary">{item.detail}</p>
        <Link className="hub-link min-h-11" href={item.href}>{item.source==="Question Bank marks"?"Retry one question":"Open Exam Runway"} <ArrowRight className="size-3.5" aria-hidden="true"/></Link>
      </li>)}</ul>
  </section>;
}
