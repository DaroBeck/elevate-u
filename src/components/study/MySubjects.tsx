"use client";

import Link from "next/link";
import { ArrowDown, ArrowRight, Bookmark, BookmarkMinus, Compass, NotebookPen, Play, Sparkles } from "lucide-react";
import { useState } from "react";
import { useCourseAvailability } from "@/components/hub/courseAvailability";
import { courseAvailabilityLabel } from "@/lib/studyCoursePicker";
import { levelLabels, type Level } from "@/lib/subjects";
import { hasSubjectDefaultOptions, studyFormatLabels } from "@/lib/studySubjectDefaults";
import { studyResumeHref, type StudySubject } from "@/lib/studyWorkspace";
import { examRouteHref } from "@/lib/myExamRoute";
import { StudySubjectPicker } from "./StudySubjectPicker";
import { SubjectDefaultsDialog } from "./SubjectDefaultFields";
import { toggleStudySubject, updateStudySubjectDefaults, useStudy } from "./studyStorage";

const browseLevels = [
  ["gcse", "UK secondary qualifications"],
  ["igcse", "International GCSE qualifications"],
  ["o-level", "Cambridge O Level"],
  ["as-level", "Advanced Subsidiary qualifications"],
  ["a-level", "Advanced Level qualifications"],
  ["ib", "International Baccalaureate"],
  ["ap", "Advanced Placement"],
  ["level-2", "Additional Level 2 qualifications"],
  ["level-3", "Additional Level 3 qualifications"],
] as const satisfies readonly (readonly [Level, string])[];

export function MySubjects({ embedded = false, userId = "visitor", paused = [], onPause }: { embedded?: boolean; userId?:string; paused?: readonly string[]; onPause?: (path:string,paused:boolean)=>boolean } = {}) {
  const { subjects, recent } = useStudy();
  const latest = recent[0];
  const [editing, setEditing] = useState<StudySubject>();
  const [status, setStatus] = useState("");
  const [browseLevel, setBrowseLevel] = useState<Level | "all" | null>(null);
  const availability = useCourseAvailability(subjects);
  const editOptions = editing && availability[editing.path]?.defaultOptions;

  return (
    <div className="space-y-9 sm:space-y-11">
      {!embedded && <section aria-labelledby="study-title" className="relative isolate overflow-hidden rounded-[2rem] border border-accent/25 bg-primary-light p-6 sm:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,var(--color-accent),transparent_65%)] opacity-15" />
        <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-accent">
              <Sparkles className="size-4" aria-hidden="true" /> Saved courses
            </p>
            <h1 id="study-title" className="brand-underline mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">My Subjects</h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-secondary sm:text-base">Keep your courses together and jump back into revision. Your subjects and progress are saved in this browser.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href="#browse-qualifications" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent/15 px-4 text-sm font-semibold text-foreground hover:bg-accent/25">
                Browse qualifications <ArrowDown className="size-4" aria-hidden="true" />
              </a>
              <Link href="/hub" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--surface-border-strong)] px-4 text-sm font-semibold hover:text-accent">Student Hub <ArrowRight className="size-4" aria-hidden="true" /></Link>
              <Link href="/mistake-bank" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--surface-border-strong)] px-4 text-sm font-semibold text-foreground hover:bg-[var(--surface-strong)]">
                <NotebookPen className="size-4 text-accent" aria-hidden="true" /> Mistake Bank
              </Link>
            </div>
          </div>
          <div className="min-w-0 rounded-2xl border border-[var(--surface-border-strong)] bg-[var(--surface)] p-5 sm:p-6">
            <div className="flex gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent"><Play className="size-4" aria-hidden="true" /></span>
              <div className="min-w-0">
                <h2 className="text-lg font-bold">Pick up where you left off</h2>
                {latest ? (
                  <>
                    <p className="mt-1 break-words text-sm font-semibold">{latest.subject.name}</p>
                    <p className="mt-1 text-xs text-secondary">{latest.subject.level} · {latest.subject.board}</p>
                    <Link href={studyResumeHref(latest.subject, latest)} className="mt-2 inline-flex min-h-11 items-center gap-2 break-words text-sm font-semibold text-accent hover:underline">
                      Continue {latest.label} <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                    </Link>
                  </>
                ) : (
                  <p className="mt-1 text-sm leading-relaxed text-secondary">The last course or paper you open will appear here so you can find it again quickly.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>}

      <section aria-labelledby="saved-subjects">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="saved-subjects" className="text-2xl font-bold tracking-tight">{embedded ? 'Saved on this browser' : 'My subjects'}</h2>
          <span className="rounded-full border border-[var(--surface-border-strong)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-secondary">{subjects.length} saved</span>
        </div>
        {subjects.length ? (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {subjects.map(s => {
              const previous = recent.find(v => v.subject.path === s.path);
              return (
                <li key={s.path} className="flex min-w-0 flex-col rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 hover:border-accent/45">
                  <div className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/12 text-accent"><Bookmark className="size-4" aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <Link href={s.path} className="break-words font-bold hover:text-accent hover:underline">{s.name}</Link>
                      <p className="mt-1 text-sm text-secondary">{s.level} · {s.board}</p>
                      <p className="mt-2 text-xs text-secondary">{courseAvailabilityLabel(availability[s.path])}</p>
                      {s.defaults && <p className="mt-1 text-xs font-semibold text-secondary">
                        Starts with {[s.defaults.tier, s.defaults.format && studyFormatLabels[s.defaults.format]].filter(Boolean).join(" · ")}
                      </p>}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-x-2 border-t border-[var(--surface-border)] pt-1">
                    <Link className="inline-flex min-h-11 items-center gap-1.5 break-words text-sm font-semibold text-accent hover:underline" href={studyResumeHref(s, previous)}>
                      {previous ? "Resume " + previous.label : "Open subject"} <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                    </Link>
                    {embedded && <Link href={examRouteHref(s.path)} className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-accent hover:underline">My Exam Route</Link>}
                    {hasSubjectDefaultOptions(availability[s.path]?.defaultOptions) && <button type="button" aria-label={"Edit defaults for " + s.name} aria-haspopup="dialog"
                      onClick={() => setEditing(s)} className="min-h-11 rounded-lg px-2 text-xs font-semibold text-accent hover:underline">Edit defaults</button>}
                    {onPause && <button type="button" className="min-h-11 px-2 text-xs font-semibold" aria-pressed={paused.includes(s.path)} onClick={()=>setStatus(onPause(s.path,!paused.includes(s.path))?(paused.includes(s.path)?s.name+" is back in this week’s suggestions.":s.name+" paused until next week. Your history stays saved."):"Couldn’t save this change in the browser.")}>{paused.includes(s.path)?"Resume this week":"Not this week"}</button>}
                    <button type="button" aria-label={"Unpin " + s.name} className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs text-secondary hover:bg-[var(--surface-strong)] hover:text-foreground"
                      onClick={() => setStatus(toggleStudySubject(s) ? s.name + " unpinned." : "This browser couldn’t save that change.")}>
                      <BookmarkMinus aria-hidden="true" className="size-4" /> Unpin
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-dashed border-[var(--surface-border-strong)] bg-[var(--surface)] p-5 sm:p-6">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/12 text-accent"><Bookmark className="size-5" aria-hidden="true" /></span>
            <div>
              <p className="font-semibold">No saved subjects yet</p>
              <p className="mt-1 text-sm leading-relaxed text-secondary">Choose a qualification below, pick a subject and exam board, then select <strong>Add this subject</strong>.</p>
            </div>
          </div>
        )}
        <p role="status" className={status ? "mt-3 text-sm text-secondary" : "sr-only"}>{status}</p>
      </section>

      <section id="browse-qualifications" aria-labelledby="qualification-title" className="scroll-mt-32">
        <h2 id="qualification-title" className="flex items-center gap-2.5 text-2xl font-bold tracking-tight">
          <Compass className="size-5 shrink-0 text-accent" aria-hidden="true" /> Browse qualifications
        </h2>
        <p className="mt-1 text-sm text-secondary">Find your subject and exam board across all levels.</p>
        <button type="button" aria-haspopup="dialog" onClick={() => setBrowseLevel("all")} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-accent/40 bg-accent/12 px-4 text-sm font-semibold hover:bg-accent/20">Search all qualifications <ArrowRight className="size-4" aria-hidden="true" /></button>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {browseLevels.map(([level, description]) => (
            <li key={level}>
              <button type="button" aria-haspopup="dialog" onClick={() => setBrowseLevel(level)} className="group flex h-full min-h-16 w-full items-center justify-between gap-3 text-left rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-2.5 hover:border-accent/50 hover:bg-accent/8">
                <span>
                  <span className="block text-sm font-bold">{levelLabels[level]}</span>
                  <span className="mt-0.5 block text-xs text-secondary">{description}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-accent transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-secondary">Can’t find your course? <Link href="/search" className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">Search all subjects</Link> or <Link href="/suggestions#suggest-qualification" className="inline-flex min-h-11 items-center font-semibold text-accent hover:underline">suggest a qualification</Link>.</p>
      </section>
      {editing && editOptions && <SubjectDefaultsDialog key={editing.path} subject={editing} options={editOptions} editing onClose={() => setEditing(undefined)}
        onSave={defaults => { const ok = updateStudySubjectDefaults(editing.path, defaults); if (ok) setStatus("Defaults updated for " + editing.name + "."); return ok; }} />}
      {browseLevel && <StudySubjectPicker userId={userId} key={browseLevel} level={browseLevel === "all" ? undefined : browseLevel} saved={subjects} onClose={() => setBrowseLevel(null)} onAdd={subject => setStatus(subject.name + " added to My Subjects.")} />}
    </div>
  );
}
