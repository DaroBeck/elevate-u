"use client";

import { Download, FileText, Minus, Plus, RefreshCw, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { groupBankQuestionRefs, type BankImage, type BankQuestionRef, type BankResultTag } from "@/lib/questionBankIndex";
import {
  byTime, byType, countTypes, emptyTypeCounts, isMcq, marksOf, mcqMarksFor, minutesForMarks, newMix, paperComponents, realPaper,
  type PaperQuestions, type PaperTypeCounts,
} from "@/lib/questionBankPaper";

const difficulties = [["warm-up", "Warm-up"], ["core", "Core"], ["stretch", "Stretch"], ["challenge", "Challenge"]] as const;
const times = [15, 30, 45, 60, 90, 120];
const kinds: { id: keyof PaperTypeCounts; title: string; detail: string }[] = [
  { id: "one", title: "1-mark", detail: "1 mark" }, { id: "short", title: "Short", detail: "2 marks" },
  { id: "medium", title: "Medium", detail: "3 marks" }, { id: "long", title: "Long", detail: "4+ marks" },
];
const box = "rounded-2xl border border-[var(--bank-border)] bg-[var(--bank-module)]";
const chip = "min-h-10 rounded-xl border border-[var(--bank-border)] px-3 text-sm font-medium hover:border-[var(--bank-selected-border)] focus-visible:outline-2 focus-visible:outline-accent aria-pressed:border-[var(--bank-selected-border)] aria-pressed:bg-[var(--bank-selected-border)]/25";
const plural = (n: number, w: string) => `${n.toLocaleString("en-GB")} ${w}${n === 1 ? "" : "s"}`;
const topicOf = (code: string) => code.split(".").slice(0, 3).join(".");
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

function Bars({ n }: { n: number }) {
  return <span className="flex h-3.5 items-end gap-0.5" aria-hidden="true">
    {[5, 8, 11, 14].map((h, i) => <span key={h} style={{ height: h }} className={`w-0.5 rounded-sm ${i <= n ? "bg-current" : "bg-current opacity-25"}`} />)}
  </span>;
}

export type PaperOptions = { lines: boolean; summary: boolean; scheme: boolean; style: "standard" | "exam"; minutes?: number };

/** A printable paper (print or save as PDF): the chosen questions, then their mark scheme. */
export function openPaper(rows: BankQuestionRef[], title: string, subject: string, options: PaperOptions, tags?: Map<string, BankResultTag>) {
  const groups = groupBankQuestionRefs(rows, true);
  const marks = marksOf(rows);
  const minutes = options.minutes ?? minutesForMarks(marks);
  const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const imgs = (list: BankImage[], base: string) => list.map(([k, w, h]) => `<img src="${esc(base + k)}.webp" width="${w}" height="${h}" alt="">`).join("");
  const seen = new Set<string>();
  const once = (list: BankImage[]) => list.filter(img => !seen.has(img[0]) && Boolean(seen.add(img[0])));
  const source = (q: BankQuestionRef) => `${q.sitting} · ${q.paperLabel ?? q.paperCode} · Q${q.ref.replace(/\(.*$/, "")}`;
  const lines = `<section class="lines"><h3>Extra space</h3>${"<div class=line></div>".repeat(26)}</section>`;
  const body = groups.map((parts, n) => {
    const q = parts[0];
    const shown = parts.flatMap(p => once([...(p.images?.stem ?? []), ...(p.images?.question ?? [])]));
    return `<section class="q"><h2>Question ${n + 1} <small>${esc(`${source(q)} · ${plural(marksOf(parts), "mark")}`)}</small></h2>${imgs(shown, q.images?.base ?? "")}</section>${options.lines ? lines : ""}`;
  }).join("");
  seen.clear();
  const scheme = groups.map((parts, n) => {
    const answer = parts.length === 1 && parts[0].objective?.letters
      ? `<p class="ans">Answer: ${parts[0].objective.answers.map(a => "ABCD"[a - 1]).join(", ")}</p>` : "";
    return `<section><h2>Question ${n + 1} <small>${esc(source(parts[0]))}</small></h2>${answer}${imgs(parts.flatMap(p => once(p.images?.scheme ?? [])), parts[0].images?.base ?? "")}</section>`;
  }).join("");
  const summary = `<section class="summary"><h1>Summary</h1><table><thead><tr><th>Question</th><th>From</th><th>Topic</th><th>Marks</th><th>Score</th></tr></thead><tbody>${groups.map((parts, n) => {
    const topic = [...new Set(parts.flatMap(p => p.codes))].map(c => tags?.get(c)?.title).filter(Boolean).slice(0, 2).join("; ");
    return `<tr><td>${n + 1}</td><td>${esc(source(parts[0]))}</td><td>${esc(topic)}</td><td>${marksOf(parts)}</td><td></td></tr>`;
  }).join("")}<tr><td colspan="3"><b>Total</b></td><td><b>${marks}</b></td><td></td></tr></tbody></table></section>`;
  const cover = options.style === "exam" ? `<section class="cover">
      <p class="kicker">${esc(subject)}</p><h1>${esc(title)}</h1>
      <p class="time">Time allowed: ${Math.floor(minutes / 60) ? `${Math.floor(minutes / 60)} hour${minutes >= 120 ? "s" : ""} ` : ""}${minutes % 60 ? `${minutes % 60} minutes` : ""}</p>
      <table class="cand"><tr><td>First name</td><td></td></tr><tr><td>Last name</td><td></td></tr><tr><td>Date</td><td></td></tr></table>
      <h3>Instructions</h3><ul><li>Answer <b>all</b> the questions.</li><li>Write your answer to each question in the space provided.</li>
      <li>You may use a scientific or graphical calculator and a ruler.</li></ul>
      <h3>Information</h3><ul><li>The total mark for this paper is <b>${marks}</b>.</li><li>The marks for each question are shown in brackets <b>[ ]</b>.</li>
      <li>This paper has ${plural(groups.length, "question")}, all from published past papers.</li></ul>
      <p class="note">Questions © OCR, reproduced from published past papers. Made with ElevateU; not an OCR paper.</p></section>`
    : `<header><h1>${esc(title)}</h1><div>${esc(subject)} · ${plural(groups.length, "question")} · ${marks} marks · ${minutes} minutes</div>
      <div class="note">Questions © OCR, reproduced from published past papers. Made with ElevateU.</div></header>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
    body{font-family:Arial,Helvetica,sans-serif;max-width:800px;margin:24px auto;padding:0 16px;color:#111}
    header{border-bottom:2px solid #000030;margin-bottom:16px;padding-bottom:8px}.note{font-size:12px;color:#555}
    h1{font-size:22px;margin:0 0 4px}h2{font-size:15px;margin:18px 0 6px}small{font-weight:normal;color:#555}
    img{display:block;width:100%;height:auto}section.q{break-inside:avoid-page}.ms,.summary,.lines,.cover+*{break-before:page}
    .lines .line{border-bottom:1px dotted #888;height:30px}.ans{font-weight:bold}
    .cover{min-height:90vh}.cover h1{font-size:30px;margin:8px 0 4px}.kicker{font-weight:bold;letter-spacing:.04em;text-transform:uppercase;margin-top:40px}
    .cover .time{font-size:16px}.cand{border-collapse:collapse;margin:24px 0;width:100%}.cand td{border:1px solid #000;padding:10px;height:22px}.cand td:first-child{width:30%;font-weight:bold}
    .summary table{border-collapse:collapse;width:100%;font-size:13px}.summary td,.summary th{border:1px solid #999;padding:6px;text-align:left}
    .bar{position:sticky;top:0;background:#fff;padding:8px 0}button{font-size:14px;padding:6px 12px}
    @media print{.bar{display:none}}</style></head><body>
    <div class="bar"><button onclick="print()">Print or save as PDF</button></div>
    ${cover}${body}${options.summary ? summary : ""}${options.scheme ? `<div class="ms"><header><h1>Mark scheme</h1></header>${scheme}</div>` : ""}</body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

type Mode = "real" | "time" | "type";
type Props = {
  open: boolean; close: () => void; subject: string;
  pool: BankQuestionRef[]; rows: BankQuestionRef[]; tags: Map<string, BankResultTag>;
  practise: (rows: BankQuestionRef[], minutes?: number) => void;
};

export function MakePaperDialog({ open, close, subject, pool, rows, tags, practise }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<Mode>("real");
  const [topics, setTopics] = useState<Set<string>>(() => new Set());
  const [topicsOpen, setTopicsOpen] = useState(false);
  const [topicSearch, setTopicSearch] = useState("");
  const [level, setLevel] = useState<string>("");
  const [component, setComponent] = useState("");
  const [sitting, setSitting] = useState("mix");
  const [questions, setQuestions] = useState<PaperQuestions>("both");
  const [minutes, setMinutes] = useState(45);
  const [counts, setCounts] = useState<PaperTypeCounts>(emptyTypeCounts);
  const [seed, setSeed] = useState(1);
  const [clock, setClock] = useState(true);
  const [clockMinutes, setClockMinutes] = useState<number>();
  const [scheme, setScheme] = useState(true);
  const [summary, setSummary] = useState(false);
  const [lines, setLines] = useState(false);
  const [style, setStyle] = useState<"standard" | "exam">("standard");

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); setSeed(newSeed()); }
    if (!open && d.open) d.close();
  }, [open]);

  const topicList = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of pool) for (const t of new Set(q.codes.map(topicOf))) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts].map(([code, n]) => ({ code, n, title: tags.get(code)?.title ?? code }))
      .sort((a, b) => a.code.localeCompare(b.code, "en", { numeric: true }));
  }, [pool, tags]);
  const inTopics = (q: BankQuestionRef) => !topics.size || q.codes.some(c => topics.has(topicOf(c)));
  const scoped = pool.filter(inTopics);
  const levelled = scoped.filter(q => !level || q.difficulty === level);
  const components = useMemo(() => paperComponents(rows), [rows]);
  const comp = components.find(c => c.code === component) ?? components[0];
  const sittings = [...new Set(rows.filter(q => q.paperCode === comp?.code).map(q => q.sitting))]
    .sort((a, b) => Number(b.match(/\d{4}$/)?.[0] ?? 0) - Number(a.match(/\d{4}$/)?.[0] ?? 0));
  const typeAvailable = countTypes(levelled);

  const chosen = useMemo(() => {
    if (mode === "real") {
      if (!comp) return [];
      if (sitting !== "mix") return realPaper(rows, comp.code, sitting);
      return newMix(levelled.filter(q => q.paperCode === comp.code), comp.marks, questions, seed, mcqMarksFor(rows, comp.code));
    }
    if (mode === "time") return byTime(levelled, minutes, questions, seed);
    return byType(levelled, counts, seed);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `levelled` is derived from the listed inputs
  }, [mode, comp, sitting, questions, seed, minutes, counts, rows, pool, topics, level]);
  const marks = marksOf(chosen);
  const groups = groupBankQuestionRefs(chosen, true).length;
  const suggested = mode === "real" && comp ? (sitting === "mix" ? comp.minutes : comp.minutes) : mode === "time" ? minutes : minutesForMarks(marks);
  const timeLimit = clockMinutes ?? suggested;
  const title = mode === "real" && sitting !== "mix" && comp ? `${comp.label} · ${sitting}` : "Practice paper";
  const note = mode === "real" ? (sitting === "mix" && comp ? `${marks} marks${marks === comp.marks ? ", matching the exam total." : ` of the exam's ${comp.marks} (not enough questions match).`}` : "The paper as it was set.")
    : mode === "time" ? `${plural(chosen.length, "question")}, ${marks} marks for ${minutes} minutes.` : "";

  return <dialog ref={ref} onClose={close} aria-labelledby="make-paper-title"
    className="m-auto max-h-[92vh] w-[min(72rem,96vw)] overflow-hidden rounded-3xl border border-[var(--bank-border)] bg-[var(--bank-panel)] p-0 text-foreground backdrop:bg-black/60 [--bank-border:#4a3a6e] [--bank-module:#1f0e40] [--bank-panel:#160533] [--bank-selected-border:#5d58e0] [[data-theme=light]_&]:[--bank-border:#b1b6c8] [[data-theme=light]_&]:[--bank-module:#fff] [[data-theme=light]_&]:[--bank-panel:#f8f9fc]">
    <div className="flex items-center gap-3 border-b border-[var(--bank-border)] px-5 py-4">
      <span className="grid size-10 place-items-center rounded-xl bg-[var(--bank-selected-border)]/25"><FileText className="size-5" aria-hidden="true" /></span>
      <h2 id="make-paper-title" className="text-2xl font-semibold">Make a paper</h2>
      <button type="button" onClick={close} aria-label="Close" className="ml-auto grid size-10 place-items-center rounded-xl border border-[var(--bank-border)] hover:bg-[var(--bank-module)] focus-visible:outline-2 focus-visible:outline-accent"><X className="size-5" aria-hidden="true" /></button>
    </div>
    <div className="grid max-h-[calc(92vh-4.6rem)] overflow-y-auto lg:grid-cols-[minmax(0,1fr)_21rem] lg:overflow-hidden">
      <div className="space-y-5 p-5 lg:overflow-y-auto">
        <div>
          <p className="font-semibold">{subject}</p>
          <p className="text-sm text-secondary">{plural(pool.length, "question")} match your topics and filters.</p>
        </div>
        <section className={`${box} p-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h3 className="text-lg font-semibold">Topics &amp; subtopics</h3>
              <p className="text-sm text-secondary">{topics.size ? `${plural(topics.size, "topic")} chosen · ${plural(scoped.length, "question")}` : "All topics"}</p></div>
            <button type="button" aria-expanded={topicsOpen} onClick={() => setTopicsOpen(!topicsOpen)} className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-accent hover:underline">
              {topicsOpen ? <>Hide <Minus className="size-4" aria-hidden="true" /></> : <>Choose topics <Plus className="size-4" aria-hidden="true" /></>}
            </button>
          </div>
          {topicsOpen && <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <input type="search" value={topicSearch} onChange={e => setTopicSearch(e.target.value)} placeholder="Find a topic or subtopic"
                className="min-h-10 flex-1 rounded-xl border border-[var(--bank-border)] bg-[var(--bank-panel)] px-3 text-sm" />
              <button type="button" className="text-sm font-medium text-accent hover:underline" onClick={() => setTopics(new Set())}>All topics</button>
            </div>
            <ul className="grid max-h-72 gap-1 overflow-y-auto sm:grid-cols-2">
              {topicList.filter(t => !topicSearch || t.title.toLowerCase().includes(topicSearch.toLowerCase())).map(t => <li key={t.code}>
                <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm hover:bg-[var(--bank-panel)]">
                  <input type="checkbox" className="size-4" checked={!topics.size || topics.has(t.code)} onChange={() => setTopics(prev => {
                    const next = new Set(prev.size ? prev : topicList.map(x => x.code));
                    if (next.has(t.code)) next.delete(t.code); else next.add(t.code);
                    return next.size === topicList.length ? new Set() : next;
                  })} />
                  <span className="text-xs text-secondary">{t.code}</span><span className="min-w-0 flex-1">{t.title}</span><span className="text-xs text-secondary">{t.n}</span>
                </label>
              </li>)}
            </ul>
            <button type="button" onClick={() => setTopicsOpen(false)} className={chip}>Done</button>
          </div>}
        </section>
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-semibold">Choose your questions</h3>
            {mode === "type" && <button type="button" className="text-sm text-secondary hover:underline" onClick={() => setCounts(emptyTypeCounts)}>Clear counts</button>}
          </div>
          <div role="tablist" aria-label="How to choose" className="inline-flex rounded-xl border border-[var(--bank-border)] p-1">
            {([["real", "A real paper"], ["time", "By time"], ["type", "By question type"]] as const).map(([id, text]) =>
              <button key={id} role="tab" type="button" aria-selected={mode === id} onClick={() => { setMode(id); setClockMinutes(undefined); }}
                className="min-h-10 rounded-lg px-4 text-sm font-medium aria-selected:bg-[var(--bank-selected-border)] aria-selected:text-white">{text}</button>)}
          </div>
          {mode === "real" && <div className="space-y-4">
            <div><p className="mb-2 text-sm font-semibold">Exam components</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {components.map(c => <button key={c.code} type="button" aria-pressed={comp?.code === c.code}
                  onClick={() => { setComponent(c.code); setSitting("mix"); setClockMinutes(undefined); }} className={`${box} p-3 text-left ${chip.replace("rounded-xl", "")}`}>
                  <span className="block font-semibold">{c.label}</span><span className="text-xs text-secondary">{c.marks} marks · {c.minutes} min</span>
                </button>)}
              </div></div>
            <div><p className="mb-2 text-sm font-semibold">Which paper</p>
              <div className="grid gap-2 sm:grid-cols-4">
                {[["mix", "New mix", "Real questions, a new paper"], ...sittings.map(s => [s, s, "The real paper"])].map(([id, name, detail]) =>
                  <button key={id} type="button" aria-pressed={sitting === id} onClick={() => { setSitting(id); setClockMinutes(undefined); }}
                    className={`${box} p-3 text-left ${chip.replace("rounded-xl", "")}`}>
                    <span className="block font-semibold">{name}</span><span className="text-xs text-secondary">{detail}</span>
                  </button>)}
              </div></div>
          </div>}
          {mode === "time" && <div className="flex flex-wrap items-center gap-2">
            {times.map(t => <button key={t} type="button" aria-pressed={minutes === t} className={chip} onClick={() => { setMinutes(t); setClockMinutes(undefined); }}>{t} min</button>)}
            <label className="inline-flex items-center gap-1.5 text-sm"><input type="number" min={5} max={240} value={minutes} aria-label="Minutes"
              onChange={e => { setMinutes(Math.max(5, Math.min(240, Number(e.target.value) || 5))); setClockMinutes(undefined); }}
              className="min-h-10 w-20 rounded-xl border border-[var(--bank-border)] bg-[var(--bank-panel)] px-2" /> min</label>
          </div>}
          {mode !== "type" && (mode === "time" || sitting === "mix") && <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">Questions</span>
            {([["both", "Both"], ["written", "Written only"], ["mcq", "Multiple choice only"]] as const).map(([id, text]) =>
              <button key={id} type="button" aria-pressed={questions === id} className={chip} onClick={() => setQuestions(id)}>{text}</button>)}
          </div>}
          {note && <p className="flex flex-wrap items-center gap-3 rounded-xl bg-[#c9a24a]/15 px-4 py-3 text-sm">
            {note}
            {(mode === "time" || sitting === "mix") && <button type="button" className="inline-flex items-center gap-1 font-semibold text-accent hover:underline" onClick={() => setSeed(newSeed())}>
              <RefreshCw className="size-3.5" aria-hidden="true" /> New mix</button>}
          </p>}
          {mode === "type" && <div className="space-y-3">
            <Stepper title="Multiple-choice" detail={`${typeAvailable.mcq} available`} value={counts.mcq} max={typeAvailable.mcq} set={v => setCounts({ ...counts, mcq: v })} />
            <p className="text-sm font-semibold">Written questions <span className="font-normal text-secondary">by length</span></p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {kinds.map(k => <Stepper key={k.id} title={k.title} detail={`${k.detail} · ${typeAvailable[k.id]} available`} value={counts[k.id]} max={typeAvailable[k.id]}
                set={v => setCounts({ ...counts, [k.id]: v })} stacked />)}
            </div>
          </div>}
          {!(mode === "real" && sitting !== "mix") && <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">Past paper difficulty</span>
            <button type="button" aria-pressed={!level} className={chip} onClick={() => setLevel("")}>Any</button>
            {difficulties.map(([id, text], i) => <button key={id} type="button" aria-pressed={level === id} onClick={() => setLevel(id)}
              className={`${chip} inline-flex items-center gap-1.5`}><Bars n={i} />{text}</button>)}
          </div>}
        </section>
      </div>
      <aside className="border-t border-[var(--bank-border)] bg-[var(--bank-module)] lg:overflow-y-auto lg:border-l lg:border-t-0">
        <div className="border-b border-dashed border-[var(--bank-border)] bg-[var(--bank-selected-border)]/15 p-5">
          <h3 className="font-semibold">Your practice paper</h3>
          <dl className="mt-2 grid grid-cols-3 divide-x divide-[var(--bank-border)] text-center">
            {[[groups, "questions"], [marks, "marks"], [clock ? timeLimit : minutesForMarks(marks), "minutes"]].map(([n, w]) =>
              <div key={w}><dt className="sr-only">{w}</dt><dd className="text-3xl font-semibold tabular-nums">{n}</dd><dd className="text-xs text-secondary">{w}</dd></div>)}
          </dl>
        </div>
        <div className="space-y-4 p-5">
          <h3 className="text-lg font-semibold">Make it your own</h3>
          <Toggle label="Against the clock" checked={clock} set={setClock} />
          {clock && <label className="flex items-center gap-2 text-sm">
            <input type="number" min={1} max={300} value={timeLimit} onChange={e => setClockMinutes(Math.max(1, Number(e.target.value) || 1))}
              className="min-h-10 w-20 rounded-xl border border-[var(--bank-border)] bg-[var(--bank-panel)] px-2" aria-label="Minutes" />
            minutes <span className="text-xs text-secondary">{clockMinutes !== undefined ? "Your time" : mode === "real" ? "The exam’s time" : mode === "time" ? "The time you chose" : "Suggested from your marks"}</span>
          </label>}
          <div className="space-y-3 border-t border-[var(--bank-border)] pt-4">
            <Toggle label="Mark scheme at the end" checked={scheme} set={setScheme} />
            <Toggle label="Include summary sheet" checked={summary} set={setSummary} />
            <Toggle label="A page of lines per question" checked={lines} set={setLines} />
          </div>
          <fieldset className="space-y-2"><legend className="mb-2 text-lg font-semibold">PDF format</legend>
            <div className="grid grid-cols-2 gap-2">
              {([["standard", "Standard", "Question labels and sources."], ["exam", "Exam style", "A cover page and exam instructions."]] as const).map(([id, name, detail]) =>
                <label key={id} className={`${box} cursor-pointer p-3 text-sm has-[:checked]:border-[var(--bank-selected-border)] has-[:checked]:bg-[var(--bank-selected-border)]/20`}>
                  <input type="radio" name="paper-style" className="float-right" checked={style === id} onChange={() => setStyle(id)} />
                  <span className="block font-semibold">{name}</span><span className="text-xs text-secondary">{detail}</span>
                </label>)}
            </div>
          </fieldset>
          {!chosen.length && <p className="text-center text-sm text-accent">{mode === "type" ? "Add questions to get started." : "No questions match. Try more topics or another difficulty."}</p>}
          <button type="button" disabled={!chosen.length} onClick={() => { practise(chosen, clock ? timeLimit : undefined); close(); }}
            className="flex min-h-12 w-full items-center justify-between rounded-xl bg-[var(--bank-selected-border)] px-4 font-semibold text-white disabled:opacity-40">Do this paper here <span aria-hidden="true">→</span></button>
          <button type="button" disabled={!chosen.length} onClick={() => openPaper(chosen, title, subject, { lines, summary, scheme, style, minutes: clock ? timeLimit : undefined }, tags)}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[var(--bank-border)] font-semibold hover:bg-[var(--bank-panel)] disabled:opacity-40">
            <Download className="size-4" aria-hidden="true" /> Download PDF</button>
          <p className="text-xs text-secondary">Opens a printable page: choose “Save as PDF” in the print dialog. {chosen.filter(isMcq).length > 0 && "Multiple-choice answers are listed with the mark scheme."}</p>
        </div>
      </aside>
    </div>
  </dialog>;
}

function Toggle({ label, checked, set }: { label: string; checked: boolean; set: (v: boolean) => void }) {
  return <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
    {label}<input type="checkbox" className="size-5" checked={checked} onChange={e => set(e.target.checked)} />
  </label>;
}

function Stepper({ title, detail, value, max, set, stacked }: { title: string; detail: string; value: number; max: number; set: (v: number) => void; stacked?: boolean }) {
  const clamp = (v: number) => Math.max(0, Math.min(max, v));
  return <div className={`${box} flex gap-3 p-3 ${stacked ? "flex-col" : "items-center justify-between"}`}>
    <div><p className="font-semibold">{title}</p><p className="text-xs text-secondary">{detail}</p></div>
    <div className="inline-flex items-center overflow-hidden rounded-xl border border-[var(--bank-border)]">
      <button type="button" aria-label={`Fewer ${title}`} onClick={() => set(clamp(value - 1))} className="grid size-10 place-items-center hover:bg-[var(--bank-panel)]"><Minus className="size-4" aria-hidden="true" /></button>
      <input type="number" aria-label={`${title} questions`} value={value} min={0} max={max} onChange={e => set(clamp(Number(e.target.value) || 0))}
        className="h-10 w-14 border-x border-[var(--bank-border)] bg-transparent text-center tabular-nums" />
      <button type="button" aria-label={`More ${title}`} onClick={() => set(clamp(value + 1))} className="grid size-10 place-items-center hover:bg-[var(--bank-panel)]"><Plus className="size-4" aria-hidden="true" /></button>
    </div>
  </div>;
}
