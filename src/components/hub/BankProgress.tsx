"use client";

import Link from "next/link";
import { ArrowRight, Bookmark, RotateCcw, Target } from "lucide-react";
import { useQuestionScores } from "@/components/topical/questionScores";
import { useSavedQuestionRefs } from "@/components/topical/savedQuestionRefs";
import { questionBankRoutes, questionIdPrefix, summariseBankScores, topicHref, topicScores, weakTopics, TOPIC_MIN_QUESTIONS, type BankTopicData, type TopicScore } from "@/lib/questionBankRoutes";
import { useBankTopicData } from "./bankTopicData";

/** The student's question-bank marking on the Today page: how each course is
 *  going, and a direct way back to the questions that dropped marks. */
export function BankProgress({ subjects, now }: { subjects: readonly { path: string }[]; now: number }) {
  const scores = useQuestionScores();
  const done = summariseBankScores(scores, now);
  // Pinned courses with a bank the student hasn't tried yet.
  const fresh = questionBankRoutes.filter(r => subjects.some(s => s.path === r.path) && !done.some(d => d.route.path === r.path));
  const topics = useBankTopicData(done.slice(0, 4).map(d => d.route.path));
  if (!done.length && !fresh.length) return null;
  return <section className="hub-card p-4 sm:p-5" aria-labelledby="hub-bank">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="hub-bank" className="font-bold">Question bank</h2>
      <span className="text-xs text-secondary">Marks you record in the question bank show up here.</span>
    </div>
    <ul className="mt-3 grid gap-2">
      {done.slice(0, 4).map(({ route, marked, awarded, max, retry, week }) => {
        const bank = route.path + "/question-bank";
        const percent = max ? Math.round(awarded / max * 100) : 0;
        return <li key={route.path} className="rounded-xl border border-[var(--surface-border)] p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <Link href={bank} className="min-w-0 font-semibold hover:underline">{route.name} <span className="text-xs font-normal text-secondary">· {route.level} · {route.board}</span></Link>
            <strong className="text-sm tabular-nums">{percent}%<span className="ml-1 text-xs font-normal text-secondary">of marks</span></strong>
          </div>
          <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[var(--surface-strong)]" aria-hidden="true">
            <span className="block h-full rounded-full bg-accent/80" style={{ width: `${percent}%` }} />
          </span>
          <p className="mt-2 text-xs text-secondary">{marked} {marked === 1 ? "question" : "questions"} marked{week ? ` · ${week} this week` : ""}</p>
          {topics[route.path] && <WeakestTopics path={route.path} data={topics[route.path]} topics={weakTopics(topicScores(route.path, scores, topics[route.path])).slice(0, 3)} />}
          <div className="mt-1 flex flex-wrap gap-x-4">
            {retry > 0 && <Link className="hub-link min-h-11" href={bank + "?progress=retry"}><RotateCcw className="size-3.5" aria-hidden="true" /> Retry {retry} that dropped marks</Link>}
            <Link className="hub-link min-h-11" href={bank + "?progress=unmarked"}>New questions <ArrowRight className="size-3.5" aria-hidden="true" /></Link>
          </div>
        </li>;
      })}
      {fresh.slice(0, Math.max(0, 4 - done.length)).map(route => <li key={route.path}>
        <Link href={route.path + "/question-bank"} className="flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-[var(--surface-border)] p-3 text-sm hover:border-accent">
          <Target className="size-4 shrink-0 text-accent" aria-hidden="true" />
          <span className="min-w-0 flex-1">Start the <strong>{route.name}</strong> question bank <span className="text-xs text-secondary">· {route.level}</span></span>
          <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
        </Link>
      </li>)}
    </ul>
  </section>;
}

/** The Hub's "Saved questions": what the student bookmarked in each question bank. */
export function SavedQuestions() {
  const saved = useSavedQuestionRefs();
  const routes = [...questionBankRoutes].sort((a, b) => b.path.length - a.path.length);
  const counts = new Map<string, number>();
  for (const id of saved) {
    const route = routes.find(r => id.startsWith(questionIdPrefix(r.path)));
    if (route) counts.set(route.path, (counts.get(route.path) ?? 0) + 1);
  }
  const listed = questionBankRoutes.filter(r => counts.has(r.path));
  if (!listed.length) return <section className="hub-card p-5 sm:p-6">
    <Bookmark className="size-5 text-accent" aria-hidden="true" />
    <p className="mt-3 text-sm text-secondary">Nothing saved yet. In a question bank, use the bookmark on any question to keep it here for later.</p>
    <ul className="mt-3 flex flex-wrap gap-x-4">{questionBankRoutes.filter(r => r.level === "A Level").map(r =>
      <li key={r.path}><Link className="hub-link min-h-11" href={r.path + "/question-bank"}>{r.name} <ArrowRight className="size-3.5" aria-hidden="true" /></Link></li>)}</ul>
  </section>;
  return <ul className="grid gap-2 sm:grid-cols-2">{listed.map(r => <li key={r.path}>
    <Link href={r.path + "/question-bank?saved=1"} className="hub-card flex min-h-11 items-center gap-3 p-4 hover:border-accent">
      <Bookmark className="size-5 shrink-0 text-accent" aria-hidden="true" />
      <span className="min-w-0 flex-1"><strong className="block text-sm">{r.name}</strong><span className="text-xs text-secondary">{r.level} · {r.board}</span></span>
      <strong className="tabular-nums">{counts.get(r.path)}</strong>
      <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
    </Link>
  </li>)}</ul>;
}

const percent = (t: Pick<TopicScore, "awarded" | "max">) => Math.round(t.awarded / t.max * 100);

function WeakestTopics({ path, data, topics }: { path: string; data: BankTopicData; topics: TopicScore[] }) {
  if (!topics.length) return null;
  return <div className="mt-2">
    <p className="text-[11px] font-bold uppercase tracking-[.14em] text-secondary">Weakest topics</p>
    <ul className="mt-1 grid gap-1">{topics.map(t => <li key={t.code}>
      <Link href={topicHref(path, t.code, false, data)} className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm hover:bg-[var(--surface-strong)]">
        <span className="min-w-0 flex-1 truncate">{t.title}</span>
        <strong className="tabular-nums">{percent(t)}%</strong>
        <ArrowRight className="size-3.5 shrink-0 text-accent" aria-hidden="true" /><span className="sr-only">Practise this topic</span>
      </Link>
    </li>)}</ul>
  </div>;
}

/** The Progress page's view of the question bank: every topic the student has
 *  marked questions in, per course, weakest first. */
export function BankTopicBreakdown() {
  const scores = useQuestionScores();
  const courses = summariseBankScores(scores, 0);
  const topics = useBankTopicData(courses.map(c => c.route.path));
  if (!courses.length) return null;
  return <section className="hub-card mt-4 p-4 sm:p-6" aria-labelledby="bank-topics">
    <h3 id="bank-topics" className="font-bold">Topics from the question bank</h3>
    <p className="mt-1 text-xs text-secondary">Your share of the marks in each topic you’ve marked questions in, weakest first. A topic needs {TOPIC_MIN_QUESTIONS} marked questions before it counts as weak.</p>
    {courses.map(({ route }) => {
      const data = topics[route.path];
      const list = data ? topicScores(route.path, scores, data) : [];
      return <div key={route.path} className="mt-4">
        <h4 className="text-sm font-semibold">{route.name} <span className="text-xs font-normal text-secondary">· {route.level} · {route.board}</span></h4>
        {!data ? <p className="mt-2 text-xs text-secondary">Loading topics…</p> : <ul className="mt-2 grid gap-1.5">{list.map(t => {
          const p = percent(t), judged = t.questions >= TOPIC_MIN_QUESTIONS;
          return <li key={t.code} className="grid items-center gap-x-3 gap-y-1 rounded-xl border border-[var(--surface-border)] px-3 py-2 text-sm sm:grid-cols-[minmax(0,1fr)_9rem_8.5rem]">
            <span className="min-w-0">{t.title}
              <span className="block text-xs text-secondary">{t.questions} {t.questions === 1 ? "question" : "questions"} · {t.awarded}/{t.max} marks{judged ? "" : " · mark one more to judge"}</span></span>
            <span className="flex items-center gap-2"><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-strong)]" aria-hidden="true">
              <span className={`block h-full rounded-full ${judged && p < 50 ? "bg-brain" : "bg-accent/80"}`} style={{ width: `${p}%` }} /></span>
              <strong className="w-9 text-right tabular-nums">{p}%</strong></span>
            <span className="flex flex-wrap gap-x-3">
              <Link className="hub-link min-h-11" href={topicHref(route.path, t.code, false, data)}>Practise</Link>
              {t.retry > 0 && <Link className="hub-link min-h-11" href={topicHref(route.path, t.code, true, data)}>Retry {t.retry}</Link>}
            </span>
          </li>;
        })}</ul>}
      </div>;
    })}
  </section>;
}
