"use client";

import { paperAnswerBackup, retryPaperAnswerSave, usePaperAnswerSaveState } from "./paperAnswers";

function downloadAnswers() {
  const url = URL.createObjectURL(new Blob([paperAnswerBackup()], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "elevateu-question-bank-answers.json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PaperAnswerSaveStatus() {
  const state = usePaperAnswerSaveState();
  if (state === "idle") return null;
  if (state === "saved") return <p role="status" className="text-xs text-secondary">Answers saved in this browser</p>;
  const button = "min-h-9 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold hover:border-accent focus-visible:outline-2 focus-visible:outline-accent";
  return <div className="space-y-2 rounded-xl border border-amber-500/45 p-3 text-sm">
    <p role="alert">
      {state === "full" ? "Your answer storage is full." : "This browser couldn’t save your latest changes."} Previously saved answers are safe. Your unsaved changes are in this tab only. Download a copy before leaving.
    </p>
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button} onClick={downloadAnswers}>Download my answers</button>
      <button type="button" className={button} onClick={retryPaperAnswerSave}>Try saving again</button>
    </div>
  </div>;
}
