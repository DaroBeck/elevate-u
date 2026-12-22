"use client";

import { useAccountOwner } from "@/components/auth/AccountStatus";
import { paperAnswerBackup, retryPaperAnswerSave, usePaperAnswerSaveState, useRetainedLegacyBankData } from "./paperAnswers";

function downloadAnswers(owner: string) {
  const url = URL.createObjectURL(new Blob([paperAnswerBackup(owner)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "elevateu-question-bank-backup.json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PaperAnswerSaveStatus() {
  const owner = useAccountOwner();
  const state = usePaperAnswerSaveState();
  const legacy = useRetainedLegacyBankData();
  if (!owner) return null;
  const button = "min-h-9 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-semibold hover:border-accent focus-visible:outline-2 focus-visible:outline-accent";
  const failed = state === "full" || state === "unavailable";
  return <div className={failed ? "space-y-2 rounded-xl border border-amber-500/45 p-3 text-sm" : "space-y-1 text-xs text-secondary"}>
    {failed ? <p role="alert">
      {state === "full" ? "Your browser storage is full." : "This browser couldn’t save your latest changes."} Previously saved answers are safe. Your unsaved changes are in this tab only. Download a copy before leaving.
    </p> : <p role="status">Question Bank work stays on this browser, separately for each profile. It is not synced to other devices.</p>}
    {legacy && <p className="text-xs text-secondary">Older, unlabelled Question Bank records remain on this device. To protect shared computers, records with no verified owner are not automatically attached to this profile.</p>}
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button} onClick={() => downloadAnswers(owner)}>Download my Question Bank backup</button>
      {failed && <button type="button" className={button} onClick={() => retryPaperAnswerSave(owner)}>Try saving again</button>}
    </div>
  </div>;
}
