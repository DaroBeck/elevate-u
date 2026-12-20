"use client";

import { useSyncExternalStore } from "react";
import { maxQuestionCount, paperQuestionKey, parsePaperQuestions, prunePaperQuestions, questionLabel, type PaperQuestionBook, type PaperQuestionMark, type PaperQuestionSheet, type PaperQuestionStatus } from "@/lib/paperQuestionMarks";

const changed = "elevateu:paper-questions-changed";
const empty: PaperQuestionBook = {};
let lastRaw: string | null | undefined;
let lastBook = empty;

function read(): PaperQuestionBook {
  try {
    const raw = localStorage.getItem(paperQuestionKey);
    if (raw !== lastRaw) { lastRaw = raw; lastBook = parsePaperQuestions(raw); }
  } catch { /* Keep the last readable copy when storage is blocked. */ }
  return lastBook;
}

function subscribe(listener: () => void) {
  const storage = (e: StorageEvent) => { if (e.key === paperQuestionKey || e.key === null) listener(); };
  window.addEventListener(changed, listener);
  window.addEventListener("storage", storage);
  return () => { window.removeEventListener(changed, listener); window.removeEventListener("storage", storage); };
}

export function usePaperQuestions() { return useSyncExternalStore(subscribe, read, () => empty); }

export type PaperIdentity = Pick<PaperQuestionSheet, "title" | "subject" | "href" | "paperUrl">;

function write(update: (book: PaperQuestionBook) => PaperQuestionBook) {
  const next = prunePaperQuestions(update(read()));
  try {
    const raw = JSON.stringify(next);
    localStorage.setItem(paperQuestionKey, raw);
    lastRaw = raw; lastBook = next;
    window.dispatchEvent(new Event(changed));
    return true;
  } catch { return false; }
}

function sheetFor(book: PaperQuestionBook, id: string, paper: PaperIdentity): PaperQuestionSheet {
  const current: PaperQuestionSheet | undefined = book[id];
  return { count: current?.count ?? 10, extra: current?.extra ?? [], q: current?.q ?? {}, ...paper, at: Date.now() };
}

export function markPaperQuestion(id: string, paper: PaperIdentity, question: string, change: { s?: PaperQuestionStatus | null; b?: boolean }) {
  const label = questionLabel(question);
  if (!label) return false;
  return write(book => {
    const sheet = sheetFor(book, id, paper);
    const previous: PaperQuestionMark = sheet.q[label] ?? { at: 0 };
    const mark: PaperQuestionMark = { ...previous, at: Date.now() };
    if (change.s !== undefined) { if (change.s) mark.s = change.s; else delete mark.s; }
    if (change.b !== undefined) { if (change.b) mark.b = true; else delete mark.b; }
    const q = { ...sheet.q };
    if (mark.s || mark.b) q[label] = mark; else delete q[label];
    return { ...book, [id]: { ...sheet, q } };
  });
}

export function setPaperQuestionCount(id: string, paper: PaperIdentity, count: number) {
  return write(book => ({ ...book, [id]: { ...sheetFor(book, id, paper), count: Math.min(maxQuestionCount, Math.max(1, Math.round(count))) } }));
}

export function addPaperQuestionPart(id: string, paper: PaperIdentity, question: string) {
  const label = questionLabel(question);
  if (!label) return false;
  return write(book => {
    const sheet = sheetFor(book, id, paper);
    return { ...book, [id]: { ...sheet, extra: [...new Set([...sheet.extra, label])].slice(0, 60) } };
  });
}

export function removePaperBookmark(id: string, question: string) {
  return write(book => {
    const sheet = book[id];
    const label = questionLabel(question);
    if (!sheet || !label || !sheet.q[label]) return book;
    const q = { ...sheet.q };
    const mark = { ...q[label] };
    delete mark.b;
    if (mark.s) q[label] = mark; else delete q[label];
    return { ...book, [id]: { ...sheet, q } };
  });
}
