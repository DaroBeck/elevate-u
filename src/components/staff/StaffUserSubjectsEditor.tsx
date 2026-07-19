"use client";

import { Lock, Plus, X } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import {
  staffResetSubjectCooldown,
  staffSetUserSubjects,
} from "@/app/staff/users/actions";
import type { SelectedSubject } from "@/lib/onboarding";
import {
  allSubjectsForLevel,
  examBoardsFor,
  levelLabels,
  OTHER_SUBJECTS_LABEL,
  slugify,
  type Level,
} from "@/lib/subjects";

const select =
  "rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground disabled:opacity-50";

// Staff-only editor: full control over one user's subject list (any level, any
// board, no cap or cooldown). Add via cascading Level → Subject → Board.
export function StaffUserSubjectsEditor({
  userId,
  initial,
  locked,
  nextChangeAt,
}: {
  userId: string;
  initial: SelectedSubject[];
  locked: boolean;
  nextChangeAt: number | null;
}) {
  const [selections, setSelections] = useState<SelectedSubject[]>(initial);
  const [level, setLevel] = useState<Level | "">("");
  const [subjectName, setSubjectName] = useState("");
  const [board, setBoard] = useState("");
  const [pending, startTransition] = useTransition();
  const [notice, setNotice] = useState("");

  const subjects = useMemo(
    () =>
      level
        ? allSubjectsForLevel(level).filter((s) => s !== OTHER_SUBJECTS_LABEL)
        : [],
    [level],
  );
  const boards = useMemo(
    () => (level && subjectName ? examBoardsFor(level, subjectName) : []),
    [level, subjectName],
  );

  function add() {
    if (!level || !subjectName || !board) return;
    const b = boards.find((x) => x.code === board);
    if (!b) return;
    const sel: SelectedSubject = {
      level,
      subject: slugify(subjectName),
      subjectName,
      board: b.code,
      boardName: b.name,
    };
    setSelections((prev) =>
      prev.some(
        (x) =>
          x.level === sel.level &&
          x.subject === sel.subject &&
          x.board === sel.board,
      )
        ? prev
        : [...prev, sel],
    );
    setSubjectName("");
    setBoard("");
  }

  function remove(sel: SelectedSubject) {
    setSelections((prev) =>
      prev.filter(
        (x) =>
          !(
            x.level === sel.level &&
            x.subject === sel.subject &&
            x.board === sel.board
          ),
      ),
    );
  }

  function save() {
    setNotice("");
    startTransition(async () => {
      const res = await staffSetUserSubjects(userId, selections);
      setNotice(res.ok ? "Saved ✓" : (res.message ?? "Couldn't save."));
    });
  }

  function resetCooldown() {
    setNotice("");
    startTransition(async () => {
      const res = await staffResetSubjectCooldown(userId);
      setNotice(res.ok ? "Cooldown cleared ✓" : (res.message ?? "Failed."));
    });
  }

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-foreground">Subjects</h2>
        {locked ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold">
            <Lock className="size-3.5" aria-hidden="true" />
            Change-locked
            {nextChangeAt
              ? ` until ${new Date(nextChangeAt).toLocaleDateString("en-GB")}`
              : ""}
          </span>
        ) : (
          <span className="text-xs text-secondary">Not locked</span>
        )}
      </div>

      {/* Current subjects */}
      {selections.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {selections.map((s) => (
            <span
              key={`${s.level}/${s.subject}/${s.board}`}
              className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-sm text-foreground"
            >
              {s.subjectName}
              <span className="text-xs text-secondary">
                {levelLabels[s.level]} · {s.boardName}
              </span>
              <button
                type="button"
                onClick={() => remove(s)}
                aria-label={`Remove ${s.subjectName}`}
                className="text-secondary hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-sm text-secondary">No subjects yet.</p>
      )}

      {/* Add a subject */}
      <div className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
        <label className="text-sm">
          <span className="mb-1 block text-xs text-secondary">Level</span>
          <select
            value={level}
            onChange={(e) => {
              setLevel(e.target.value as Level | "");
              setSubjectName("");
              setBoard("");
            }}
            className={select}
          >
            <option value="">Select…</option>
            {(Object.keys(levelLabels) as Level[]).map((l) => (
              <option key={l} value={l}>
                {levelLabels[l]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs text-secondary">Subject</span>
          <select
            value={subjectName}
            disabled={!level}
            onChange={(e) => {
              setSubjectName(e.target.value);
              setBoard("");
            }}
            className={`${select} max-w-[15rem]`}
          >
            <option value="">Select…</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs text-secondary">Board</span>
          <select
            value={board}
            disabled={!subjectName}
            onChange={(e) => setBoard(e.target.value)}
            className={select}
          >
            <option value="">Select…</option>
            {boards.map((b) => (
              <option key={b.code} value={b.code}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={add}
          disabled={!board}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-white/15 disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="inline-flex min-h-10 items-center justify-center rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent/90 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save subjects"}
        </button>
        {locked && (
          <button
            type="button"
            onClick={resetCooldown}
            disabled={pending}
            className="inline-flex min-h-10 items-center justify-center rounded-full border border-white/20 px-5 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-white/5 disabled:opacity-60"
          >
            Clear change cooldown
          </button>
        )}
        {notice && <span className="text-sm text-accent">{notice}</span>}
      </div>
    </div>
  );
}
