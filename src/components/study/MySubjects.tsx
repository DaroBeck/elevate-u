"use client";

import Link from "next/link";
import { ArrowRight, FolderClosed, Trash2 } from "lucide-react";
import { useState } from "react";
import { DeskGradeBadges } from "@/components/hub/DeskGradeBadges";
import type { SubjectPaperProgress } from "@/lib/paperChecklist";
import { useCourseAvailability } from "@/components/hub/courseAvailability";
import { courseAvailabilityLabel } from "@/lib/studyCoursePicker";
import { hasSubjectDefaultOptions, studyFormatLabels } from "@/lib/studySubjectDefaults";
import { studyResumeHref, type StudySubject } from "@/lib/studyWorkspace";
import { examRouteHref } from "@/lib/myExamRoute";
import { resumeForCourse } from "@/lib/exactStudyResume";
import { useExactStudyResume, usePracticeResumes } from "./ExactResume";
import { SUBJECT_LIMIT, SUBJECT_SUPPORT_HREF } from "@/lib/subjectLimits";
import { libraryHref } from "@/lib/deskNavigation";
import { DeskCoursePicker } from "./DeskCoursePicker";
import { SubjectDefaultsDialog } from "./SubjectDefaultFields";
import { removeStudySubject, updateStudySubjectDefaults, useStudy } from "./studyStorage";

export function MySubjects({ userId, now, paused, onPause, accountPaths = [], paperProgress = {} }: { userId: string; accountPaths?: readonly string[]; now: number; paused: readonly string[]; onPause: (path:string,paused:boolean)=>boolean; paperProgress?: Record<string,SubjectPaperProgress> }) {
  const { subjects, recent } = useStudy();
  const count = new Set([...accountPaths, ...subjects.map(s=>s.path)]).size;
  const exactResume = useExactStudyResume(now);
  const practiceResumes = usePracticeResumes();
  const [editing, setEditing] = useState<StudySubject>();
  const [removing, setRemoving] = useState<string>();
  const [status, setStatus] = useState("");
  const availability = useCourseAvailability(subjects);
  const editOptions = editing && availability[editing.path]?.defaultOptions;

  return <section aria-labelledby="saved-subjects" className="hub-card p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h3 id="saved-subjects" className="text-lg font-bold">Course folders</h3>
        <p className="mt-1 text-sm text-secondary">{count ? `${count} / ${SUBJECT_LIMIT} subjects` : "No subjects on your desk yet."} {count >= SUBJECT_LIMIT && <Link href={SUBJECT_SUPPORT_HREF} className="ml-1 inline-flex min-h-11 items-center font-semibold text-accent underline">Need more? Contact support</Link>}</p>
      </div>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <Link href={libraryHref} className="hub-link min-h-11">Browse the Library <ArrowRight className="size-4" aria-hidden="true" /></Link>
        <DeskCoursePicker userId={userId} accountPaths={accountPaths} />
      </div>
    </div>
    {!subjects.length && <p className="mt-3 rounded-lg border border-[var(--surface-border)] bg-[var(--surface)] p-3 text-sm text-secondary">Add a course to keep its board and any tier or format choices handy.</p>}
    <ul className="desk-folder-grid mt-4">
      {subjects.map((s,i) => {
        const previous = recent.find(v => v.subject.path === s.path && v.href !== s.path);
        const exact = resumeForCourse(exactResume,s.path,practiceResumes);
        const defaults = [s.defaults?.tier, s.defaults?.format && studyFormatLabels[s.defaults.format],s.defaults?.specCode].filter(Boolean);
        return <li key={s.path} className={`hub-subject hub-course-card ${["hub-blue","hub-mint","hub-lavender","hub-peach"][i%4]}`}>
          <Link href={s.path} className="flex min-h-11 items-center gap-2 rounded-md hover:underline">
            <span className="hub-icon"><FolderClosed className="size-[19px]" aria-hidden="true" /></span>
            <span className="min-w-0 flex-1"><strong className="block break-words text-sm">{s.name}</strong><span className="mt-0.5 block text-xs text-secondary">{s.level} · {s.board}</span></span>
          </Link>
          <DeskGradeBadges subject={s} userId={userId} scores={paperProgress[s.path.slice(1)]?.scores ?? []} />
          <p className="text-xs text-secondary">{courseAvailabilityLabel(availability[s.path])}</p>
          {defaults.length > 0 && <p className="text-xs font-semibold text-secondary">Starts with {defaults.join(" · ")}</p>}
          {paused.includes(s.path)&&<p className="text-xs font-semibold">Paused this week</p>}
          <div className="flex flex-wrap gap-x-3 border-t border-[var(--surface-border)] pt-1">
            <Link className="hub-link min-h-11" href={exact?.href ?? studyResumeHref(s, previous)}>{exact || previous ? "Continue " + (exact?.label ?? previous?.label) : "Open subject"} <ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>
            <Link href={examRouteHref(s.path)} className="hub-link min-h-11">My Exam Route</Link>
            {hasSubjectDefaultOptions(availability[s.path]?.defaultOptions) && <button type="button" aria-label={"Edit defaults for " + s.name} aria-haspopup="dialog"
              onClick={() => setEditing(s)} className="min-h-11 text-xs font-semibold text-accent hover:underline">Edit defaults</button>}
            <button type="button" className="min-h-11 text-xs font-semibold hover:underline" aria-pressed={paused.includes(s.path)}
              onClick={()=>setStatus(onPause(s.path,!paused.includes(s.path))?(paused.includes(s.path)?s.name+" is back in this week’s suggestions.":s.name+" paused until next week. Your history stays saved."):"Couldn’t save this change in the browser.")}>
              {paused.includes(s.path)?"Resume this week":"Not this week"}
            </button>
            <button type="button" aria-label={"Remove " + s.name + " from my desk"} className="flex min-h-11 items-center gap-1 text-xs text-secondary hover:underline" onClick={() => setRemoving(s.path)}>
              <Trash2 className="size-4" aria-hidden="true" /> Remove
            </button>
          </div>
          {removing===s.path&&<div className="rounded-lg border border-[var(--surface-border)] bg-primary-light p-2 text-sm">
            <p>Remove {s.name} from your desk? Your study history stays. You can put the same subject back, but you’ll need to wait 7 days before adding a different one.</p>
            <div className="flex flex-wrap gap-2"><button type="button" className="hub-soft" onClick={() => { const ok=removeStudySubject(s.path); setRemoving(undefined); setStatus(ok ? s.name + " removed from My Desk." : "This browser couldn’t save that change."); }}>Remove subject</button><button type="button" className="hub-soft" onClick={()=>setRemoving(undefined)}>Keep subject</button></div>
          </div>}
        </li>;
      })}
    </ul>
    <p role="status" className={status ? "mt-3 text-sm text-secondary" : "sr-only"}>{status}</p>
    {editing && editOptions && <SubjectDefaultsDialog key={editing.path} subject={editing} options={editOptions} editing onClose={() => setEditing(undefined)}
      onSave={defaults => { const ok = updateStudySubjectDefaults(editing.path, defaults); if (ok) setStatus("Defaults updated for " + editing.name + "."); return ok; }} />}
  </section>;
}
