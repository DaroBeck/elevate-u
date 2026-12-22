"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { formatStudyTime, type HubActivity } from "@/lib/hubActivity";

import type { StudySubject } from "@/lib/studyWorkspace";
import { weeklyPaperComparison } from "@/lib/weeklyPaperComparison";
import { useSubjectPaperProgress } from "./paperProgressStorage";

type Overview = { weekSeconds: number; streak: number; bestStreak: number; weekPapers: number; weekQuestions: number; studiedDays: number; weekDays: number };

/** Seconds studied in the seven days before this Monday. */
function lastWeekSeconds(rows: readonly HubActivity[], now: number) {
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const start = new Date(monday);
  start.setDate(monday.getDate() - 7);
  return rows.reduce((total, row) => row.endedAt >= +start && row.endedAt < +monday ? total + row.seconds : total, 0);
}

/** Same point in last week, so Monday morning isn’t compared with a whole week. */
function lastWeekSoFar(rows: readonly HubActivity[], now: number) {
  const then = now - 7 * 86_400_000;
  const monday = new Date(then);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return rows.reduce((total, row) => row.endedAt >= +monday && row.endedAt <= then ? total + row.seconds : total, 0);
}

export const progressSections = [
  ["progress-readiness", "Exam readiness"], ["progress-time", "Study time"], ["progress-goals", "Goals"], ["progress-papers", "Papers"],
  ["weekly-review", "Weekly review"], ["progress-topics", "Topics"], ["year-activity", "Year"], ["progress-settings", "Settings"],
] as const;

export function ProgressOverview({ stats, rows, now, hideStreak, subjects }: { stats: Overview; rows: readonly HubActivity[]; now: number; hideStreak?: boolean; subjects: readonly StudySubject[] }) {
  const history = useSubjectPaperProgress(subjects, "history");
  const papers = weeklyPaperComparison(Object.entries(history).flatMap(([archive, result]) =>
    result.scores.map(score => ({ ...score, archive }))), now);
  const attemptText = (n: number) => `${n} ${n === 1 ? "attempt" : "attempts"}`;
  const soFar = lastWeekSoFar(rows, now), lastWeek = lastWeekSeconds(rows, now);
  const change = soFar > 0 ? Math.round((stats.weekSeconds - soFar) / soFar * 100) : undefined;
  const total = rows.reduce((sum, row) => sum + row.seconds, 0);
  const average = stats.studiedDays ? Math.round(total / stats.studiedDays) : 0;
  const tiles: [string, string, string?][] = [
    ["This week", formatStudyTime(stats.weekSeconds), change === undefined ? (lastWeek ? "Last week: " + formatStudyTime(lastWeek) : "First week on record") : (change >= 0 ? "+" : "") + change + "% on this time last week"],
    ["Days studied this week", `${stats.weekDays} of 7`, undefined],
    ...(!hideStreak ? [["Streak", `${stats.streak} ${stats.streak === 1 ? "day" : "days"}`, "Best: " + stats.bestStreak + (stats.bestStreak === 1 ? " day" : " days")] as [string, string, string]] : []),
    ["Papers this week", String(stats.weekPapers), stats.weekQuestions ? stats.weekQuestions + " bank questions marked" : undefined],
    ["All time", formatStudyTime(total), stats.studiedDays ? `${stats.studiedDays} days · ${formatStudyTime(average)} a day` : undefined],
  ];
  return <>
    <section className="academia-plate mb-4 rounded-2xl border border-[var(--surface-border)] p-4 sm:p-5" aria-label="Progress summary">
      <p className="academia-eyebrow">Report card</p>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map(([label, value, note]) => <div key={label} className="min-w-0">
          <dt className="text-xs text-secondary">{label}</dt>
          <dd className="academia-title mt-0.5 text-2xl">{value}</dd>
          {note && <dd className="mt-0.5 flex items-center gap-1 text-xs text-secondary">
            {label === "This week" && change !== undefined && (change >= 0 ? <ArrowUpRight size={13} className="text-emerald-500" aria-hidden /> : <ArrowDownRight size={13} className="text-rose-500" aria-hidden />)}{note}</dd>}
        </div>)}
      </dl>
      <div className="mt-4 rounded-xl border border-[var(--surface-border)] p-3 text-sm">
        <h3 className="font-semibold">Paper scores this week</h3>
        {papers.current.attempts || papers.prior.attempts ? <>
          <p className="mt-1 text-secondary">
            This week: {attemptText(papers.current.attempts)}, {papers.current.timed} timed.
            {" "}By this time last week: {attemptText(papers.prior.attempts)}, {papers.prior.timed} timed.
          </p>
          {papers.differentTiers && <p className="mt-1 text-secondary">
            The tiers practised changed: {papers.prior.tiers.join(" / ")} last week, {papers.current.tiers.join(" / ")} this week.
          </p>}
          <p className="mt-1 text-secondary">{papers.change === undefined
            ? "No like-for-like score change to show yet."
            : `${papers.change === 0 ? "No change" : `${Math.abs(papers.change)} percentage ${Math.abs(papers.change) === 1 ? "point" : "points"} ${papers.change < 0 ? "lower" : "higher"}`} across ${papers.comparable} ${papers.comparable === 1 ? "matching paper and attempt mode" : "matching paper and attempt-mode pairs"}.`}</p>
        </> : <p className="mt-1 text-secondary">Record a paper score to see your attempts here.</p>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link className="hub-soft inline-flex min-h-10 items-center gap-1.5" href="/hub?view=plan">Plan next week <ArrowRight size={14} aria-hidden /></Link>
        <Link className="hub-soft inline-flex min-h-10 items-center gap-1.5" href="/hub?view=mistakes">Mistake Bank <ArrowRight size={14} aria-hidden /></Link>
      </div>
    </section>
    <nav aria-label="Progress sections" className="progress-jump mb-4 flex gap-1.5 overflow-x-auto pb-1 text-sm">
      {progressSections.map(([id, label]) => <a key={id} href={"#" + id} onClick={() => { const target = document.getElementById(id); if (target instanceof HTMLDetailsElement) target.open = true; }} className="shrink-0 rounded-full border border-[var(--surface-border)] px-3 py-1.5 font-semibold hover:border-accent hover:text-accent">{label}</a>)}
    </nav>
  </>;
}
