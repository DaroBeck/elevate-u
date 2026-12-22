"use client";

import { useAccountOwner } from "@/components/auth/AccountStatus";
import Link from "next/link";
import { useState } from "react";
import { DocumentLink } from "@/components/shared/DocumentLink";
import { useQuestionScores, writeQuestionScore } from "@/components/topical/questionScores";
import { exactBankItem } from "@/lib/savedRevision";
import { mistakeIsDue } from "@/lib/studyWorkspace";
import { masteredReview, pilotCoursePath } from "@/lib/mistakeReview";
import { recordableBankScore } from "@/lib/questionBankMarks";
import type { BankQuestionRef, BankImage } from "@/lib/questionBankIndex";
import { saveGuidedMistakeMark, useStudy } from "./studyStorage";

type Question = Pick<BankQuestionRef,"id"|"ref"|"marks"|"sitting"|"paperCode"|"images"|"questionPdf"|"schemePdf">;
type Result = NonNullable<ReturnType<typeof saveGuidedMistakeMark>>;
const button = "inline-flex min-h-11 items-center rounded-lg bg-accent/15 px-4 text-sm font-semibold text-accent hover:bg-accent/25 focus-visible:outline-2 focus-visible:outline-accent";
const pilotLabel = "AQA GCSE Biology";

function Crops({ base, images, heading }: { base: string; images: BankImage[]; heading: string }) {
  return <div className="grid gap-2 rounded-xl bg-white p-2">
    {images.map(([key, width, height], i) => (
      // The image is an existing sized exam-board crop, not a new question.
      // eslint-disable-next-line @next/next/no-img-element
      <img key={key} src={base+key+".webp"} alt={heading+" "+(i+1)} width={width} height={height} className="h-auto max-w-full" />
    ))}
  </div>;
}

export function GuidedMistakeReview({ questions }: { questions: Question[] }) {
  const owner = useAccountOwner();
  return owner ? <ProfileGuidedMistakeReview key={owner} owner={owner} questions={questions}/> : null;
}
function ProfileGuidedMistakeReview({ questions, owner }: { questions: Question[]; owner: string }) {
  const { mistakes } = useStudy();
  const scores = useQuestionScores();
  const [session, setSession] = useState<string[]>();
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const eligible = questions.flatMap(question => {
    const m = mistakes.filter(item => exactBankItem(item.href) === question.id).sort((a,b)=>b.createdAt-a.createdAt)[0];
    const score = scores[question.id];
    if (m ? !mistakeIsDue(m, now) : !score || score.max !== question.marks || score.awarded >= score.max) return [];
    return [{ question, due: m?.dueAt ?? score?.at ?? 0 }];
  }).sort((a,b)=>a.due-b.due);
  const activeId = session?.[index];
  const question = questions.find(q => q.id === activeId);
  const done = session && index >= session.length;
  function start() {
    let minutes = 0;
    const ids: string[] = [];
    for (const {question: q} of eligible) {
      const estimate = Math.min(5, Math.max(1, Math.ceil(q.marks / 2)));
      if (minutes + estimate > 5) continue;
      ids.push(q.id); minutes += estimate;
      if (ids.length === 3 || minutes === 5) break;
    }
    setIndex(0); setSession(ids);
  }
  return <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
    <nav className="flex flex-wrap gap-x-4"><Link className="py-2 text-sm text-accent underline" href="/hub">Student Hub</Link><Link className="py-2 text-sm text-accent underline" href="/mistake-bank">Saved &amp; retries</Link></nav>
    <h1 className="mt-3 text-3xl font-bold">Five-minute Mistake Bank review</h1>
    <p className="mt-2 text-sm text-secondary">{pilotLabel} · Review questions you’ve already missed or saved as mistakes. No timer.</p>
    {!session ? <section className="mt-6 rounded-xl border border-[var(--surface-border)] p-4">
      <h2 className="font-bold">{eligible.length ? `${eligible.length} ${eligible.length === 1 ? "question" : "questions"} ready to retry` : "No Biology retries due right now"}</h2>
      {eligible.length > 0 ? <button type="button" className={button+" mt-3"} onClick={start}>Start review</button>
        : <p className="mt-2 text-sm text-secondary">Try a question in the <Link className="text-accent underline" href={pilotCoursePath+"/question-bank"}>Biology Question Bank</Link>, or open <Link className="text-accent underline" href="/mistake-bank">all saved retries</Link> for other subjects or manual notes.</p>}
    </section> : done ? <section className="mt-6 rounded-xl border border-[var(--surface-border)] p-4">
      <h2 className="font-bold">Review complete</h2>
      <p className="mt-2 text-sm text-secondary">Your marks and next review dates are in Saved &amp; retries.</p>
      <Link className={button+" mt-3"} href="/hub">Back to Student Hub</Link>
    </section> : question ? <Attempt key={question.id} question={question} position={index+1} total={session.length}
      onSave={value=>{const saved=saveGuidedMistakeMark(question.id,`Question ${question.ref} · ${question.sitting}`,question.ref,value,scores[question.id]); if(saved) writeQuestionScore(question.id,value,owner); return saved;}}
      onNext={()=>{setNow(Date.now());setIndex(index+1);}} /> : null}
  </div>;
}

function Attempt({ question, position, total, onSave, onNext }: { question: Question; position: number; total: number; onSave: (score: NonNullable<ReturnType<typeof recordableBankScore>>) => Result | undefined; onNext: () => void }) {
  const [revealed,setRevealed] = useState(false);
  const [answer,setAnswer] = useState("");
  const [input,setInput] = useState("");
  const [result,setResult] = useState<Result>();
  const [status,setStatus] = useState("");
  const last = result?.history.attempts.at(-1);
  const first = result?.history.original;
  return <section className="mt-6 space-y-4 rounded-xl border border-[var(--surface-border)] p-4" aria-labelledby="review-question">
    <p className="text-sm text-secondary">{position} of {total} · {question.sitting} · {question.paperCode}</p>
    <h2 id="review-question" className="text-lg font-bold">Question {question.ref} · {question.marks} {question.marks === 1 ? "mark" : "marks"}</h2>
    {question.images && <Crops base={question.images.base} images={[...question.images.stem,...question.images.question]} heading="Original question, image" />}
    <DocumentLink href={question.questionPdf} className="text-sm text-accent underline">Open original question paper (PDF)</DocumentLink>
    {!result && <label className="block text-sm font-semibold">Your answer (optional)
      <textarea className="mt-2 block min-h-24 w-full rounded-lg border border-[var(--surface-border)] bg-primary p-2" maxLength={8000}
        value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Write here or answer on paper." />
    </label>}
    {!revealed && <button type="button" className={button} onClick={()=>setRevealed(true)}>Show the mark scheme</button>}
    {revealed && <div className="space-y-3 border-t border-[var(--surface-border)] pt-3">
      <h3 className="font-semibold">Official mark scheme</h3>
      {question.images?.scheme.length ? <Crops base={question.images.base} images={question.images.scheme} heading="Mark scheme, image" /> : null}
      <DocumentLink href={question.schemePdf} className="text-sm text-accent underline">Open full mark scheme (PDF)</DocumentLink>
      {!result && <form onSubmit={e=>{
        e.preventDefault();
        const score = recordableBankScore(input,question.marks);
        const saved = score && onSave(score);
        if (saved) {setResult(saved);setStatus("");} else setStatus("Couldn’t save this retry. Check whether it’s still due or whether browser storage is available.");
      }} className="flex flex-wrap items-end gap-2">
        <label className="text-sm">Marks this time, out of {question.marks}
          <input value={input} onChange={e=>setInput(e.target.value)} type="number" min={0} max={question.marks} step={1} required className="mt-1 block min-h-11 w-24 rounded-lg border border-[var(--surface-border)] bg-primary px-2" />
        </label>
        <button type="submit" className={button}>Save retry mark</button>
      </form>}
    </div>}
    {status && <p role="status" className="text-sm text-secondary">{status}</p>}
    {result && last && <div className="space-y-3 border-t border-[var(--surface-border)] pt-3" aria-live="polite">
      <div className="grid grid-cols-2 gap-2 text-sm">
        <p>First mark: <strong>{first ? first.awarded+"/"+first.max : "Not recorded"}</strong></p>
        <p>New mark: <strong>{last.awarded}/{last.max}</strong></p>
      </div>
      <p className="text-sm text-secondary">{masteredReview(result.history) ? "Mastered. Two full marks on separate days; this question is no longer due." : last.awarded === last.max ? "Full marks. Check again in three days." : "Try again tomorrow."}</p>
      <button type="button" className={button} onClick={onNext}>{position===total ? "Finish review" : "Next question"}</button>
    </div>}
  </section>;
}
