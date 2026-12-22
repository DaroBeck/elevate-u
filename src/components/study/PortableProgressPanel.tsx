"use client";

import { useAccountOwner } from "@/components/auth/AccountStatus";
import { bankScoresChanged } from "@/lib/questionBankMarks";
import { useId, useState, useSyncExternalStore } from "react";
import { getStudyAccountScope, paperDataChanged, studyDataChanged, studyScopeChanged } from "@/lib/accountStudyScope";
import {
  clearPortableProgress, exportPortableProgress, type BrowserProgressCategory, type PortableProgressCategory,
} from "@/lib/portableProgress";

const options: ReadonlyArray<{ id: BrowserProgressCategory; label: string }> = [
  { id: "subjects", label: "Desk subjects (unsynced browser list)" },
  { id: "ratings", label: "Topic checklist ratings (this browser)" },
  { id: "scores", label: "Saved paper scores and attempt history (this browser)" },
  { id: "bankScores", label: "Question Bank marks (this profile on this browser)" },
];

function subscribeScope(callback: () => void) {
  window.addEventListener(studyScopeChanged, callback);
  return () => window.removeEventListener(studyScopeChanged, callback);
}

export function PortableProgressPanel() {
  const titleId = useId();
  const bankOwner = useAccountOwner();
  const scope = useSyncExternalStore(subscribeScope, getStudyAccountScope, () => null);
  const [download, setDownload] = useState<PortableProgressCategory[]>([]);
  const [remove, setRemove] = useState<BrowserProgressCategory[]>([]);
  const [confirmation, setConfirmation] = useState<{ scope: string | null; bankOwner: string | null; categories: BrowserProgressCategory[] } | null>(null);
  const [message, setMessage] = useState("");
  const downloadSelection = download.filter(item => item !== "accountSubjects" || Boolean(scope));

  function exportData() {
    try {
      if (scope !== getStudyAccountScope() || (downloadSelection.includes("bankScores") && !bankOwner)) {
        setMessage("Your browser’s sync status changed. Review your choices before downloading again.");
        return;
      }
      const now = new Date();
      const exported = exportPortableProgress(localStorage, new Set(downloadSelection), scope, now, bankOwner);
      const file = new Blob([JSON.stringify(exported, null, 2) + "\n"], { type: "application/json" });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = `elevateu-progress-${now.toISOString().slice(0, 10)}.json`;
      document.body.append(link);
      try { link.click(); } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      setMessage("Download started. Keep the file private if it contains your scores.");
    } catch {
      setMessage("Couldn’t export progress. Check this browser allows downloads and access to stored data.");
    }
  }

  function clearData() {
    if (!confirmation) return;
    setConfirmation(null);
    if (confirmation.scope !== getStudyAccountScope() || confirmation.bankOwner !== bankOwner || (confirmation.categories.includes("bankScores") && !bankOwner)) {
      setMessage("Your browser’s sync status changed. Review your choices before confirming again.");
      return;
    }
    try {
      const count = clearPortableProgress(localStorage, new Set(confirmation.categories), confirmation.scope, confirmation.bankOwner);
      if (count) {
        if (!confirmation.scope && confirmation.categories.includes("subjects")) window.dispatchEvent(new Event(studyDataChanged));
        if (confirmation.categories.includes("ratings")) window.dispatchEvent(new Event("elevateu:subject-checklist"));
        if (confirmation.categories.includes("scores")) window.dispatchEvent(new Event(paperDataChanged));
        if (confirmation.categories.includes("bankScores")) window.dispatchEvent(new Event(bankScoresChanged));
      }
      setRemove([]);
      setMessage(count ? "Selected browser data cleared. Account progress was untouched." : "No selected browser data was found.");
    } catch {
      setMessage("This browser wouldn’t clear all the selected data. Review your progress before trying again.");
    }
  }

  function toggle<T extends string>(items: T[], item: T, checked: boolean) {
    return checked ? [...items, item] : items.filter(value => value !== item);
  }

  return <section className="hub-card mb-4 p-4 sm:p-5" aria-labelledby={titleId}>
    <h3 id={titleId} className="font-bold">Download or clear progress</h3>
    <p className="mt-1 text-sm text-secondary">Checklist ratings and scores stay in this browser. With Study Sync, My Desk uses a separate account list. Clearing the unsynced list won’t change what your account shows here or on other devices.</p>
    <p className="mt-2 text-sm text-secondary">These controls don’t delete your account, synced progress, Mistake Bank, answers, timers, activity totals or paper checkmarks. The JSON download is a record for you to keep, not a restore file.</p>
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <fieldset className="rounded-xl border border-[var(--surface-border)] p-3">
        <legend className="px-1 font-semibold">Download a copy</legend>
        {[...options, ...(scope ? [{id: "accountSubjects" as const, label: "Desk subjects (account list last saved here)"}] : [])].map(item =>
          <label className="flex min-h-11 items-center gap-2 text-sm" key={item.id}>
            <input type="checkbox" checked={download.includes(item.id)} onChange={e => setDownload(toggle(download, item.id, e.target.checked))} />
            {item.label}
          </label>)}
        <button type="button" className="hub-soft mt-2 min-h-11 disabled:opacity-50" disabled={!downloadSelection.length} onClick={exportData}>Download selected data</button>
      </fieldset>
      <fieldset className="rounded-xl border border-[var(--surface-border)] p-3">
        <legend className="px-1 font-semibold">Clear browser data</legend>
        {options.map(item =>
          <label className="flex min-h-11 items-center gap-2 text-sm" key={item.id}>
            <input type="checkbox" checked={remove.includes(item.id)} onChange={e => {
              setConfirmation(null);
              setRemove(toggle(remove, item.id, e.target.checked));
            }} />
            {item.label}
          </label>)}
        {!confirmation ? <button type="button" className="hub-soft mt-2 min-h-11 disabled:opacity-50" disabled={!remove.length}
          onClick={() => { setMessage(""); setConfirmation({scope, bankOwner, categories: remove}); }}>Review what will be cleared</button> :
          <div className="mt-2 rounded-lg border border-[var(--surface-border)] p-3">
            <p className="text-sm font-semibold">This cannot be undone.</p>
            <ul className="ml-4 list-disc text-sm">{options.filter(item => confirmation.categories.includes(item.id)).map(item => <li key={item.id}>{item.label}</li>)}</ul>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="hub-soft min-h-11" onClick={() => setConfirmation(null)} autoFocus>Cancel</button>
              <button type="button" className="hub-soft min-h-11 text-red-600 dark:text-red-400" onClick={clearData}>Confirm clear from this browser</button>
            </div>
          </div>}
      </fieldset>
    </div>
    <p className="mt-2 text-sm text-secondary" role="status">{message}</p>
  </section>;
}
