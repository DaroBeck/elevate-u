"use client";

import { useSyncExternalStore } from "react";
import { highlighterColours, penColours, type HighlighterColour, type PenColour } from "@/lib/notebookHandwriting";

export type Paper = "plain" | "lined" | "grid" | "dots";
export type StudioPrefs = {
  classic: boolean; paper: Paper; pages: Record<string, Paper>; penOnly: boolean; side: boolean; full: boolean;
  penColour: PenColour; penSize: number; hlColour: HighlighterColour; hlSize: number; eraserSize: number;
};
// Device-only, like the rest of the notebook.
const key = "elevateu:notebook-studio:v1";
const event = "elevateu:notebook-studio-change";
export const defaultStudioPrefs: StudioPrefs = {
  classic: false, paper: "lined", pages: {}, penOnly: false, side: true, full: false,
  penColour: "ink", penSize: 3.5, hlColour: "yellow", hlSize: 18, eraserSize: 22,
};
const papers: Paper[] = ["plain", "lined", "grid", "dots"];
const num = (v: unknown, lo: number, hi: number, d: number) => typeof v === "number" && v >= lo && v <= hi ? v : d;

let lastRaw: string | null | undefined, last = defaultStudioPrefs;
function read(): StudioPrefs {
  let raw: string | null = null;
  try { raw = localStorage.getItem(key); } catch { return last; }
  if (raw === lastRaw) return last;
  lastRaw = raw;
  try {
    const v = raw ? JSON.parse(raw) : {};
    const pages: Record<string, Paper> = {};
    if (v.pages && typeof v.pages === "object") for (const [id, p] of Object.entries(v.pages).slice(-300)) if (/^[A-Za-z0-9-]{1,60}$/.test(id) && papers.includes(p as Paper)) pages[id] = p as Paper;
    last = {
      classic: v.classic === true, paper: papers.includes(v.paper) ? v.paper : "lined", pages, penOnly: v.penOnly === true,
      side: v.side !== false, full: v.full === true,
      penColour: Object.hasOwn(penColours, v.penColour) ? v.penColour : "ink", penSize: num(v.penSize, 1, 12, 3.5),
      hlColour: Object.hasOwn(highlighterColours, v.hlColour) ? v.hlColour : "yellow", hlSize: num(v.hlSize, 8, 40, 18),
      eraserSize: num(v.eraserSize, 8, 60, 22),
    };
  } catch { last = defaultStudioPrefs; }
  return last;
}
function subscribe(fn: () => void) {
  const storage = (e: StorageEvent) => { if (e.key === key || e.key === null) fn(); };
  window.addEventListener("storage", storage); window.addEventListener(event, fn);
  return () => { window.removeEventListener("storage", storage); window.removeEventListener(event, fn); };
}
export function useStudioPrefs() { return useSyncExternalStore(subscribe, read, () => defaultStudioPrefs); }
export function setStudioPrefs(patch: Partial<StudioPrefs>) {
  try { localStorage.setItem(key, JSON.stringify({ ...read(), ...patch })); } catch { /* preferences are optional */ }
  window.dispatchEvent(new Event(event));
}
