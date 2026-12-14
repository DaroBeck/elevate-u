"use client";

import Link from "next/link";
import { Bookmark, ChevronLeft, ChevronRight, ExternalLink, Play, Shuffle } from "lucide-react";
import { useEffect, useState } from "react";
import { PaperMistakeDialog } from "@/components/study/PaperMistakeDialog";
import { useStudy } from "@/components/study/studyStorage";
import { groupBankQuestionRefs, questionPdfPage, type BankQuestionRef, type BankResultTag } from "@/lib/questionBankIndex";
import { updateSavedQuestionRefs, useSavedQuestionRefs } from "./savedQuestionRefs";
import { bankDifficultyLabels } from "@/lib/questionBankMarks";
import { QuestionBankMarking } from "./QuestionBankMarking";
import { useQuestionScores } from "./questionScores";

const control = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[var(--surface-border)] px-3 text-sm font-medium hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent";
const arrow = <ExternalLink aria-hidden="true" className="size-3.5" />;
const skills = { practical:"Practical", calculation:"Calculation", "data-interpretation":"Data interpretation" } as Record<string,string>;
const formats = { "multiple-choice":"Multiple choice", "short-answer":"Short answer", structured:"Structured question" } as Record<string,string>;
function sourceLabel(q: BankQuestionRef) {
  return [q.sitting,q.paperLabel ?? q.paperCode,q.tier && q.tier[0].toUpperCase() + q.tier.slice(1)].filter(Boolean).join(" · ");
}
const questionId = (id: string) => `question-${id}`;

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
  const [practice, setPractice] = useState<{ ids: string[]; at: number }>();
  const rowsById = new Map(rows.map(q => [q.id,q]));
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

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("item");
    if (id) document.getElementById(questionId(id))?.scrollIntoView({ block: "start" });
  }, []);

  function toggleSet(parts: BankQuestionRef[]) {
    const ids = parts.map(q => q.id);
    const wasAdded = ids.every(id => setIds.includes(id));
    setSetIds(current => wasAdded ? current.filter(id => !ids.includes(id)) : [...new Set([...current,...ids])]);
    setStatus(wasAdded ? "Removed from practice set." : "Added to practice set.");
  }

  function start(parts: BankQuestionRef[]) {
    if (parts.length) setPractice({ ids: parts.map(q => q.id), at: 0 });
  }

  function shuffle() {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    setShuffled(shuffledIds(display.map(q => q.id), seed));
  }

  function bookmark(parts: BankQuestionRef[], save: boolean) {
    const ok = updateSavedQuestionRefs(parts.map(q => q.id), save);
    setStatus(ok ? (save ? "Saved to Saved questions." : "Removed from Saved questions.") : "This browser could not update your saved questions.");
  }

  return <section aria-label="Past paper question results" className="mt-5 space-y-4">
    <div className="flex flex-wrap items-center gap-2 border-b border-[var(--surface-border)] pb-3">
      <h2 className="mr-2 text-lg font-semibold" role="status">
        {whole ? `${groups.length} ${groups.length===1?"question":"questions"}` : `${display.length} question ${display.length===1?"part":"parts"}`}
      </h2>
      <button type="button" className={control+" bg-accent/15 text-accent"} disabled={!display.length}
        onClick={() => start(display.slice(0,16))}><Play className="size-4" aria-hidden="true" /> Start practice</button>
      <button type="button" className={control} aria-expanded={setOpen} onClick={() => setSetOpen(!setOpen)}>Practice set ({setRows.length})</button>
      <button type="button" className={control+" aria-pressed:bg-accent/15"} aria-pressed={savedOnly}
        onClick={() => { setSavedOnly(!savedOnly); setPractice(undefined); }}><Bookmark className="size-4" aria-hidden="true" /> Saved questions ({savedHere.length})</button>
      <details className="relative sm:ml-auto">
        <summary className={control+" cursor-pointer list-none"}>More options</summary>
        <div className="absolute right-0 z-10 mt-2 grid min-w-56 gap-1 rounded-xl border border-[var(--surface-border)] bg-primary p-2 shadow-lg">
          <label className="grid gap-1 px-1 py-1 text-sm">Marking status
            <select className={control+" bg-primary"} value={progressFilter} onChange={e=>{setProgressFilter(e.target.value);setPractice(undefined);}}>
              <option value="all">All questions</option><option value="unmarked">Not marked yet</option>
              <option value="marked">Marked</option><option value="retry">Needs another try</option>
            </select>
          </label>
          <button type="button" className={control} onClick={() => setShowPreview(!showPreview)}>Question previews: {showPreview ? "On" : "Off"}</button>
          <button type="button" className={control} onClick={shuffle} disabled={!display.length}><Shuffle className="size-4" aria-hidden="true" /> Shuffle questions</button>
          {shuffled.length > 0 && <button type="button" className={control} onClick={() => setShuffled([])}>Restore filter order</button>}
        </div>
      </details>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-secondary">
      <span>{rows.some(q=>q.indexingStage) ? "Official past-paper references · Topic tags are still being verified" : "AQA Cell biology pilot · June 2022 and 2023"} · Scores saved in this browser</span>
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
          <button type="button" className={control} onClick={() => downloadReferences(setRows,includeReports)}>Download reference sheet</button>
          <label className="flex items-center gap-1.5 text-sm text-secondary"><input type="checkbox" checked={includeReports} onChange={e => setIncludeReports(e.target.checked)} /> Include available examiner reports</label>
        </div>
      </>}
    </section>}
    {practice && practising && <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--surface-border)] p-2">
      <span className="mr-auto px-2 text-sm font-medium">Practice · {practice.at+1} of {practice.ids.length}
        {practiceScores.length > 0 && <span className="block text-xs text-secondary">
          {practiceScores.reduce((total,v)=>total+v.awarded,0)}/{practiceScores.reduce((total,v)=>total+v.max,0)} so far · {practiceScores.length} marked
        </span>}
      </span>
      <button type="button" className={control} disabled={practice.at===0} onClick={() => setPractice({...practice,at:practice.at-1})}><ChevronLeft className="size-4" aria-hidden="true" /> Previous</button>
      <button type="button" className={control} disabled={practice.at+1===practice.ids.length} onClick={() => setPractice({...practice,at:practice.at+1})}>Next <ChevronRight className="size-4" aria-hidden="true" /></button>
      <button type="button" className={control} onClick={() => setPractice(undefined)}>End practice</button>
    </div>}
    {!cards.length && <p className="rounded-lg border border-[var(--surface-border)] p-3 text-sm text-secondary">
      {savedOnly ? "No saved questions match these filters." : "No verified question references match these filters. Try clearing the topic or another filter."}
    </p>}
    <div className="divide-y divide-[var(--surface-border)]">
      {cards.map(parts => {
        const q = parts[0];
        const isWhole = whole && !practising;
        const number = isWhole ? q.ref.split(".")[0] : q.ref;
        const open = answerFor.includes(q.id);
        const bookmarked = parts.every(part => saved.includes(part.id));
        const inSet = parts.every(part => setIds.includes(part.id));
        const details = [...new Set(parts.flatMap(part => part.codes))].flatMap(code => tags.get(code) ?? []);
        const official = questionPdfPage(q.questionPdf,isWhole ? q.contextPage : q.questionPage);
        const mistakeKey = questionPdfPage(q.questionPdf,q.questionPage);
        const inMistakes = mistakes.some(m => m.paperUrl === mistakeKey && m.question === q.ref);
        return <article id={questionId(q.id)} key={q.id} className="grid scroll-mt-24 gap-3 py-4 sm:grid-cols-[minmax(8.5rem,0.85fr)_minmax(0,3fr)] sm:gap-5">
          <aside aria-label={`Topics for question ${number}`} className="flex min-w-0 flex-wrap gap-2 sm:flex-col sm:items-start">
            {!details.length && <span className="text-xs text-secondary">Topic not yet verified</span>}
            {details.map(tag => <div key={tag.code} className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-secondary">{tag.parent}</p>
              <button type="button" className="min-h-9 text-left text-sm font-medium text-accent underline-offset-4 hover:underline aria-pressed:underline"
                aria-pressed={tag.ids.every(id => picked.has(id))} onClick={() => {selectTag(tag);setPractice(undefined);}}>
                {tag.number && `${tag.number} `}{tag.title}
              </button>
            </div>)}
          </aside>
          <div className="min-w-0 space-y-3">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <h3 className="font-semibold">Q{number}</h3>
                <span className="text-sm text-secondary">{sourceLabel(q)}</span>
                <span className="text-sm font-medium">{isWhole ? `${parts.length} indexed ${parts.length===1?"part":"parts"}` : `${q.marks} ${q.marks===1?"mark":"marks"}`}</span>
                {!isWhole && q.difficulty && <span title="Estimated difficulty" className="rounded-full bg-accent/10 px-2 py-0.5 text-xs">{bankDifficultyLabels[q.difficulty]}</span>}
              </div>
              {q.examinerPdf && <a className={control} target="_blank" rel="noopener noreferrer" href={q.examinerPdf}>Examiner’s report {arrow}</a>}
            </header>
            <div className="rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-3 sm:p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-secondary">{isWhole ? "Question overview" : formats[q.format] ?? "Question preview"}</p>
                  {!isWhole && <h4 className="mt-1 font-semibold">{q.title}</h4>}
                </div>
                <details className="relative shrink-0">
                  <summary className={control+" cursor-pointer list-none text-accent"} aria-label={`Bookmark Q${number}`} title={bookmarked ? "Saved question" : "Save question"}>
                    <Bookmark aria-hidden="true" className={`size-5 ${bookmarked?"fill-current":""}`} />
                  </summary>
                  <div className="absolute right-0 z-10 mt-1 grid min-w-52 gap-1 rounded-xl border border-[var(--surface-border)] bg-primary p-2 shadow-lg">
                    <button type="button" className={control} onClick={e=>{bookmark(parts,!bookmarked);e.currentTarget.closest("details")?.removeAttribute("open");}}>
                      {bookmarked ? "Remove from Saved questions" : "Save to Saved questions"}
                    </button>
                    <button type="button" className={control} disabled={inMistakes} onClick={e=>{setMistake(q);e.currentTarget.closest("details")?.removeAttribute("open");}}>
                      {inMistakes ? "Already in Mistake Bank" : isWhole ? `Add Q${q.ref} to Mistake Bank` : "Add to Mistake Bank"}
                    </button>
                  </div>
                </details>
              </div>
              {isWhole ? <ul className="mt-2 space-y-1 text-sm text-secondary">
                {parts.map(part => <li key={part.id}><a className="text-accent hover:underline" href={questionPdfPage(part.questionPdf,part.questionPage)}
                  target="_blank" rel="noopener noreferrer">Q{part.ref}</a>{` · ${part.title} · ${part.marks} ${part.marks===1?"mark":"marks"}`}</li>)}
              </ul> : showPreview && <p className="mt-2 text-sm leading-relaxed text-secondary">{q.preview}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <a className={control+" text-accent"} href={official} target="_blank" rel="noopener noreferrer">{isWhole ? "Open whole question" : "Open original question"} {arrow}</a>
                {!isWhole && q.contextPage<q.questionPage && <a className={control} href={questionPdfPage(q.questionPdf,q.contextPage)}
                  target="_blank" rel="noopener noreferrer">Question context {arrow}</a>}
                {!isWhole && q.skills.map(s => <span key={s} className="inline-flex min-h-9 items-center rounded-full bg-accent/10 px-2 text-xs text-secondary">{skills[s] ?? s}</span>)}
              </div>
              {practising && <label className="mt-3 block text-sm font-medium">Your working
                <textarea className="mt-1 block w-full rounded-lg border border-[var(--surface-border)] bg-primary p-2 text-sm"
                  rows={3} value={answers[q.id] ?? ""} onChange={e => setAnswers({...answers,[q.id]:e.target.value})}
                  placeholder="Optional. This stays on this page and isn’t marked automatically." />
              </label>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" className={control+" bg-accent/15 text-accent"} aria-expanded={open} aria-controls={`mark-${q.id}`}
                onClick={() => setAnswerFor(open ? answerFor.filter(id=>id!==q.id) : [...answerFor,q.id])}>{open ? "Hide answer" : "Answer"}</button>
              <button type="button" className={control} onClick={() => toggleSet(parts)}>{inSet ? "Remove from set" : "+ Add to set"}</button>
            </div>
            {(!isWhole || open) && parts.map(part => <QuestionBankMarking key={part.id} question={part}
              current={scores[part.id]} answerOpen={open} />)}
            <div id={`mark-${q.id}`} hidden={!open} className="rounded-lg border border-[var(--surface-border)] p-2 text-sm text-secondary">
              {open && <div className="flex flex-wrap items-center gap-2">
                <span>Check your working against the original mark scheme.</span>
                {parts.map(part => <a key={part.id} className={control+" text-accent"} href={questionPdfPage(part.schemePdf,part.schemePage)}
                  target="_blank" rel="noopener noreferrer">{isWhole ? `Mark scheme for Q${part.ref}` : "Open mark scheme"} {arrow}</a>)}
              </div>}
            </div>
          </div>
        </article>;
      })}
    </div>
    {mistake && <PaperMistakeDialog source={{
      title: `Q${mistake.ref}: ${mistake.title}`, subject: [mistake.boardName,mistake.subjectName,mistake.sitting,mistake.paperCode].filter(Boolean).join(" · "),
      question: mistake.ref, href: `${subjectPath}/question-bank?item=${encodeURIComponent(mistake.id)}`, paperUrl: questionPdfPage(mistake.questionPdf,mistake.questionPage),
    }} close={() => setMistake(undefined)} onSaved={() => setStatus("Added to Mistake Bank.")} />}
  </section>;
}
