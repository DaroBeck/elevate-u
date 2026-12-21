"use client";

import { useEffect, useState } from "react";
import { checklistChange, subjectPaperProgress, type SubjectPaperProgress } from "@/lib/paperChecklist";
import { readPaperScoreHistory } from "@/lib/paperScoreHistory";
import { scoresByAttemptMode } from "@/lib/paperScoreTrends";
import type { StudySubject } from "@/lib/studyWorkspace";

export function useSubjectPaperProgress(subjects: readonly StudySubject[], trends: boolean | "history" = false) {
  const keys = subjects.map(s => s.path.slice(1)).sort().join(",");
  const [progress, setProgress] = useState<Record<string, SubjectPaperProgress>>({});
  const [trendProgress, setTrendProgress] = useState<Record<string, SubjectPaperProgress>>({});
  useEffect(() => {
    const refresh = () => {
      try {
        const next = subjectPaperProgress(window.localStorage, keys ? keys.split(",") : [], Date.now());
        if (trends) {
          const summaries = Object.fromEntries(Object.entries(next).map(([archive, result]) => [
            archive, { ...result, scores: (() => {
              const history = readPaperScoreHistory(window.localStorage, archive);
              if (trends !== "history") return scoresByAttemptMode(result.scores, history);
              return result.scores.flatMap(score => {
                const attempts = Object.hasOwn(history, score.key) ? history[score.key] : [];
                return attempts.length ? attempts.map(attempt => ({
                  ...score, value: attempt.value, mode: attempt.mode, at: attempt.at || undefined,
                })) : [score];
              });
            })() },
          ]));
          setTrendProgress(previous => JSON.stringify(previous) === JSON.stringify(summaries) ? previous : summaries);
        } else {
          setProgress(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
        }
      } catch { /* Revision links still work if storage is disabled. */ }
    };
    const frame = requestAnimationFrame(refresh);
    const timer = window.setInterval(refresh, 5000);
    window.addEventListener(checklistChange, refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(timer);
      window.removeEventListener(checklistChange, refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [keys, trends]);
  return trends ? trendProgress : progress;
}
