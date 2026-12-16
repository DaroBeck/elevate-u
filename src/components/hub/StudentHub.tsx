"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { ArrowDownRight, ArrowRight, BarChart3, BookOpen, Bookmark, CalendarCheck, CalendarDays, Clock, FileText, Flag, Flame, FlaskConical, Layers, NotebookPen, Pencil, Plus, Sprout, Sun, Trees, Trophy, type LucideIcon } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { courseAvailabilityLabel, type HubCourseAvailabilityMap } from "@/lib/studyCoursePicker";
import { bestRecordedStudyDay } from "@/lib/hubDisplay";
import { HubDisplayPreferences, useHubDisplay } from "./HubDisplayPreferences";
import type { SubjectPaperProgress } from "@/lib/paperChecklist";
import { activityOverview, activityYear, dayKey, formatStudyTime } from "@/lib/hubActivity";
import { mistakeIsDue, studyResumeHref, type StudySubject } from "@/lib/studyWorkspace";
import { addStudySubject, useStudy } from "@/components/study/studyStorage";
import { SubjectDefaultsDialog } from "@/components/study/SubjectDefaultFields";
import { hasSubjectDefaultOptions, type StudySubjectDefaults } from "@/lib/studySubjectDefaults";
import { StudySubjectPicker } from "@/components/study/StudySubjectPicker";
import { MySubjects } from "@/components/study/MySubjects";
import { MistakeBank } from "@/components/study/MistakeBank";
import { WeeklyGoal } from "./RevisionGuide";
import { ExamRunway, RunwayTeaser, useQuickRunway } from "./ExamRunway";
import { BankProgress, BankTopicBreakdown } from "./BankProgress";
import { syncStatusText, useSyncStatus } from "@/components/sync/syncStatus";
import { QuickRevision } from "./QuickRevision";
import { shiftWeek, weekReview, weekStart, weeklyTrackedSeconds } from "@/lib/hubWeek";
import { useWeekPreferences } from "./WeekPreferences";
import { ExactResumeLink } from "@/components/study/ExactResume";
import { TodayStudyAction } from "./TodayStudyAction";
import { PaperScoreTrends } from "./PaperScoreTrends";
import { PortableProgressPanel } from "@/components/study/PortableProgressPanel";
import { StudySyncPanel } from "@/components/study/StudySync";
import { ReviewQueue, TopicsToRevisit } from "./ReviewQueue";
import { Canopy } from "@/components/canopy/Canopy";
import { HubCalendarExport } from "./HubCalendarExport";
import { FocusTimer } from "./FocusTimer";
import { StudyPlanner, usePlannerEntries } from "./StudyPlanner";
import { ApplyPlanChange } from "./PlanPreferences";
import { useCourseAvailability } from "./courseAvailability";
import { useSubjectPaperProgress } from "./paperProgressStorage";
import { useHubActivity } from "./hubActivityStorage";
import { dayAt, type PlannerEntry } from "@/lib/studyPlanner";

const DailyChallenge=dynamic(()=>import("./DailyChallenge").then(m=>m.DailyChallenge));

const sections = [
  ["today", "Today", Sun], ["daily", "Daily Challenge", Trophy], ["subjects", "My Subjects", BookOpen],
  ["plan", "Study plan", CalendarDays], ["exams", "Exam countdown", CalendarCheck],
  ["practice", "Practice", Pencil], ["papers", "Past papers", FileText], ["cards", "Flashcards", Layers],
  ["mistakes", "Saved & retries", NotebookPen], ["saved", "Saved questions", Bookmark],
  ["progress", "Progress", BarChart3], ["garden", "Garden", Sprout],
  ["lab", "Lab", FlaskConical], ["canopy", "Canopy", Trees],
] as const;
/** The sidebar, in groups. Lab stays reachable by link but is left out until it has experiments; Canopy shows only in preview. */
const navGroups: readonly (readonly [string | undefined, readonly Section[]])[] = [
  [undefined, ["today", "daily", "subjects", "canopy"]],
  ["Plan", ["plan", "exams"]],
  ["Revision", ["practice", "papers", "cards", "mistakes"]],
  ["Progress", ["progress", "garden"]],
];
type Section = typeof sections[number][0];
const hubLink = (part: Section) => part === "today" ? "/hub" : `/hub?view=${part}`;
const cardColors = ["hub-blue", "hub-mint", "hub-lavender", "hub-peach"];
const prompts = ["Small steps count. Pick one thing to get better at today.", "Start with one question. The rest can follow.", "You don’t have to finish everything to make progress.", "Give tomorrow’s you one less thing to worry about.", "Practise the thing you usually skip.", "A short session is still a session.", "Make it a little clearer than it was yesterday."];

function HHeading({ title, description }: { title: string; description: string }) {
  return <header className="mb-5"><h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2><p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-secondary">{description}</p></header>;
}
function Pictogram({ icon: Icon }: { icon: LucideIcon }) {
  return <span className="hub-icon"><Icon className="size-[19px]" aria-hidden="true" /></span>;
}
function Internal({ view, children }: { view: Section; children: React.ReactNode }) {
  return <Link className="hub-link" href={hubLink(view)} scroll={false}>{children}<ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>;
}
function HeroIllustration() {
  return <svg className="hub-illustration" viewBox="0 0 500 252" fill="none" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="hub-mountain" x1="230" y1="75" x2="406" y2="247" gradientUnits="userSpaceOnUse"><stop stopColor="#8f9fff" stopOpacity=".65"/><stop offset="1" stopColor="#4a9eff" stopOpacity=".10"/></linearGradient></defs>
    <ellipse cx="335" cy="120" rx="126" ry="65" transform="rotate(-20 335 120)" stroke="currentColor" strokeOpacity=".25"/>
    <ellipse cx="335" cy="120" rx="154" ry="32" transform="rotate(-20 335 120)" stroke="currentColor" strokeOpacity=".23"/>
    <circle cx="396" cy="96" r="44" fill="#98b6ff" fillOpacity=".24" stroke="currentColor" strokeOpacity=".33"/>
    <path d="M95 252L253 103a15 15 0 0 1 20 0l72 65 41-43a12 12 0 0 1 18 1l96 99v27H95Z" fill="url(#hub-mountain)"/>
    <path d="M253 104l-32 66 33-14 16 18 18-22 47 12-62-60a15 15 0 0 0-20 0Z" fill="#c7d5ff" fillOpacity=".28"/>
    <path d="M79 252c79-48 111-31 164-44 60-14 87-25 165-4 54 14 70-2 92-13v61H79Z" fill="#72a7ff" fillOpacity=".22"/>
    <path d="M133 252c140-17 146-60 263-28 49 13 72 3 104-6v34H133Z" fill="#9aacff" fillOpacity=".27"/>
    <g stroke="currentColor" strokeOpacity=".72" strokeLinecap="round"><path d="M299 51v20m-10-10h20M444 45v14m-7-7h14M467 125v16m-8-8h16M190 111v10m-5-5h10"/><circle cx="225" cy="64" r="2"/><circle cx="472" cy="86" r="2"/></g>
  </svg>;
}
function WeekPlan({ now, entries }: { now: number; entries: PlannerEntry[] }) {
  const week = activityOverview([], now).days;
  const date = dayKey(now);
  const upcoming = entries.filter(item => item.status!=="done" && item.status!=="skipped" && +new Date(item.date + "T" + item.time) + item.duration * 60000 > now).slice(0, 3);
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="week-plan">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 id="week-plan" className="font-bold">This week</h2><Internal view="plan">Open plan</Internal></div>
    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {week.map(d => <Link key={d.key} href={`/hub?view=plan&day=${d.key}`} scroll={false} aria-current={d.key === date ? "date" : undefined} className="hub-day" aria-label={`${d.date.toLocaleDateString("en-GB", {day:"numeric", month:"long", weekday:"long"})}, ${entries.filter(e => e.date === d.key).length} sessions`}>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-secondary">{d.date.toLocaleDateString("en-GB",{weekday:"short"})}</span><span className="font-bold">{d.date.getDate()}</span><span className={entries.some(e => e.date === d.key) ? "size-1.5 rounded-full bg-accent" : "size-1.5"} />
      </Link>)}
    </div>
    {upcoming.length ? <ul className="mt-3 divide-y divide-[var(--surface-border)]">
      {upcoming.map(entry => <li key={entry.id} className="flex items-center justify-between gap-3 py-2 text-sm"><span className="min-w-0 break-words font-semibold">{entry.title}</span><span className="shrink-0 text-xs text-secondary">{dayAt(entry.date).toLocaleDateString("en-GB",{day:"numeric",month:"short"})} · {entry.time}</span></li>)}
    </ul> : <p className="mt-3 text-xs text-secondary">Nothing scheduled yet. Add your next revision session to your plan.</p>}
  </section>;
}
function Garden({ studiedDays, compact = false }: { studiedDays: number; compact?: boolean }) {
  const stage = studiedDays >= 10 ? 3 : studiedDays >= 5 ? 2 : studiedDays ? 1 : 0;
  const milestones = ["Seed", "Sprout", "Leaves", "Bloom"];
  const next = [1,5,10][stage];
  return <section className={`hub-garden hub-card ${compact ? "p-4 sm:p-5" : "p-6 sm:p-8"}`}>
    <div className="flex flex-wrap items-start gap-4">
      <div className="flex-1"><p className="text-xs font-bold uppercase tracking-[.18em] text-secondary">Your study garden</p><h2 className="mt-2 text-2xl font-bold">{milestones[stage]}</h2>
      <p className="mt-1 text-sm leading-relaxed text-secondary">{next ? `Log study on ${next - studiedDays} more ${next - studiedDays === 1 ? "day" : "days"} to grow your garden.` : "Your first plant is in bloom. Every study day still counts toward your progress."}</p></div>
      <svg aria-hidden="true" className={compact ? "w-20" : "w-32 sm:w-44"} viewBox="0 0 140 140" fill="none">
        <ellipse cx="70" cy="123" rx="55" ry="11" fill="#65d4a0" opacity=".20"/>
        <path d="M51 89h38l-6 31H57Z" fill="#9a83df"/><rect x="46" y="83" width="48" height="10" rx="5" fill="#bcb0f4"/>
        {stage===0?<ellipse cx="70" cy="81" rx="8" ry="4" fill="#d0b3eb"/>:<path d="M70 84c2-12 1-20 2-34" stroke="#67c49c" strokeWidth="5" strokeLinecap="round"/>}
        {stage>0&&<path d="M70 71C48 72 47 55 48 51c12 0 20 2 22 20Zm2-5c2-16 15-19 25-15-3 10-10 16-25 15Z" fill="#74d8a3"/>}
        {stage>1&&<path d="M72 54C57 51 53 40 56 31c10 3 17 10 16 23Zm0-6c3-12 11-18 19-17 3 11-5 18-19 17Z" fill="#91e1ba"/>}
        {stage>2&&<><path d="M72 49V30" stroke="#67c49c" strokeWidth="4"/><circle cx="72" cy="28" r="13" fill="#f2c2f0"/><circle cx="72" cy="28" r="5" fill="#ffd78e"/></>}
      </svg>
    </div>
    {compact ? <div className="mt-3"><Internal view="garden">Open garden</Internal></div> : <ol aria-label="Garden milestones" className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">{milestones.map((label, index) => <li key={label} className="hub-soft flex-col items-start" aria-current={stage === index ? "step" : undefined}><span className="font-bold">{label}</span><span className="text-xs text-secondary">{[0,1,5,10][index]} study days</span></li>)}</ol>}
  </section>;
}
function progressLabel(progress?: SubjectPaperProgress) {
  const done = progress?.completed ?? 0;
  const scores = progress?.scores.length ?? 0;
  return `${done} done · ${scores} ${scores === 1 ? "score" : "scores"} saved`;
}
function PaperProgress({ subjects, progress }: { subjects: StudySubject[]; progress: Record<string, SubjectPaperProgress> }) {
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="subject-paper-progress">
    <div className="flex flex-wrap items-center justify-between gap-1">
      <h3 id="subject-paper-progress" className="font-bold">Paper progress by subject</h3>
      <Internal view="papers">Find past papers</Internal>
    </div>
    <p className="mt-1 text-xs text-secondary">Tick a paper off in its archive, or finish a timed attempt. Saving a score is optional. Paper scores stay in this browser.</p>
    {subjects.length ? <ul className="mt-3 divide-y divide-[var(--surface-border)]">
      {subjects.map(subject => {
        const result = progress[subject.path.slice(1)];
        return <li key={subject.path} className="py-3">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <div><Link href={subject.path + "/past-papers"} className="text-sm font-bold hover:underline">{subject.name}</Link><p className="text-xs text-secondary">{subject.level} · {subject.board}</p></div>
            <p className="text-xs font-semibold text-secondary">{progressLabel(result)}</p>
          </div>
          {Boolean(result?.scores.length) && <details className="mt-1">
            <summary className="min-h-11 cursor-pointer py-3 text-xs font-semibold text-accent">View saved scores</summary>
            <ul className="space-y-2 pl-2">
              {result?.scores.map(score => <li key={score.key} className="flex items-start justify-between gap-3 text-xs">
                <span className="min-w-0 break-words text-secondary">{score.label === "Saved paper" ? "Previously saved paper (see archive)" : score.label}</span>
                <strong className="shrink-0 tabular-nums">{score.value}{score.max ? ` / ${score.max}` : score.label !== "Saved paper" ? " marks" : ""}</strong>
              </li>)}
            </ul>
          </details>}
        </li>;
      })}
    </ul> : <div className="mt-2"><Internal view="subjects">Add a subject</Internal></div>}
  </section>;
}
function SubjectLinks({ view, subjects, progress, availability, onAdd }: { view: "practice" | "papers" | "cards"; subjects: StudySubject[]; progress: Record<string, SubjectPaperProgress>; availability: HubCourseAvailabilityMap; onAdd: () => void }) {
  const options = {
    practice: ["Topic Practice", "See where original exam-style questions are published. For past-paper questions, look for Question Bank on the subject page.", "topic-practice", "Open Topic Practice"],
    papers: ["Past papers", "Open the full paper archive for one of your subjects, with its filters, mark schemes and timer.", "past-papers", "Open past papers"],
    cards: ["Flashcards", "Find published flashcard decks by subject and exam board.", "flashcards", "Open flashcards"],
  } as const;
  const [title, desc, suffix, action] = options[view];
  const [search, setSearch] = useState("");
  const visible = subjects.filter(s => `${s.name} ${s.board} ${s.level}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <section>
    <HHeading title={title} description={desc} />
    {subjects.length > 0 && <input type="search" aria-label="Filter your subjects" placeholder="Filter your subjects" value={search} onChange={e => setSearch(e.target.value)} className="mb-4 min-h-11 w-full rounded-xl border border-[var(--surface-border)] bg-primary-light px-3 sm:max-w-xs" />}
    {visible.length ? <ul className="grid gap-3 sm:grid-cols-2">{visible.map((subject, i) => {
      const published = availability[subject.path];
      const hasResource = published?.[view === "cards" ? "flashcards" : view];
      const unavailable = view === "papers" ? "No question papers published yet" : view === "cards" ? "No flashcards published yet" : "No original questions published yet";
      return <li key={subject.path}>
        <Link className={`hub-subject ${cardColors[i%4]}`} href={hasResource ? `${subject.path}/${suffix}` : subject.path}>
          <Pictogram icon={view === "practice" ? Pencil : view === "papers" ? FileText : Layers} />
          <div className="min-w-0 flex-1"><p className="break-words font-bold">{subject.name}</p><p className="text-xs text-secondary">{subject.level} · {subject.board}</p>
            <p className="mt-2 text-xs font-semibold">{hasResource ? action : "Open subject"}</p>
            <p className="mt-1 text-xs text-secondary">{hasResource ? view === "papers" && progressLabel(progress[subject.path.slice(1)]) : published ? unavailable : "Publication status not confirmed"}</p>
          </div><ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      </li>;
    })}</ul> : <div className="hub-card p-5"><p className="text-sm text-secondary">{subjects.length ? "No matching subjects." : "Add a subject first so you can jump straight to the right exam board."}</p>{!subjects.length && <button type="button" className="hub-soft mt-3" onClick={onAdd}>Add a subject</button>}</div>}
  </section>;
}

export function StudentHub({ accountsEnabled = false, firstName, userId, accountSubjects, view, initialDay, initialReview, serverTime, accountChangeAt, canopyPreview, canopyAvailable, canopyRoom }: { accountsEnabled?: boolean; firstName?: string; userId: string; accountSubjects: StudySubject[]; view?: string; initialDay?: string; initialReview?: string; serverTime: number; accountChangeAt?: number; canopyPreview?: boolean; canopyAvailable?: boolean; canopyRoom?: string }) {
  const current: Section = sections.some(([id]) => id === view && (id !== "canopy" || canopyPreview)) ? view as Section : "today";
  const workspace = useStudy();
  const syncStatus = useSyncStatus();
  const { display } = useHubDisplay(userId);
  const time = useHubActivity();
  const entries = usePlannerEntries(userId);
  const [browserTime, setNow] = useState<number>();
  const now = browserTime ?? serverTime;
  const [message, setMessage] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [accountPin, setAccountPin] = useState<StudySubject>();
  useEffect(() => {
    const sync = () => setNow(Date.now());
    const frame = requestAnimationFrame(sync);
    const interval = window.setInterval(sync, 1000);
    return () => { cancelAnimationFrame(frame); window.clearInterval(interval); };
  }, []);
  const stats = activityOverview(time, now);
  const bestDay = current === "progress" ? bestRecordedStudyDay(time, now) : 0;
  const subjects = Array.from(new Map([...workspace.subjects, ...accountSubjects.filter(s => !workspace.subjects.some(p => p.path === s.path))].map(s => [s.path,s])).values());
  const paperProgress = useSubjectPaperProgress(subjects);
  const availability = useCourseAvailability(subjects);
  const accountPinOptions = accountPin && availability[accountPin.path]?.defaultOptions;
  function pinAccountSubject(subject: StudySubject, defaults?: StudySubjectDefaults) {
    const ok = addStudySubject(defaults ? { ...subject, defaults } : subject);
    setMessage(ok ? `${subject.name} pinned.` : "Couldn’t save this subject.");
    return ok;
  }
  const planned = subjects.map(s => ({ key:s.path, label:`${s.name} · ${s.board}` }));
  const today = browserTime === undefined ? new Date(serverTime).toISOString().slice(0,10) : dayKey(now);
  const prefs = useWeekPreferences(userId,weekStart(today));
  const {runway, confidence} = useQuickRunway(userId,subjects);
  const activeSubjects = subjects.filter(s=>!prefs.paused.includes(s.path));
  const activeVisits = workspace.recent.filter(v=>!prefs.paused.includes(v.subject.path));
  const activeMistakes = workspace.mistakes.filter(m=>!prefs.paused.some(path=>m.href===path||m.href?.startsWith(path+"/")));
  const [reviewLastWeek, setReviewLastWeek] = useState(false);
  const reviewFrom = shiftWeek(today, reviewLastWeek ? -1 : 0);
  const sunday = new Date(reviewFrom+"T12:00:00");
  sunday.setDate(sunday.getDate()+6);
  // Node and browsers can use different Unicode spacing for Intl date ranges.
  // The browser can format the local range after the server snapshot hydrates.
  const reviewLabel = browserTime === undefined ? "" : new Intl.DateTimeFormat("en-GB", {day:"numeric", month:"short"})
    .formatRange(new Date(reviewFrom+"T12:00:00"), sunday);
  const week = weekReview(entries,reviewFrom,weeklyTrackedSeconds(time,reviewFrom,now),today);
  function toggleBusy() { setMessage(prefs.setBusy(!prefs.busy) ? "" : "Couldn’t save week settings in this browser."); }
  const due = workspace.mistakes.filter(m => mistakeIsDue(m, now)).length;
  const calendarExport = (current === "exams" || current === "plan") ? <HubCalendarExport
    key={current} exams={runway} entries={entries} subjects={planned} today={today} initialScope={current === "exams" ? "exams" : "plan"} /> : undefined;
  const hour = new Date(now).getHours();
  const greeting = browserTime === undefined ? "Welcome back" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const max = Math.max(1800, ...stats.days.map(x => x.seconds));
  return <div className="student-hub mx-auto max-w-[88rem] px-3 py-4 sm:px-6 sm:py-7">
    <h1 className="sr-only">Student Hub</h1>
    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[13rem_minmax(0,1fr)]">
      <aside className="hub-card min-w-0 px-2 py-3 lg:sticky lg:top-34 lg:p-3">
        <p className="px-2 pb-2 text-[11px] font-bold uppercase tracking-[.2em] text-secondary">Student Hub</p>
        <nav aria-label="Student Hub" className="flex items-center gap-1 overflow-x-auto px-1 pb-1 lg:grid lg:grid-cols-1 lg:items-stretch lg:overflow-visible lg:px-0 lg:pb-0">
          {navGroups.map(([heading, ids]) => <Fragment key={heading ?? "main"}>
            {heading && <p className="shrink-0 px-2 text-[10px] font-bold uppercase tracking-[.16em] text-secondary lg:mt-3 lg:pb-0.5">{heading}</p>}
            {ids.filter(id => id !== "canopy" || canopyPreview).map(id => { const [, label, Icon] = sections.find(s => s[0] === id)!;
              return <Link key={id} href={hubLink(id)} scroll={false} aria-current={current === id ? "page" : undefined} className="hub-nav shrink-0 whitespace-nowrap lg:whitespace-normal">
                <Icon className="size-4 shrink-0" aria-hidden="true" /><span className="min-w-0">{label}</span>
              </Link>; })}
          </Fragment>)}
        </nav>
        {userId === "visitor" ? accountsEnabled
          ? <div className="mt-3 rounded-xl border border-accent/30 bg-accent/10 p-3 text-xs leading-relaxed text-secondary lg:mt-4">
              <p><strong className="text-foreground">Your progress is only saved on this browser.</strong> Create a free account to keep it on every device.</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <Link href="/sign-up" className="inline-flex min-h-9 items-center rounded-lg bg-accent px-3 font-semibold text-white hover:opacity-90">Create free account</Link>
                <Link href="/sign-in" className="inline-flex min-h-9 items-center font-semibold text-accent hover:underline">Sign in</Link>
              </div>
            </div>
          : <p className="mt-4 hidden border-t border-[var(--surface-border)] px-2 pt-3 text-[11px] leading-relaxed text-secondary lg:block">{syncStatusText(syncStatus)}</p>
          : (syncStatus === "offline" || syncStatus === "unavailable") && <p className="mt-4 border-t border-[var(--surface-border)] px-2 pt-3 text-[11px] leading-relaxed text-secondary">{syncStatus === "offline" ? syncStatusText(syncStatus) : "Your account couldn’t be reached, so changes are saved on this browser for now."}</p>}
      </aside>
      <div className="min-w-0">
        {current !== "today" && <FocusTimer key={userId} userId={userId} compact />}
        {current === "canopy" ? <Canopy subjects={subjects} available={Boolean(canopyAvailable)} initialRoom={canopyRoom} /> : current === "today" ? <div className="space-y-4">
          <section className="hub-hero" aria-labelledby="today-action-title">
            <HeroIllustration />
            <div className="relative z-10 max-w-[36rem]">
              <p className="text-xs font-bold text-accent">{greeting}{firstName ? `, ${firstName}` : ""}.</p>
              <TodayStudyAction userId={userId} subjects={activeSubjects} visits={activeVisits} mistakes={activeMistakes} pausedOnly={subjects.length>0&&!activeSubjects.length} busy={prefs.busy} now={now} today={today} availability={availability} onAdd={() => setPickerOpen(true)} />
              <ExactResumeLink now={now} />
            </div>
          </section>
          <ReviewQueue entries={entries} mistakes={workspace.mistakes} today={today} now={now} paused={prefs.paused} busy={prefs.busy} />
          {subjects.length>0&&<div className="hub-card flex flex-wrap items-center justify-between gap-2 p-3 sm:px-4">
            <p className="text-sm"><strong>Busy week</strong> <span className="text-secondary">Shorter suggestions through Sunday. Nothing is rescheduled or carried over.</span></p>
            <button type="button" aria-pressed={prefs.busy} className="hub-soft" onClick={toggleBusy}>{prefs.busy?"Turn off busy week":"Turn on busy week"}</button>
            <span role="status" className="text-xs text-secondary">{message}</span>
          </div>}
          {subjects.length > 0 ? <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(16rem,1fr)]">
            <div className="min-w-0 space-y-4">
              <section className="hub-card p-4 sm:p-5" aria-labelledby="hub-my-subjects">
                <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="hub-my-subjects" className="font-bold">My Subjects</h2><Internal view="subjects">Manage subjects</Internal></div>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">{subjects.slice(0,6).map((s,i) => <li key={s.path} className={`hub-subject hub-course-card ${cardColors[i%4]}`}>
                  <Link className="flex min-h-11 items-center gap-2 rounded-md hover:underline" href={s.path}><Pictogram icon={BookOpen}/><span className="min-w-0 flex-1"><strong className="block break-words text-sm">{s.name}</strong><span className="mt-0.5 block text-xs text-secondary">{s.level} · {s.board}</span></span><ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>
                  <p className="text-xs text-secondary">{courseAvailabilityLabel(availability[s.path])}</p>
                  {prefs.paused.includes(s.path)&&<p className="text-xs font-semibold">Paused this week</p>}
                  {availability[s.path]?.papers && <p className="text-xs text-secondary">{progressLabel(paperProgress[s.path.slice(1)])}</p>}
                  <div className="flex flex-wrap gap-x-4">
                    {availability[s.path]?.papers && <Link className="hub-link min-h-11" href={s.path + "/past-papers"}>Past papers</Link>}
                    {availability[s.path]?.bank && <Link className="hub-link min-h-11" href={s.path + "/question-bank"}>Question Bank</Link>}
                    <Link className="hub-link min-h-11" href={s.path + "/past-papers#report-resource"}><Flag className="size-3.5" aria-hidden="true" /> Report a resource</Link>
                  </div>
                </li>)}</ul>
              </section>
              <RunwayTeaser userId={userId} subjects={subjects} today={today} />
              <BankProgress subjects={subjects} now={now} />
              <details className="hub-card p-4"><summary className="cursor-pointer text-sm font-semibold">Choose my own session length</summary>
                <QuickRevision userId={userId} subjects={activeSubjects} visits={activeVisits} mistakes={activeMistakes} now={now} today={today} />
              </details>
              <p className="px-1 text-sm italic text-secondary">“{prompts[browserTime === undefined ? 0 : new Date(now).getDay()]}”</p>
              {browserTime !== undefined ? <WeekPlan now={now} entries={entries} /> : <section className="hub-card p-4 sm:p-5"><h2 className="font-bold">This week</h2></section>}
              {workspace.recent.length > 0 && <section className="hub-card p-4 sm:p-5"><h2 className="mb-2 font-bold">Recently opened</h2><ul className="divide-y divide-[var(--surface-border)]">
                {workspace.recent.slice(0,4).map(v => <li key={v.subject.path}><Link href={studyResumeHref(v.subject,v)} className="flex min-h-11 items-center justify-between gap-2 py-2 text-sm hover:text-accent"><span>{v.subject.name} <span className="text-xs text-secondary">· {v.label}</span></span><ArrowRight className="size-4 shrink-0" aria-hidden="true"/></Link></li>)}
              </ul></section>}
            </div>
            <div className="min-w-0 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {([[Flame,"Streak",`${stats.streak} ${stats.streak === 1 ? "day" : "days"}`],[Clock,"Studied today",formatStudyTime(stats.todaySeconds)],[BarChart3,"This week",formatStudyTime(stats.weekSeconds)],[Pencil,"Questions today",String(stats.todayQuestions)]] as const).filter(([, label]) => label !== "Streak" || !display.hideStreak).map(([Icon,label,value]) =>
                  <Link key={label} href={hubLink("progress")} scroll={false} className="hub-card hub-stat p-3"><span className="flex flex-wrap items-center gap-1 text-[11px] font-semibold text-secondary"><Icon className="size-4 text-accent" aria-hidden="true"/>{label}</span><strong className="mt-1 block text-xl tabular-nums">{value}</strong></Link>)}
              </div>
              <Link href={hubLink("daily")} scroll={false} className="hub-shortcut"><Pictogram icon={Trophy}/><span className="min-w-0 flex-1"><strong className="block text-sm">Daily Challenge</strong><span className="text-xs text-secondary">{display.hidePoints || display.hideStreak ? "Two difficulties, with fresh questions each day." : "Two difficulties. Earn points and build a streak."}</span></span><ArrowRight className="size-4 shrink-0" aria-hidden="true"/></Link>
              <WeeklyGoal userId={userId} seconds={stats.weekSeconds} />
              <FocusTimer userId={userId} />
              <Link href={hubLink("cards")} scroll={false} className="hub-shortcut"><Pictogram icon={Layers}/><span className="min-w-0 flex-1"><strong className="block text-sm">Flashcards</strong><span className="text-xs text-secondary">Browse decks by subject</span></span><ArrowRight aria-hidden="true" className="size-4 shrink-0"/></Link>
              <Link href={hubLink("mistakes")} scroll={false} className="hub-shortcut"><Pictogram icon={NotebookPen}/><span className="min-w-0 flex-1"><strong className="block text-sm">Saved &amp; retries</strong><span className="text-xs text-secondary">{due ? `${due} ready to review` : "Review tricky questions"}</span></span><ArrowRight aria-hidden="true" className="size-4 shrink-0"/></Link>
              <Garden studiedDays={stats.studiedDays} compact />
            </div>
          </div> : <>
            <FocusTimer userId={userId} />
          </>}
        </div> : <>
          <p className="mb-3 text-xs font-bold uppercase tracking-[.19em] text-accent">Student Hub <ArrowDownRight className="inline size-3" aria-hidden="true" /></p>
          {current === "subjects" && <>
            <HHeading title="My Subjects" description="Pin subjects from any qualification and pick up where you left off." />
            {accountSubjects.length > 0 && <section className="hub-card mb-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">From your account setup</h3>{accountChangeAt ? <span className="text-xs text-secondary">Editable from {new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"Europe/London"}).format(accountChangeAt)}</span> : <Link className="hub-link" href="/onboarding">Edit account choices</Link>}</div><p className="mt-1 text-sm text-secondary">Account choices appear in the Hub. Pin any of them to keep them in your browser’s My Subjects list as well.</p>
              <div className="mt-3 flex flex-wrap gap-2">{accountSubjects.filter(s => !workspace.subjects.some(p => p.path === s.path)).map(s => <button key={s.path} type="button" className="hub-soft" onClick={() => hasSubjectDefaultOptions(availability[s.path]?.defaultOptions) ? setAccountPin(s) : pinAccountSubject(s)}><Plus className="size-3.5" aria-hidden="true" />{s.name} · {s.board}</button>)}</div><p role="status" className="mt-2 text-xs text-secondary">{message}</p>
            </section>}
            <MySubjects embedded paused={prefs.paused} onPause={prefs.setPaused} />
          </>}
          {(current === "practice" || current === "papers" || current === "cards") && <SubjectLinks key={current} view={current} subjects={subjects} progress={paperProgress} availability={availability} onAdd={() => setPickerOpen(true)} />}
          {current === "daily" && <DailyChallenge subjects={subjects} userId={userId} now={now} display={display} />}
          {current === "exams" && <ExamRunway userId={userId} subjects={subjects} today={today} now={now} calendarExport={calendarExport} />}
          {current === "plan" && <StudyPlanner key={initialDay ?? "plan"} userId={userId} subjects={planned} busy={prefs.busy} onToggleBusy={toggleBusy} pausedPaths={prefs.paused} runway={runway} calendarExport={calendarExport} examDates={runway.map(r=>r.exam.date)} initialDay={initialDay} todayIso={browserTime === undefined ? new Date(serverTime).toISOString().slice(0,10) : dayKey(now)} />}
          {(current === "saved" || current === "mistakes") && <><HHeading title="Saved & retries" description="Bookmarks, questions to retry, and questions you’ve retried. Use the filters to switch views." /><MistakeBank key={current + (initialReview ?? "all")} initialReview={initialReview} initialFilter={current === "saved" ? "saved" : "all"} /></>}
          {current === "progress" && <><HHeading title="Progress" description={`See which papers you’ve completed, saved scores, and study time${syncStatus === "saved" || syncStatus === "saving" ? " across your devices" : " on this browser"}.`} />
            <StudySyncPanel />
            <PortableProgressPanel />
            <HubDisplayPreferences userId={userId} />
            <section className="hub-card mb-4 p-4 sm:p-5" aria-labelledby="weekly-review">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="weekly-review" className="font-bold">Weekly Review</h2>
                <button type="button" className="hub-soft min-h-11" onClick={() => setReviewLastWeek(!reviewLastWeek)}>{reviewLastWeek ? "See this week" : "See last week"}</button>
              </div>
              <p className="mt-1 text-sm text-secondary">{reviewLastWeek ? "Last week" : "This week"}{reviewLabel ? " · " + reviewLabel : ""}. Tracked study and sessions marked done are shown separately.</p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
                <div><dt className="text-secondary">Planned</dt><dd className="font-semibold">{week.planned} · {week.plannedMinutes} min</dd></div>
                <div><dt className="text-secondary">Marked done</dt><dd className="font-semibold">{week.done}</dd></div>
                <div><dt className="text-secondary">Tracked study</dt><dd className="font-semibold">{week.loggedMinutes} min</dd></div>
                <div><dt className="text-secondary">Moved</dt><dd className="font-semibold">{week.moved}</dd></div>
                <div><dt className="text-secondary">Skipped</dt><dd className="font-semibold">{week.skipped}</dd></div>
              </dl>
              <p className="mt-3 text-sm"><strong>One change for {reviewLastWeek ? "this week" : "next week"}:</strong> {week.suggestion}</p>
              <ApplyPlanChange userId={userId} review={week} />
              <Internal view="plan">Open study plan</Internal>
            </section>
            <div className="mb-4 grid gap-3"><WeeklyGoal userId={userId} seconds={stats.weekSeconds} /><PaperProgress subjects={subjects} progress={paperProgress} /><PaperScoreTrends subjects={subjects} /></div>
            <TopicsToRevisit subjects={subjects} now={now} runway={runway} confidence={confidence} paused={prefs.paused} />
            <BankTopicBreakdown />
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">{[[formatStudyTime(stats.todaySeconds),"Studied today"],[formatStudyTime(stats.weekSeconds),"This week"],[`${stats.streak} days`,"Current streak"],[String(stats.weekPapers),"Papers finished this week"]].filter(([, label]) => label !== "Current streak" || !display.hideStreak).map(([value,label]) => <div className="hub-card p-4" key={label}><strong className="block text-xl">{value}</strong><span className="text-xs text-secondary">{label}</span></div>)}</div>
            <section className="hub-card mt-4 p-4 sm:p-6"><h3 className="font-bold">Study time this week</h3>
              <ul className="mt-4 space-y-2">{(browserTime === undefined ? [] : stats.days).map(day => <li key={day.key} className="grid grid-cols-[3.3rem_minmax(0,1fr)_3.5rem] items-center gap-2 text-xs"><span>{day.date.toLocaleDateString("en-GB",{weekday:"short"})}</span><span className="h-3 overflow-hidden rounded-full bg-[var(--surface-strong)]"><span className="block h-full rounded-full bg-accent/80" style={{width:`${day.seconds/max*100}%`}} /></span><strong className="text-right">{formatStudyTime(day.seconds)}</strong></li>)}</ul>
              <p className="mt-4 text-xs text-secondary">{stats.todaySessions} {stats.todaySessions === 1 ? "session" : "sessions"} and {stats.todayQuestions} {stats.todayQuestions === 1 ? "question" : "questions"} recorded today.</p>
            </section>
            {browserTime !== undefined && <section className="hub-card mt-4 p-4 sm:p-6" aria-labelledby="year-activity">
              <h3 id="year-activity" className="font-bold">Your study year</h3>
              <p className="mt-1 text-xs text-secondary">The last 52 weeks. Brighter squares mean more time studying that day.</p>
              {bestDay > 0 && <p className="mt-2 text-sm"><strong>Most study time in a day:</strong> {formatStudyTime(bestDay)}</p>}
              <div className="mt-4 overflow-x-auto pb-2" tabIndex={0} role="region" aria-label="Scrollable 52-week study calendar">
                <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]">
                  {activityYear(time, now).map(day => {
                    const intensity = day.seconds ? Math.min(95, 26 + Math.ceil(day.seconds / 600) * 11) : 0;
                    return <span key={day.key} className="size-[11px] rounded-[3px] border border-[var(--surface-border)]"
                      title={day.future ? undefined : `${day.date.toLocaleDateString("en-GB", {dateStyle:"medium"})}: ${formatStudyTime(day.seconds)}`}
                      aria-hidden="true" style={{ background: day.future ? "transparent" : intensity ? `color-mix(in srgb, var(--color-accent) ${intensity}%, var(--hub-soft-surface))` : "var(--surface-strong)" }}/>;
                  })}
                </div>
              </div>
              <p className="mt-2 text-xs text-secondary">{stats.studiedDays} recorded {stats.studiedDays === 1 ? "study day" : "study days"} on this browser.</p>
            </section>}
          </>}
          {current === "garden" && <><HHeading title="Garden" description="Plant a little progress. Your plant grows with the days you study, not the days you sign in." /><Garden studiedDays={stats.studiedDays} /></>}
          {current === "lab" && <section className="hub-card p-5 sm:p-8"><Pictogram icon={FlaskConical} /><div className="mt-4"><HHeading title="Virtual Lab" description="Coming later: simulated science practicals. There aren’t any experiments to run yet." /></div><Internal view="today">Back to Today</Internal></section>}
        </>}
      </div>
    </div>
    {accountPin && accountPinOptions && <SubjectDefaultsDialog key={accountPin.path} subject={accountPin} options={accountPinOptions}
      onClose={() => setAccountPin(undefined)} onSave={defaults => pinAccountSubject(accountPin, defaults)} />}
    {pickerOpen && <StudySubjectPicker saved={subjects} onClose={() => setPickerOpen(false)} onAdd={() => setPickerOpen(false)} />}
  </div>;
}
