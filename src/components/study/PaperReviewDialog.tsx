"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { MistakeSource } from "./MistakeBank";
import { addStudyMistake } from "./studyStorage";
import { dateKey, dayAt } from "@/lib/studyPlanner";

const reasons = ["Knowledge gap", "Ran out of time", "Misread the question", "Other"] as const;

export function PaperReviewDialog({ source, close }: { source: MistakeSource; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const today = new Date();
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const note = String(fields.get("note") ?? "").trim();
    const reason = reasons.find(value => value === fields.get("reason"));
    const retry = String(fields.get("retry") ?? "");
    const due = dayAt(retry);
    due.setHours(0, 0, 0, 0);
    if (!reason || !note || retry < dateKey(today) || !Number.isFinite(+due) || dateKey(due) !== retry) {
      setError("Choose a reason and a retry date, and add one thing to revisit.");
      return;
    }
    if (!addStudyMistake({ ...source, question: String(fields.get("question") ?? ""), notes: reason + ": " + note }, +due)) {
      setError("Couldn’t save your review. Check browser storage or remove an old Mistake Bank entry.");
      return;
    }
    setError("");
    setSaved(true);
  }
  const input = "mt-1 block w-full rounded-lg border border-[var(--surface-border)] bg-primary px-3 py-2 text-base text-foreground sm:text-sm";
  return (
    <dialog ref={dialog} onClose={close} aria-labelledby={heading} className="m-auto max-h-[85dvh] w-[min(94vw,32rem)] overflow-y-auto rounded-2xl border border-[var(--surface-border)] bg-primary p-5 text-foreground backdrop:bg-black/60">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id={heading} className="text-lg font-bold">Review this paper</h2>
        <button type="button" className="min-h-11 px-2 text-sm" onClick={() => dialog.current?.close()}>{saved ? "Done" : "Close"}</button>
      </div>
      <p className="mb-4 text-sm text-secondary">{source.title}</p>
      {saved ? <div role="status" className="space-y-2 text-sm">
        <p>Review saved and retry scheduled in your Mistake Bank.</p>
        <Link href="/mistake-bank" className="inline-flex min-h-11 items-center font-semibold text-accent">Open Mistake Bank</Link>
      </div> : <form className="space-y-3" onSubmit={save}>
        <label className="block text-sm font-medium">What cost you the most marks?
          <select name="reason" required defaultValue="" className={input}>
            <option value="" disabled>Choose a reason</option>
            {reasons.map(reason => <option key={reason}>{reason}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium">One thing to revisit
          <textarea name="note" required maxLength={760} rows={3} placeholder="e.g. Practise explaining how enzymes work" className={input} />
        </label>
        <label className="block text-sm font-medium">Question number (optional)
          <input name="question" maxLength={40} placeholder="e.g. 3(b)" className={input} />
        </label>
        <label className="block text-sm font-medium">Retry on
          <input type="date" name="retry" required min={dateKey(today)} defaultValue={dateKey(tomorrow)} className={input} />
        </label>
        <p className="text-xs text-secondary">This will show as due in your Mistake Bank on that date.</p>
        <button type="submit" className="min-h-11 rounded-lg bg-accent/15 px-4 text-sm font-semibold text-accent">Save review and retry date</button>
        {!!error && <p role="alert" className="text-sm text-secondary">{error}</p>}
      </form>}
    </dialog>
  );
}
