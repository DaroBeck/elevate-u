"use client";

import type { ReactNode } from "react";
import { setTimerUi } from "./studyTimerStore";

/** Opens the study timer in the header, wherever the student is. */
export function OpenTimerButton({ className, children, tab = "timer" }: { className?: string; children: ReactNode; tab?: "timer" | "groups" | "boards" | "insights" }) {
  return <button type="button" className={className} onClick={() => setTimerUi({ open: true, tab })}>{children}</button>;
}
