"use client";

import { MathText } from "@/components/shared/MathText";

import { Check, ChevronDown, Lock, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { submitMasteryAnswer, type AnswerResult } from "@/app/staff/actions";
import {
  flattenPages,
  subtopicQuestionIds,
  type PublicMastery,
  type PublicQuestion,
  type Subtopic,
} from "@/lib/mastery";
import { canDownloadNotes, TIER_LABELS, TIER_RANK, type MembershipTier } from "@/lib/membership";
import { ContentBlocks } from "@/components/subjects/ContentBlocks";

type Target = { level: string; subjectSlug: string; boardCode: string };

export function MasteryView({
  mastery,
  tier,
  lockedCount,
  nextTier,
  target,
  initialCorrectIds,
  initialXp,
  signedIn,
}: {
  mastery: PublicMastery;
  tier: MembershipTier;
  lockedCount: number;
  nextTier: MembershipTier | null;
  target: Target;
  initialCorrectIds: string[];
  initialXp: number;
  signedIn: boolean;
}) {
  const flat = useMemo(() => flattenPages(mastery), [mastery]);
  const [selected, setSelected] = useState(0);
  const [openTopics, setOpenTopics] = useState<Set<string>>(
    () => new Set(mastery.topics.map((t) => t.id)),
  );
  const [openSubs, setOpenSubs] = useState<Set<string>>(
    () => new Set(mastery.topics.flatMap((t) => t.subtopics.map((s) => s.id))),
  );
  const [correctIds, setCorrectIds] = useState<Set<string>>(
    () => new Set(initialCorrectIds),
  );
  const [xp, setXp] = useState(initialXp);
  const [answers, setAnswers] = useState<
    Record<string, { response: string; result: AnswerResult }>
  >({});

  // Novice and Master get unlimited retries; free gets a single attempt.
  const canRetry = TIER_RANK[tier] >= TIER_RANK.novice;
  const current = flat[selected];

  function toggleTopic(id: string) {
    setOpenTopics((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function toggleSub(id: string) {
    setOpenSubs((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function answer(question: PublicQuestion, response: string) {
    const result = await submitMasteryAnswer({
      ...target,
      questionId: question.id,
      response,
    });
    if (!result.ok) return;
    setAnswers((a) => ({ ...a, [question.id]: { response, result } }));
    if (result.correct) {
      setCorrectIds((prev) => new Set(prev).add(question.id));
      if (result.xpAwarded) setXp((x) => x + result.xpAwarded);
    }
  }

  function retry(questionId: string) {
    setAnswers((a) => {
      const next = { ...a };
      delete next[questionId];
      return next;
    });
  }

  function subtopicPct(sub: Subtopic<PublicQuestion>) {
    const ids = subtopicQuestionIds(sub);
    if (ids.length === 0) return null;
    const done = ids.filter((id) => correctIds.has(id)).length;
    return Math.round((done / ids.length) * 100);
  }

  if (flat.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center">
        <p className="text-sm text-secondary">
          Subject Mastery is being built for this subject — check back soon.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-accent/15 px-4 py-1.5 text-sm font-semibold text-accent">
          <Sparkles className="size-4" aria-hidden="true" />
          {xp} XP
        </span>
        <Link
          href="/leaderboard"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
        >
          View leaderboard
        </Link>
      </div>

      {!signedIn && (
        <p className="mt-3 rounded-xl border border-gold/30 bg-gold/5 px-4 py-2.5 text-sm text-secondary">
          <Link href="/sign-in" className="font-semibold text-accent hover:underline">
            Sign in
          </Link>{" "}
          to earn XP, track mastery and climb the leaderboard.
        </p>
      )}

      {lockedCount > 0 && nextTier && (
        <Link
          href="/memberships"
          className="mt-3 flex items-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-sm text-secondary transition-colors hover:bg-accent/15"
        >
          <Lock className="size-4 shrink-0 text-accent" aria-hidden="true" />
          <span>
            <span className="font-semibold text-foreground">
              +{lockedCount} more question{lockedCount === 1 ? "" : "s"}
            </span>{" "}
            for this subject with {TIER_LABELS[nextTier]} membership
            {canDownloadNotes(tier) ? "" : " — plus unlimited retries"}.
          </span>
        </Link>
      )}

      <div className="mt-5 grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-2">
            {mastery.topics.map((topic) => {
              const open = openTopics.has(topic.id);
              return (
                <div key={topic.id} className="mb-1 last:mb-0">
                  <button
                    type="button"
                    onClick={() => toggleTopic(topic.id)}
                    aria-expanded={open}
                    className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-foreground hover:bg-white/5 transition-colors"
                  >
                    <span>{topic.title}</span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-secondary transition-transform ${open ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  {open &&
                    topic.subtopics.map((subtopic) => {
                      const pct = subtopicPct(subtopic);
                      const subOpen = openSubs.has(subtopic.id);
                      return (
                        <div key={subtopic.id} className="mb-1 pl-2">
                          <button
                            type="button"
                            onClick={() => toggleSub(subtopic.id)}
                            aria-expanded={subOpen}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left hover:bg-white/5 transition-colors"
                          >
                            {pct !== null && <Ring pct={pct} />}
                            <span className="flex-1 text-xs font-semibold uppercase tracking-wider text-secondary/80">
                              {subtopic.title}
                            </span>
                            <ChevronDown
                              className={`size-3.5 shrink-0 text-secondary transition-transform ${subOpen ? "rotate-180" : ""}`}
                              aria-hidden="true"
                            />
                          </button>
                          {subOpen && (
                          <ul className="space-y-0.5 border-l border-white/10 pl-2">
                            {subtopic.pages.map((page) => {
                              const entry = flat.find((f) => f.page === page)!;
                              const isActive = entry.globalIndex === selected;
                              return (
                                <li key={page.id}>
                                  <button
                                    type="button"
                                    onClick={() => setSelected(entry.globalIndex)}
                                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                                      isActive
                                        ? "bg-accent/15 font-medium text-accent"
                                        : "text-secondary hover:bg-white/5 hover:text-foreground"
                                    }`}
                                  >
                                    <span className="truncate">{page.title}</span>
                                    <span className="shrink-0 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-secondary">
                                      {page.type}
                                    </span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                          )}
                        </div>
                      );
                    })}
                </div>
              );
            })}
          </div>
        </aside>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary/80">
            {current.topic.title} · {current.subtopic.title}
          </p>
          <h2 className="mt-1 text-2xl font-bold text-foreground">
            {current.page.title}
          </h2>

          {current.page.items.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-white/10 bg-white/5 px-6 py-10 text-center text-sm text-secondary">
              This page is empty.
            </p>
          ) : (
            <div className="mt-5 space-y-5">
              {(() => {
                let qn = 0;
                return current.page.items.map((item, i) => {
                  if (item.kind === "note") {
                    return (
                      <div key={`n${i}`}>
                        <ContentBlocks blocks={[item.block]} />
                      </div>
                    );
                  }
                  qn += 1;
                  const q = item.question;
                  return (
                    <QuestionCard
                      key={q.id}
                      index={qn}
                      question={q}
                      answered={answers[q.id]}
                      canRetry={canRetry}
                      onAnswer={(response) => answer(q, response)}
                      onRetry={() => retry(q.id)}
                    />
                  );
                });
              })()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function QuestionCard({
  index,
  question,
  answered,
  canRetry,
  onAnswer,
  onRetry,
}: {
  index: number;
  question: PublicQuestion;
  answered?: { response: string; result: AnswerResult };
  canRetry: boolean;
  onAnswer: (response: string) => void;
  onRetry: () => void;
}) {
  const [text, setText] = useState("");
  const result = answered?.result;

  const typeLabel =
    question.type === "mcq"
      ? "Multiple choice"
      : question.type === "gap"
        ? "Fill the gap"
        : "Short answer";

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
      <div className="flex items-center gap-2 text-xs">
        <span className="font-semibold uppercase tracking-wider text-brain">
          Q{index}
        </span>
        <span className="text-secondary">{typeLabel}</span>
        {question.tier !== "free" && (
          <span className="rounded-full bg-gold/15 px-2 py-0.5 font-semibold uppercase text-gold">
            {question.tier}
          </span>
        )}
      </div>
      <p className="mt-2 font-semibold text-foreground"><MathText text={question.prompt}/></p>

      {question.type === "mcq" ? (
        <div className="mt-3 grid gap-2">
          {question.options.map((opt) => {
            const isChosen = answered?.response === opt.id;
            const isCorrect = result?.correctOptionId === opt.id;
            let cls =
              "border-white/15 text-secondary hover:border-accent hover:text-foreground";
            if (result) {
              if (isCorrect) cls = "border-green-400/60 bg-green-400/10 text-foreground";
              else if (isChosen) cls = "border-red-400/60 bg-red-400/10 text-foreground";
              else cls = "border-white/10 text-secondary/60";
            }
            return (
              <button
                key={opt.id}
                type="button"
                disabled={Boolean(result)}
                onClick={() => onAnswer(opt.id)}
                className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${cls}`}
              >
                <span><MathText text={opt.text}/></span>
                {result && isCorrect && (
                  <Check className="size-4 shrink-0 text-green-400" aria-hidden="true" />
                )}
                {result && isChosen && !isCorrect && (
                  <X className="size-4 shrink-0 text-red-400" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {question.type === "gap" ? (
            <input
              value={result ? answered!.response : text}
              onChange={(e) => setText(e.target.value)}
              disabled={Boolean(result)}
              placeholder="Type your answer"
              className={`flex-1 rounded-xl border px-4 py-3 text-sm text-foreground focus:outline-none ${
                result
                  ? result.correct
                    ? "border-green-400/60 bg-green-400/10"
                    : "border-red-400/60 bg-red-400/10"
                  : "border-white/15 bg-primary focus:border-accent"
              }`}
            />
          ) : (
            <textarea
              value={result ? answered!.response : text}
              onChange={(e) => setText(e.target.value)}
              disabled={Boolean(result)}
              rows={2}
              placeholder="Type your answer"
              className={`w-full rounded-xl border px-4 py-3 text-sm text-foreground focus:outline-none ${
                result
                  ? result.correct
                    ? "border-green-400/60 bg-green-400/10"
                    : "border-red-400/60 bg-red-400/10"
                  : "border-white/15 bg-primary focus:border-accent"
              }`}
            />
          )}
          {!result && (
            <button
              type="button"
              onClick={() => text.trim() && onAnswer(text)}
              className="rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-primary hover:bg-accent/90 transition-colors"
            >
              Check
            </button>
          )}
        </div>
      )}

      {result && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          {result.correct ? (
            <span className="font-semibold text-green-400">
              Correct{result.xpAwarded ? ` · +${result.xpAwarded} XP` : ""}
            </span>
          ) : (
            <>
              <span className="font-semibold text-red-400">Not quite.</span>
              {result.acceptedAnswer && (
                <span className="text-secondary">
                  Answer: <span className="text-foreground"><MathText text={result.acceptedAnswer}/></span>
                </span>
              )}
              {canRetry ? (
                <button
                  type="button"
                  onClick={() => {
                    setText("");
                    onRetry();
                  }}
                  className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
                >
                  Try again
                </button>
              ) : (
                <Link
                  href="/memberships"
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-secondary hover:border-accent hover:text-accent transition-colors"
                >
                  <Lock className="size-3" aria-hidden="true" />
                  Unlimited retries with Novice
                </Link>
              )}
            </>
          )}
          {result.explanation && (
            <p className="w-full text-secondary"><MathText text={result.explanation}/></p>
          )}
        </div>
      )}
    </div>
  );
}

function Ring({ pct }: { pct: number }) {
  const r = 8;
  const c = 2 * Math.PI * r;
  const off = c - (pct / 100) * c;
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" className="shrink-0" aria-hidden="true">
      <circle cx="11" cy="11" r={r} fill="none" stroke="currentColor" strokeWidth="3" className="text-white/10" />
      <circle
        cx="11"
        cy="11"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeDasharray={c}
        strokeDashoffset={off}
        strokeLinecap="round"
        transform="rotate(-90 11 11)"
        className={pct >= 100 ? "text-green-400" : "text-accent"}
      />
    </svg>
  );
}
