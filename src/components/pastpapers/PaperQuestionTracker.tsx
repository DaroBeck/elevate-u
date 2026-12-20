"use client";

import Link from "next/link";
import { Bookmark, BookmarkCheck, Check, CircleHelp, Minus, NotebookPen, Plus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { bookmarksHref, mistakeBankHref } from "@/lib/deskNavigation";
import { exactMistakeKey } from "@/lib/savedRevision";
import { questionLabel, sheetLabels, sheetSummary, type PaperQuestionStatus } from "@/lib/paperQuestionMarks";
import { addStudyMistake, removeStudyMistake, useStudy } from "@/components/study/studyStorage";
import { addPaperQuestionPart, markPaperQuestion, setPaperQuestionCount, usePaperQuestions, type PaperIdentity } from "./paperQuestionStore";

const statusButtons: [PaperQuestionStatus, string, typeof Check][] = [["right", "Got it", Check], ["unsure", "Unsure", CircleHelp], ["wrong", "Wrong", X]];
const chipTone: Record<PaperQuestionStatus, string> = {
  right: "border-emerald-500/60 bg-emerald-500/15 text-foreground",
  unsure: "border-amber-500/60 bg-amber-500/15 text-foreground",
  wrong: "border-rose-500/60 bg-rose-500/15 text-foreground",
};

/** Mark each question while sitting a paper, bookmark it, or send it to the Mistake Bank. */
export function PaperQuestionTracker({ id, paper }: { id: string; paper: PaperIdentity }) {
  const book = usePaperQuestions();
  const { mistakes } = useStudy();
  const sheet = book[id] ?? { count: 10, extra: [], q: {} };
  const labels = sheetLabels(sheet);
  const [selected, setSelected] = useState<string>();
  const [part, setPart] = useState("");
  const [status, setStatus] = useState("");
  const summary = sheetSummary(sheet);
  const mistakeFor = (question: string) => {
    const key = exactMistakeKey({ href: paper.href, paperUrl: paper.paperUrl, question });
    return key ? mistakes.find(m => exactMistakeKey(m) === key) : undefined;
  };
  const wrongNotBanked = labels.filter(q => sheet.q[q]?.s === "wrong" && !mistakeFor(q));
  const current = selected && labels.includes(selected) ? selected : undefined;
  const mark = current ? sheet.q[current] : undefined;
  const banked = current ? mistakeFor(current) : undefined;

  function bank(question: string) {
    return addStudyMistake({ title: paper.title, subject: paper.subject, question, notes: "", href: paper.href, paperUrl: paper.paperUrl });
  }
  function toggleBank(question: string) {
    const existing = mistakeFor(question);
    const ok = existing ? removeStudyMistake(existing.id) : bank(question);
    setStatus(!ok ? "Couldn’t save. Check that browser storage is on." : existing ? `Question ${question} removed from your Mistake Bank.` : `Question ${question} added to your Mistake Bank.`);
  }
  function setMark(question: string, s: PaperQuestionStatus) {
    const next = sheet.q[question]?.s === s ? null : s;
    if (!markPaperQuestion(id, paper, question, { s: next })) setStatus("Couldn’t save. Check that browser storage is on.");
  }
  function bankAllWrong() {
    const saved = wrongNotBanked.filter(bank).length;
    setStatus(saved ? `${saved} question${saved === 1 ? "" : "s"} added to your Mistake Bank.` : "Couldn’t save. Check that browser storage is on.");
  }
  function addPart(e: FormEvent) {
    e.preventDefault();
    const label = questionLabel(part);
    if (!label) { setStatus("Use a question number such as 3 or 3(b)."); return; }
    if (addPaperQuestionPart(id, paper, label)) { setSelected(label); setPart(""); setStatus(""); }
  }

  return (
    <section aria-label="Questions" className="space-y-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">Questions</h3>
          <p className="text-xs text-secondary">Tap a number to mark it, bookmark it or save it for a retry.</p>
        </div>
        <div className="flex shrink-0 items-center rounded-lg border border-[var(--surface-border)]" role="group" aria-label="Number of questions">
          <button type="button" className="grid size-9 place-items-center text-secondary hover:text-foreground disabled:opacity-40" aria-label="One fewer question" disabled={sheet.count <= 1} onClick={() => setPaperQuestionCount(id, paper, sheet.count - 1)}><Minus className="size-3.5" aria-hidden="true" /></button>
          <span className="min-w-6 text-center text-xs font-semibold tabular-nums" aria-live="polite">{sheet.count}</span>
          <button type="button" className="grid size-9 place-items-center text-secondary hover:text-foreground disabled:opacity-40" aria-label="One more question" disabled={sheet.count >= 40} onClick={() => setPaperQuestionCount(id, paper, sheet.count + 1)}><Plus className="size-3.5" aria-hidden="true" /></button>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-1.5">
        {labels.map(q => {
          const m = sheet.q[q];
          const inBank = Boolean(mistakeFor(q));
          return <button key={q} type="button" aria-pressed={current === q}
            aria-label={`Question ${q}${m?.s ? ", " + statusButtons.find(([s]) => s === m.s)?.[1] : ""}${m?.b ? ", bookmarked" : ""}${inBank ? ", in Mistake Bank" : ""}`}
            onClick={() => setSelected(current === q ? undefined : q)}
            className={`relative flex h-10 min-w-0 items-center justify-center rounded-lg border px-1 text-xs font-bold tabular-nums transition ${m?.s ? chipTone[m.s] : "border-[var(--surface-border)] bg-primary text-foreground hover:border-accent/60"} ${current === q ? "ring-2 ring-accent ring-offset-1 ring-offset-[var(--surface)]" : ""}`}>
            <span className="truncate">{q}</span>
            {m?.b && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border border-[var(--surface)] bg-accent" aria-hidden="true" />}
            {inBank && <span className="absolute -bottom-0.5 -left-0.5 size-2.5 rounded-full border border-[var(--surface)] bg-rose-500" aria-hidden="true" />}
          </button>;
        })}
      </div>

      {current && <div className="space-y-2 rounded-lg border border-accent/35 bg-accent/5 p-3">
        <p className="text-sm font-semibold">Question {current}</p>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={`How question ${current} went`}>
          {statusButtons.map(([s, label, Icon]) => <button key={s} type="button" aria-pressed={mark?.s === s} onClick={() => setMark(current, s)}
            className={`inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border text-xs font-semibold ${mark?.s === s ? chipTone[s] : "border-[var(--surface-border)] bg-primary hover:border-accent/60"}`}>
            <Icon className="size-3.5" aria-hidden="true" />{label}
          </button>)}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" aria-pressed={Boolean(mark?.b)} onClick={() => markPaperQuestion(id, paper, current, { b: !mark?.b })}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold ${mark?.b ? "border-accent/60 bg-accent/15 text-accent" : "border-[var(--surface-border)] bg-primary hover:border-accent/60"}`}>
            {mark?.b ? <BookmarkCheck className="size-3.5" aria-hidden="true" /> : <Bookmark className="size-3.5" aria-hidden="true" />}{mark?.b ? "Bookmarked" : "Bookmark"}
          </button>
          <button type="button" aria-pressed={Boolean(banked)} onClick={() => toggleBank(current)}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold ${banked ? "border-rose-500/60 bg-rose-500/15" : "border-[var(--surface-border)] bg-primary hover:border-accent/60"}`}>
            <NotebookPen className="size-3.5" aria-hidden="true" />{banked ? "In Mistake Bank" : "Mistake Bank"}
          </button>
        </div>
      </div>}

      <form onSubmit={addPart} className="flex gap-1.5">
        <label className="sr-only" htmlFor={id + "-part"}>Add a question part</label>
        <input id={id + "-part"} value={part} onChange={e => setPart(e.target.value)} maxLength={16} placeholder="Add a part, e.g. 3(b)" autoComplete="off"
          className="min-h-10 min-w-0 flex-1 rounded-lg border border-[var(--surface-border)] bg-primary px-2.5 text-sm text-foreground outline-none focus:border-accent" />
        <button type="submit" className="min-h-10 rounded-lg border border-[var(--surface-border)] px-3 text-xs font-semibold hover:border-accent/60">Add</button>
      </form>

      <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-secondary">
        <span><strong className="text-foreground">{summary.right}</strong> got it</span>
        <span><strong className="text-foreground">{summary.unsure}</strong> unsure</span>
        <span><strong className="text-foreground">{summary.wrong}</strong> wrong</span>
        <span><strong className="text-foreground">{summary.bookmarked}</strong> bookmarked</span>
      </p>
      {wrongNotBanked.length > 0 && <button type="button" onClick={bankAllWrong} className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-rose-500/15 px-3 text-xs font-bold text-foreground hover:bg-rose-500/25">
        <NotebookPen className="size-3.5" aria-hidden="true" />Add {wrongNotBanked.length} wrong question{wrongNotBanked.length === 1 ? "" : "s"} to Mistake Bank
      </button>}
      <p className="text-xs text-secondary" role="status">{status}</p>
      <p className="flex gap-3 text-xs font-semibold">
        <Link href={bookmarksHref} className="text-accent hover:underline">Bookmarks</Link>
        <Link href={mistakeBankHref} className="text-accent hover:underline">Mistake Bank</Link>
      </p>
    </section>
  );
}
