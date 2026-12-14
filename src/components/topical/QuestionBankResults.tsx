"use client";

import Link from "next/link";
import { Bookmark, ChevronLeft, ChevronRight, Clock, ExternalLink, FileText, Play, RotateCcw, Shuffle } from "lucide-react";
import { useEffect, useState } from "react";
import { PaperMistakeDialog } from "@/components/study/PaperMistakeDialog";
import { useStudy } from "@/components/study/studyStorage";
import { groupBankQuestionRefs, questionPdfPage, type BankImage, type BankQuestionRef, type BankResultTag } from "@/lib/questionBankIndex";
import { updateSavedQuestionRefs, useSavedQuestionRefs } from "./savedQuestionRefs";
import { bankDifficultyLabels } from "@/lib/questionBankMarks";
import { QuestionBankMarking } from "./QuestionBankMarking";
import { useQuestionScores } from "./questionScores";
import styles from "./QuestionBankFoundation.module.css";

const control = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-medium hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50";
const arrow = <ExternalLink aria-hidden="true" className="size-3.5" />;
const skills = { practical:"Practical", calculation:"Calculation", "data-interpretation":"Data and graphs" } as Record<string,string>;
const formats = { "multiple-choice":"Multiple choice", "short-answer":"Short answer", structured:"Structured question", "extended-response":"Extended response" } as Record<string,string>;
// OCR's A level papers allow 135 minutes for 100 marks.
const MINUTES_PER_MARK = 1.35;
const sizes = [8, 16, 24, 32];
const PAGE = 20;
function sourceLabel(q: BankQuestionRef) {
  return [q.sitting,q.paperLabel ?? q.paperCode,q.tier && q.tier[0].toUpperCase() + q.tier.slice(1)].filter(Boolean).join(" · ");
}
const questionId = (id: string) => `question-${id}`;
const minutesFor = (rows: BankQuestionRef[]) => Math.max(1, Math.round(rows.reduce((t, q) => t + q.marks, 0) * MINUTES_PER_MARK));
// Only read in event handlers and timers.
const wallClock = () => Date.now();
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function downloadReferences(rows: BankQuestionRef[], reports: boolean) {
  const content = ["ElevateU practice set · official past-paper references", "",
    ...rows.flatMap(q => [
      `Q${q.ref} · ${q.sitting} · ${q.paperCode} · ${q.marks} marks · ${q.title}`,
      `Question: ${questionPdfPage(q.questionPdf,q.questionPage)}`,
      ...(q.contextPage < q.questionPage ? [`Context: ${questionPdfPage(q.questionPdf,q.contextPage)}`] : []),
      `Mark scheme: ${questionPdfPage(q.schemePdf,q.schemePage)}`,
      ...(reports && q.examinerPdf ? [`Examiner’s report: ${q.examinerPdf}`] : []),
      "",
    ]),
  ].join("\n");
  const href = URL.createObjectURL(new Blob([content],{type:"text/plain;charset=utf-8"}));
  const a = document.createElement("a");
  a.href = href;
  a.download = "elevateu-practice-references.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function shuffledIds(ids: string[], seed: number) {
  let next = seed;
  for (let i = ids.length - 1; i > 0; i--) {
    next = (Math.imul(1664525, next) + 1013904223) >>> 0;
    const j = Math.floor((next / 2 ** 32) * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

// The stem images a set of parts shares, then each part's own, without repeats.
function questionImages(parts: BankQuestionRef[]) {
  const seen = new Set<string>();
  const out: BankImage[] = [];
  for (const part of parts) for (const img of [...(part.images?.stem ?? []), ...(part.images?.question ?? [])]) {
    if (!seen.has(img[0])) { seen.add(img[0]); out.push(img); }
  }
  return out;
}

function schemeImages(parts: BankQuestionRef[]) {
  const seen = new Set<string>();
  return parts.flatMap(part => part.images?.scheme ?? []).filter(img => !seen.has(img[0]) && Boolean(seen.add(img[0])));
}

function Crops({ base, images, label }: { base: string; images: BankImage[]; label: string }) {
  return <div className={`${styles.sheet} space-y-1`}>
    {/* Plain images: crops are already sized WebP files served from storage. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {images.map(([key, w, h], i) => <img key={key} src={`${base}${key}.webp`} width={w} height={h} loading="lazy" decoding="async"
      alt={i === 0 ? label : ""} />)}
  </div>;
}

// A printable paper: the chosen questions, then their mark scheme.
function makePaper(rows: BankQuestionRef[], title: string) {
  const groups = groupBankQuestionRefs(rows, true);
  const marks = rows.reduce((t, q) => t + q.marks, 0);
  const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" })[c]!);
  const imgs = (list: BankImage[], base: string) => list.map(([k, w, h]) => `<img src="${esc(base + k)}.webp" width="${w}" height="${h}" alt="">`).join("");
  const body = groups.map((parts, n) => {
    const q = parts[0];
    return `<section><h2>Question ${n + 1} <small>${esc(`${q.sitting} · ${q.paperLabel ?? q.paperCode} · Q${q.ref.replace(/\(.*$/, "")} · ${plural(parts.reduce((t, p) => t + p.marks, 0), "mark")}`)}</small></h2>${imgs(questionImages(parts), q.images?.base ?? "")}</section>`;
  }).join("");
  const scheme = groups.map((parts, n) => `<section><h2>Question ${n + 1}</h2>${imgs(schemeImages(parts), parts[0].images?.base ?? "")}</section>`).join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
    body{font-family:Arial,Helvetica,sans-serif;max-width:800px;margin:24px auto;padding:0 16px;color:#111}
    header{border-bottom:2px solid #000030;margin-bottom:16px;padding-bottom:8px}
    h1{font-size:22px;margin:0 0 4px}h2{font-size:15px;margin:18px 0 6px}small{font-weight:normal;color:#555}
    img{display:block;width:100%;height:auto}section{break-inside:avoid-page}.ms{break-before:page}
    .bar{position:sticky;top:0;background:#fff;padding:8px 0}button{font-size:14px;padding:6px 12px}
    @media print{.bar{display:none}}</style></head><body>
    <div class="bar"><button onclick="print()">Print or save as PDF</button></div>
    <header><h1>${esc(title)}</h1><div>${plural(groups.length, "question")} · ${marks} marks · ${minutesFor(rows)} minutes</div>
    <div style="font-size:12px;color:#555">Questions © OCR, reproduced from published past papers. Built with ElevateU.</div></header>
    ${body}<div class="ms"><header><h1>Mark scheme</h1></header>${scheme}</div></body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

type Practice = { ids: string[]; at: number; ends?: number };

type Props = {
  matches: BankQuestionRef[];
  rows: BankQuestionRef[];
  whole: boolean;
  subjectPath: string;
  tags: Map<string, BankResultTag>;
  picked: ReadonlySet<string>;
  selectTag: (tag: BankResultTag) => void;
};

export function QuestionBankResults({ matches, rows, whole, subjectPath, tags, picked, selectTag }: Props) {
  const saved = useSavedQuestionRefs();
  const scores = useQuestionScores();
  const [progressFilter, setProgressFilter] = useState("all");
  const { mistakes } = useStudy();
  const [savedOnly, setSavedOnly] = useState(false);
  const [status, setStatus] = useState("");
  const [mistake, setMistake] = useState<BankQuestionRef>();
  const [answers, setAnswers] = useState<Record<string,string>>({});
  const [answerFor, setAnswerFor] = useState<string[]>([]);
  const [showPreview, setShowPreview] = useState(true);
  const [includeReports, setIncludeReports] = useState(false);
  const [shuffled, setShuffled] = useState<string[]>([]);
  const [setIds, setSetIds] = useState<string[]>([]);
  const [setOpen, setSetOpen] = useState(false);
  const [practice, setPracticeState] = useState<Practice>();
  const [stored, setStored] = useState<Practice>();
  const [size, setSize] = useState(16);
  const [limit, setLimit] = useState(PAGE);
  const [now, setNow] = useState(() => Date.now());
  const storeKey = `eu-qbank-practice:${subjectPath}`;
  const rowsById = new Map(rows.map(q => [q.id,q]));
  const pictured = rows.some(q => q.images);
  const savedHere = rows.filter(q => saved.includes(q.id));
  const setRows = setIds.flatMap(id => rowsById.get(id) ?? []);
  const display = matches.filter(q => {
    if (savedOnly && !saved.includes(q.id)) return false;
    const s = scores[q.id];
    const marked = s?.max === q.marks;
    return progressFilter === "all" || (progressFilter === "unmarked" && !marked) ||
      (progressFilter === "marked" && marked) || (progressFilter === "retry" && marked && s.awarded < s.max);
  });
  const order = new Map(shuffled.map((id,index) => [id,index]));
  if (order.size) display.sort((a,b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity));
  const groups = groupBankQuestionRefs(display, whole);
  const practising = practice ? rowsById.get(practice.ids[practice.at]) : undefined;
  const cards = practising ? [[practising]] : groups;
  const practiceScores = practice?.ids.flatMap(id => scores[id]?.max === rowsById.get(id)?.marks && scores[id] ? [scores[id]] : []) ?? [];
  const timedRows = display.slice(0, size);
  const left = practice?.ends ? Math.max(0, practice.ends - now) : undefined;

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("item");
    if (id) document.getElementById(questionId(id))?.scrollIntoView({ block: "start" });
    try {
      const raw = JSON.parse(localStorage.getItem(storeKey) ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from this browser's storage after hydration
      if (raw && Array.isArray(raw.ids) && raw.ids.length && Number.isInteger(raw.at)) setStored(raw);
    } catch { /* No saved practice. */ }
  }, [storeKey]);

  useEffect(() => {
    if (!practice?.ends) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [practice?.ends]);

  function setPractice(next: Practice | undefined) {
    setPracticeState(next);
    try {
      if (next) localStorage.setItem(storeKey, JSON.stringify(next)); else localStorage.removeItem(storeKey);
    } catch { /* Storage unavailable. */ }
    setStored(next);
    if (next) window.scrollTo({ top: document.getElementById("bank-results")?.offsetTop ?? 0, behavior: "smooth" });
  }

  function toggleSet(parts: BankQuestionRef[]) {
    const ids = parts.map(q => q.id);
    const wasAdded = ids.every(id => setIds.includes(id));
    setSetIds(current => wasAdded ? current.filter(id => !ids.includes(id)) : [...new Set([...current,...ids])]);
    setStatus(wasAdded ? "Removed from practice set." : "Added to practice set.");
  }

  function start(parts: BankQuestionRef[], timed = false) {
    if (!parts.length) return;
    const at = wallClock();
    setNow(at);
    setPractice({ ids: parts.map(q => q.id), at: 0, ...(timed ? { ends: at + minutesFor(parts) * 60_000 } : {}) });
  }

  function shuffle() {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    setShuffled(shuffledIds(display.map(q => q.id), seed));
  }

  function bookmark(parts: BankQuestionRef[], save: boolean) {
    const ok = updateSavedQuestionRefs(parts.map(q => q.id), save);
    setStatus(ok ? (save ? "Saved to Saved questions." : "Removed from Saved questions.") : "This browser could not update your saved questions.");
  }

  const resumable = !practice && stored && stored.ids.every(id => rowsById.has(id)) ? stored : undefined;
  const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;

  return <section id="bank-results" aria-label="Past paper question results" className="mt-5 space-y-4">
    {pictured && !practice && <div className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-4 ${styles.cards}`}>
      <button type="button" disabled={!display.length} onClick={() => start(display)}
        className={`flex min-h-28 flex-col items-start justify-between rounded-2xl border p-4 text-left ${styles.card} ${styles.cardPrimary} focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50`}>
        <span className="flex items-center gap-2 text-lg font-semibold"><Play className="size-5" aria-hidden="true" /> Practise</span>
        <span className="text-sm text-secondary">{plural(display.length, "question")} · one at a time, mark as you go</span>
      </button>
      <div className={`flex min-h-28 flex-col justify-between rounded-2xl border p-4 ${styles.card}`}>
        <button type="button" disabled={!display.length} onClick={() => start(timedRows, true)}
          className="flex items-center gap-2 text-left text-lg font-semibold focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50">
          <Clock className="size-5" aria-hidden="true" /> Timed
        </button>
        <label className="flex flex-wrap items-center gap-1.5 text-sm text-secondary">
          <select aria-label="Number of questions" value={size} onChange={e => setSize(Number(e.target.value))}
            className="rounded-md border border-[var(--surface-border)] bg-primary px-1.5 py-1 text-foreground">
            {sizes.map(n => <option key={n} value={n}>{n} questions</option>)}
          </select>
          · {minutesFor(timedRows)} min
        </label>
      </div>
      <button type="button" disabled={!display.length} onClick={() => makePaper(display.slice(0, size), "ElevateU practice paper")}
        className={`flex min-h-28 flex-col items-start justify-between rounded-2xl border p-4 text-left ${styles.card} focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50`}>
        <span className="flex items-center gap-2 text-lg font-semibold"><FileText className="size-5" aria-hidden="true" /> Make a paper</span>
        <span className="text-sm text-secondary">Exam-style, with mark scheme · print or save as PDF</span>
      </button>
      <button type="button" disabled={!resumable} onClick={() => resumable && setPractice(resumable)}
        className={`flex min-h-28 flex-col items-start justify-between rounded-2xl border p-4 text-left ${styles.card} focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50`}>
        <span className="flex items-center gap-2 text-lg font-semibold"><RotateCcw className="size-5" aria-hidden="true" /> Resume</span>
        <span className="text-sm text-secondary">{resumable ? `Question ${resumable.at + 1} of ${resumable.ids.length}${resumable.ends ? " · timed" : ""}` : "Nothing in progress"}</span>
      </button>
    </div>}
    <div className="flex flex-wrap items-center gap-2 border-b border-[var(--surface-border)] pb-3">
      <h2 className="mr-2 text-lg font-semibold" role="status">
        {whole ? plural(groups.length, "question") : pictured ? plural(display.length, "question") : `${display.length} question ${display.length===1?"part":"parts"}`}
      </h2>
      {!pictured && <button type="button" className={control+" bg-accent/15 text-accent"} disabled={!display.length}
        onClick={() => start(display.slice(0,16))}><Play className="size-4" aria-hidden="true" /> Start practice</button>}
      <button type="button" className={control} aria-expanded={setOpen} onClick={() => setSetOpen(!setOpen)}>Practice set ({setRows.length})</button>
      <button type="button" className={control+" aria-pressed:bg-accent/15"} aria-pressed={savedOnly}
        onClick={() => { setSavedOnly(!savedOnly); setPractice(undefined); }}><Bookmark className="size-4" aria-hidden="true" /> Saved ({savedHere.length})</button>
      <details className="relative sm:ml-auto">
        <summary className={control+" cursor-pointer list-none"}>More options</summary>
        <div className="absolute right-0 z-10 mt-2 grid min-w-56 gap-1 rounded-xl border border-[var(--surface-border)] bg-primary p-2 shadow-lg">
          <label className="grid gap-1 px-1 py-1 text-sm">Marking status
            <select className={control+" bg-primary"} value={progressFilter} onChange={e=>{setProgressFilter(e.target.value);setPractice(undefined);}}>
              <option value="all">All questions</option><option value="unmarked">Not marked yet</option>
              <option value="marked">Marked</option><option value="retry">Needs another try</option>
            </select>
          </label>
          {!pictured && <button type="button" className={control} onClick={() => setShowPreview(!showPreview)}>Question previews: {showPreview ? "On" : "Off"}</button>}
          <button type="button" className={control} onClick={shuffle} disabled={!display.length}><Shuffle className="size-4" aria-hidden="true" /> Shuffle questions</button>
          {shuffled.length > 0 && <button type="button" className={control} onClick={() => setShuffled([])}>Restore filter order</button>}
        </div>
      </details>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-secondary">
      <span>{pictured ? "Questions © OCR, from published past papers · Topics and difficulty are ElevateU’s own tagging"
        : rows.some(q=>q.indexingStage) ? "Official past-paper references · Topic tags are still being verified" : "AQA Cell biology pilot · June 2022 and 2023"} · Scores saved in this browser</span>
      <Link className="text-accent hover:underline" href={`${subjectPath}/past-papers`}>View whole past papers →</Link>
    </div>
    {status && <p className="text-sm text-accent" role="status">{status}</p>}
    {setOpen && <section aria-label="Practice set" className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3">
      {!setRows.length ? <p className="text-sm text-secondary">Use “Add to set” on any question.</p> : <>
        <ul className="mb-3 space-y-1 text-sm">
          {setRows.map(q => <li className="flex flex-wrap items-center justify-between gap-x-3" key={q.id}>
            <span>Q{q.ref} · {q.sitting} · {q.title}</span>
            <button type="button" aria-label={`Remove Q${q.ref} from set`} className="min-h-9 text-accent hover:underline" onClick={() => toggleSet([q])}>Remove</button>
          </li>)}
        </ul>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={control} onClick={() => start(setRows)}>Practise this set</button>
          {pictured && <button type="button" className={control} onClick={() => makePaper(setRows, "ElevateU practice paper")}>Make a paper</button>}
          <button type="button" className={control} onClick={() => downloadReferences(setRows,includeReports)}>Download reference sheet</button>
          <label className="flex items-center gap-1.5 text-sm text-secondary"><input type="checkbox" checked={includeReports} onChange={e => setIncludeReports(e.target.checked)} /> Include available examiner reports</label>
        </div>
      </>}
    </section>}
    {practice && practising && <div className="sticky top-16 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--surface-border)] bg-primary p-2 shadow-lg">
      <span className="mr-auto px-2 text-sm font-medium">{practice.ends ? "Timed practice" : "Practice"} · {practice.at+1} of {practice.ids.length}
        {practiceScores.length > 0 && <span className="block text-xs text-secondary">
          {practiceScores.reduce((total,v)=>total+v.awarded,0)}/{practiceScores.reduce((total,v)=>total+v.max,0)} so far · {practiceScores.length} marked
        </span>}
      </span>
      {left !== undefined && <span role="timer" className={`rounded-lg px-2 py-1 font-mono text-sm ${left === 0 ? "bg-red-500/20 text-red-300" : "bg-accent/10"}`}>
        {left === 0 ? "Time’s up" : clock(left)}
      </span>}
      <button type="button" className={control} disabled={practice.at===0} onClick={() => setPractice({...practice,at:practice.at-1})}><ChevronLeft className="size-4" aria-hidden="true" /> Previous</button>
      <button type="button" className={control} disabled={practice.at+1===practice.ids.length} onClick={() => setPractice({...practice,at:practice.at+1})}>Next <ChevronRight className="size-4" aria-hidden="true" /></button>
      <button type="button" className={control} onClick={() => setPractice(undefined)}>End practice</button>
    </div>}
    {!cards.length && <p className="rounded-lg border border-[var(--surface-border)] p-3 text-sm text-secondary">
      {savedOnly ? "No saved questions match these filters." : "No questions match these filters. Try clearing a topic or another filter."}
    </p>}
    <div className="divide-y divide-[var(--surface-border)]">
      {cards.slice(0, limit).map(parts => {
        const q = parts[0];
        const isWhole = whole && !practising;
        const number = isWhole ? q.ref.replace(/\(.*$/, "").split(".")[0] : q.ref;
        const open = answerFor.includes(q.id);
        const bookmarked = parts.every(part => saved.includes(part.id));
        const inSet = parts.every(part => setIds.includes(part.id));
        const details = [...new Set(parts.flatMap(part => part.codes))].flatMap(code => tags.get(code) ?? []);
        const official = questionPdfPage(q.questionPdf,isWhole ? q.contextPage : q.questionPage);
        const mistakeKey = questionPdfPage(q.questionPdf,q.questionPage);
        const inMistakes = mistakes.some(m => m.paperUrl === mistakeKey && m.question === q.ref);
        const marks = parts.reduce((t, p) => t + p.marks, 0);
        const images = q.images ? questionImages(parts) : [];
        const scheme = q.images ? schemeImages(parts) : [];
        return <article id={questionId(q.id)} key={q.id} className="grid scroll-mt-24 gap-3 py-5 sm:grid-cols-[minmax(9rem,0.8fr)_minmax(0,3.2fr)] sm:gap-6">
          <aside aria-label={`Topics for question ${number}`} className="flex min-w-0 flex-wrap gap-x-4 gap-y-2 sm:flex-col sm:items-start">
            {!details.length && <span className="text-xs text-secondary">Topic not tagged yet</span>}
            {details.map(tag => <div key={tag.code} className="min-w-0">
              <p className={styles.topicPath}>{tag.parent}</p>
              <button type="button" className="min-h-9 text-left text-sm font-medium text-accent underline-offset-4 hover:underline aria-pressed:underline"
                aria-pressed={tag.ids.every(id => picked.has(id))} onClick={() => {selectTag(tag);setPractice(undefined);}}>
                {tag.number && <span className="mr-1 text-xs text-secondary">{tag.number}</span>}{tag.title}
              </button>
            </div>)}
          </aside>
          <div className="min-w-0 space-y-3">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <h3 className="text-lg font-semibold">Q{number}</h3>
                <span className="text-sm text-secondary">{sourceLabel(q)}</span>
                <span className="text-sm font-medium">· {plural(marks, "mark")}</span>
                {!isWhole && q.difficulty && <span title="ElevateU’s estimate" className="rounded-full bg-accent/10 px-2 py-0.5 text-xs">{bankDifficultyLabels[q.difficulty]}</span>}
                {!isWhole && q.skills.map(s => <span key={s} className="rounded-full border border-[var(--surface-border)] px-2 py-0.5 text-xs text-secondary">{skills[s] ?? s}</span>)}
              </div>
              <div className="flex items-center gap-2">
                {q.examinerPdf && <a className={control} target="_blank" rel="noopener noreferrer" href={q.examinerPdf}>Examiner’s report {arrow}</a>}
                <details className="relative shrink-0">
                  <summary className={control+" cursor-pointer list-none text-accent"} aria-label={`Bookmark Q${number}`} title={bookmarked ? "Saved question" : "Save question"}>
                    <Bookmark aria-hidden="true" className={`size-5 ${bookmarked?"fill-current":""}`} />
                  </summary>
                  <div className="absolute right-0 z-10 mt-1 grid min-w-52 gap-1 rounded-xl border border-[var(--surface-border)] bg-primary p-2 shadow-lg">
                    <button type="button" className={control} onClick={e=>{bookmark(parts,!bookmarked);e.currentTarget.closest("details")?.removeAttribute("open");}}>
                      {bookmarked ? "Remove from Saved questions" : "Save to Saved questions"}
                    </button>
                    <button type="button" className={control} disabled={inMistakes} onClick={e=>{setMistake(q);e.currentTarget.closest("details")?.removeAttribute("open");}}>
                      {inMistakes ? "Already in Mistake Bank" : isWhole ? `Add Q${number} to Mistake Bank` : "Add to Mistake Bank"}
                    </button>
                    <button type="button" className={control} onClick={e=>{toggleSet(parts);e.currentTarget.closest("details")?.removeAttribute("open");}}>
                      {inSet ? "Remove from practice set" : "Add to practice set"}
                    </button>
                  </div>
                </details>
              </div>
            </header>
            {images.length ? <Crops base={q.images!.base} images={images} label={`Question ${number}: ${q.title}`} />
              : <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 sm:p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-secondary">{isWhole ? "Question overview" : formats[q.format] ?? "Question preview"}</p>
              {!isWhole && <h4 className="mt-1 font-semibold">{q.title}</h4>}
              {isWhole ? <ul className="mt-2 space-y-1 text-sm text-secondary">
                {parts.map(part => <li key={part.id}><a className="text-accent hover:underline" href={questionPdfPage(part.questionPdf,part.questionPage)}
                  target="_blank" rel="noopener noreferrer">Q{part.ref}</a>{` · ${part.title} · ${plural(part.marks, "mark")}`}</li>)}
              </ul> : showPreview && <p className="mt-2 text-sm leading-relaxed text-secondary">{q.preview}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <a className={control+" text-accent"} href={official} target="_blank" rel="noopener noreferrer">{isWhole ? "Open whole question" : "Open original question"} {arrow}</a>
                {!isWhole && q.contextPage<q.questionPage && <a className={control} href={questionPdfPage(q.questionPdf,q.contextPage)}
                  target="_blank" rel="noopener noreferrer">Question context {arrow}</a>}
              </div>
            </div>}
            {practising && <label className="block text-sm font-medium">Your working
              <textarea className="mt-1 block w-full rounded-lg border border-[var(--surface-border)] bg-primary p-2 text-sm"
                rows={4} value={answers[q.id] ?? ""} onChange={e => setAnswers({...answers,[q.id]:e.target.value})}
                placeholder="Optional. Stays on this page; compare it with the mark scheme." />
            </label>}
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={control+" bg-accent/15 text-accent"} aria-expanded={open} aria-controls={`mark-${q.id}`}
                onClick={() => setAnswerFor(open ? answerFor.filter(id=>id!==q.id) : [...answerFor,q.id])}>{open ? "Hide mark scheme" : "Mark scheme"}</button>
              {q.images && <a className={control} href={q.questionPdf} target="_blank" rel="noopener noreferrer">Original paper {arrow}</a>}
              {!q.images && <button type="button" className={control} onClick={() => toggleSet(parts)}>{inSet ? "Remove from set" : "+ Add to set"}</button>}
            </div>
            <div id={`mark-${q.id}`} hidden={!open}>
              {open && (scheme.length ? <Crops base={q.images!.base} images={scheme} label={`Mark scheme for question ${number}`} />
                : <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--surface-border)] p-2 text-sm text-secondary">
                  <span>Check your working against the original mark scheme.</span>
                  {parts.map(part => <a key={part.id} className={control+" text-accent"} href={questionPdfPage(part.schemePdf,part.schemePage)}
                    target="_blank" rel="noopener noreferrer">{isWhole ? `Mark scheme for Q${part.ref}` : "Open mark scheme"} {arrow}</a>)}
                </div>)}
            </div>
            {(!isWhole || open) && parts.map(part => <QuestionBankMarking key={part.id} question={part}
              current={scores[part.id]} answerOpen={open} />)}
          </div>
        </article>;
      })}
    </div>
    {cards.length > limit && <div className="flex justify-center">
      <button type="button" className={control} onClick={() => setLimit(limit + PAGE)}>
        Show {Math.min(PAGE, cards.length - limit)} more · {cards.length - limit} left
      </button>
    </div>}
    {mistake && <PaperMistakeDialog source={{
      title: `Q${mistake.ref}: ${mistake.title}`, subject: [mistake.boardName,mistake.subjectName,mistake.sitting,mistake.paperCode].filter(Boolean).join(" · "),
      question: mistake.ref, href: `${subjectPath}/question-bank?item=${encodeURIComponent(mistake.id)}`, paperUrl: questionPdfPage(mistake.questionPdf,mistake.questionPage),
    }} close={() => setMistake(undefined)} onSaved={() => setStatus("Added to Mistake Bank.")} />}
  </section>;
}
