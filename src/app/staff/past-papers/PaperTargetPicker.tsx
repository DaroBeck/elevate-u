"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  OTHER_SUBJECTS_LABEL,
  allSubjectsForLevel,
  examBoardsFor,
  levelLabels,
  resolveSubjectForLevel,
  slugify,
  type Level,
} from "@/lib/subjects";

const select =
  "rounded-lg border border-white/15 bg-primary px-3 py-2 text-sm text-foreground disabled:opacity-50";

// Cascading picker: choose Level → Subject → Board (or SL/HL for IB), each
// filtered by the previous choice. Navigates to the manager for that exact
// target, so staff never type a subject slug by hand.
export function PaperTargetPicker({
  initialLevel,
  initialSubject,
  initialBoard,
  basePath = "/staff/past-papers",
}: {
  initialLevel: string;
  initialSubject: string;
  initialBoard: string;
  basePath?: string;
}) {
  const router = useRouter();
  const [level, setLevel] = useState(initialLevel);
  const [subjectName, setSubjectName] = useState(
    initialLevel && initialSubject
      ? (resolveSubjectForLevel(initialLevel as Level, initialSubject) ?? "")
      : "",
  );
  const [board, setBoard] = useState(initialBoard);

  const subjects = level
    ? allSubjectsForLevel(level as Level).filter((s) => s !== OTHER_SUBJECTS_LABEL)
    : [];
  const boards =
    level && subjectName ? examBoardsFor(level as Level, subjectName) : [];

  function load() {
    if (!level || !subjectName || !board) return;
    router.push(
      `${basePath}?level=${level}&subject=${slugify(subjectName)}&board=${board}`,
    );
  }

  return (
    <div className="mt-5 flex flex-wrap items-end gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
      <label className="text-sm">
        <span className="mb-1 block text-secondary">Level</span>
        <select
          value={level}
          onChange={(e) => {
            setLevel(e.target.value);
            setSubjectName("");
            setBoard("");
          }}
          className={select}
        >
          <option value="">Select…</option>
          {Object.entries(levelLabels).map(([code, label]) => (
            <option key={code} value={code}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <label className="text-sm">
        <span className="mb-1 block text-secondary">Subject</span>
        <select
          value={subjectName}
          disabled={!level}
          onChange={(e) => {
            setSubjectName(e.target.value);
            setBoard("");
          }}
          className={`${select} max-w-[16rem]`}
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
        <span className="mb-1 block text-secondary">Board / Level</span>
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
        onClick={load}
        disabled={!board}
        className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-primary hover:bg-accent/90 disabled:opacity-50 transition-colors"
      >
        Load
      </button>
    </div>
  );
}
