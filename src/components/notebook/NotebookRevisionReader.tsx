import "server-only";
import { BookOpen } from "lucide-react";
import { Suspense } from "react";
import { connection } from "next/server";
import { NotesVariantControls } from "@/components/revision/NotesVariantControls";
import { RevisionNotesView } from "@/components/revision/RevisionNotesView";
import { getCourseStudyOptions } from "@/lib/courseStudyOptions.server";
import { getRevisionNotesAccess } from "@/lib/membership.server";
import { notebookRevisionReadingProps, resolveNotebookRevisionCourse } from "@/lib/notebookRevisionCourse";
import { getDisplayRevisionNotes } from "@/lib/revisionNotesStore";

/** Request-scoped reader only. None of these props enter the editable notebook store. */
export async function NotebookRevisionReader({ coursePath, scope }: { coursePath: unknown; scope: string }) {
  const resolved = resolveNotebookRevisionCourse(coursePath);
  if (!resolved) return <div className="rounded-xl border border-[var(--surface-border)] p-4 text-sm text-secondary print:hidden">
    That Revision Notes course isn’t available. Open a course from My Desk or its Revision Notes page.
  </div>;
  await connection();
  const { level, subjectSlug, boardCode, studySubject } = resolved;
  const course = await Promise.all([
    getRevisionNotesAccess(studySubject.path),
    getDisplayRevisionNotes(level, subjectSlug, boardCode),
    getCourseStudyOptions(level, subjectSlug, boardCode),
  ]).catch(() => undefined);
  if (!course) return <div role="status" className="rounded-xl border border-[var(--surface-border)] p-4 text-sm text-secondary print:hidden">
    The course reader couldn’t load right now. Your own notebook is unaffected.
  </div>;
  const [access, notes, options] = course;
  const props = notebookRevisionReadingProps(notes, access.tier, options);
  return <section aria-label="ElevateU Revision Notes reader"
    data-notebook-revision-companion=""
    className="min-w-0 space-y-2 rounded-2xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 sm:p-4 print:hidden">
    <header className="space-y-1">
      <p className="flex items-center gap-2 text-xs font-semibold text-secondary"><BookOpen size={16} aria-hidden="true" /> Course reading</p>
      <h3 className="text-base font-bold text-foreground">{studySubject.name} · {studySubject.board} · {studySubject.level}</h3>
      <p className="text-xs leading-relaxed text-secondary">Your own notes are separate. The published notes are not part of your notebook or its exports.</p>
    </header>
    <Suspense fallback={null}>
      <div className="flex flex-wrap gap-2">
        <NotesVariantControls coursePath={studySubject.path} options={options} />
      </div>
      <RevisionNotesView {...props} tier={access.tier} downloadAccess={access.download} studySubject={studySubject} surface="notebook" notebookScope={scope} />
    </Suspense>
  </section>;
}
