"use client";

import { DocumentLink } from "@/components/shared/DocumentLink";
import { ChevronDown, Download, FileText, Loader2, Minus, Plus, RefreshCw, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { BankQuestionRef } from "@/lib/questionBankIndex";
import {
  byMarks, byTime, byType, componentTopics, countTypes, duration, emptyTypeCounts, marksOf, mcqMarksFor, minutesForMarks, newMix,
  onTopics, paperComponents, topicsOf, topicsPhrase, yearsPhrase, scopePaperRows, paperScopes, paperScopeKey,
  groupPaperParts, limitPaperParts, completeEligiblePaperGroups, hasPartialSourceQuestions, MINUTES_PER_MARK,
  type PaperScope, type PaperQuestions, type PaperTopic, type PaperTypeCounts,
} from "@/lib/questionBankPaper";
import { buildPaperPdf, copyrightHolder, paperDocumentLabels, type PaperDocumentKind, type PaperStyle } from "@/lib/paperPdf";

const times = [15, 30, 45, 60, 90];
const markSizes = [10, 20, 30, 50, 70];
const kinds: { id: keyof PaperTypeCounts; title: string; name: string }[] = [
  { id: "mcq", title: "Multiple choice", name: "multiple choice" }, { id: "one", title: "1 mark", name: "1-mark" },
  { id: "short", title: "2 marks", name: "2-mark" }, { id: "medium", title: "3 marks", name: "3-mark" },
  { id: "long", title: "4+ marks", name: "4+ mark" },
];
const chip = "min-h-10 rounded-xl border border-[var(--bank-border)] px-3 text-sm font-medium hover:border-[var(--bank-selected-border)] focus-visible:outline-2 focus-visible:outline-accent aria-pressed:border-[var(--bank-selected-border)] aria-pressed:bg-[var(--bank-selected-border)]/25";
const field = "min-h-10 rounded-xl border border-[var(--bank-border)] bg-[var(--bank-panel)] px-3 text-sm focus-visible:outline-2 focus-visible:outline-accent";
const heading = "text-sm font-semibold uppercase tracking-wide text-brain";
const plural = (n: number, w: string) => `${n.toLocaleString("en-GB")} ${w}${n === 1 ? "" : "s"}`;
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const fileName = (title: string) => `${title.replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").slice(0, 120)}.pdf`;
/** Whole modules by name ("Module 2"; Pearson's "Topic 2"), other topics by number. */
function topicsName(picked: PaperTopic[], all: PaperTopic[], unit: string) {
  const modules = [...new Set(all.map(t => t.module))].filter(m => {
    const of = all.filter(t => t.module === m);
    return of.every(t => picked.includes(t));
  });
  const rest = picked.filter(t => !modules.includes(t.module));
  // Further Maths groups are components, named by their own titles ("Y420 · Core pure").
  const named = !modules.length ? "" : unit === "Component"
    ? list(modules.map(m => all.find(t => t.module === m)!.moduleTitle))
    : modules.length === 1 ? `${unit} ${modules[0]}` : `${unit}s ${list(modules)}`;
  if (!rest.length) return named;
  const topicsPart = topicsPhrase(rest.map(t => t.number));
  return named ? `${named} and ${topicsPart.replace(/^Topic/, "topic")}` : topicsPart;
}
const list = (words: string[]) => words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : words[0] ?? "";
/** Most question parts a filtered paper takes, so the PDF stays a sensible size. */
const FILTERED_LIMIT = 150;

/** The page's filters in words: its topics, and everything else ("Only 6–9 mark questions"). */
export type PaperFilterInfo = { topics: { number: string; title: string }[]; others: string[]; scope?: PaperScope; asLevelTopics?: PaperTopic[] };

type Mode = "filtered" | "full" | "custom";
type Size = "time" | "marks" | "types";
type Props = {
  open: boolean; close: () => void; subject: string;
  /** The questions that match the page's filters, in the page's order. */
  pool: BankQuestionRef[];
  /** Every question in the bank. */
  rows: BankQuestionRef[];
  /** Whether the page shows whole questions rather than each part. */
  whole: boolean;
  filterInfo?: PaperFilterInfo;
  topics: PaperTopic[];
  /** A fixed set of questions (the practice set): only the paper options are shown. */
  fixed?: BankQuestionRef[];
  practise: (rows: BankQuestionRef[], minutes?: number) => void;
};

export function MakePaperDialog({ open, close, subject, pool, rows, whole, filterInfo, topics: pageOutlineTopics, fixed, practise }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Mode>("filtered");
  // OCR's science specs are built from modules; Maths and Edexcel name topics, MEI Further Maths components.
  const subjectName = pool[0]?.subjectName ?? "";
  const unit = subjectName.startsWith("Further Mathematics") ? "Component"
    : pool[0]?.boardName === "OCR" && !subjectName.startsWith("Mathematics") ? "Module" : "Topic";
  const [component, setComponent] = useState("");
  const [scopeChoice, setScopeChoice] = useState("");
  const [fullTopics, setFullTopics] = useState<string[]>();
  const [customTopics, setCustomTopics] = useState<string[]>();
  const [questions, setQuestions] = useState<PaperQuestions>("both");
  const [size, setSize] = useState<Size>("time");
  const [minutes, setMinutes] = useState(45);
  const [marksWanted, setMarksWanted] = useState(30);
  const [counts, setCounts] = useState<PaperTypeCounts>({ ...emptyTypeCounts, mcq: 5, short: 3, medium: 2 });
  const [seed, setSeed] = useState(1);
  const [ownMinutes, setOwnMinutes] = useState<number>();
  const [documentKind, setDocumentKind] = useState<PaperDocumentKind>("combined");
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

  const pageScope = filterInfo?.scope;
  const scopePath = pageScope?.subjectPath ?? "";
  // The filtered worksheet retains every page filter. Full/custom modes can
  // choose different topics or marks, but never silently relax course, tier,
  // specification, paper, sitting or school year.
  const structurallyEligible = useMemo(() => scopePaperRows(rows, pageScope), [rows, pageScope]);
  const eligible = fixed ?? (mode === "filtered" ? scopePaperRows(pool, pageScope) : structurallyEligible);
  const scopes = paperScopes(eligible, scopePath);
  const selectedScope = scopes.find(option => option.key === scopeChoice) ?? (scopes.length === 1 ? scopes[0] : undefined);
  const selectedRows = selectedScope ? eligible.filter(q => paperScopeKey(q, scopePath) === selectedScope.key) : [];
  // The combined AS/A view displays the A Level outline. Once an AS paper
  // is explicitly chosen, show the AS outline, never infer its topics merely
  // because a number also exists in the A Level specification.
  const useAsOutline = selectedRows[0]?.qualLevel === "as-level" && filterInfo?.asLevelTopics !== undefined;
  const topics = useAsOutline ? filterInfo?.asLevelTopics ?? [] : pageOutlineTopics;
  const components = paperComponents(selectedRows);
  const comp = components.find(c => c.code === component) ?? components[0];
  const componentRows = comp ? selectedRows.filter(q => q.paperCode === comp.code) : [];
  const compTopics = comp ? componentTopics(componentRows, comp.code, topics) : [];
  const selectableTopics = mode === "full" ? compTopics : topics;
  // The page's topic filter, as whole topics, starts the custom paper's topics.
  const numbers = useAsOutline ? [] : filterInfo?.topics.map(t => t.number) ?? [];
  const pageTopics = topics.filter(t => numbers.some(n => n === t.number || n.startsWith(`${t.number}.`))).map(t => t.key);
  const pickedFull = fullTopics ?? compTopics.map(t => t.key);
  const pickedCustom = customTopics ?? (pageTopics.length ? pageTopics : topics.map(t => t.key));
  const picked = (mode === "full" ? pickedFull : pickedCustom).filter(key => selectableTopics.some(t => t.key === key));
  const pickedRows = selectableTopics.filter(t => picked.includes(t.key));
  const sameAsComponent = pickedRows.length === compTopics.length && compTopics.every(t => picked.includes(t.key));
  const wholePaper = mode === "full" || whole;
  const topicSource = mode === "full" ? componentRows : selectedRows;
  // Whole mode keeps complete eligible source groups. If a structural filter
  // excludes a sibling part, omit that group rather than relaxing the filter.
  const eligibleTopics = wholePaper ? completeEligiblePaperGroups(topicSource, rows) : topicSource;
  // A topic can select an eligible whole source question (including sibling
  // parts tagged to another topic); parts mode keeps the exact topic matches.
  const topicPool = mode === "full" && sameAsComponent ? eligibleTopics : onTopics(eligibleTopics, pickedRows, wholePaper);
  const available = countTypes(topicPool, wholePaper);
  // A component indexed only in part (e.g. MEI pure-only Paper 3) must not be
  // made to look full length by drawing the same section from other years.
  const componentTarget = comp ? Math.min(comp.marks, comp.indexedMarks) : 0;
  const chosen = (() => {
    if (!selectedScope) return [];
    if (fixed) return selectedRows;
    if (mode === "filtered") return limitPaperParts(selectedRows, FILTERED_LIMIT, whole);
    if (mode === "full") return comp ? newMix(topicPool, componentTarget, questions, seed, mcqMarksFor(componentRows, comp.code), true) : [];
    if (size === "types") return byType(topicPool, counts, seed, wholePaper);
    return size === "time" ? byTime(topicPool, minutes, questions, seed, wholePaper) : byMarks(topicPool, marksWanted, questions, seed, wholePaper);
  })();
  const filtered = !fixed && mode === "filtered";
  const groups = groupPaperParts(chosen, fixed || filtered ? whole : wholePaper);
  const selectedPartsOutput = Boolean(fixed || filtered) && (!whole || hasPartialSourceQuestions(chosen, rows));
  const marks = marksOf(chosen);
  const suggested = fixed || filtered ? minutesForMarks(marks)
    : mode === "full" && comp ? Math.max(1, Math.round(comp.minutes * marks / Math.max(1, comp.marks)))
    : size === "time" ? minutes : minutesForMarks(marks);
  const timeLimit = ownMinutes ?? suggested;
  const timingLabel = ownMinutes !== undefined ? "Custom time"
    : !fixed && mode === "full" && comp?.minutesSource === "official" && marks === comp.marks ? "Published component time"
    : size === "time" && mode === "custom" && !fixed ? "Requested time"
    : "Estimated practice time";
  const scopedSubject = selectedRows[0]?.qualLevel && selectedRows[0].subjectName
    ? [selectedRows[0].boardName, selectedRows[0].qualLevel === "as-level" ? "AS Level" : "A Level", selectedRows[0].subjectName].filter(Boolean).join(" ")
    : subject;
  const requestedMarks = mode === "full" ? comp?.marks : mode === "custom" && size === "time" ? Math.max(1, Math.floor(minutes / MINUTES_PER_MARK))
    : mode === "custom" && size === "marks" ? marksWanted : undefined;
  const requestedCount = Object.values(counts).reduce((n, count) => n + count, 0);

  // Name the paper after what is in it.
  const kindsOnly = questions === "mcq" ? "Multiple choice only" : questions === "written" ? "Written questions only" : "";
  const allTopics = pickedRows.length === topics.length;
  const topicNames = (ts: { number: string; title: string }[]) => ts.length && ts.length <= 8 ? ts.map(t => `${t.number} ${t.title}`).join(", ") : "";
  let title: string, details: string[];
  if (fixed) {
    title = [selectedPartsOutput ? "Practice set · selected question parts" : "Practice set", topicsPhrase(topicsOf(chosen, topics).map(t => t.number))].filter(Boolean).join(" · ");
    details = [yearsPhrase(chosen), "Only the selected parts are included; other parts of source questions are not added."];
  } else if (filtered) {
    const info = filterInfo ?? { topics: [], others: [] };
    title = [selectedPartsOutput ? "Filtered question parts" : "Filtered questions", useAsOutline ? "AS" : topicsPhrase(info.topics.map(t => t.number)) || "All topics", ...info.others].join(" · ");
    details = [useAsOutline ? "" : topicNames(info.topics), yearsPhrase(chosen), "Only parts matching the page filters are included", selectedRows.length > chosen.length ? `First ${chosen.length} of ${selectedRows.length} eligible question parts` : ""];
  } else if (mode === "full" && comp) {
    title = [`${comp.label} (${comp.code}) practice paper`, sameAsComponent ? "" : topicsName(pickedRows, topics, unit), kindsOnly].filter(Boolean).join(" · ");
    details = [sameAsComponent ? "" : topicNames(pickedRows), `${marks} marks in ${duration(timeLimit)}`, yearsPhrase(chosen)];
  } else {
    const lead = size === "types"
      ? `${list(kinds.filter(k => counts[k.id]).map(k => k.id === "mcq" ? `${counts[k.id]} ${k.name}` : `${counts[k.id]} × ${k.name}`))} questions`
      : size === "time" ? `${duration(minutes)} paper` : `${marksWanted}-mark paper`;
    title = [lead, allTopics ? "All topics" : topicsName(pickedRows, topics, unit), size === "types" ? "" : kindsOnly].filter(Boolean).join(" · ");
    details = [allTopics ? "" : topicNames(pickedRows), yearsPhrase(chosen)];
  }
  const options = { title, details: [selectedScope?.label, ...details, !fixed && !filtered && wholePaper ? "Whole eligible questions; a selected topic may include sibling parts on other topics in this scope" : "", timingLabel].filter(Boolean).join(". "), subject: scopedSubject, copyright: copyrightHolder(chosen[0]?.boardName), style, scheme: documentKind === "combined", documentKind, minutes: timeLimit };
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
    a.download = fileName(`${paperDocumentLabels[documentKind]} ${scopedSubject} ${title}`);
    a.click();
  }
  const setPicked = (keys: string[]) => (mode === "full" ? setFullTopics : setCustomTopics)(keys);
  const changed = () => setOwnMinutes(undefined);

  return <dialog ref={ref} onClose={close} aria-labelledby="make-paper-title"
    className="m-auto h-[94vh] max-h-[94vh] w-[min(80rem,97vw)] overflow-hidden rounded-3xl border border-[var(--bank-border)] bg-[var(--bank-panel)] p-0 text-foreground backdrop:bg-black/60 [--bank-border:var(--surface-border-strong)] [--bank-module:var(--color-primary-light)] [--bank-panel:var(--site-feature)] [--bank-selected-border:var(--color-accent)]">
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-[var(--bank-border)] px-5 py-3">
        <span className="grid size-10 place-items-center rounded-xl bg-[var(--bank-selected-border)]/25"><FileText className="size-5" aria-hidden="true" /></span>
        <div className="min-w-0">
          <h2 id="make-paper-title" className="text-xl font-semibold">Make a paper</h2>
          <p className="truncate text-xs text-secondary">{scopedSubject} · {title}</p>
        </div>
        <button type="button" onClick={close} aria-label="Close" className="ml-auto grid size-10 place-items-center rounded-xl border border-[var(--bank-border)] hover:bg-[var(--bank-module)] focus-visible:outline-2 focus-visible:outline-accent"><X className="size-5" aria-hidden="true" /></button>
      </div>
      <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[27rem_minmax(0,1fr)] lg:overflow-hidden">
        <div className="space-y-5 border-[var(--bank-border)] p-5 lg:overflow-y-auto lg:border-r">
          {(scopes.length !== 1 || fixed) && <section className="space-y-2 rounded-xl border border-[var(--bank-border)] p-3">
            <label className="grid gap-1 text-sm font-semibold">Paper qualification and specification
              <select aria-label="Paper qualification and specification" className={field} value={selectedScope?.key ?? ""}
                onChange={event => { setScopeChoice(event.target.value); setComponent(""); setFullTopics(undefined); setCustomTopics(undefined); changed(); }}>
                <option value="">Choose one scope</option>
                {scopes.map(option => <option key={option.key} value={option.key}>{option.label} · {plural(option.parts, "part")}</option>)}
              </select>
            </label>
            {scopes.length > 1 && <p className="text-xs text-secondary">Choose one qualification, tier and specification. Questions from the other scopes won’t be added to this paper.</p>}
            {fixed && selectedScope && selectedRows.length < fixed.length && <p className="text-xs text-secondary">{selectedRows.length} of {fixed.length} selected parts are in this scope. Your original practice set is unchanged.</p>}
            {!scopes.length && <p role="status" className="text-sm text-secondary">No indexed questions match this qualification and specification.</p>}
          </section>}
          {scopes.length === 1 && !fixed && <p className="rounded-xl border border-[var(--bank-border)] p-3 text-sm font-semibold">{selectedScope?.label}</p>}
          {!fixed && <section className="space-y-3">
            <h3 className={heading}>1 · Questions</h3>
            <div role="tablist" aria-label="What to put in the paper" className="grid grid-cols-3 rounded-xl border border-[var(--bank-border)] p-1">
              {([["filtered", "Filtered"], ["full", "Full paper"], ["custom", "Custom"]] as const).map(([id, text]) =>
                <button key={id} role="tab" type="button" aria-selected={mode === id} onClick={() => { setMode(id); changed(); }}
                  className="min-h-10 rounded-lg px-2 text-sm font-medium aria-selected:bg-[var(--bank-selected-border)] aria-selected:text-white">{text}</button>)}
            </div>

            {mode === "filtered" && <div className="space-y-2 rounded-xl border border-[var(--bank-border)] p-3 text-sm">
              <p className="font-semibold">Every question that matches your filters on the page</p>
              <p className="text-secondary">{[filterInfo?.topics.length ? filterInfo.topics.map(t => `${t.number} ${t.title}`).join(", ") : "All topics", ...(filterInfo?.others ?? [])].join(" · ")}</p>
              <p className="text-secondary">{plural(selectedRows.length, "question part")} in the chosen scope, in page order{whole ? ", grouped by original question" : ""}.</p>
              {selectedRows.length > chosen.length && <p className="text-[color:var(--color-diploma)]">The first {chosen.length} parts go in the PDF without splitting a selected question group. Narrow the filters to get the rest.</p>}
              <p className="text-xs text-secondary">Only the matching parts are included. Other parts of a source question are never added to your filtered paper. To change these, close this and use the filters on the page.</p>
            </div>}

            {mode === "full" && <>
              <p className="text-sm text-secondary">Use questions from one exact component. Marks and duration use verified source metadata where available, otherwise an index estimate.</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Paper">
                {components.map(c => <button key={c.code} type="button" aria-pressed={comp?.code === c.code} className={`${chip} text-left`}
                  onClick={() => { setComponent(c.code); setFullTopics(undefined); changed(); }}>
                  {c.label} ({c.code}) <span className="text-xs text-secondary">{c.marks} {c.marksSource === "official" ? "published" : "indexed"} marks · {duration(c.minutes)} {c.minutesSource === "estimated" ? "estimated" : "published"}</span></button>)}
              </div>
            </>}

            {mode === "custom" && <>
              <p className="text-sm text-secondary">Can’t do a full paper? Choose how long, how many marks, or how many of each type of question.</p>
              <div role="radiogroup" aria-label="Paper size" className="grid grid-cols-3 rounded-xl border border-[var(--bank-border)] p-1">
                {([["time", "Time"], ["marks", "Marks"], ["types", "Question types"]] as const).map(([id, text]) =>
                  <button key={id} role="radio" type="button" aria-checked={size === id} onClick={() => { setSize(id); changed(); }}
                    className="min-h-9 rounded-lg px-2 text-sm font-medium aria-checked:bg-[var(--bank-selected-border)]/60">{text}</button>)}
              </div>
              {size === "time" && <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Minutes">
                {times.map(t => <button key={t} type="button" aria-pressed={minutes === t} className={chip} onClick={() => { setMinutes(t); changed(); }}>{duration(t)}</button>)}
                <label className="flex items-center gap-1.5 text-sm"><input type="number" min={5} max={240} value={minutes} aria-label="Minutes"
                  onChange={e => { setMinutes(Math.max(5, Math.min(240, Number(e.target.value) || 5))); changed(); }} className={`${field} w-20`} /> min</label>
              </div>}
              {size === "marks" && <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Marks">
                {markSizes.map(m => <button key={m} type="button" aria-pressed={marksWanted === m} className={chip} onClick={() => { setMarksWanted(m); changed(); }}>{m}</button>)}
                <label className="flex items-center gap-1.5 text-sm"><input type="number" min={1} max={200} value={marksWanted} aria-label="Marks"
                  onChange={e => { setMarksWanted(Math.max(1, Math.min(200, Number(e.target.value) || 1))); changed(); }} className={`${field} w-20`} /> marks</label>
              </div>}
              {size === "types" && <div className="divide-y divide-[var(--bank-border)] rounded-xl border border-[var(--bank-border)]">
                {kinds.map(k => <Stepper key={k.id} title={k.title} detail={`${available[k.id]} on these topics`} value={counts[k.id]} max={available[k.id]}
                  set={v => { setCounts({ ...counts, [k.id]: v }); changed(); }} />)}
              </div>}
            </>}

            {(mode === "full" || (mode === "custom" && size !== "types")) && <label className="grid gap-1 text-sm font-medium">Question types
              <select className={field} value={questions} onChange={e => { setQuestions(e.target.value as PaperQuestions); changed(); }}>
                <option value="both">Multiple choice and written</option><option value="written">Written only</option><option value="mcq">Multiple choice only</option>
              </select>
            </label>}

            {mode !== "filtered" && useAsOutline && <p className="text-xs text-secondary">AS topics are shown from the AS outline. Choose the AS topics you want here.</p>}
            {mode !== "filtered" && <TopicPicker unit={unit} topics={selectableTopics} rows={eligibleTopics} whole={wholePaper} picked={picked} set={keys => { setPicked(keys); changed(); }}
              note={mode === "full" && comp ? `${comp.label} only. Untick topics you haven’t learnt yet. With all component topics selected, untagged parts may be included.` : "Questions come from the ticked topics in your selected qualification and specification."}
              reset={mode === "full" && comp ? { label: `${comp.label}’s topics`, keys: compTopics.map(t => t.key) } : undefined} />}

            {mode !== "filtered" && wholePaper && <p className="text-xs text-secondary">Whole-question mode includes all eligible sibling parts of a selected topic question, even if they have other topic tags. If any indexed sibling lies outside the selected tier, specification, component, sitting or school year, that question is omitted instead of widening your scope.</p>}
            {mode !== "filtered" && <button type="button" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline" onClick={() => setSeed(newSeed())}>
              <RefreshCw className="size-3.5" aria-hidden="true" /> Pick different questions</button>}
          </section>}

          <section className="space-y-3">
            <h3 className={heading}>{fixed ? "Paper" : "2 · Paper"}</h3>
            <div role="radiogroup" aria-label="PDF format" className="grid grid-cols-2 gap-2">
              {([["standard", "Standard", "Questions one after another"], ["exam", "Exam style", "Cover page, a question per page"]] as const).map(([id, name, detail]) =>
                <button key={id} type="button" role="radio" aria-checked={style === id} onClick={() => setStyle(id)}
                  className="rounded-xl border border-[var(--bank-border)] p-3 text-left text-sm aria-checked:border-[var(--bank-selected-border)] aria-checked:bg-[var(--bank-selected-border)]/20">
                  <span className="block font-semibold">{name}</span><span className="text-xs text-secondary">{detail}</span></button>)}
            </div>
            <label className="grid gap-1 text-sm font-semibold">Document to preview and download
              <select className={field} value={documentKind} onChange={e=>setDocumentKind(e.target.value as PaperDocumentKind)}>
                <option value="combined">Question paper and mark scheme (combined)</option>
                <option value="all">Question paper, answer booklet and mark scheme (combined)</option>
                <option value="questions">Question paper only</option>
                <option value="booklet">Blank answer booklet only</option>
                <option value="scheme">Mark scheme only</option>
              </select>
            </label>
            <p className="text-xs text-secondary">Download each separately by changing this option. Questions keep the same numbering and original source references.</p>
            <label className="flex items-center justify-between gap-3 text-sm font-medium">Time allowed
              <span className="flex items-center gap-2"><input type="number" min={1} max={300} value={timeLimit} aria-label="Time allowed in minutes"
                onChange={e => setOwnMinutes(Math.max(1, Math.min(300, Number(e.target.value) || 1)))} className={`${field} w-20`} /> min</span></label>
            <p className="text-xs text-secondary">{timingLabel}</p>
          </section>
          <section className="rounded-2xl bg-[var(--bank-selected-border)]/15 p-4">
            <p className="mb-3 text-sm font-semibold">{title}</p>
            <dl className="grid grid-cols-3 text-center">
              {[[selectedPartsOutput ? chosen.length : groups.length, selectedPartsOutput ? "selected parts" : "questions"], [marks, "marks"], [duration(timeLimit), "time"]].map(([n, w]) =>
                <div key={w}><dt className="sr-only">{w}</dt><dd className="text-2xl font-semibold tabular-nums">{n}</dd><dd className="text-xs text-secondary">{w}</dd></div>)}
            </dl>
            {!fixed && comp && mode === "full" && comp.indexedMarks < comp.marks &&
              <p className="mt-3 text-xs text-[color:var(--color-diploma)]">This component has only {comp.indexedMarks} of {comp.marks} published marks indexed per paper in this scope. This is a shorter practice paper, not a complete mock.</p>}
            {!fixed && requestedMarks !== undefined && marks < requestedMarks &&
              <p role="status" className="mt-3 text-xs text-[color:var(--color-diploma)]">{marks} of {requestedMarks} requested marks fit this selection. No questions from other qualifications or components have been substituted. Widen the selected topics or choose a smaller paper.</p>}
            {!fixed && mode === "custom" && size === "types" && groups.length < requestedCount &&
              <p role="status" className="mt-3 text-xs text-[color:var(--color-diploma)]">{groups.length} of {requestedCount} requested questions are available in the selected scope.</p>}
            <div className="mt-4 grid gap-2">
              <button type="button" disabled={!ready} onClick={download}
                className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--bank-selected-border)] font-semibold text-white disabled:opacity-40">
                <Download className="size-4" aria-hidden="true" /> Download {documentKind==="combined" || documentKind==="all"?"combined PDF":paperDocumentLabels[documentKind].toLowerCase()}</button>
              <button type="button" disabled={!chosen.length} onClick={() => { practise(chosen, timeLimit); close(); }}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--bank-border)] font-semibold hover:bg-[var(--bank-module)] disabled:opacity-40">
                Do it here, timed exam <span aria-hidden="true">→</span></button>
            </div>
          </section>
        </div>
        <section aria-label="Preview" className="flex min-h-[70vh] flex-col bg-[#2a2440] lg:min-h-0">
          <div className="flex items-center gap-2 border-b border-[var(--bank-border)] px-4 py-2 text-sm">
            <span className="font-semibold">Preview</span>
            <span className="text-secondary">{building ? `Building… ${Math.round(building.done * 100)}%` : ready ? plural(pdf.pages, "page") : ""}</span>
            {ready && <DocumentLink href={pdf.url} documentType="pdf" className="ml-auto text-accent hover:underline">Open in a new tab</DocumentLink>}
          </div>
          <div className="relative min-h-0 flex-1">
            {!chosen.length ? <p className="grid h-full place-items-center p-6 text-center text-sm text-secondary">
              {!selectedScope && scopes.length > 1 ? "Choose one qualification and specification to make a paper." : filtered ? "No questions match. Try changing the filters on the page." : "No questions in this scope fit the selected topics or size."}</p>
              : error ? <p className="grid h-full place-items-center p-6 text-center text-sm text-secondary">{error}</p>
              : ready && pdf ? <iframe key={pdf.url} title="Preview of your paper" src={`${pdf.url}#view=FitH`} className="size-full bg-white" />
              : <p className="grid h-full place-items-center text-sm text-secondary"><Loader2 className="size-6 animate-spin" aria-hidden="true" /></p>}
            {building && pdf && <div className="absolute inset-x-0 top-0 h-1 bg-[var(--bank-selected-border)]/30">
              <div className="h-full bg-[var(--bank-selected-border)] transition-[width]" style={{ width: `${Math.round(building.done * 100)}%` }} /></div>}
          </div>
        </section>
      </div>
    </div>
  </dialog>;
}

/** Spec topics grouped by module, each with a tick box and how many questions it has. */
function TopicPicker({ unit, topics, rows, whole, picked, set, note, reset }: {
  unit: string;
  topics: PaperTopic[]; rows: BankQuestionRef[]; whole: boolean; picked: string[]; set: (keys: string[]) => void; note: string;
  reset?: { label: string; keys: string[] };
}) {
  const counts = useMemo(() => {
    const groups = groupPaperParts(rows, whole);
    return new Map(topics.map(t => {
      const codes = new Set(t.codes);
      return [t.key, groups.filter(group => group.some(q => q.codes.some(c => codes.has(c)))).length];
    }));
  }, [topics, rows, whole]);
  const modules = [...new Map(topics.map(t => [t.moduleTitle, topics.filter(o => o.moduleTitle === t.moduleTitle)])).entries()];
  const has = new Set(picked);
  const toggle = (keys: string[], on: boolean) => set(on ? [...new Set([...picked, ...keys])] : picked.filter(k => !keys.includes(k)));
  return <div className="space-y-2">
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span className="font-medium">Topics <span className="text-secondary">· {picked.length} of {topics.length}</span></span>
      <span className="ml-auto flex gap-3 text-xs font-semibold">
        {reset && <button type="button" className="text-accent hover:underline" onClick={() => set(reset.keys)}>{reset.label}</button>}
        <button type="button" className="text-accent hover:underline" onClick={() => set(topics.map(t => t.key))}>All</button>
        <button type="button" className="text-accent hover:underline" onClick={() => set([])}>None</button>
      </span>
    </div>
    <p className="text-xs text-secondary">{note}</p>
    <div className="divide-y divide-[var(--bank-border)] rounded-xl border border-[var(--bank-border)]">
      {modules.map(([name, items]) => {
        const on = items.filter(t => has.has(t.key)).length;
        return <details key={name} className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 px-3 py-1.5 text-sm">
            <input type="checkbox" className="size-4" aria-label={name} checked={on === items.length}
              ref={el => { if (el) el.indeterminate = on > 0 && on < items.length; }}
              onClick={e => e.stopPropagation()} onChange={e => toggle(items.map(t => t.key), e.target.checked)} />
            <span className={`min-w-0 flex-1 font-medium ${on ? "" : "text-secondary"}`}>{items[0].module && !new RegExp(`^${unit}`, "i").test(name) && !name.startsWith(items[0].module) ? `${unit} ${items[0].module} · ` : ""}{name}</span>
            <span className="text-xs text-secondary">{on}/{items.length}</span>
            <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="space-y-0.5 px-3 pb-2">
            {items.map(t => <label key={t.key} className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-sm ${has.has(t.key) ? "" : "text-secondary"}`}>
              <input type="checkbox" className="size-4" checked={has.has(t.key)} onChange={e => toggle([t.key], e.target.checked)} />
              <span className="min-w-0 flex-1"><span className="tabular-nums text-brain">{t.number}</span> {t.title}</span>
              <span className="text-xs tabular-nums text-secondary">{counts.get(t.key) ?? 0}</span>
            </label>)}
          </div>
        </details>;
      })}
    </div>
  </div>;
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
