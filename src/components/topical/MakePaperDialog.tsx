"use client";

import { Download, FileText, Loader2, Minus, Plus, RefreshCw, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { groupBankQuestionRefs, type BankQuestionRef } from "@/lib/questionBankIndex";
import {
  byTime, byType, countTypes, emptyTypeCounts, marksOf, mcqMarksFor, minutesForMarks, newMix, paperComponents, realPaper,
  type PaperQuestions, type PaperTypeCounts,
} from "@/lib/questionBankPaper";
import { buildPaperPdf, type PaperStyle } from "@/lib/paperPdf";

const times = [15, 30, 45, 60, 90, 120];
const kinds: { id: keyof PaperTypeCounts; title: string }[] = [
  { id: "mcq", title: "Multiple choice" }, { id: "one", title: "1 mark" }, { id: "short", title: "2 marks" },
  { id: "medium", title: "3 marks" }, { id: "long", title: "4+ marks" },
];
const chip = "min-h-10 rounded-xl border border-[var(--bank-border)] px-3 text-sm font-medium hover:border-[var(--bank-selected-border)] focus-visible:outline-2 focus-visible:outline-accent aria-pressed:border-[var(--bank-selected-border)] aria-pressed:bg-[var(--bank-selected-border)]/25";
const field = "min-h-10 rounded-xl border border-[var(--bank-border)] bg-[var(--bank-panel)] px-3 text-sm focus-visible:outline-2 focus-visible:outline-accent";
const plural = (n: number, w: string) => `${n.toLocaleString("en-GB")} ${w}${n === 1 ? "" : "s"}`;
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
/** Most question parts a filtered paper takes, so the PDF stays a sensible size. */
const FILTERED_LIMIT = 150;
const fileName = (title: string) => `${title.replace(/[^\w]+/g, "-").replace(/^-|-$/g, "")}.pdf`;

type Mode = "filtered" | "real" | "time" | "type";
type Props = {
  open: boolean; close: () => void; subject: string;
  /** The questions that match the page's filters. */
  pool: BankQuestionRef[];
  rows: BankQuestionRef[];
  /** Whether the page shows whole questions rather than each part. */
  whole: boolean;
  /** The page's filters in words, e.g. "2.1.1 Cell structure · 6–9 marks". */
  poolLabel?: string;
  /** A fixed set of questions (the practice set): only the paper options are shown. */
  fixed?: BankQuestionRef[];
  practise: (rows: BankQuestionRef[], minutes?: number) => void;
};

export function MakePaperDialog({ open, close, subject, pool, rows, whole, poolLabel, fixed, practise }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Mode>("filtered");
  const [component, setComponent] = useState("");
  const [sitting, setSitting] = useState("mix");
  const [questions, setQuestions] = useState<PaperQuestions>("both");
  const [minutes, setMinutes] = useState(45);
  const [counts, setCounts] = useState<PaperTypeCounts>({ ...emptyTypeCounts, mcq: 5, short: 3, medium: 2 });
  const [seed, setSeed] = useState(1);
  const [ownMinutes, setOwnMinutes] = useState<number>();
  const [scheme, setScheme] = useState(true);
  const [style, setStyle] = useState<PaperStyle>("standard");
  const [pdf, setPdf] = useState<{ url: string; key: string; pages: number }>();
  const [building, setBuilding] = useState<{ key: string; done: number }>();
  const [error, setError] = useState("");

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); setSeed(newSeed()); }
    if (!open && d.open) d.close();
  }, [open]);

  const components = useMemo(() => paperComponents(rows), [rows]);
  const comp = components.find(c => c.code === component) ?? components[0];
  const sittings = [...new Set(rows.filter(q => q.paperCode === comp?.code).map(q => q.sitting))]
    .sort((a, b) => Number(b.match(/\d{4}$/)?.[0] ?? 0) - Number(a.match(/\d{4}$/)?.[0] ?? 0));
  const available = countTypes(pool);

  const chosen = useMemo(() => {
    if (fixed) return fixed;
    if (mode === "filtered") return pool.slice(0, FILTERED_LIMIT);
    if (mode === "real") {
      if (!comp) return [];
      if (sitting !== "mix") return realPaper(rows, comp.code, sitting);
      return newMix(pool.filter(q => q.paperCode === comp.code), comp.marks, questions, seed, mcqMarksFor(rows, comp.code));
    }
    if (mode === "time") return byTime(pool, minutes, questions, seed);
    return byType(pool, counts, seed);
  }, [fixed, mode, comp, sitting, questions, seed, minutes, counts, rows, pool]);
  const groups = useMemo(() => groupBankQuestionRefs(chosen, mode === "filtered" && !fixed ? whole : true), [chosen, mode, fixed, whole]);
  const marks = marksOf(chosen);
  const suggested = fixed ? minutesForMarks(marks) : mode === "real" && comp ? comp.minutes : mode === "time" ? minutes : minutesForMarks(marks);
  const timeLimit = ownMinutes ?? suggested;
  const real = !fixed && mode === "real" && sitting !== "mix" && comp;
  const filtered = !fixed && mode === "filtered";
  const title = fixed ? "Practice set" : filtered ? "Topic questions" : real ? `${comp.label}, ${sitting}` : mode === "real" && comp ? `${comp.label}: a new mix of real questions` : "Practice paper";
  const options = { title, details: filtered ? poolLabel || "Every question in the bank" : undefined, subject, style, scheme, minutes: timeLimit };
  const key = JSON.stringify([chosen.map(q => q.id), options]);

  // Rebuild the preview shortly after the choices settle.
  useEffect(() => {
    if (!open || !chosen.length || pdf?.key === key) return;
    let stale = false;
    const timer = setTimeout(async () => {
      setBuilding({ key, done: 0 });
      setError("");
      try {
        const { bytes, pages } = await buildPaperPdf(groups, options, done => { if (!stale) setBuilding({ key, done }); });
        if (stale) return;
        const url = URL.createObjectURL(new Blob([bytes.slice().buffer], { type: "application/pdf" }));
        setPdf(previous => { if (previous) URL.revokeObjectURL(previous.url); return { url, key, pages }; });
      } catch {
        if (!stale) setError("The preview couldn’t be made. Check your connection and try again.");
      } finally {
        if (!stale) setBuilding(undefined);
      }
    }, 500);
    return () => { stale = true; clearTimeout(timer); };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` covers the questions and options
  }, [open, key]);

  const ready = pdf?.key === key;
  function download() {
    if (!pdf || !ready) return;
    const a = document.createElement("a");
    a.href = pdf.url;
    a.download = fileName(`${subject} ${title}`);
    a.click();
  }

  const reshuffle = !fixed && (mode === "time" || mode === "type" || (mode === "real" && sitting === "mix"));
  return <dialog ref={ref} onClose={close} aria-labelledby="make-paper-title"
    className="m-auto h-[94vh] max-h-[94vh] w-[min(80rem,97vw)] overflow-hidden rounded-3xl border border-[var(--bank-border)] bg-[var(--bank-panel)] p-0 text-foreground backdrop:bg-black/60 [--bank-border:#4a3a6e] [--bank-module:#1f0e40] [--bank-panel:#160533] [--bank-selected-border:#5d58e0] [[data-theme=light]_&]:[--bank-border:#b1b6c8] [[data-theme=light]_&]:[--bank-module:#fff] [[data-theme=light]_&]:[--bank-panel:#f8f9fc]">
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-[var(--bank-border)] px-5 py-3">
        <span className="grid size-10 place-items-center rounded-xl bg-[var(--bank-selected-border)]/25"><FileText className="size-5" aria-hidden="true" /></span>
        <div className="min-w-0">
          <h2 id="make-paper-title" className="text-xl font-semibold">Make a paper</h2>
          <p className="truncate text-xs text-secondary">{subject} · {fixed ? `your practice set of ${plural(fixed.length, "question part")}` : `from the ${plural(pool.length, "question")} that match your filters`}</p>
        </div>
        <button type="button" onClick={close} aria-label="Close" className="ml-auto grid size-10 place-items-center rounded-xl border border-[var(--bank-border)] hover:bg-[var(--bank-module)] focus-visible:outline-2 focus-visible:outline-accent"><X className="size-5" aria-hidden="true" /></button>
      </div>
      <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[25rem_minmax(0,1fr)] lg:overflow-hidden">
        <div className="space-y-5 border-[var(--bank-border)] p-5 lg:overflow-y-auto lg:border-r">
          {!fixed && <section className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-brain">1 · Questions</h3>
            <div role="tablist" aria-label="How to choose questions" className="grid grid-cols-4 rounded-xl border border-[var(--bank-border)] p-1">
              {([["filtered", "Filtered"], ["real", "Real paper"], ["time", "By time"], ["type", "By type"]] as const).map(([id, text]) =>
                <button key={id} role="tab" type="button" aria-selected={mode === id} onClick={() => { setMode(id); setOwnMinutes(undefined); }}
                  className="min-h-10 rounded-lg px-2 text-sm font-medium aria-selected:bg-[var(--bank-selected-border)] aria-selected:text-white">{text}</button>)}
            </div>
            {mode === "filtered" && <div className="space-y-2 rounded-xl border border-[var(--bank-border)] p-3 text-sm">
              <p className="font-semibold">Every question that matches your filters</p>
              <p className="text-secondary">{poolLabel || "No filters chosen, so this is the whole bank."}</p>
              <p className="text-secondary">{plural(pool.length, "question part")}, in the order shown on the page{whole ? ", grouped into whole questions" : ""}.</p>
              {pool.length > FILTERED_LIMIT && <p className="text-[color:var(--color-diploma)]">Only the first {FILTERED_LIMIT} parts go in the PDF. Narrow the filters to get the rest.</p>}
            </div>}
            {mode === "real" && <>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Paper">
                {components.map(c => <button key={c.code} type="button" aria-pressed={comp?.code === c.code} className={`${chip} text-left`}
                  onClick={() => { setComponent(c.code); setSitting("mix"); setOwnMinutes(undefined); }}>
                  {c.label} <span className="text-xs text-secondary">{c.marks} marks</span></button>)}
              </div>
              <label className="grid gap-1 text-sm font-medium">Which questions
                <select className={field} value={sitting} onChange={e => { setSitting(e.target.value); setOwnMinutes(undefined); }}>
                  <option value="mix">A new mix of real questions</option>
                  {sittings.map(s => <option key={s} value={s}>The real paper: {s}</option>)}
                </select>
              </label>
            </>}
            {mode === "time" && <div className="flex flex-wrap gap-2" role="group" aria-label="Time">
              {times.map(t => <button key={t} type="button" aria-pressed={minutes === t} className={chip} onClick={() => { setMinutes(t); setOwnMinutes(undefined); }}>{t} min</button>)}
            </div>}
            {mode === "type" && <div className="divide-y divide-[var(--bank-border)] rounded-xl border border-[var(--bank-border)]">
              {kinds.map(k => <Stepper key={k.id} title={k.title} detail={`${available[k.id]} available`} value={counts[k.id]} max={available[k.id]}
                set={v => setCounts({ ...counts, [k.id]: v })} />)}
            </div>}
            {(mode === "time" || (mode === "real" && sitting === "mix")) && <label className="grid gap-1 text-sm font-medium">Question types
              <select className={field} value={questions} onChange={e => setQuestions(e.target.value as PaperQuestions)}>
                <option value="both">Multiple choice and written</option><option value="written">Written only</option><option value="mcq">Multiple choice only</option>
              </select>
            </label>}
            {reshuffle && <button type="button" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline" onClick={() => setSeed(newSeed())}>
              <RefreshCw className="size-3.5" aria-hidden="true" /> Pick different questions</button>}
            <p className="text-xs text-secondary">To change the topics, marks or difficulty, use the filters on the page.</p>
          </section>}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-brain">{fixed ? "Paper" : "2 · Paper"}</h3>
            <div role="radiogroup" aria-label="PDF format" className="grid grid-cols-2 gap-2">
              {([["standard", "Standard", "Questions one after another"], ["exam", "Exam style", "Cover page, a question per page"]] as const).map(([id, name, detail]) =>
                <button key={id} type="button" role="radio" aria-checked={style === id} onClick={() => setStyle(id)}
                  className="rounded-xl border border-[var(--bank-border)] p-3 text-left text-sm aria-checked:border-[var(--bank-selected-border)] aria-checked:bg-[var(--bank-selected-border)]/20">
                  <span className="block font-semibold">{name}</span><span className="text-xs text-secondary">{detail}</span></button>)}
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">Mark scheme at the end
              <input type="checkbox" className="size-5" checked={scheme} onChange={e => setScheme(e.target.checked)} /></label>
            <label className="flex items-center justify-between gap-3 text-sm font-medium">Time allowed
              <span className="flex items-center gap-2"><input type="number" min={1} max={300} value={timeLimit} aria-label="Minutes"
                onChange={e => setOwnMinutes(Math.max(1, Math.min(300, Number(e.target.value) || 1)))} className={`${field} w-20`} /> min</span></label>
          </section>
          <section className="rounded-2xl bg-[var(--bank-selected-border)]/15 p-4">
            <dl className="grid grid-cols-3 text-center">
              {[[groups.length, "questions"], [marks, "marks"], [timeLimit, "minutes"]].map(([n, w]) =>
                <div key={w}><dt className="sr-only">{w}</dt><dd className="text-2xl font-semibold tabular-nums">{n}</dd><dd className="text-xs text-secondary">{w}</dd></div>)}
            </dl>
            <div className="mt-4 grid gap-2">
              <button type="button" disabled={!ready} onClick={download}
                className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--bank-selected-border)] font-semibold text-white disabled:opacity-40">
                <Download className="size-4" aria-hidden="true" /> Download PDF</button>
              <button type="button" disabled={!chosen.length} onClick={() => { practise(chosen, timeLimit); close(); }}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--bank-border)] font-semibold hover:bg-[var(--bank-module)] disabled:opacity-40">
                Do it here, timed <span aria-hidden="true">→</span></button>
            </div>
          </section>
        </div>
        <section aria-label="Preview" className="flex min-h-[70vh] flex-col bg-[#2a2440] lg:min-h-0">
          <div className="flex items-center gap-2 border-b border-[var(--bank-border)] px-4 py-2 text-sm">
            <span className="font-semibold">Preview</span>
            <span className="text-secondary">{building ? `Building… ${Math.round(building.done * 100)}%` : ready ? plural(pdf.pages, "page") : ""}</span>
            {ready && <a href={pdf.url} target="_blank" rel="noopener noreferrer" className="ml-auto text-accent hover:underline">Open in a new tab</a>}
          </div>
          <div className="relative min-h-0 flex-1">
            {!chosen.length ? <p className="grid h-full place-items-center p-6 text-center text-sm text-secondary">
              {mode === "type" ? "Add some questions to see your paper." : "No questions match. Try changing the filters on the page."}</p>
              : error ? <p className="grid h-full place-items-center p-6 text-center text-sm text-secondary">{error}</p>
              : pdf ? <iframe key={pdf.url} title="Preview of your paper" src={`${pdf.url}#view=FitH`} className="size-full bg-white" />
              : <p className="grid h-full place-items-center text-sm text-secondary"><Loader2 className="size-6 animate-spin" aria-hidden="true" /></p>}
            {building && pdf && <div className="absolute inset-x-0 top-0 h-1 bg-[var(--bank-selected-border)]/30">
              <div className="h-full bg-[var(--bank-selected-border)] transition-[width]" style={{ width: `${Math.round(building.done * 100)}%` }} /></div>}
          </div>
        </section>
      </div>
    </div>
  </dialog>;
}

function Stepper({ title, detail, value, max, set }: { title: string; detail: string; value: number; max: number; set: (v: number) => void }) {
  const clamp = (v: number) => Math.max(0, Math.min(max, v));
  return <div className="flex items-center justify-between gap-3 px-3 py-2">
    <div><p className="text-sm font-semibold">{title}</p><p className="text-xs text-secondary">{detail}</p></div>
    <div className="inline-flex items-center overflow-hidden rounded-xl border border-[var(--bank-border)]">
      <button type="button" aria-label={`Fewer: ${title}`} onClick={() => set(clamp(value - 1))} className="grid size-9 place-items-center hover:bg-[var(--bank-module)]"><Minus className="size-4" aria-hidden="true" /></button>
      <input type="number" aria-label={`${title} questions`} value={value} min={0} max={max} onChange={e => set(clamp(Number(e.target.value) || 0))}
        className="h-9 w-12 border-x border-[var(--bank-border)] bg-transparent text-center text-sm tabular-nums" />
      <button type="button" aria-label={`More: ${title}`} onClick={() => set(clamp(value + 1))} className="grid size-9 place-items-center hover:bg-[var(--bank-module)]"><Plus className="size-4" aria-hidden="true" /></button>
    </div>
  </div>;
}
