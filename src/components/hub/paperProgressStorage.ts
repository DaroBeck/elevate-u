"use client";

import { useEffect, useState } from "react";
import { checklistChange, subjectPaperProgress, type SubjectPaperProgress } from "@/lib/paperChecklist";
import type { StudySubject } from "@/lib/studyWorkspace";

export function useSubjectPaperProgress(subjects: readonly StudySubject[]) {
  const keys = subjects.map(s => s.path.slice(1)).sort().join(",");
  const [progress, setProgress] = useState<Record<string, SubjectPaperProgress>>({});
  useEffect(() => {
    const refresh = () => {
      try {
        const next = subjectPaperProgress(window.localStorage, keys ? keys.split(",") : [], Date.now());
        setProgress(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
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
  }, [keys]);
  return progress;
}
