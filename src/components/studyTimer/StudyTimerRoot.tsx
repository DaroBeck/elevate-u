"use client";

import { SessionSummary } from "./SessionSummary";
import { StudyDrawer } from "./StudyDrawer";
import { useTimerTicker } from "./useStudyTimer";

/** Mounted once: keeps the timer moving and shows the study panel and summary. */
export function StudyTimerRoot() {
  useTimerTicker();
  return <><StudyDrawer /><SessionSummary /></>;
}
