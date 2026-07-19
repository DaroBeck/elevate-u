"use client";

import { Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  createPastPaper,
  updatePastPaper,
  type ActionResult,
} from "../actions";

const field =
  "w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary/70 focus:border-accent focus:outline-none";

export type EditablePaper = {
  id: string;
  year: number;
  session: string;
  group: string;
  title: string;
  code: string | null;
  maxMarks: number | null;
  variant: string | null;
  legacy: boolean;
  modified: boolean;
  questionPaper: string | null;
  markScheme: string | null;
  examinerReport: string | null;
  extras: { label: string; url: string }[] | null;
  gradeBoundaries: { grade: string; min: number }[] | null;
};

export function PaperForm({
  level,
  subjectSlug,
  boardCode,
  canPublish,
  paper,
  onDone,
}: {
  level: string;
  subjectSlug: string;
  boardCode: string;
  canPublish: boolean;
  // When provided, the form edits this paper instead of creating a new one.
  paper?: EditablePaper;
  onDone?: () => void;
}) {
  const router = useRouter();
  const isEdit = Boolean(paper);
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) =>
      paper ? updatePastPaper(paper.id, formData) : createPastPaper(formData),
    null,
  );

  // On success, pull the freshly-saved data back into the list. Editing also
  // closes the inline form via onDone (which refreshes); a new paper just
  // needs the list refreshed so it appears.
  useEffect(() => {
    if (!state?.ok) return;
    if (isEdit) onDone?.();
    else router.refresh();
  }, [state, isEdit, onDone, router]);

  // Dynamic extra-resource rows (pre-filled when editing).
  const [extras, setExtras] = useState<
    { id: number; label: string; url: string }[]
  >(() => paper?.extras?.map((e, i) => ({ id: i, label: e.label, url: e.url })) ?? []);
  const nextId = useRef(paper?.extras?.length ?? 0);

  // Grade boundaries (raw mark → grade), pre-filled when editing.
  const [bounds, setBounds] = useState<
    { id: number; grade: string; min: string }[]
  >(
    () =>
      paper?.gradeBoundaries?.map((b, i) => ({
        id: i,
        grade: b.grade,
        min: String(b.min),
      })) ?? [],
  );
  const nextBoundId = useRef(paper?.gradeBoundaries?.length ?? 0);

  const docs = [
    { url: "questionPaperUrl", file: "questionPaperFile", label: "Question Paper", value: paper?.questionPaper },
    { url: "markSchemeUrl", file: "markSchemeFile", label: "Mark Scheme", value: paper?.markScheme },
    { url: "examinerReportUrl", file: "examinerReportFile", label: "Examiner's Report", value: paper?.examinerReport },
  ];

  return (
    <form
      action={formAction}
      className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-5"
    >
      <h3 className="font-bold text-foreground">
        {isEdit ? "Edit paper" : "Add a paper"}
      </h3>
      {!isEdit && (
        <p className="mt-1 text-sm text-secondary">
          {canPublish
            ? "Fill in the details and add the paper."
            : "Your submission is saved as a draft for an editor or admin to review."}
        </p>
      )}

      <input type="hidden" name="level" value={level} />
      <input type="hidden" name="subjectSlug" value={subjectSlug} />
      <input type="hidden" name="boardCode" value={boardCode} />

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block text-secondary">Year</span>
          <input name="year" type="number" required placeholder="2024" defaultValue={paper?.year} className={field} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-secondary">Session</span>
          <input name="session" required placeholder="June 2024" defaultValue={paper?.session} className={field} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-secondary">Paper / Unit / Module</span>
          <input name="group" required placeholder="Paper 1" defaultValue={paper?.group} className={field} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-secondary">Title</span>
          <input name="title" required placeholder="Paper 1: Multiple Choice" defaultValue={paper?.title} className={field} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-secondary">Code (optional)</span>
          <input name="code" placeholder="7402/1" defaultValue={paper?.code ?? ""} className={field} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-secondary">Max marks (optional)</span>
          <input name="maxMarks" type="number" placeholder="91" defaultValue={paper?.maxMarks ?? ""} className={field} />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-secondary">Variant (optional)</span>
          <input name="variant" placeholder="Modular / 9–1 / A*–G" defaultValue={paper?.variant ?? ""} className={field} />
        </label>
        <div className="flex flex-col justify-end gap-2">
          <label className="flex items-center gap-2 text-sm text-secondary">
            <input name="legacy" type="checkbox" defaultChecked={paper?.legacy} className="size-4" />
            Legacy / old specification
          </label>
          <label className="flex items-center gap-2 text-sm text-secondary">
            <input name="modified" type="checkbox" defaultChecked={paper?.modified} className="size-4" />
            Modified / accessibility version
          </label>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {docs.map((doc) => (
          <div key={doc.url} className="grid gap-2 sm:grid-cols-2">
            <label className="text-sm">
              <span className="mb-1 block text-secondary">{doc.label} — link</span>
              <input name={doc.url} placeholder="https://drive.google.com/…" defaultValue={doc.value ?? ""} className={field} />
            </label>
            <label className="text-sm">
              <span className="mb-1 block text-secondary">or upload a file</span>
              <input
                name={doc.file}
                type="file"
                className="w-full text-sm text-secondary file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-sm file:text-foreground"
              />
            </label>
          </div>
        ))}
      </div>

      {/* Extra resources (formulae sheet, insert, data booklet, …) */}
      <div className="mt-5 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-foreground">Extra resources</p>
          <button
            type="button"
            onClick={() =>
              setExtras((x) => [
                ...x,
                { id: nextId.current++, label: "", url: "" },
              ])
            }
            className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
          >
            <Plus className="size-3.5" aria-hidden="true" /> Add resource
          </button>
        </div>
        {extras.length === 0 ? (
          <p className="mt-1 text-xs text-secondary">
            Optional — e.g. formulae sheet, insert, data booklet, source pack.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {extras.map((extra) => (
              <div key={extra.id} className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_auto]">
                <label className="text-sm">
                  <span className="mb-1 block text-secondary">Label</span>
                  <input name="extraLabel" placeholder="Formulae Sheet" defaultValue={extra.label} className={field} />
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-secondary">Link</span>
                  <input name="extraUrl" placeholder="https://drive.google.com/…" defaultValue={extra.url} className={field} />
                </label>
                <div className="flex items-center gap-2">
                  <input
                    name="extraFile"
                    type="file"
                    className="w-full text-xs text-secondary file:mr-2 file:rounded-full file:border-0 file:bg-white/10 file:px-2 file:py-1 file:text-xs file:text-foreground"
                  />
                  <button
                    type="button"
                    onClick={() => setExtras((x) => x.filter((e) => e.id !== extra.id))}
                    aria-label="Remove resource"
                    className="rounded-full p-1.5 text-secondary hover:bg-white/10 hover:text-foreground transition-colors"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Grade boundaries — raw mark needed for each grade. Powers the
          auto-grade shown on the public paper cards. */}
      <div className="mt-5 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-foreground">Grade boundaries</p>
          <button
            type="button"
            onClick={() =>
              setBounds((x) => [
                ...x,
                { id: nextBoundId.current++, grade: "", min: "" },
              ])
            }
            className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
          >
            <Plus className="size-3.5" aria-hidden="true" /> Add grade
          </button>
        </div>
        {bounds.length === 0 ? (
          <p className="mt-1 text-xs text-secondary">
            Optional — e.g. A* → 68, A → 60, B → 52. Sets the grade shown when a
            student enters their score.
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {bounds.map((b) => (
              <div
                key={b.id}
                className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-primary px-2 py-1.5"
              >
                <input
                  name="boundaryGrade"
                  placeholder="A*"
                  defaultValue={b.grade}
                  aria-label="Grade"
                  className="w-12 rounded bg-transparent px-1 text-sm text-foreground placeholder:text-secondary/70 focus:outline-none"
                />
                <span className="text-secondary">→</span>
                <input
                  name="boundaryMin"
                  type="number"
                  placeholder="60"
                  defaultValue={b.min}
                  aria-label="Minimum mark"
                  className="w-14 rounded bg-transparent px-1 text-sm text-foreground placeholder:text-secondary/70 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setBounds((x) => x.filter((e) => e.id !== b.id))}
                  aria-label="Remove grade"
                  className="rounded-full p-1 text-secondary hover:bg-white/10 hover:text-foreground transition-colors"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 disabled:opacity-60 transition-colors"
        >
          {pending
            ? "Saving…"
            : isEdit
              ? "Save changes"
              : canPublish
                ? "Add paper"
                : "Submit for review"}
        </button>
        {isEdit && onDone && (
          <button
            type="button"
            onClick={onDone}
            className="text-sm text-secondary hover:text-foreground transition-colors"
          >
            Cancel
          </button>
        )}
        {!isEdit && canPublish && (
          <label className="flex items-center gap-2 text-sm text-secondary">
            <input name="publish" type="checkbox" defaultChecked className="size-4" />
            Publish immediately
          </label>
        )}
        {state && !state.ok && (
          <span className="text-sm text-gold" role="status">
            {state.message}
          </span>
        )}
        {state?.ok && !isEdit && (
          <span className="text-sm text-accent" role="status">
            {state.message}
          </span>
        )}
      </div>
    </form>
  );
}
