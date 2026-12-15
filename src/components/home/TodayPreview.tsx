"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarCheck, RotateCcw, Target } from "lucide-react";
import { BankProgress } from "@/components/hub/BankProgress";
import { useQuestionScores } from "@/components/topical/questionScores";
import "@/app/hub/student-hub.css";

/** The Student Hub's Today page in brief: the student's own question-bank progress
 *  once they have marked something, else what it will show. */
export function TodayPreview() {
  const scores = useQuestionScores();
  const [now] = useState(() => Date.now());
  const started = Object.keys(scores).length > 0;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-bold text-foreground">{started ? "Pick up where you left off" : "Your Today page"}</h3>
        <Link href="/hub" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent hover:underline">Open the Student Hub <ArrowRight className="size-3.5" aria-hidden="true" /></Link>
      </div>
      {started ? (
        <div className="student-hub"><BankProgress subjects={[]} now={now} /></div>
      ) : (
        <div className="rounded-3xl border border-dashed border-white/15 p-4 sm:p-5">
          <p className="text-sm text-secondary">Mark a question and the Student Hub keeps score, in this browser (no account needed):</p>
          <ul className="mt-3 grid gap-2 text-sm text-foreground">
            <li className="flex gap-2"><Target className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" /> Your share of the marks in each subject, and your weakest topics</li>
            <li className="flex gap-2"><RotateCcw className="mt-0.5 size-4 shrink-0 text-brain" aria-hidden="true" /> The questions that dropped marks, ready to retry</li>
            <li className="flex gap-2"><CalendarCheck className="mt-0.5 size-4 shrink-0 text-diploma" aria-hidden="true" /> A daily challenge, your exam dates and a revision plan</li>
          </ul>
        </div>
      )}
    </div>
  );
}
