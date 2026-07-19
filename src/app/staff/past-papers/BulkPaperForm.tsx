"use client";

import { Copy, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { createPastPapersBulk } from "../actions";

const field =
  "w-full rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground placeholder:text-secondary/70 focus:border-accent focus:outline-none";

type Row = {
  id: number;
  group: string;
  title: string;
  code: string;
  questionPaper: string;
  markScheme: string;
  examinerReport: string;
  extraUrls: string[];
  mins: string[];
};

function blankRow(id: number, nExtras: number, nGrades: number): Row {
  return {
    id,
    group: "",
    title: "",
    code: "",
    questionPaper: "",
    markScheme: "",
    examinerReport: "",
    extraUrls: Array(nExtras).fill(""),
    mins: Array(nGrades).fill(""),
  };
}

// Bulk add: fill the shared "master" formatting once (session, year, variant,
// the extra-resource labels and the grade set), then add lightweight rows that
// inherit it — you only type each paper's title/number and its links.
export function BulkPaperForm({
  level,
  subjectSlug,
  boardCode,
  canPublish,
}: {
  level: string;
  subjectSlug: string;
  boardCode: string;
  canPublish: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(
    null,
  );

  // Master formatting.
  const [year, setYear] = useState("");
  const [session, setSession] = useState("");
  const [variant, setVariant] = useState("");
  const [code, setCode] = useState("");
  const [maxMarks, setMaxMarks] = useState("");
  const [legacy, setLegacy] = useState(false);
  const [modified, setModified] = useState(false);
  const [publish, setPublish] = useState(true);
  const [extraLabels, setExtraLabels] = useState<string[]>([]);
  const [grades, setGrades] = useState<string[]>([]);

  const [rows, setRows] = useState<Row[]>([blankRow(0, 0, 0)]);
  const nextId = useRef(1);

  function patchRow(id: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function addRow() {
    setRows((rs) => [
      ...rs,
      blankRow(nextId.current++, extraLabels.length, grades.length),
    ]);
  }

  function addExtraLabel() {
    setExtraLabels((l) => [...l, ""]);
    setRows((rs) => rs.map((r) => ({ ...r, extraUrls: [...r.extraUrls, ""] })));
  }
  function removeExtraLabel(i: number) {
    setExtraLabels((l) => l.filter((_, idx) => idx !== i));
    setRows((rs) =>
      rs.map((r) => ({ ...r, extraUrls: r.extraUrls.filter((_, idx) => idx !== i) })),
    );
  }
  function addGrade() {
    setGrades((g) => [...g, ""]);
    setRows((rs) => rs.map((r) => ({ ...r, mins: [...r.mins, ""] })));
  }
  function removeGrade(i: number) {
    setGrades((g) => g.filter((_, idx) => idx !== i));
    setRows((rs) => rs.map((r) => ({ ...r, mins: r.mins.filter((_, idx) => idx !== i) })));
  }

  function submit() {
    setStatus(null);
    const papers = rows.map((r) => ({
      year: Number(year),
      session,
      group: r.group,
      title: r.title,
      code: (r.code || code).trim() || null,
      maxMarks: maxMarks ? Number(maxMarks) : null,
      variant: variant.trim() || null,
      legacy,
      modified,
      questionPaper: r.questionPaper || null,
      markScheme: r.markScheme || null,
      examinerReport: r.examinerReport || null,
      extras: extraLabels
        .map((label, i) => ({ label: label.trim(), url: (r.extraUrls[i] ?? "").trim() }))
        .filter((e) => e.label && e.url),
      gradeBoundaries: grades
        .map((grade, i) => ({ grade: grade.trim(), min: Number(r.mins[i] ?? "") }))
        .filter((b) => b.grade && Number.isFinite(b.min)),
    }));

    startTransition(async () => {
      const res = await createPastPapersBulk({
        level,
        subjectSlug,
        boardCode,
        publish,
        papers,
      });
      setStatus(res);
      if (res.ok) {
        setRows([blankRow(nextId.current++, extraLabels.length, grades.length)]);
        router.refresh();
      }
    });
  }

  return (
    <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-5">
      <h3 className="font-bold text-foreground">Add multiple papers</h3>
      <p className="mt-1 text-sm text-secondary">
        Set the shared formatting once, then add a row per paper. Links only —
        use &ldquo;Add one&rdquo; for file uploads.
      </p>

      {/* Master formatting */}
      <div className="mt-4 rounded-xl border border-white/10 bg-primary/40 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-accent">
          Master formatting — applied to every paper
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="text-sm">
            <span className="mb-1 block text-secondary">Year</span>
            <input value={year} onChange={(e) => setYear(e.target.value)} type="number" placeholder="2024" className={field} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-secondary">Session</span>
            <input value={session} onChange={(e) => setSession(e.target.value)} placeholder="June 2024" className={field} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-secondary">Variant (optional)</span>
            <input value={variant} onChange={(e) => setVariant(e.target.value)} placeholder="Modular / 9–1" className={field} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-secondary">Code prefix (optional)</span>
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="7402" className={field} />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-secondary">Max marks (optional)</span>
            <input value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} type="number" placeholder="91" className={field} />
          </label>
          <div className="flex flex-col justify-end gap-1.5">
            <label className="flex items-center gap-2 text-sm text-secondary">
              <input type="checkbox" checked={legacy} onChange={(e) => setLegacy(e.target.checked)} className="size-4" />
              Legacy / old spec
            </label>
            <label className="flex items-center gap-2 text-sm text-secondary">
              <input type="checkbox" checked={modified} onChange={(e) => setModified(e.target.checked)} className="size-4" />
              Modified version
            </label>
          </div>
        </div>

        {/* Template: extra resource labels + grade set */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <TemplateList
            title="Extra resource labels"
            hint="e.g. Formulae Sheet, Insert"
            items={extraLabels}
            onChange={(i, v) => setExtraLabels((l) => l.map((x, idx) => (idx === i ? v : x)))}
            onAdd={addExtraLabel}
            onRemove={removeExtraLabel}
            placeholder="Formulae Sheet"
          />
          <TemplateList
            title="Grade boundary grades"
            hint="e.g. A*, A, B — enter marks per paper below"
            items={grades}
            onChange={(i, v) => setGrades((g) => g.map((x, idx) => (idx === i ? v : x)))}
            onAdd={addGrade}
            onRemove={removeGrade}
            placeholder="A*"
          />
        </div>
      </div>

      {/* Paper rows */}
      <div className="mt-4 space-y-3">
        {rows.map((r, ri) => (
          <div key={r.id} className="rounded-xl border border-white/10 bg-primary/30 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-secondary">
                Paper {ri + 1}
              </span>
              {rows.length > 1 && (
                <button
                  type="button"
                  onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}
                  aria-label="Remove paper"
                  className="rounded-full p-1 text-secondary hover:bg-white/10 hover:text-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              <input value={r.group} onChange={(e) => patchRow(r.id, { group: e.target.value })} placeholder="Paper 1" className={field} />
              <input value={r.title} onChange={(e) => patchRow(r.id, { title: e.target.value })} placeholder="Paper 1: Multiple Choice" className={`${field} sm:col-span-2`} />
              <input value={r.code} onChange={(e) => patchRow(r.id, { code: e.target.value })} placeholder="Code (or blank = prefix)" className={field} />
              <input value={r.questionPaper} onChange={(e) => patchRow(r.id, { questionPaper: e.target.value })} placeholder="Question paper link" className={field} />
              <input value={r.markScheme} onChange={(e) => patchRow(r.id, { markScheme: e.target.value })} placeholder="Mark scheme link" className={field} />
              <input value={r.examinerReport} onChange={(e) => patchRow(r.id, { examinerReport: e.target.value })} placeholder="Examiner report link" className={`${field} sm:col-span-3`} />
            </div>
            {extraLabels.length > 0 && (
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {extraLabels.map((label, i) => (
                  <input
                    key={i}
                    value={r.extraUrls[i] ?? ""}
                    onChange={(e) =>
                      patchRow(r.id, {
                        extraUrls: r.extraUrls.map((u, idx) => (idx === i ? e.target.value : u)),
                      })
                    }
                    placeholder={`${label || "Extra"} link`}
                    className={field}
                  />
                ))}
              </div>
            )}
            {grades.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {grades.map((g, i) => (
                  <div key={i} className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-primary px-2 py-1.5">
                    <span className="text-sm text-secondary">{g || "—"} →</span>
                    <input
                      value={r.mins[i] ?? ""}
                      onChange={(e) =>
                        patchRow(r.id, {
                          mins: r.mins.map((m, idx) => (idx === i ? e.target.value : m)),
                        })
                      }
                      type="number"
                      placeholder="mark"
                      className="w-16 rounded bg-transparent px-1 text-sm text-foreground placeholder:text-secondary/70 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={addRow}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-foreground hover:border-accent hover:text-accent transition-colors"
        >
          <Copy className="size-4" aria-hidden="true" /> Add paper (copies formatting)
        </button>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 disabled:opacity-60 transition-colors"
        >
          {pending ? "Saving…" : `Add ${rows.length} paper${rows.length === 1 ? "" : "s"}`}
        </button>
        {canPublish && (
          <label className="flex items-center gap-2 text-sm text-secondary">
            <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="size-4" />
            Publish immediately
          </label>
        )}
        {status && (
          <span className={`text-sm ${status.ok ? "text-accent" : "text-gold"}`} role="status">
            {status.message}
          </span>
        )}
      </div>
    </div>
  );
}

function TemplateList({
  title,
  hint,
  items,
  onChange,
  onAdd,
  onRemove,
  placeholder,
}: {
  title: string;
  hint: string;
  items: string[];
  onChange: (i: number, v: string) => void;
  onAdd: () => void;
  onRemove: (i: number) => void;
  placeholder: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
        >
          <Plus className="size-3.5" aria-hidden="true" /> Add
        </button>
      </div>
      {items.length === 0 ? (
        <p className="mt-1 text-xs text-secondary">{hint}</p>
      ) : (
        <div className="mt-2 space-y-1.5">
          {items.map((v, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <input
                value={v}
                onChange={(e) => onChange(i, e.target.value)}
                placeholder={placeholder}
                className="w-full rounded-lg border border-white/15 bg-primary px-2.5 py-1.5 text-sm text-foreground placeholder:text-secondary/70 focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onRemove(i)}
                aria-label="Remove"
                className="rounded-full p-1 text-secondary hover:bg-white/10 hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
