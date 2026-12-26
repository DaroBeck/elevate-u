"use client";

import { useAccountOwner } from "@/components/auth/AccountStatus";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Eye, RotateCcw } from "lucide-react";
import type { BankImage } from "@/lib/questionBankIndex";
import { useQuestionScores, writeQuestionScore } from "@/components/topical/questionScores";
import styles from "@/components/topical/QuestionBankFoundation.module.css";

type Props = {
  id: string; marks: number; base: string; question: BankImage; scheme: BankImage[];
  source: string; course: string; bankHref: string; topicHref: string;
};

const QUESTION_WIDTH = 1060;
const SCHEME_WIDTH = 1550;

/** One real past-paper question on the home page: try it, open the mark scheme,
 *  record a mark. The mark is the question bank's own, so it shows on the Today page. */
export function SampleQuestionCard({ id, marks, base, question, scheme, source, course, bankHref, topicHref }: Props) {
  const owner = useAccountOwner();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("");
  const scores = useQuestionScores();
  const scored = scores[id];
  const crop = ([key, w, h]: BankImage, full: number, alt: string) => (
    // Plain images: crops are already sized WebP files served from storage.
    // eslint-disable-next-line @next/next/no-img-element
    <img key={key} src={`${base}${key}.webp`} width={w} height={h} decoding="async" alt={alt}
      style={{ width: `${Math.min(100, (w / full) * 100)}%` }} />
  );
  return (
    <div className="rounded-3xl border border-white/10 bg-white/5 p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-foreground">{course}</p>
        <p className="text-xs text-secondary">{source} · {marks} marks</p>
      </div>
      <div className={`${styles.sheet} mt-3`}>{crop(question, QUESTION_WIDTH, `Past paper question: ${source}`)}</div>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-white hover:bg-accent/90">
          <Eye className="size-4" aria-hidden="true" /> Show the mark scheme
        </button>
      ) : (
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-diploma">Mark scheme</p>
          <div className={`${styles.sheet} mt-2 space-y-1`}>{scheme.map((img, i) => crop(img, SCHEME_WIDTH, i ? "" : `Mark scheme: ${source}`))}</div>
          <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="How many marks did you get?">
            <span className="mr-1 text-sm text-secondary">Your mark:</span>
            {Array.from({ length: marks + 1 }, (_, n) => (
              <button key={n} type="button" aria-pressed={scored?.awarded === n}
                disabled={!owner} onClick={() => setStatus(writeQuestionScore(id, { awarded: n, max: marks, method: "self" }, owner) ? "" : "Your mark could not be saved in this browser.")}
                className={`min-h-11 min-w-11 rounded-full border px-3 text-sm font-semibold ${scored?.awarded === n ? "border-accent bg-accent text-white" : "border-white/20 text-foreground hover:border-accent"}`}>
                {n}
              </button>
            ))}
          </div>
          {status && <p role="alert" className="mt-2 text-xs text-secondary">{status}</p>}
          {scored && (
            <p className="mt-3 flex items-center gap-2 text-sm text-secondary">
              {scored.awarded === scored.max ? <Check className="size-4 text-accent" aria-hidden="true" /> : <RotateCcw className="size-4 text-brain" aria-hidden="true" />}
              {scored.awarded === scored.max ? "Full marks. " : "Saved for a retry. "}
              <span>It&apos;s on your <Link href="/hub" className="text-accent hover:underline">Today page</Link>.</span>
            </p>
          )}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-x-5 border-t border-white/10 pt-3 text-sm">
        <Link href={topicHref} className="inline-flex min-h-11 items-center gap-1 font-medium text-accent hover:underline">More on this topic <ArrowRight className="size-3.5" aria-hidden="true" /></Link>
        <Link href={bankHref} className="inline-flex min-h-11 items-center gap-1 text-secondary hover:text-accent">The whole question bank</Link>
      </div>
    </div>
  );
}
