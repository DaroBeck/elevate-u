"use client";

import Link from "next/link";
import { ArrowRight, Bookmark, CalendarPlus, CheckCircle2, Circle, Layers, NotebookPen, NotebookTabs, Pause, Play, Square, Timer, Trees, Trophy, type LucideIcon } from "lucide-react";
import type { PlannerEntry } from "@/lib/studyPlanner";
import type { StudySubject } from "@/lib/studyWorkspace";
import { elapsedMs, formatClock, remainingMs } from "@/lib/studyTimer";
import { bookmarksHref, mistakeBankHref } from "@/lib/deskNavigation";
import {useAccountOwner} from "@/components/auth/AccountStatus";
import {useLegacyFocusRun} from "./FocusTimer";
import {usePlannedStudy} from "./plannedStudyStorage";
import { useTimer } from "@/components/studyTimer/studyTimerStore";
import { useNow, useTimerActions } from "@/components/studyTimer/useStudyTimer";

const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

function endOf(entry: PlannerEntry) {
  return +new Date(entry.date + "T" + entry.time) + entry.duration * 60_000;
}

/** Today's planned blocks in time order, like the day view of a calendar app. */
export function TodayAgenda({ entries, today, now, subjectLabel }: { entries: PlannerEntry[]; today: string; now: number; subjectLabel: (key?: string) => string | undefined }) {
  const day = entries.filter(e => e.date === today && e.status !== "moved").sort((a, b) => a.time.localeCompare(b.time));
  const current = day.find(e => e.status !== "done" && e.status !== "skipped" && +new Date(e.date + "T" + e.time) <= now && endOf(e) > now);
  const next = day.find(e => e.status !== "done" && e.status !== "skipped" && +new Date(e.date + "T" + e.time) > now);
  const done = day.filter(e => e.status === "done").length;
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="today-agenda">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 id="today-agenda" className="text-lg font-bold">Today’s plan</h2>
        <p className="text-xs text-secondary">{day.length ? `${done} of ${day.length} done` : "Nothing planned yet"}</p>
      </div>
      <Link className="hub-soft" href={"/hub?view=plan&day=" + today} scroll={false}><CalendarPlus className="size-4" aria-hidden="true" />{day.length ? "Open in plan" : "Plan today"}</Link>
    </div>
    {day.length ? <ol className="mt-3 space-y-1.5">
      {day.map(e => {
        const start = new Date(e.date + "T" + e.time);
        const finished = e.status === "done";
        const live = e === current;
        return <li key={e.id} className={"flex items-center gap-3 rounded-lg border px-3 py-2 " + (live ? "border-accent/60 bg-accent/10" : "border-[var(--surface-border)]")}>
          <span className="w-12 shrink-0 text-xs font-semibold tabular-nums text-secondary">{timeFormat.format(start)}</span>
          {finished ? <CheckCircle2 className="size-4 shrink-0 text-accent" aria-label="Done" /> : <Circle className="size-4 shrink-0 text-secondary" aria-hidden="true" />}
          <span className="min-w-0 flex-1">
            <span className={"block truncate text-sm font-semibold " + (finished || e.status === "skipped" ? "text-secondary line-through" : "")}>{e.title}</span>
            <span className="block truncate text-xs text-secondary">{[subjectLabel(e.subjectKey), e.duration + " min", live ? "Now" : e === next ? "Up next" : e.status === "skipped" ? "Skipped" : ""].filter(Boolean).join(" · ")}</span>
          </span>
          {e.sourceHref && !finished && <Link href={e.sourceHref} className="hub-link shrink-0 text-xs">Open<ArrowRight className="size-3.5" aria-hidden="true" /></Link>}
        </li>;
      })}
    </ol> : <p className="mt-3 rounded-lg border border-dashed border-[var(--surface-border-strong)] px-4 py-3 text-sm text-secondary">Block out a time for one subject. Sessions you plan show up here and on the week view.</p>}
  </section>;
}

/** Starts the header study timer for a subject on the desk. */
export function TodayTimer({ subjects }: { subjects: readonly StudySubject[] }) {
  const timer = useTimer();
  const owner=useAccountOwner(),legacy=useLegacyFocusRun(owner??""),planned=usePlannedStudy(owner??"");
  const busy=Boolean(legacy||planned);
  const actions = useTimerActions();
  const session = timer.session;
  const now = useNow(Boolean(session?.runningSince));
  const shown = session ? remainingMs(session, now) ?? elapsedMs(session, now) : 0;
  return <section className="hub-card p-4" aria-labelledby="today-timer">
    <div className="flex items-center justify-between gap-2">
      <h2 id="today-timer" className="flex items-center gap-2 font-bold"><Timer className="size-4 text-accent" aria-hidden="true" />Study timer</h2>
      <button type="button" className="hub-link text-xs" onClick={() => actions.open("insights")}>Insights</button>
    </div>
    {session ? <div className="mt-3">
      <p className="text-xs text-secondary">{session.subject.name}{session.phase === "break" ? " · Break" : ""}</p>
      <p className="font-mono text-3xl font-bold tabular-nums">{formatClock(shown)}</p>
      <div className="mt-2 flex gap-2">
        {session.runningSince ? <button type="button" className="hub-soft" onClick={actions.pause}><Pause className="size-4" aria-hidden="true" />Pause</button>
          : <button type="button" className="hub-soft" onClick={actions.resume}><Play className="size-4" aria-hidden="true" />Resume</button>}
        <button type="button" className="hub-soft" onClick={() => actions.finish()}><Square className="size-3.5" aria-hidden="true" />Finish</button>
      </div>
    </div> : busy?<p className="text-sm text-secondary mt-2">Another focus session is active. <Link className="hub-link" href="/hub?view=focus">Open focus controls</Link></p>: <div className="mt-2">
      <p className="text-xs text-secondary">Time counts towards your streak, garden and Canopy boards.</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {subjects.slice(0, 4).map(s => <button key={s.path} type="button" className="hub-soft text-xs" onClick={() => { actions.start({ key: s.path, name: s.name, detail: [s.board, s.level].filter(Boolean).join(" ") }); }}>
          <Play className="size-3.5" aria-hidden="true" />{s.name}
        </button>)}
        <button type="button" className="hub-soft text-xs" onClick={() => actions.open("timer")}>{subjects.length ? "Other…" : "Choose a subject"}</button>
      </div>
    </div>}
  </section>;
}

type Shortcut = [href: string, label: string, detail: string, icon: LucideIcon, badge?: number];

/** The rest of My Desk, one tap away. */
export function DeskShortcuts({ due, bookmarks, pages }: { due: number; bookmarks: number; pages?: number }) {
  const items: Shortcut[] = [
    [mistakeBankHref, "Mistake Bank", due ? `${due} ready to retry` : "Questions to try again", NotebookPen, due],
    [bookmarksHref, "Bookmarks", bookmarks ? `${bookmarks} saved` : "Saved for later", Bookmark],
    ["/hub?view=notebook", "My Notebook", pages ? `${pages} pages` : "Type and handwrite", NotebookTabs],
    ["/hub?view=cards", "Flashcards", "Review your decks", Layers],
    ["/hub?view=daily", "Daily Challenge", "Two questions a day", Trophy],
    ["/hub?view=canopy", "Canopy", "Study with friends", Trees],
  ];
  return <nav aria-label="More from My Desk" className="grid grid-cols-2 gap-2">
    {items.map(([href, label, detail, Icon, badge]) => <Link key={href} href={href} scroll={false} className="hub-card group relative flex flex-col gap-1 p-3 transition hover:border-accent/50">
      <Icon className="size-[18px] text-accent" aria-hidden="true" />
      <strong className="text-sm">{label}</strong>
      <span className="text-xs text-secondary">{detail}</span>
      {badge ? <span className="absolute right-2.5 top-2.5 grid min-w-5 place-items-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">{badge}</span> : null}
    </Link>)}
  </nav>;
}
