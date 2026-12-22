"use client";

import { useProtectedPapers } from "./useProtectedPapers";
import { isProtectedMistake } from "@/lib/protectedPapers";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAccountOwner } from "@/components/auth/AccountStatus";
import { cleanQuestionHref } from "@/lib/cleanRetry";
import { paperQuestionTarget } from "@/lib/paperQuestionRetry";
import { exactBankItem, exactMistakeKey } from "@/lib/savedRevision";
import { mistakeIsDue, type Mistake } from "@/lib/studyWorkspace";
import { selectWeakSpots, weakSpotMinutes, weakSpotsBudget } from "@/lib/weakSpots";
import { PaperQuestionRetry } from "./PaperQuestionRetry";
import { reviewStudyMistake } from "./studyStorage";

type Item = { id: string; minutes: number };
type Session = { items: Item[]; index: number; reviewed: number };
type Score = { max: number };
const action = "inline-flex min-h-11 items-center rounded-lg bg-accent/15 px-3 text-sm font-semibold text-accent hover:bg-accent/25";
const secondary = "inline-flex min-h-11 items-center rounded-lg border border-[var(--surface-border)] px-3 text-sm hover:bg-accent/10";
const sessionKey = (owner: string) => "elevateu:weak-spots:v1:" + owner;
function readSession(owner: string): Session | undefined {
  try {
    const value = JSON.parse(sessionStorage.getItem(sessionKey(owner)) || "null") as Session | null;
    if (!value || !Array.isArray(value.items) || !value.items.length || value.items.length > 5 ||
        !value.items.every(item => item && typeof item.id === "string" && /^[a-z0-9-]{1,80}$/i.test(item.id) &&
          Number.isInteger(item.minutes) && item.minutes >= 3 && item.minutes <= weakSpotsBudget) ||
        new Set(value.items.map(item => item.id)).size !== value.items.length ||
        value.items.reduce((sum, item) => sum + item.minutes, 0) > weakSpotsBudget ||
        !Number.isInteger(value.index) || value.index < 0 || value.index > value.items.length ||
        !Number.isInteger(value.reviewed) || value.reviewed < 0 || value.reviewed > value.index) return;
    return value;
  } catch { return; }
}

function makePlan(mistakes: readonly Mistake[], scores: Readonly<Record<string, Score>>, now: number) {
  const identities = new Set<string>();
  // Respect the newest record when older imports contain a duplicate with a stale due date.
  const candidates = [...mistakes].sort((a, b) => b.createdAt - a.createdAt).flatMap(mistake => {
    const paper = paperQuestionTarget(mistake);
    const bankItem = exactBankItem(mistake.href);
    const key = exactMistakeKey(mistake);
    const href = cleanQuestionHref(mistake.href);
    const subject = (paper?.course ?? href)?.split("/")[2] || mistake.subject.trim().toLowerCase();
    if (!key || !(paper || href) || !subject || identities.has(key)) return [];
    identities.add(key);
    if (!mistakeIsDue(mistake, now)) return [];
    return [{
      id: mistake.id, key, subject, dueAt: mistake.dueAt,
      minutes: weakSpotMinutes(mistake.guidedReview?.original?.max ?? (bankItem ? scores[bankItem]?.max : undefined)),
    }];
  });
  return selectWeakSpots(candidates, now);
}

export function WeakSpotsSession(props: { mistakes: readonly Mistake[]; scores: Readonly<Record<string, Score>>; now: number }) {
  const owner = useAccountOwner();
  return owner ? <SessionPanel key={owner} owner={owner} {...props} /> : null;
}

function SessionPanel({ owner, mistakes, scores, now }: { owner: string; mistakes: readonly Mistake[]; scores: Readonly<Record<string, Score>>; now: number }) {
  const [session, setSession] = useState<Session>();
  const [status, setStatus] = useState("");
  const [clock, setClock] = useState(now);
  const asOf = Math.max(now, clock);
  const protectedPapers = useProtectedPapers(owner);
  const [includeProtected,setIncludeProtected]=useState(false);
  const available = includeProtected ? mistakes : mistakes.filter(m=>!isProtectedMistake(protectedPapers,m));
  const plan = makePlan(available, scores, asOf);
  useEffect(() => {
    const frame = requestAnimationFrame(() => { setSession(readSession(owner)); setClock(Date.now()); });
    return () => cancelAnimationFrame(frame);
  }, [owner]);
  function save(next?: Session) {
    setSession(next);
    setClock(Date.now());
    setStatus("");
    try {
      if (next) sessionStorage.setItem(sessionKey(owner), JSON.stringify(next));
      else sessionStorage.removeItem(sessionKey(owner));
    } catch { /* Keep working in this view if storage is disabled. */ }
  }
  const slot = session?.items[session.index];
  const current = slot && mistakes.find(item => item.id === slot.id);
  const paper = current && paperQuestionTarget(current);
  const href = current && cleanQuestionHref(current.href);
  function next(reviewed: boolean) {
    if (session) save({ ...session, index: session.index + 1, reviewed: session.reviewed + Number(reviewed) });
  }
  function rate(gotIt: boolean) {
    if (!current || !reviewStudyMistake(current.id, gotIt)) {
      setStatus("Couldn’t update this retry. You can skip it without changing its due date.");
      return;
    }
    next(true);
  }
  return <section aria-labelledby="weak-spots-heading" className="space-y-3 rounded-xl border border-[var(--surface-border)] bg-[var(--surface)] p-4 sm:p-5">
    <div>
      <h2 id="weak-spots-heading" className="font-bold">Weak spots</h2>
      <p className="mt-1 text-sm text-secondary">A short mix of due questions from your Mistake Bank. Nothing extra to fill the time.</p>
    </div>
    {!session ? <>
      {protectedPapers.length>0 && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={includeProtected} onChange={e=>setIncludeProtected(e.target.checked)}/> Include questions from reserved mocks</label>}
      {plan.items.length ? <>
        <p className="text-sm">{plan.items.length} {plan.items.length === 1 ? "question" : "questions"} · {new Set(plan.items.map(item => item.subject)).size} {new Set(plan.items.map(item => item.subject)).size === 1 ? "subject" : "subjects"} · about {plan.minutes} min</p>
        <button type="button" className={action} onClick={() => {
          const fresh = makePlan(available, scores, Date.now());
          if (fresh.items.length) save({ items: fresh.items.map(({id, minutes}) => ({id, minutes})), index: 0, reviewed: 0 });
        }}>I have 15 minutes</button>
      </> : <p className="text-sm text-secondary">No due questions with an exact question link that fit 15 minutes. Your other retries are still below.</p>}
    </> : !slot ? <>
      <p aria-live="polite" className="text-sm">Session finished. {session.reviewed} of {session.items.length} {session.items.length === 1 ? "question" : "questions"} reviewed. Skipped questions keep their due dates.</p>
      <button type="button" className={secondary} onClick={() => save()}>Close session</button>
    </> : <>
      <div aria-live="polite">
        <p className="text-xs font-semibold text-accent">Question {session.index + 1} of {session.items.length} · about {slot.minutes} min</p>
        {current && (includeProtected || !isProtectedMistake(protectedPapers,current)) && <><h3 className="mt-1 break-words font-semibold">{current.title}</h3>{current.subject && <p className="text-sm text-secondary">{current.subject}</p>}</>}
      </div>
      {!current ? <p className="text-sm text-secondary">This question is no longer in your Mistake Bank.</p>
        : !includeProtected && isProtectedMistake(protectedPapers,current) ? <div className="flex flex-wrap items-center gap-2"><p className="text-sm">This question belongs to a reserved mock.</p><button type="button" className={secondary} onClick={()=>setIncludeProtected(true)}>Reveal anyway</button></div>
        : !mistakeIsDue(current, asOf) ? <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-secondary">This question has already been reviewed or rescheduled.</p>
          <button type="button" onClick={() => next(true)} className={action}>Continue</button>
        </div>
        : paper ? <PaperQuestionRetry key={current.id} mistake={current} onRated={() => next(true)} />
        : href ? <>
          <p className="text-sm text-secondary">Open a clean attempt, then use Back to return to this session and record how it went.</p>
          <div className="flex flex-wrap gap-2">
            <Link href={href} className={action}>Open question</Link>
            <button type="button" className={secondary} onClick={() => rate(false)}>Not yet</button>
            <button type="button" className={secondary} onClick={() => rate(true)}>Got it</button>
          </div>
        </> : <p className="text-sm text-secondary">This question no longer has an exact retry link.</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={secondary} onClick={() => next(false)}>Skip</button>
        <button type="button" className={secondary} onClick={() => save({...session, index: session.items.length})}>End session</button>
      </div>
    </>}
    {status && <p role="status" className="text-sm text-secondary">{status}</p>}
  </section>;
}
