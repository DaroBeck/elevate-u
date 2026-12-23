"use client";

import Link from "next/link";
import { ThemePicker } from "@/components/layout/ThemePicker";
import dynamic from "next/dynamic";
import { ArrowDownRight, ArrowRight, BarChart3, Book, Bookmark, ChevronDown, CalendarCheck, CalendarDays, FileText, Flag, FlaskConical, FolderClosed, LibraryBig, Layers, NotebookPen, PanelLeftClose, PanelLeftOpen, Pencil, Plus, Share2, Sprout, Sun, Trees, Trophy, LampDesk, Heart, Sparkles, Gift, Gamepad2, ClipboardList, CalendarClock, BookOpen, ChartNoAxesCombined, GraduationCap, Focus, Import, Bell, type LucideIcon } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { resumeForCourse } from "@/lib/exactStudyResume";
import { hubFirstStep } from "@/lib/hubFirstStep";
import { todayStudyAction } from "@/lib/todayStudyAction";
import { useProtectedPapers } from "@/components/study/useProtectedPapers";
import { isProtectedMistake } from "@/lib/protectedPapers";
import { addToDeskLabel, libraryHref } from "@/lib/deskNavigation";
import { useSavedQuestionRefs } from "@/components/topical/savedQuestionRefs";
import type { HubCourseAvailabilityMap } from "@/lib/studyCoursePicker";
import { bestRecordedStudyDay } from "@/lib/hubDisplay";
import { ProgressCanopyLeaderboard, readDemoCanopyLeaderboard } from "./ProgressCanopyLeaderboard";
import { ProgressTracking } from "./ProgressTracking";
import { HubDisplayPreferences, useHubDisplay } from "./HubDisplayPreferences";
import type { SubjectPaperProgress } from "@/lib/paperChecklist";
import { activityOverview, activityYear, dayKey, formatStudyTime } from "@/lib/hubActivity";
import { mistakeIsDue, studyResumeHref, type StudySubject } from "@/lib/studyWorkspace";
import { addStudySubject, useStudy } from "@/components/study/studyStorage";
import { SubjectDefaultsDialog } from "@/components/study/SubjectDefaultFields";
import { hasSubjectDefaultOptions, studyFormatLabels, type StudySubjectDefaults } from "@/lib/studySubjectDefaults";
import { StudySubjectPicker } from "@/components/study/StudySubjectPicker";
import { MySubjects } from "@/components/study/MySubjects";
import { MistakeBank } from "@/components/study/MistakeBank";
import { StreakCard, WeeklyGoals, type WeekStats } from "./StreakGoals";
import { Garden } from "./Garden";
import { ShareProgress, ShareProgressLocked } from "./ShareProgress";
import { ExamRunway, RunwayTeaser, useQuickRunway } from "./ExamRunway";
import { BankProgress, BankTopicBreakdown } from "./BankProgress";
import { syncStatusText, useSyncStatus } from "@/components/sync/syncStatus";
import { QuickRevision } from "./QuickRevision";
import { shiftWeek, weekReview, weekStart, weeklyTrackedSeconds } from "@/lib/hubWeek";
import { useWeekPreferences } from "./WeekPreferences";
import { ExactResumeLink, useExactStudyResume, usePracticeResumes } from "@/components/study/ExactResume";
import { TodayStudyAction } from "./TodayStudyAction";
import { FirstDeskStart } from "./FirstDeskStart";
import { PaperScoreTrends } from "./PaperScoreTrends";
import { PortableProgressPanel } from "@/components/study/PortableProgressPanel";
import { StudyRecoveryPanel } from "@/components/study/StudyRecoveryPanel";
import { StudySyncPanel } from "@/components/study/StudySync";
import { ReviewQueue, TopicsToRevisit } from "./ReviewQueue";
import { Canopy } from "@/components/canopy/Canopy";
import { HubCalendarExport } from "./HubCalendarExport";
import { ProgressOverview } from "./ProgressOverview";
import { ExamReadiness } from "./ExamReadiness";
import { FocusTimer, useLegacyFocusRun } from "./FocusTimer";
import { RevisionShortcuts } from "@/components/study/RevisionShortcuts";
import { TodayAgenda, TodayTimer, DeskShortcuts } from "./TodayPanels";
import { BookShelf } from "@/components/shared/BookShelf";
import { usePaperQuestions } from "@/components/pastpapers/paperQuestionStore";
import { paperBookmarks } from "@/lib/paperQuestionMarks";
import { StudyPlanner, usePlannerEntries } from "./StudyPlanner";
import { useCoursePlanRequest } from "./CoursePlanPreview";
import { ApplyPlanChange } from "./PlanPreferences";
import { useCourseAvailability } from "./courseAvailability";
import { useSubjectPaperProgress } from "./paperProgressStorage";
import { DeskGradeBadges } from "./DeskGradeBadges";
import { useHubActivity, useOwnedHubActivity } from "./hubActivityStorage";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { getStudyAccountScope } from "@/lib/accountStudyScope";
import { useAccrueStudyRewards } from "./studyRewardsStorage";
import { useCaptureGardenEvidence } from "./gardenWorldStorage";
import { useCaptureCompanionEvidence } from "./studyCompanionStorage";
import { dayAt, type PlannerEntry } from "@/lib/studyPlanner";
import { useDeskSidebar } from "./useDeskSidebar";
import { QuickNoteCapture } from "@/components/notebook/QuickNoteCapture";
import "./desk-sidebar.css";

const DailyChallenge=dynamic(()=>import("./DailyChallenge").then(m=>m.DailyChallenge));
const StudyRoom=dynamic(()=>import("./StudyRoom").then(m=>m.StudyRoom));
const StudyCompanion=dynamic(()=>import("./StudyCompanion").then(m=>m.StudyCompanion));
const StudyQuests=dynamic(()=>import("./StudyQuests").then(m=>m.StudyQuests));
const RewardsClub=dynamic(()=>import("@/components/rewards/RewardsClub").then(m=>m.RewardsClub));
const RevisionArcade=dynamic(()=>import("@/components/arcade/RevisionArcade").then(m=>m.RevisionArcade));
const TaskDesk=dynamic(()=>import("@/components/studyLife/TaskDesk").then(m=>m.TaskDesk));
const TaskDeskCard=dynamic(()=>import("@/components/studyLife/TaskDesk").then(m=>m.TaskDeskCard));
const AssignmentDeskCard=dynamic(()=>import("@/components/studyLife/AssignmentDeskCard").then(m=>m.AssignmentDeskCard));
const SchoolDay=dynamic(()=>import("@/components/studyLife/SchoolDay").then(m=>m.SchoolDay));
const SchoolDayCard=dynamic(()=>import("@/components/studyLife/SchoolDay").then(m=>m.SchoolDayCard));
const SchoolReminderCard=dynamic(()=>import("@/components/studyLife/SchoolNoticeboard").then(m=>m.SchoolReminderCard));
const SchoolNoticeboard=dynamic(()=>import("@/components/studyLife/SchoolNoticeboard").then(m=>m.SchoolNoticeboard));
const Assignments=dynamic(()=>import("@/components/studyLife/Assignments").then(m=>m.Assignments));
const SchoolImports=dynamic(()=>import("@/components/studyLife/SchoolImports").then(m=>m.SchoolImports));
const StudyRoutines=dynamic(()=>import("@/components/studyLife/StudyRoutines").then(m=>m.StudyRoutines));
const StudyJournal=dynamic(()=>import("@/components/studyLife/StudyJournal").then(m=>m.StudyJournal));
const StudyMethods=dynamic(()=>import("@/components/studyLife/StudyMethods").then(m=>m.StudyMethods));
const SchoolAssessments=dynamic(()=>import("@/components/studyLife/SchoolAssessments").then(m=>m.SchoolAssessments));
const StudyAnalytics=dynamic(()=>import("@/components/studyLife/StudyAnalytics").then(m=>m.StudyAnalytics));
const FocusLaunch=dynamic(()=>import("@/components/studyLife/FocusLaunch").then(m=>m.FocusLaunch));

const sections = [
  ["today", "Today", Sun], ["daily", "Daily Challenge", Trophy], ["subjects", "Subjects", FolderClosed],
  ["plan", "Study plan", CalendarDays], ["exams", "Exam timetable", CalendarCheck],
  ["practice", "Practice", Pencil], ["papers", "Past papers", FileText], ["cards", "Flashcards", Layers],
  ["mistakes", "Mistake Bank", NotebookPen], ["saved", "Bookmarks", Bookmark], ["notebook", "My Notebook", NotebookPen],
  ["progress", "Progress", BarChart3], ["garden", "Garden", Sprout],
  ["lab", "Lab", FlaskConical], ["canopy", "Canopy", Trees],
  ["focus","Start studying",Focus], ["school-day","School planner",CalendarClock], ["tasks","Task Desk",ClipboardList], ["notices","Noticeboard",Bell], ["assignments","Assignments",ClipboardList], ["school-imports","School imports",Import], ["routines","Study routines",CalendarClock], ["journal","Study journal",NotebookPen], ["methods","Study methods",BookOpen], ["assessments","School assessments",GraduationCap], ["analytics","Study analytics",ChartNoAxesCombined],
  ["room", "Study Room", LampDesk], ["quests", "Quests & collections", Sparkles], ["companion", "Study companion", Heart], ["rewards", "Rewards club", Gift], ["arcade","Revision Arcade",Gamepad2],
] as const;
type Section = typeof sections[number][0];
const hubLink = (part: Section) => part === "today" ? "/hub" : `/hub?view=${part}`;
function DeskNavigation({ current, subjects }: { current: Section; subjects: StudySubject[] }) {
  const rows = (ids: Section[]) => ids.map(id => {
    const [, name, Icon] = sections.find(s => s[0] === id)!;
    return <Link key={id} href={hubLink(id)} scroll={false}
      aria-current={current === id ? "page" : id === "plan" && current === "exams" ? "location" : undefined} className="hub-nav shrink-0">
      <Icon className="size-4 shrink-0" aria-hidden="true" /><span>{id === "plan" ? "Plan" : id === "subjects" ? "My Subjects" : name}</span>
    </Link>;
  });
  const revision = [ "practice", "papers", "cards", "saved", "mistakes" ] as Section[];
  return <>
    <nav aria-label="My Desk" className="desk-compact-nav">
      {rows(["today","focus","plan","school-day","tasks","assignments","notices","progress","notebook","arcade","room","canopy","garden"])}
    </nav>
    <div className="desk-rail-folders">
      <div className="desk-rail-heading">
        <Link href={hubLink("subjects")} scroll={false} aria-current={current === "subjects" ? "page" : undefined} className="hub-nav"><FolderClosed className="size-4 shrink-0" aria-hidden="true" />My Subjects</Link>
        <Link href={libraryHref} className="hub-soft desk-icon-link" aria-label="Add a subject from the Library" title="Add a subject from the Library"><Plus size={17} aria-hidden="true" /></Link>
      </div>
      {subjects.length > 0 && <ul className="desk-rail-books" aria-label="Saved subjects">{subjects.slice(0,6).map((s,i) =>
        <li key={s.path}><Link href={s.path} className="desk-rail-course" title={`${s.level} · ${s.board}`} aria-label={`${s.name}, ${s.level}, ${s.board}`}>
          <span className={`desk-book desk-book-small desk-spine-${i%4}`}><Book size={13} aria-hidden="true" /></span>
          <span className="min-w-0">{s.name}<small className="block text-secondary">{[s.level,s.board].filter(Boolean).join(" · ")}</small></span>
        </Link></li>)}
        {subjects.length>6 && <li><Link className="hub-link min-h-11" href={hubLink("subjects")} scroll={false}>See all {subjects.length}</Link></li>}
      </ul>}
    </div>
    <details className="desk-tools" key={"organisation:"+current} open={["school-imports","routines","journal","methods","assessments","analytics"].includes(current) ? true : undefined}>
      <summary>Study tools <ChevronDown size={16} aria-hidden="true" /></summary>
      <nav aria-label="Study tools" className="desk-compact-nav">{rows(["school-imports","routines","journal","methods","assessments","analytics"])}</nav>
    </details>
    <details className="desk-tools" key={"motivation:"+current} open={["quests","companion","rewards"].includes(current) ? true : undefined}>
      <summary>Study life <ChevronDown size={16} aria-hidden="true" /></summary>
      <nav aria-label="Study life" className="desk-compact-nav">{rows(["quests","companion","rewards"])}</nav>
    </details>
    <details className="desk-tools" key={current} open={revision.includes(current) ? true : undefined}>
      <summary>Revision shortcuts <ChevronDown size={16} aria-hidden="true" /></summary>
      <nav aria-label="Revision shortcuts" className="desk-compact-nav">{rows(revision)}</nav>
    </details>
    <Link href={libraryHref} className="hub-nav desk-library-link mt-2"><LibraryBig className="size-4 shrink-0 text-accent" aria-hidden="true" /><span className="flex-1">Browse the Library</span><ArrowRight className="size-4" aria-hidden="true" /></Link>
  </>;
}

function PlanNavigation({ current }: { current: "plan" | "exams" }) {
  return <nav aria-label="Plan sections" className="desk-plan-views hub-card mb-4">
    <Link className="hub-nav" href={hubLink("plan")} scroll={false} aria-current={current === "plan" ? "page" : undefined}><CalendarDays size={17} aria-hidden="true" />Study plan</Link>
    <Link className="hub-nav" href={hubLink("tasks")} scroll={false}><ClipboardList size={17} aria-hidden="true"/>Task Desk</Link>
    <Link className="hub-nav" href={hubLink("school-day")} scroll={false}><CalendarClock size={17} aria-hidden="true"/>School planner</Link>
    <Link className="hub-nav" href={hubLink("assignments")} scroll={false}><ClipboardList size={17} aria-hidden="true"/>Assignments</Link>
    <Link className="hub-nav" href={hubLink("exams")} scroll={false} aria-current={current === "exams" ? "page" : undefined}><CalendarCheck size={17} aria-hidden="true" />Exam timetable</Link>
    <Link className="hub-nav" href={hubLink("school-imports")} scroll={false}><Import size={17} aria-hidden="true"/>School imports</Link>
  </nav>;
}

const cardColors = ["hub-blue", "hub-mint", "hub-lavender", "hub-peach"];

function HHeading({ title, description }: { title: string; description: string }) {
  return <header className="mb-5"><h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2><p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-secondary">{description}</p></header>;
}
function Pictogram({ icon: Icon }: { icon: LucideIcon }) {
  return <span className="hub-icon"><Icon className="size-[19px]" aria-hidden="true" /></span>;
}
function Internal({ view, children }: { view: Section; children: React.ReactNode }) {
  return <Link className="hub-link" href={hubLink(view)} scroll={false}>{children}<ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>;
}
function WeekPlan({ now, entries }: { now: number; entries: PlannerEntry[] }) {
  const week = activityOverview([], now).days;
  const date = dayKey(now);
  const upcoming = entries.filter(item => item.status!=="done" && item.status!=="skipped" && +new Date(item.date + "T" + item.time) + item.duration * 60000 > now).slice(0, 3);
  return <section className="hub-card desk-week p-4 sm:p-5" aria-labelledby="week-plan">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 id="week-plan" className="font-bold">This week</h2><Internal view="plan">Open plan</Internal></div>
    <div className="desk-calendar grid grid-cols-4 gap-1.5 sm:grid-cols-7 sm:gap-2">
      {week.map(d => {
        const sessions = entries.filter(e => e.date === d.key && e.status !== "skipped").sort((a,b) => a.time.localeCompare(b.time));
        return <Link key={d.key} href={`/hub?view=plan&day=${d.key}`} scroll={false} aria-current={d.key === date ? "date" : undefined} className="hub-day" aria-label={`${d.date.toLocaleDateString("en-GB", {day:"numeric", month:"long", weekday:"long"})}, ${sessions.length} ${sessions.length === 1 ? "session" : "sessions"}`}>
          <span className="desk-date"><span>{d.key === date ? "Today" : d.date.toLocaleDateString("en-GB",{weekday:"short"})}</span><strong>{d.date.getDate()}</strong></span>
          {sessions.length ? <>
            {sessions.slice(0,2).map(session => <span key={session.id} data-done={session.status === "done"} className="desk-event" title={session.title}>{session.title}</span>)}
            {sessions.length>2 && <small className="desk-no-event">+{sessions.length-2} more</small>}
          </> : <span className="desk-no-event" aria-hidden="true">+</span>}
        </Link>;
      })}
    </div>
    {upcoming.length ? <ul className="mt-3 divide-y divide-[var(--surface-border)]">
      {upcoming.map(entry => <li key={entry.id} className="flex items-center justify-between gap-3 py-2 text-sm"><span className="min-w-0 break-words font-semibold">{entry.title}</span><span className="shrink-0 text-xs text-secondary">{dayAt(entry.date).toLocaleDateString("en-GB",{day:"numeric",month:"short"})} · {entry.time}</span></li>)}
    </ul> : <p className="mt-3 text-xs text-secondary">Nothing scheduled yet. Add your next revision session to your plan.</p>}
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
function SubjectLinks({ view, subjects, progress, availability, onAdd }: { view: "practice" | "papers"; subjects: StudySubject[]; progress: Record<string, SubjectPaperProgress>; availability: HubCourseAvailabilityMap; onAdd: () => void }) {
  const options = {
    practice: ["Topic Practice", "See where original exam-style questions are published. For past-paper questions, look for Question Bank on the subject page.", "topic-practice", "Open Topic Practice"],
    papers: ["Past papers", "Open the full paper archive for one of your subjects, with its filters, mark schemes and timer.", "past-papers", "Open past papers"],
  } as const;
  const [title, desc, suffix, action] = options[view];
  const [search, setSearch] = useState("");
  const visible = subjects.filter(s => `${s.name} ${s.board} ${s.level}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <section>
    <HHeading title={title} description={desc} />
    {subjects.length > 0 && <input type="search" aria-label="Filter your subjects" placeholder="Filter your subjects" value={search} onChange={e => setSearch(e.target.value)} className="mb-4 min-h-11 w-full rounded-xl border border-[var(--surface-border)] bg-primary-light px-3 sm:max-w-xs" />}
    {visible.length ? <ul className="grid gap-3 sm:grid-cols-2">{visible.map((subject, i) => {
      const published = availability[subject.path];
      const hasResource = published?.[view];
      const unavailable = view === "papers" ? "No question papers published yet" : "No original questions published yet";
      return <li key={subject.path}>
        <Link className={`hub-subject ${cardColors[i%4]}`} href={hasResource ? `${subject.path}/${suffix}` : subject.path}>
          <Pictogram icon={view === "practice" ? Pencil : FileText} />
          <div className="min-w-0 flex-1"><p className="break-words font-bold">{subject.name}</p><p className="text-xs text-secondary">{subject.level} · {subject.board}</p>
            <p className="mt-2 text-xs font-semibold">{hasResource ? action : "Open subject"}</p>
            <p className="mt-1 text-xs text-secondary">{hasResource ? view === "papers" && progressLabel(progress[subject.path.slice(1)]) : published ? unavailable : "Publication status not confirmed"}</p>
          </div><ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      </li>;
    })}</ul> : <div className="hub-card p-5"><p className="text-sm text-secondary">{subjects.length ? "No matching subjects." : "Add a subject first so you can jump straight to the right exam board."}</p>{!subjects.length && <button type="button" className="hub-soft mt-3" onClick={onAdd}>Add a subject</button>}</div>}
  </section>;
}

export function StudentHub({ accountsEnabled = false, firstName, userId, accountSubjects, view, initialDay, initialReview, initialCoursePlan, serverTime, accountChangeAt, canopyAvailable, canopyDemo, canopyRoom, notebookView, studyWorldPreview = false, arcadeInitialGame, duelsAvailable = false }: { accountsEnabled?: boolean; firstName?: string; userId: string; accountSubjects: StudySubject[]; view?: string; initialDay?: string; initialReview?: string; initialCoursePlan?: string; serverTime: number; accountChangeAt?: number; canopyAvailable?: boolean; canopyDemo?:boolean; canopyRoom?: string; notebookView?:ReactNode; studyWorldPreview?:boolean; arcadeInitialGame?:string; duelsAvailable?:boolean }) {
  const current: Section = sections.some(([id]) => id === view) ? view as Section : "today";
  const workspace = useStudy();
  const { collapsed: sidebarCollapsed, toggle: toggleSidebar } = useDeskSidebar(userId);
  const sidebarContentId = useId();
  const bookmarkCount = useSavedQuestionRefs().length;
  const paperBookmarkCount = paperBookmarks(usePaperQuestions()).length;
  const legacyFocus = useLegacyFocusRun(userId);
  const protectedPapers=useProtectedPapers(userId);
  const syncStatus = useSyncStatus();
  const { display } = useHubDisplay(userId);
  const time = useHubActivity();
  const ownedTime = useOwnedHubActivity();
  const studyOwner = useAccountOwner();
  const entries = usePlannerEntries(userId);
  const [browserTime, setNow] = useState<number>();
  const now = browserTime ?? serverTime;
  const exactResume = useExactStudyResume(now);
  const practiceResumes = usePracticeResumes();
  const [message, setMessage] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [firstPickerOpen, setFirstPickerOpen] = useState(false);
  const setupId = useId();
  const setupPicker = useRef<HTMLElement>(null);
  const setupButton = useRef<HTMLButtonElement>(null);
  const firstTaskLink = useRef<HTMLAnchorElement>(null);
  const [deskAdded, setDeskAdded] = useState("");
  const [accountPin, setAccountPin] = useState<StudySubject>();
  useEffect(() => {
    const sync = () => setNow(Date.now());
    const frame = requestAnimationFrame(sync);
    const interval = window.setInterval(sync, 1000);
    return () => { cancelAnimationFrame(frame); window.clearInterval(interval); };
  }, []);
  const stats = activityOverview(time, now);
  const weekStats: WeekStats = { ...stats, todayKey: dayKey(now) };
  const bestDay = current === "progress" ? bestRecordedStudyDay(time, now) : 0;
  const subjects = useMemo(()=>Array.from(new Map([...workspace.subjects, ...accountSubjects.filter(s => !workspace.subjects.some(p => p.path === s.path))].map(s => [s.path,s])).values()),[workspace.subjects,accountSubjects]);
  const paperProgress = useSubjectPaperProgress(subjects, current === "today" || current === "subjects");
  const availability = useCourseAvailability(subjects);
  const accountPinOptions = accountPin && availability[accountPin.path]?.defaultOptions;
  function pinAccountSubject(subject: StudySubject, defaults?: StudySubjectDefaults) {
    const ok = addStudySubject(defaults ? { ...subject, defaults } : subject);
    setMessage(ok ? `${subject.name} added to My Desk.` : "Couldn’t save this subject.");
    return ok;
  }
  const today = browserTime === undefined ? new Date(serverTime).toISOString().slice(0,10) : dayKey(now);
  const prefs = useWeekPreferences(userId,weekStart(today));
  // Account-local mistake evidence is used only when that workspace has an explicit owner.
  const ownedWorkspace = studyOwner && (studyOwner === "visitor" ? getStudyAccountScope() === null : getStudyAccountScope() === studyOwner);
  const rewardMistakes = ownedWorkspace ? workspace.mistakes : [];
  const worldSubjects = ownedWorkspace ? subjects : studyOwner === userId && studyOwner !== "visitor" ? accountSubjects : [];
  const rewardEvidence = {owner: studyOwner === userId ? studyOwner : null, rows: ownedTime, entries, mistakes: rewardMistakes, now};
  useAccrueStudyRewards(rewardEvidence);
  useCaptureGardenEvidence(rewardEvidence.owner, ownedTime, now, worldSubjects, time);
  useCaptureCompanionEvidence(rewardEvidence.owner, ownedTime, now);
  const coursePlan=useCoursePlanRequest(current==="plan"?initialCoursePlan:undefined);
  const plannerRunwaySubjects=coursePlan&&!subjects.some(s=>s.path===coursePlan.course.path)?[...subjects,coursePlan.course]:subjects;
  const {runway, confidence} = useQuickRunway(userId,subjects);
  const {runway:coursePlanningRunway}=useQuickRunway(userId,plannerRunwaySubjects);
  const plannerSubjects=plannerRunwaySubjects.map(s=>({key:s.path,label:`${s.name} · ${s.board}`}));
  const savedPlannerSubjects=subjects.map(s=>({key:s.path,label:`${s.name} · ${s.board}`}));

  const activeSubjects = subjects.filter(s=>!prefs.paused.includes(s.path));
  const activeVisits = workspace.recent.filter(v=>!prefs.paused.includes(v.subject.path));
  const activeMistakes = workspace.mistakes.filter(m=>!prefs.paused.some(path=>m.href===path||m.href?.startsWith(path+"/")));
  const focusStep=current==="focus"&&ownedWorkspace?hubFirstStep({subjects:activeSubjects,latest:activeVisits[0],availability,recommendation:todayStudyAction({subjects:activeSubjects,visits:activeVisits,mistakes:activeMistakes.filter(m=>!isProtectedMistake(protectedPapers,m)),now,today,runway,confidence})}):undefined;
  const [reviewLastWeek, setReviewLastWeek] = useState(false);
  const reviewFrom = shiftWeek(today, reviewLastWeek ? -1 : 0);
  const sunday = new Date(reviewFrom+"T12:00:00");
  sunday.setDate(sunday.getDate()+6);
  // Two plain dates rather than formatRange, whose spacing differs between Node and browsers (a hydration mismatch).
  const shortDate = new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short"});
  const reviewLabel = `${shortDate.format(new Date(reviewFrom+"T12:00:00"))} – ${shortDate.format(sunday)}`;
  const week = weekReview(entries,reviewFrom,weeklyTrackedSeconds(time,reviewFrom,now),today);
  function toggleBusy() { setMessage(prefs.setBusy(!prefs.busy) ? "" : "Couldn’t save week settings in this browser."); }
  const due = workspace.mistakes.filter(m => mistakeIsDue(m, now)).length;
  const calendarExport = (current === "exams" || current === "plan") ? <HubCalendarExport
    key={current} exams={runway} entries={entries} subjects={savedPlannerSubjects} today={today} initialScope="plan" onlyScope={current === "exams" ? "exams" : undefined} boardDatesOnly /> : undefined;
  const hour = new Date(now).getHours();
  const greeting = browserTime === undefined ? "Welcome back" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const plannedToday = entries.filter(entry => entry.date === today && entry.status !== "done" && entry.status !== "skipped").length;
  // Don't interrupt a returning learner or anyone who already has work queued.
  const newDesk = !workspace.recent.length && !exactResume && !plannedToday && !due && subjects.length <= 1 &&
    (!subjects.length || activeSubjects.length === 1);
  const firstCourse = newDesk ? activeSubjects[0] : undefined;
  const closeFirstPicker = () => {
    setFirstPickerOpen(false);
    requestAnimationFrame(() => setupButton.current?.focus());
  };
  const toggleFirstPicker = () => {
    if (firstPickerOpen) { closeFirstPicker(); return; }
    setFirstPickerOpen(true);
    requestAnimationFrame(() => setupPicker.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus());
  };
  return <div className="student-hub elevate-desk academia mx-auto max-w-[88rem] px-3 py-4 sm:px-6 sm:py-7">
    <h1 className="sr-only">My Desk</h1>
    <div className="desk-shell-layout grid min-w-0 items-start gap-4" data-sidebar-collapsed={sidebarCollapsed}>
      <aside className="hub-card hub-sidebar min-w-0 px-2 py-3 lg:sticky lg:top-34 lg:p-3" aria-label="My Desk sidebar">
        <div className="desk-sidebar-label desk-sidebar-heading text-[11px] font-bold uppercase tracking-[.2em] text-secondary">
          {!sidebarCollapsed && <span>My Desk</span>}
          <button type="button" className="desk-sidebar-toggle" onClick={toggleSidebar} aria-controls={sidebarContentId}
            aria-expanded={!sidebarCollapsed} aria-label={sidebarCollapsed ? "Show My Desk sidebar" : "Hide My Desk sidebar"}
            title={sidebarCollapsed ? "Show My Desk sidebar" : "Hide My Desk sidebar"}>
            {sidebarCollapsed ? <PanelLeftOpen size={18} aria-hidden="true" /> : <PanelLeftClose size={18} aria-hidden="true" />}
            {sidebarCollapsed && <span aria-hidden="true" className="lg:hidden">Show sidebar</span>}
          </button>
        </div>
        <div id={sidebarContentId} hidden={sidebarCollapsed}>
        <div className="desk-mobile-rail">
          <nav aria-label="My Desk" className="desk-compact-nav">
            {sections.filter(([id])=>id==="today"||id==="plan"||id==="progress"||id==="notebook").map(([id,label,Icon])=>
              <Link key={id} href={hubLink(id)} scroll={false} className="hub-nav"
                aria-current={current===id?"page":id==="plan"&&current==="exams"?"location":undefined}><Icon size={16} aria-hidden="true" />{id==="plan"?"Plan":label}</Link>
            )}
          </nav>
          <details className="desk-mobile-more desk-tools" open={["focus","school-day","tasks","notices","assignments","school-imports","routines","journal","methods","assessments","analytics","arcade","room","quests","companion","rewards","garden","canopy"].includes(current) ? true : undefined}>
            <summary>More from My Desk <ChevronDown size={16} aria-hidden="true" /></summary>
            <nav className="desk-compact-nav" aria-label="More from My Desk">
              {sections.filter(([id])=>["focus","school-day","tasks","notices","assignments","school-imports","routines","journal","methods","assessments","analytics","subjects","arcade","room","garden","canopy","quests","companion","rewards","practice","papers","cards","saved","mistakes"].includes(id)).map(([id,label,Icon])=>
                <Link key={id} href={hubLink(id)} scroll={false} className="hub-nav"
                  aria-current={current===id?"page":undefined}><Icon size={16} aria-hidden="true" />{id==="subjects"?"My Subjects":label}</Link>
              )}
              <Link href={libraryHref} className="hub-nav"><LibraryBig size={16} aria-hidden="true" />Browse the Library</Link>
            </nav>
            <ThemePicker className="desk-mode-picker mt-3" />
          </details>
        </div>
        <div className="desk-desktop-rail">
          <DeskNavigation current={current} subjects={subjects} />
          <ThemePicker className="desk-mode-picker mt-3" />
        </div>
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
        </div>
      </aside>
      <div className="min-w-0">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-2"><QuickNoteCapture key={"quick-note:"+userId} scope={userId} subjects={subjects}/>{rewardEvidence.owner&&current!=="tasks"&&<Link className="hub-soft min-h-11" href="/hub?view=tasks&capture=1"><Plus size={16}/>Quick task</Link>}</div>
        {legacyFocus && current !== "notebook" && <FocusTimer key={userId} userId={userId} compact />}
        {current === "notebook" ? notebookView : current === "canopy" ? <Canopy subjects={subjects} available={Boolean(canopyAvailable)} demo={Boolean(canopyDemo)} initialRoom={canopyRoom} /> : current === "today" ? <div className="space-y-4">
          <section className="hub-hero" aria-labelledby="today-action-title">
            <BookShelf className="desk-hero-shelf" />
            <div className="desk-hero-copy relative z-10 max-w-[38rem]">
              <p className="academia-eyebrow text-sm">{browserTime === undefined ? greeting : `${new Intl.DateTimeFormat("en-GB",{weekday:"long",day:"numeric",month:"long"}).format(now)} · ${greeting}`}{firstName ? `, ${firstName}` : ""}</p>
              {(plannedToday > 0 || due > 0) && <p className="mt-1 flex flex-wrap gap-x-3 text-xs font-medium text-secondary">
                {plannedToday > 0 && <span>{plannedToday} {plannedToday === 1 ? "session" : "sessions"} planned for today</span>}
                {due > 0 && <span>{due} {due === 1 ? "retry" : "retries"} ready</span>}
              </p>}
              {newDesk ? <FirstDeskStart subject={firstCourse} availability={availability} open={firstPickerOpen}
                controls={setupId} choose={toggleFirstPicker} readyRef={firstTaskLink} chooserRef={setupButton} /> :
                <TodayStudyAction userId={userId} subjects={activeSubjects} visits={activeVisits} mistakes={activeMistakes} pausedOnly={subjects.length>0&&!activeSubjects.length} busy={prefs.busy} now={now} today={today} availability={availability} onAdd={() => setPickerOpen(true)} />}
              <div className="mt-3 flex items-center gap-2 flex-wrap"><Link className="hub-soft" href={hubLink("focus")}><Focus size={16}/>Start studying</Link><Link className="hub-soft" href={hubLink("assignments")}><ClipboardList size={16}/>Assignments</Link></div>
              <ExactResumeLink now={now} />
            </div>
            <dl className="desk-hero-stats relative z-10">
              {([["Today",formatStudyTime(stats.todaySeconds)],["This week",formatStudyTime(stats.weekSeconds)],["Streak",display.hideStreak ? "Hidden" : `${stats.streak} ${stats.streak===1?"day":"days"}`],["Questions today",String(stats.todayQuestions)]] as const).map(([label,value]) =>
                <Link key={label} href={hubLink("progress")} scroll={false}><dt>{label}</dt><dd>{value}</dd></Link>)}
            </dl>
          </section>
          {newDesk && !subjects.length && firstPickerOpen && <section ref={setupPicker} id={setupId}
            className="hub-card scroll-mt-28 p-4 sm:p-6"
            onKeyDown={event => { if (event.key === "Escape" && !event.defaultPrevented && event.target instanceof HTMLElement && !event.target.closest("select")) { event.preventDefault(); closeFirstPicker(); } }}>
            <StudySubjectPicker inline userId={userId} saved={subjects} onAdd={subject => {
              setDeskAdded(subject.name);
              setFirstPickerOpen(false);
              requestAnimationFrame(() => firstTaskLink.current?.focus());
            }}/>
          </section>}
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(18rem,1fr)]">
            <div className="min-w-0 space-y-4">
              {browserTime !== undefined && <TodayAgenda entries={entries} today={today} now={now} subjectLabel={key => savedPlannerSubjects.find(s => s.key === key)?.label} />}
              {rewardEvidence.owner&&browserTime!==undefined&&<SchoolReminderCard owner={rewardEvidence.owner} now={now} runway={runway}/>}
              {rewardEvidence.owner&&browserTime!==undefined&&<SchoolDayCard owner={rewardEvidence.owner} today={today} now={now} subjects={worldSubjects} entries={entries} runway={runway}/>}
              {rewardEvidence.owner&&browserTime!==undefined&&<TaskDeskCard owner={rewardEvidence.owner} today={today} now={now}/>}
              {rewardEvidence.owner&&<AssignmentDeskCard owner={rewardEvidence.owner} today={today} subjects={worldSubjects}/>}
              <section className="hub-card desk-subjects p-4 sm:p-5" aria-labelledby="hub-my-subjects">
                <div className="flex flex-wrap items-center justify-between gap-2"><h2 id="hub-my-subjects" className="font-bold">Subjects on my desk</h2><div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {subjects.length > 0 && <Internal view="subjects">Manage subjects</Internal>}
                  <button type="button" aria-haspopup="dialog" className="hub-soft desk-add" onClick={() => setPickerOpen(true)}><Plus className="size-4" aria-hidden="true"/>{addToDeskLabel}</button>
                </div></div>
                {deskAdded && <p role="status" className="mt-2 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] px-3 py-2 text-sm">{deskAdded} added to My Desk.</p>}
                {subjects.length > 0 ? <ul className="desk-today-books mt-3">{subjects.slice(0,6).map((s,i) => {
                  const previous=workspace.recent.find(v=>v.subject.path===s.path && v.href!==s.path);
                  const exact=resumeForCourse(exactResume,s.path,practiceResumes);
                  const paused = prefs.paused.includes(s.path);
                  const context = [s.level, s.board, s.defaults?.tier,
                    s.defaults?.format && studyFormatLabels[s.defaults.format]].filter(Boolean).join(" · ");
                  const course = availability[s.path];
                  return <li key={s.path} className="desk-today-book">
                    <Link href={s.path} aria-label={`Open ${s.name}, ${context}`} className={`desk-book desk-spine-${i%4}`}><Book size={22} aria-hidden="true" /></Link>
                    <div className="desk-book-copy min-w-0">
                      <p className="text-xs text-secondary">{context}</p>
                      <Link className="desk-book-title" href={s.path}>{s.name}</Link>
                      {paused ? <p className="text-xs font-semibold">Paused this week</p> :
                        exact || previous ? <Link className="hub-link min-h-11" href={exact?.href ?? studyResumeHref(s,previous)}>Continue {exact?.label ?? previous?.label} <ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link> :
                        <Link className="hub-link min-h-11" href={course?.bank ? s.path+"/question-bank" : course?.papers ? s.path+"/past-papers" : s.path+"/learning-checklist"}>{course?.bank ? "Open Question Bank" : course?.papers ? "Find a past paper" : "Open Learning Checklist"} <ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>}
                    </div>
                    <div className="desk-book-tools">
                    <DeskGradeBadges subject={s} userId={userId} scores={paperProgress[s.path.slice(1)]?.scores ?? []} />
                    <details className="desk-book-resources">
                      <summary aria-label={`${s.name} resources`}>Resources <ChevronDown size={14} aria-hidden="true" /></summary>
                      <div className="flex flex-wrap gap-x-3">
                        {course?.papers && <Link className="hub-link min-h-11" href={s.path+"/past-papers"}>Past papers</Link>}
                        {course?.bank && <Link className="hub-link min-h-11" href={s.path+"/question-bank"}>Question Bank</Link>}
                        <Link className="hub-link min-h-11" href={s.path}>All subject resources</Link>
                        <Link className="hub-link min-h-11" href={s.path+"/past-papers#report-resource"}><Flag size={14} aria-hidden="true" />Report a resource</Link>
                      </div>
                      {course?.papers && <p className="text-xs text-secondary">{progressLabel(paperProgress[s.path.slice(1)])}</p>}
                    </details>
                    </div>
                  </li>;
                })}</ul> : <div className="mt-3 rounded-lg border border-dashed border-[var(--surface-border-strong)] px-4 py-3 text-sm text-secondary">
                  <p>Save a subject to keep its papers, practice and next step on your desk.</p>
                  <Link className="hub-link min-h-11" href={libraryHref}>Find a subject in the Library <ArrowRight size={16} aria-hidden="true" /></Link>
                </div>}
                {subjects.length > 6 && <Internal view="subjects">See all {subjects.length} subjects</Internal>}
              </section>
              {browserTime !== undefined ? <WeekPlan now={now} entries={entries} /> : <section className="hub-card p-4 sm:p-5"><h2 className="font-bold">This week</h2></section>}
              {activeSubjects.some(subject => subject.path === "/gcse/biology/aqa") && <section className="hub-card p-4 sm:p-5" aria-labelledby="guided-retry-heading">
                <h2 id="guided-retry-heading" className="font-bold">Five-minute Mistake Bank review</h2>
                <p className="mt-1 text-sm text-secondary">Retry a few AQA GCSE Biology questions you missed, with the answers hidden until you’re ready to mark.</p>
                <Link className="hub-link min-h-11" href="/mistake-bank/review">Start a five-minute review</Link>
              </section>}
              <ReviewQueue entries={entries} mistakes={workspace.mistakes} today={today} now={now} paused={prefs.paused} busy={prefs.busy} />
              {subjects.length > 0 && <RunwayTeaser userId={userId} subjects={subjects} today={today} />}
              {subjects.length > 0 && <BankProgress subjects={subjects} now={now} />}
              {workspace.recent.length > 0 && <section className="hub-card p-4 sm:p-5"><h2 className="mb-2 font-bold">Recently opened</h2><ul className="divide-y divide-[var(--surface-border)]">
                {workspace.recent.slice(0,4).map(v => <li key={v.subject.path}><Link href={studyResumeHref(v.subject,v)} className="flex min-h-11 items-center justify-between gap-2 py-2 text-sm hover:text-accent"><span>{v.subject.name} <span className="text-xs text-secondary">· {v.label}</span></span><ArrowRight className="size-4 shrink-0" aria-hidden="true"/></Link></li>)}
              </ul></section>}
            </div>
            <div className="min-w-0 space-y-3">
              <TodayTimer subjects={activeSubjects.length ? activeSubjects : subjects} />
              <RevisionShortcuts />
              <DeskShortcuts due={due} bookmarks={bookmarkCount + paperBookmarkCount} />
              {!display.hideStreak && <StreakCard stats={weekStats} />}
              <WeeklyGoals userId={userId} stats={weekStats} />
              <Garden studiedDays={stats.studiedDays} rows={time} ownedRows={ownedTime} subjects={worldSubjects} now={now} canopy={Boolean(canopyAvailable)} compact />
              <StudyQuests {...rewardEvidence} busy={prefs.busy} compact />
              <StudyCompanion rows={ownedTime} now={now} compact />
              <Link className="hub-shortcut" href={hubLink("room")} scroll={false}><Pictogram icon={LampDesk}/><span className="min-w-0 flex-1"><strong className="block text-sm">My Study Room</strong><span className="text-xs text-secondary">Settle in and focus at your own desk.</span></span><ArrowRight aria-hidden="true" className="size-4 shrink-0"/></Link>
              {subjects.length>0&&<details className="hub-card p-4"><summary className="cursor-pointer text-sm font-semibold">Quick session: pick how long you’ve got</summary>
                <QuickRevision userId={userId} subjects={activeSubjects} visits={activeVisits} mistakes={activeMistakes} now={now} today={today} />
              </details>}
              {subjects.length>0&&<div className="hub-card flex flex-wrap items-center justify-between gap-2 p-3 sm:px-4">
                <p className="text-sm"><strong>Busy week</strong> <span className="text-secondary">Shorter suggestions through Sunday.</span></p>
                <button type="button" aria-pressed={prefs.busy} className="hub-soft" onClick={toggleBusy}>{prefs.busy?"Turn off":"Turn on"}</button>
                <span role="status" className="text-xs text-secondary">{message}</span>
              </div>}
              <Link href="/hub?view=progress#share-progress" scroll={false} className="hub-shortcut"><Pictogram icon={Share2}/><span className="min-w-0 flex-1"><strong className="block text-sm">Share your progress</strong><span className="text-xs text-secondary">A read-only link for a parent or tutor</span></span><ArrowRight aria-hidden="true" className="size-4 shrink-0"/></Link>
            </div>
          </div>
        </div> : <>
          <p className="mb-3 text-xs font-bold uppercase tracking-[.19em] text-accent">My Desk <ArrowDownRight className="inline size-3" aria-hidden="true" /></p>
          {current === "subjects" && <>
            <HHeading title="Subjects on my desk" description="Open a course, change your usual tier or format, or pause it for the week." />
            {accountSubjects.length > 0 && <section className="hub-card mb-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">From your account setup</h3>{accountChangeAt ? <span className="text-xs text-secondary">Editable from {new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeZone:"Europe/London"}).format(accountChangeAt)}</span> : <Link className="hub-link" href="/onboarding">Edit account choices</Link>}</div><p className="mt-1 text-sm text-secondary">These subjects are already shown on your desk. Add any of them to this browser’s list to manage their defaults here.</p>
              <div className="mt-3 flex flex-wrap gap-2">{accountSubjects.filter(s => !workspace.subjects.some(p => p.path === s.path)).map(s => <button key={s.path} type="button" className="hub-soft" onClick={() => hasSubjectDefaultOptions(availability[s.path]?.defaultOptions) ? setAccountPin(s) : pinAccountSubject(s)}><Plus className="size-3.5" aria-hidden="true" />{s.name} · {s.board}</button>)}</div><p role="status" className="mt-2 text-xs text-secondary">{message}</p>
            </section>}
            <MySubjects userId={userId} accountPaths={accountSubjects.map(s=>s.path)} now={now} paused={prefs.paused} onPause={prefs.setPaused} paperProgress={paperProgress} />
          </>}
          {current === "cards" && <section className="hub-card p-4 sm:p-6">
            <HHeading title="Flashcards" description="Make cards from your notes or mistakes and review everything in one queue." />
            <Link href="/flashcards" className="hub-primary"><Layers aria-hidden="true" className="size-4"/> Open my flashcards <ArrowRight aria-hidden="true" className="size-4"/></Link>
            {subjects.length > 0 && <ul className="mt-4 flex flex-wrap gap-2" aria-label="Subject flashcard decks">{subjects.map(subject =>
              <li key={subject.path}><Link className="hub-soft" href={"/flashcards?course=" + encodeURIComponent(subject.path)}>
                {subject.name} <span className="text-xs text-secondary">· {subject.level} · {subject.board}</span>
              </Link></li>)}</ul>}
          </section>}
          {(current === "practice" || current === "papers") && <SubjectLinks key={current} view={current} subjects={subjects} progress={paperProgress} availability={availability} onAdd={() => setPickerOpen(true)} />}
          {current === "daily" && <DailyChallenge subjects={subjects} userId={userId} now={now} display={display} />}
          {(current === "plan" || current === "exams") && <PlanNavigation current={current} />}
          {current === "exams" && <ExamRunway userId={userId} subjects={subjects} today={today} calendarExport={calendarExport} />}
          {current === "plan" && <StudyPlanner key={initialCoursePlan ?? initialDay ?? "plan"} userId={userId} subjects={plannerSubjects} savedSubjects={savedPlannerSubjects} exactSubjects={subjects} coursePlan={coursePlan} coursePlanningRunway={coursePlanningRunway} busy={prefs.busy} onToggleBusy={toggleBusy} pausedPaths={prefs.paused} runway={runway} calendarExport={calendarExport} examDates={runway.map(r=>r.exam.date)} initialDay={initialDay} todayIso={browserTime === undefined ? new Date(serverTime).toISOString().slice(0,10) : dayKey(now)} />}
          {(current === "saved" || current === "mistakes") && <><HHeading title={current === "saved" ? "Bookmarks" : "Mistake Bank"} description={current === "saved" ? "Questions you saved from Question Banks and past papers." : "Questions that went wrong come back here until you get them right."} /><MistakeBank key={current + (initialReview ?? "all")} initialReview={current === "mistakes" ? initialReview : undefined} mode={current === "saved" ? "bookmarks" : "mistakes"} /></>}
          {current === "progress" && <>
            <div className="hub-card p-4 flex gap-2 flex-wrap"><Link className="hub-soft" href={hubLink("focus")}><CalendarClock size={17}/>Study tracker & session log</Link><Link className="hub-soft" href={hubLink("analytics")}><ChartNoAxesCombined size={17}/>Study analytics</Link><Link className="hub-soft" href={hubLink("assessments")}><GraduationCap size={17}/>School assessments</Link></div><HHeading title="Progress" description="How much you’ve studied, what you’ve finished and what to look at next." />
            <ProgressOverview stats={stats} rows={time} now={now} hideStreak={display.hideStreak} subjects={subjects} />
            <ExamReadiness subjects={subjects} now={now} />
            <div id="progress-time" className="progress-anchor"><ProgressTracking activity={time} now={now} today={today} showCanopy={Boolean(canopyAvailable||canopyDemo)} /></div>
            <div className="mb-4 grid gap-3"><div id="progress-goals" className={"progress-anchor grid gap-3"+(display.hideStreak?"":" md:grid-cols-2")}>{!display.hideStreak && <StreakCard stats={weekStats} />}<WeeklyGoals userId={userId} stats={weekStats} /></div><div id="progress-papers" className="progress-anchor grid gap-3"><PaperProgress subjects={subjects} progress={paperProgress} /><PaperScoreTrends subjects={subjects} /></div></div>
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
            <div id="progress-topics" className="progress-anchor"><TopicsToRevisit subjects={subjects} now={now} runway={runway} confidence={confidence} paused={prefs.paused} />
            <BankTopicBreakdown /></div>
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
            <ProgressCanopyLeaderboard available={Boolean(canopyAvailable)} demoRequest={canopyDemo?readDemoCanopyLeaderboard:undefined}/>
            <section className="hub-card mt-4 p-4 sm:p-5" aria-label="Study World progress"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="flex items-center gap-2 font-bold"><Trophy size={19} className="text-accent"/>Study World progression</h3><p className="mt-1 text-sm text-secondary">XP, achievements and gifts are separate from your academic marks.</p></div><Link href="/hub?view=rewards" className="hub-soft">Rewards club <ArrowRight size={16}/></Link></div><div className="mt-3 flex flex-wrap gap-3"><Link href="/leaderboard?board=study" className="hub-link">Study League <ArrowRight size={16}/></Link><Link href="/hub?view=canopy" className="hub-link">Private Canopy XP league <ArrowRight size={16}/></Link></div></section>
            <div id="share-progress" className="progress-anchor mt-4">{userId === "visitor" && accountsEnabled ? <ShareProgressLocked /> : <ShareProgress stats={stats} subjects={subjects} progress={paperProgress} firstName={firstName} />}</div>
            <details id="progress-settings" className="progress-anchor mt-6 border-t border-[var(--surface-border)] pt-2">
              <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-bold">Settings and your data <ChevronDown size={16} className="ml-auto text-accent" aria-hidden /></summary>
              <div className="mt-3 space-y-3">
              <HubDisplayPreferences userId={userId} />
              <StudySyncPanel />
              <StudyRecoveryPanel key={userId} userId={userId} />
              <PortableProgressPanel />
              </div>
            </details>
          </>}
          {current === "garden" && <><HHeading title="Garden" description="Make a little world that grows as you study, at your own pace." /><Garden studiedDays={stats.studiedDays} rows={time} ownedRows={ownedTime} subjects={worldSubjects} now={now} canopy={Boolean(canopyAvailable)} /></>}
          {current === "room" && <StudyRoom userId={userId} subjects={worldSubjects} entries={entries} />}
          {current === "quests" && <StudyQuests {...rewardEvidence} busy={prefs.busy} />}
          {current === "rewards" && <RewardsClub now={now} preview={studyWorldPreview}/>}
          {(["focus","school-day","tasks","notices","assignments","school-imports","routines","journal","methods","assessments","analytics"] as Section[]).includes(current) && !rewardEvidence.owner && <section className="hub-card p-5" role="status">Loading your private study tools…</section>}
          {rewardEvidence.owner&&current==="focus"&&<FocusLaunch key={rewardEvidence.owner} owner={rewardEvidence.owner} subjects={worldSubjects} entries={entries} paused={prefs.paused} examDates={runway.map(r=>r.exam.date)} now={now} today={today} step={focusStep||undefined} busy={prefs.busy}/>}
          {rewardEvidence.owner&&current==="tasks"&&<TaskDesk key={rewardEvidence.owner} owner={rewardEvidence.owner} today={today} now={now} subjects={worldSubjects} examDates={runway.map(r=>r.exam.date)}/>}
          {rewardEvidence.owner&&current==="school-day"&&<SchoolDay key={rewardEvidence.owner} owner={rewardEvidence.owner} today={today} now={now} subjects={worldSubjects} entries={entries} runway={runway}/>}
          {rewardEvidence.owner&&current==="notices"&&<SchoolNoticeboard key={rewardEvidence.owner} owner={rewardEvidence.owner} subjects={worldSubjects} runway={runway}/>}
          {rewardEvidence.owner&&current==="assignments"&&<Assignments key={rewardEvidence.owner} owner={rewardEvidence.owner} subjects={worldSubjects} examDates={runway.map(r=>r.exam.date)}/>}
          {rewardEvidence.owner&&current==="school-imports"&&<SchoolImports key={rewardEvidence.owner} owner={rewardEvidence.owner} subjects={worldSubjects}/>}
          {rewardEvidence.owner&&current==="routines"&&<StudyRoutines key={rewardEvidence.owner} owner={rewardEvidence.owner} subjects={worldSubjects} examDates={runway.map(r=>r.exam.date)}/>}
          {rewardEvidence.owner&&current==="journal"&&<StudyJournal key={rewardEvidence.owner} owner={rewardEvidence.owner} subjects={worldSubjects}/>}
          {rewardEvidence.owner&&current==="methods"&&<StudyMethods key={rewardEvidence.owner} owner={rewardEvidence.owner} subjects={worldSubjects}/>}
          {rewardEvidence.owner&&current==="assessments"&&<SchoolAssessments key={rewardEvidence.owner} owner={rewardEvidence.owner} subjects={worldSubjects}/>}
          {rewardEvidence.owner&&current==="analytics"&&<StudyAnalytics key={rewardEvidence.owner} owner={rewardEvidence.owner} subjects={worldSubjects}/>}
          {current === "arcade" && <RevisionArcade owner={rewardEvidence.owner} subjects={worldSubjects} game={arcadeInitialGame} preview={studyWorldPreview} duelsAvailable={duelsAvailable}/>}
          {current === "companion" && <StudyCompanion rows={ownedTime} now={now} />}
          {current === "lab" && <section className="hub-card p-5 sm:p-8"><Pictogram icon={FlaskConical} /><div className="mt-4"><HHeading title="Virtual Lab" description="Coming later: simulated science practicals. There aren’t any experiments to run yet." /></div><Internal view="today">Back to Today</Internal></section>}
        </>}
      </div>
    </div>
    {accountPin && accountPinOptions && <SubjectDefaultsDialog key={accountPin.path} subject={accountPin} options={accountPinOptions}
      onClose={() => setAccountPin(undefined)} onSave={defaults => pinAccountSubject(accountPin, defaults)} />}
    {pickerOpen && <StudySubjectPicker userId={userId} saved={subjects} onClose={() => setPickerOpen(false)} onAdd={subject => {setDeskAdded(subject.name);setPickerOpen(false);}} />}
  </div>;
}
