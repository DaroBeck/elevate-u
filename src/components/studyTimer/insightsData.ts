"use client";

import { useMemo } from "react";
import { useHubActivity } from "@/components/hub/hubActivityStorage";
import { useQuestionScores } from "@/components/topical/questionScores";
import { sampleActivity, sampleWeakTopics, startOfDay } from "@/lib/studyTimer";
import { useSampleInsights } from "./studyTimerStore";

/** Your study activity, with invented history mixed in while samples are on. */
export function useInsightRows(now: number) {
  const real = useHubActivity();
  const choice = useSampleInsights();
  const hasOwn = real.some(r => r.kind === "focus" || r.kind === "paper");
  const samples = choice ?? !hasOwn;
  const day = startOfDay(now);
  const rows = useMemo(() => samples ? [...real, ...sampleActivity(day)] : real, [real, samples, day]);
  return { rows, samples };
}

/** Marks from the Question Bank, with invented marks while samples are on. */
export function useMarks(samples: boolean) {
  const scores = useQuestionScores();
  return useMemo(() => {
    const list = Object.values(scores);
    let awarded = list.reduce((n, s) => n + s.awarded, 0), max = list.reduce((n, s) => n + s.max, 0), count = list.length;
    if (samples) { awarded += 834; max += 1232; count += 370; }
    const wrong = list.filter(s => s.awarded < s.max).length;
    return { awarded, max, count, wrong, pct: max ? Math.round(awarded / max * 100) : 0, weak: samples ? sampleWeakTopics : [] };
  }, [scores, samples]);
}
