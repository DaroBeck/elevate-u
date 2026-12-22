"use client";

import Link from "next/link";
import { useState } from "react";
import { NotebookStudyCaptureButton } from "@/components/notebook/NotebookStudyCaptureButton";
import { notebookCorrectionFieldLimit } from "@/lib/notebookStudyCapture";
import type { BankQuestionRef } from "@/lib/questionBankIndex";
import type { BankQuestionScore } from "@/lib/questionBankMarks";
import { objectiveBoxMode, paperChoices, usePaperAnswers } from "./paperAnswers";

const area = "mt-1 block w-full min-w-0 rounded-lg border border-[var(--surface-border)] bg-primary p-2 text-base focus-visible:outline-2 focus-visible:outline-accent";
type CorrectionRow = { q: BankQuestionRef; score: BankQuestionScore };

export function QuestionBankCorrectionDesk({ subjectPath, attemptId, rows, control }: {
  subjectPath: string;
  attemptId?: string;
  rows: CorrectionRow[];
  control: string;
}) {
  const [selected, setSelected] = useState("");
  const row = rows.find(({ q }) => q.id === selected);
  return <details className="mt-4 rounded-lg border border-[var(--surface-border)] p-3">
    <summary className="cursor-pointer font-semibold focus-visible:outline-2 focus-visible:outline-accent">Correction Desk</summary>
    <p className="my-2 text-sm text-secondary">Keep a before-and-after note for a question you dropped marks on.</p>
    <label className="block text-sm font-semibold">Question to correct
      <select className="mt-1 block min-h-11 w-full max-w-md rounded-lg border border-[var(--surface-border)] bg-primary p-2 text-base" value={selected} onChange={e => setSelected(e.target.value)}>
        <option value="">Choose a question</option>
        {rows.map(({ q, score }) => <option key={q.id} value={q.id}>Q{q.ref} · {q.sitting} · {q.paperCode} · {score.awarded}/{score.max}</option>)}
      </select>
    </label>
    {row && <CorrectionFields key={(attemptId ?? "older") + ":" + row.q.id} {...row} subjectPath={subjectPath} attemptId={attemptId} control={control} />}
  </details>;
}

function CorrectionFields({ q, score, subjectPath, attemptId, control }: CorrectionRow & { subjectPath: string; attemptId?: string; control: string }) {
  const id = attemptId ? `${attemptId}:${q.id}` : "";
  const stored = usePaperAnswers(id);
  const answer = id ? stored[id] : undefined;
  const choices = objectiveBoxMode(q) ? paperChoices(q, answer) : (answer?.choices ?? []);
  const boxes = q.objective
    ? choices.length ? `Selected: ${choices.map(n => n >= 1 && n <= 26 ? String.fromCharCode(64 + n) : n).join(", ")}` : ""
    : Object.entries(answer?.boxes ?? {}).map(([i, value]) => `Box ${Number(i) + 1}: ${value}`).join("\n");
  const savedOriginal = [answer?.text?.trim(), boxes].filter(Boolean).join("\n\n").slice(0, notebookCorrectionFieldLimit);
  const [original, setOriginal] = useState<string>();
  const [reason, setReason] = useState("");
  const [corrected, setCorrected] = useState("");
  const href = subjectPath + "/question-bank?" + new URLSearchParams({ item: q.id });
  return <div className="mt-3 space-y-3">
    <Link className="text-sm text-accent underline" href={href} prefetch={false}>Open original question Q{q.ref}</Link>
    <div className="grid gap-3 lg:grid-cols-3">
      <label className="block min-w-0 text-sm font-semibold">My original answer
        <textarea className={area} rows={4} maxLength={notebookCorrectionFieldLimit} value={original ?? savedOriginal} onChange={e => setOriginal(e.target.value)}
          placeholder="No answer was recorded. Add your own working here if you have it." />
      </label>
      <label className="block min-w-0 text-sm font-semibold">Why I lost marks
        <textarea className={area} rows={4} maxLength={notebookCorrectionFieldLimit} value={reason} onChange={e => setReason(e.target.value)}
          placeholder="What step did you miss or get wrong?" />
      </label>
      <label className="block min-w-0 text-sm font-semibold">My corrected answer
        <textarea className={area} rows={4} maxLength={notebookCorrectionFieldLimit} value={corrected} onChange={e => setCorrected(e.target.value)}
          placeholder="Write the improved answer in your own words." />
      </label>
    </div>
    <NotebookStudyCaptureButton className={control} disabled={!reason.trim() || !corrected.trim()}
      capture={{ kind: "correction", subjectPath, questionId: q.id, ref: q.ref, sitting: q.sitting, paperCode: q.paperCode,
        original: original ?? savedOriginal, reason, corrected, awarded: score.awarded, max: score.max }}>Save correction to Notebook</NotebookStudyCaptureButton>
  </div>;
}
