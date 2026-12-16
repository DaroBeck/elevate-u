"use client";

import Link from "next/link";
import { CalendarCheck, Clock, FileText, Flame, GraduationCap, LockKeyhole, Pencil } from "lucide-react";
import { useSyncExternalStore } from "react";
import { formatStudyTime } from "@/lib/hubActivity";
import { decodeSnapshot } from "@/lib/progressShare";

function subscribe(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

export function SharedProgressView() {
  const fragment = useSyncExternalStore(subscribe, () => location.hash.slice(1), () => null);
  if (fragment === null) return <p role="status" className="text-sm text-secondary">Opening shared progress…</p>;
  const snapshot = decodeSnapshot(fragment);
  if (!snapshot) return <section className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-6">
    <h1 className="text-2xl font-bold">This progress link isn’t complete</h1>
    <p className="mt-2 text-sm text-secondary">The link may have been cut short when it was copied. Ask for a fresh link from the ElevateU Student Hub.</p>
  </section>;
  const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "long" }).format(snapshot.at);
  const stats = [
    [Flame, "Current streak", `${snapshot.streak} ${snapshot.streak === 1 ? "day" : "days"}`, `Best: ${snapshot.bestStreak}`],
    [Clock, "Studied this week", formatStudyTime(snapshot.weekSeconds), `${snapshot.weekDays} of 7 days`],
    [Pencil, "Questions this week", String(snapshot.weekQuestions), "marked in the question bank"],
    [FileText, "Papers this week", String(snapshot.weekPapers), `${snapshot.studiedDays} study days in total`],
  ] as const;
  const tuitionHref = "/tuition?" + new URLSearchParams({ from: "progress", ...(snapshot.subjects[0]?.path ? { course: snapshot.subjects[0].path } : {}) });
  return <article className="space-y-6">
    <header>
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[.18em] text-brain"><LockKeyhole className="size-3.5" aria-hidden="true" /> Read-only progress snapshot</p>
      <h1 className="brand-underline mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{snapshot.name ? `${snapshot.name}’s progress` : "Study progress"}</h1>
      <p className="mt-3 text-sm text-secondary">Shared from the ElevateU Student Hub on {date}. This shows progress up to that day; ask for a fresh link to see an update.</p>
    </header>
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">{stats.map(([Icon, label, value, detail]) => <li key={label} className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-secondary"><Icon className="size-4 text-accent" aria-hidden="true" />{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-secondary">{detail}</p>
    </li>)}</ul>
    <section aria-labelledby="shared-subjects">
      <h2 id="shared-subjects" className="text-xl font-bold">Subjects</h2>
      {snapshot.subjects.length ? <ul className="mt-3 grid gap-3 sm:grid-cols-2">{snapshot.subjects.map(subject => {
        const c = subject.checklist;
        const rated = c ? c.confident + c.learning + c.practice : 0;
        return <li key={subject.name + subject.board} className="rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
          <h3 className="font-bold">{subject.name}</h3>
          <p className="text-xs text-secondary">{[subject.level, subject.board].filter(Boolean).join(" · ")}</p>
          <p className="mt-3 text-sm"><strong>{subject.papers}</strong> past {subject.papers === 1 ? "paper" : "papers"} completed</p>
          {subject.scores.length > 0 && <ul className="mt-2 space-y-1 text-xs">{subject.scores.map((score, i) => <li key={i} className="flex justify-between gap-3">
            <span className="min-w-0 break-words text-secondary">{score.label}</span><strong className="shrink-0 tabular-nums">{score.value}{score.max ? ` / ${score.max}` : ""}</strong>
          </li>)}</ul>}
          {c && rated > 0 && <div className="mt-3">
            <p className="text-xs font-semibold">Topic confidence ({rated} rated)</p>
            <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-[var(--surface-border)]" aria-hidden="true">
              <span className="bg-emerald-500" style={{ width: `${c.confident / rated * 100}%` }} /><span className="bg-amber-400" style={{ width: `${c.learning / rated * 100}%` }} /><span className="bg-red-500" style={{ width: `${c.practice / rated * 100}%` }} />
            </div>
            <p className="mt-1 text-xs text-secondary">{c.confident} confident · {c.learning} getting there · {c.practice} need work</p>
          </div>}
        </li>;
      })}</ul> : <p className="mt-2 text-sm text-secondary">No subjects were added when this link was made.</p>}
    </section>
    <section className="rounded-2xl border border-accent/30 bg-accent/10 p-5 sm:p-6" aria-labelledby="shared-tuition">
      <h2 id="shared-tuition" className="flex items-center gap-2 text-lg font-bold"><GraduationCap className="size-5 text-accent" aria-hidden="true" /> Want some extra support?</h2>
      <p className="mt-1 text-sm text-secondary">ElevateU tutors offer 1-to-1 and small-group sessions with subject specialists, focused on the topics that need work.</p>
      <Link href={tuitionHref} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white hover:opacity-90"><CalendarCheck className="size-4" aria-hidden="true" />Ask about tuition</Link>
    </section>
    <p className="text-xs text-secondary">This page only shows what was in the link. ElevateU didn’t store or upload any of it. <Link href="/hub" className="text-accent hover:underline">Open the Student Hub</Link></p>
  </article>;
}
