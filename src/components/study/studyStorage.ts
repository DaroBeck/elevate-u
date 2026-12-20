"use client";
import { gradeRetry, pilotCoursePath, pilotQuestionId } from "@/lib/mistakeReview";
import type { BankQuestionScore } from "@/lib/questionBankMarks";
import { exactMistakeKey } from "@/lib/savedRevision";
import { paperQuestionTarget } from "@/lib/paperQuestionRetry";
import { useSyncExternalStore } from "react";
import { EMPTY_STUDY, nextReview, officialPaperLink, parseStudy, studyLink, type Mistake, type StudySubject, type StudyWorkspace } from "@/lib/studyWorkspace";

import { SUBJECT_CHANGE_COOLDOWN_MS, subjectAddBlock } from "@/lib/subjectLimits";
import { cleanSubjectDefaults, type StudySubjectDefaults } from "@/lib/studySubjectDefaults";
import { scopedStudyKey, studyDataKey, studyDataChanged } from "@/lib/accountStudyScope";
const eventName = studyDataChanged;
let lastRaw: string | null = null;
let lastState = EMPTY_STUDY;

function read(): StudyWorkspace {
  try {
    const raw = window.localStorage.getItem(scopedStudyKey(studyDataKey));
    if (lastRaw !== raw) {
      lastRaw = raw;
      lastState = parseStudy(raw);
    }
  } catch { /* Unavailable storage: return the last readable state. */ }
  return lastState;
}

function subscribe(callback: () => void) {
  const listener = (event: StorageEvent) => { if (event.key === scopedStudyKey(studyDataKey) || event.key === null) callback(); };
  window.addEventListener("storage", listener);
  window.addEventListener(eventName, callback);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(eventName, callback);
  };
}
export function useStudy() { return useSyncExternalStore(subscribe, read, () => EMPTY_STUDY); }

function change(update: (current: StudyWorkspace) => StudyWorkspace): boolean {
  const next = update(read());
  try {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(scopedStudyKey(studyDataKey), raw);
    lastRaw = raw;
    lastState = next;
    window.dispatchEvent(new Event(eventName));
    return true;
  } catch { return false; }
}

export function studySubjectAddBlock(path: string, extraPaths: readonly string[] = []) {
  const current = read();
  return subjectAddBlock([...current.subjects.map(item=>item.path), ...extraPaths], current.subjectRemovals ?? [], path, Date.now());
}

export function addStudySubject(subject: StudySubject, extraPaths: readonly string[] = []) {
  const current = read();
  if (current.subjects.some(item => item.path === subject.path)) {
    return subject.defaults ? updateStudySubjectDefaults(subject.path, subject.defaults) : true;
  }
  if (studySubjectAddBlock(subject.path, extraPaths)) return false;
  return change(state => ({ ...state, subjects: [subject, ...state.subjects] }));
}

export function readPinnedSubjectDefaults(path: string) {
  return read().subjects.find(item => item.path === path)?.defaults;
}

export function updateStudySubjectDefaults(path: string, defaults?: StudySubjectDefaults) {
  if (!read().subjects.some(item => item.path === path)) return false;
  const cleaned = cleanSubjectDefaults(defaults);
  return change(s => ({ ...s, subjects: s.subjects.map(item => item.path === path ? { ...item, defaults: cleaned } : item) }));
}

export function removeStudySubject(path: string) {
  if (!read().subjects.some(subject => subject.path === path)) return true;
  const at = Date.now();
  return change(s => ({ ...s, subjects: s.subjects.filter(subject => subject.path !== path), subjectRemovals: [
    {path,at}, ...(s.subjectRemovals ?? []).filter(row => row.path !== path && row.at <= at && row.at + SUBJECT_CHANGE_COOLDOWN_MS > at),
  ].slice(0,48) }));
}

export function toggleStudySubject(subject: StudySubject) {
  return read().subjects.some(x => x.path === subject.path) ? removeStudySubject(subject.path) : addStudySubject(subject);
}

export function recordStudyVisit(subject: StudySubject, url: string, label: string, replaceAttempt = false) {
  const href = studyLink(url, subject.path);
  if (!href) return false;
  return change(s => {
    const previous = s.recent.find(v => v.subject.path === subject.path);
    const sameResource = previous?.href.split("?")[0] === href.split("?")[0];
    const keep = previous && (href === subject.path ||
      (!replaceAttempt && sameResource && ((previous.href.includes("attempt=") && !href.includes("attempt=")) || (previous.href.includes("item=") && !href.includes("item=")))));
    const visit = keep ? { ...previous, at: Date.now() } : { subject, href, label, at: Date.now() };
    return { ...s, recent: [visit, ...s.recent.filter(v => v.subject.path !== subject.path)].slice(0, 32) };
  });
}

export function addStudyMistake(input: Pick<Mistake, "title" | "subject" | "question" | "notes" | "href" | "paperUrl" | "paperRetry">, retryAt?: number, retried = false) {
  const title = input.title.trim().slice(0, 150);
  if (!title) return false;
  const now = Date.now();
  const reviewOutcome = retried ? "got-it" as const : retryAt !== undefined ? "not-yet" as const : undefined;
  const item: Mistake = {
    ...input, title, notes: input.notes.trim().slice(0, 800), subject: input.subject.trim().slice(0, 120),
    question: input.question.trim().slice(0, 40), href: studyLink(input.href), paperUrl: officialPaperLink(input.paperUrl),
    id: crypto.randomUUID(), createdAt: now, reviewedAt: retried ? now : undefined, reviewOutcome, dueAt: retryAt !== undefined && Number.isFinite(retryAt) && retryAt >= 0 ? retryAt : now,
  };
  const key = exactMistakeKey(item);
  const exactPaper = paperQuestionTarget(item);
  return change(s => {
    const existing = key && s.mistakes.find(m => exactMistakeKey(m) === key);
    // Keep the original storage ID and notes for compatibility with synced workspaces.
    if (existing) {
      const notes = [existing.notes, item.notes].filter((note, i, all) => note && all.indexOf(note) === i).join("\n").slice(0, 800);
      return { ...s, mistakes: s.mistakes.map(m => m.id === existing.id ?
        { ...m, notes, reviewedAt: item.reviewedAt ?? m.reviewedAt, reviewOutcome: exactPaper && retryAt === undefined && !retried ? m.reviewOutcome : item.reviewOutcome, dueAt: exactPaper && retryAt === undefined && !retried ? m.dueAt : item.dueAt, paperRetry: m.paperRetry || item.paperRetry, paperUrl: m.paperUrl ?? item.paperUrl } : m) };
    }
    return s.mistakes.length < 250 ? { ...s, mistakes: [item, ...s.mistakes] } : s;
  }) && read().mistakes.some(x => x.id === item.id || Boolean(key && exactMistakeKey(x) === key));
}

export function findStudyMistake(input: Pick<Mistake, "href" | "paperUrl" | "question">) {
  const key = exactMistakeKey(input);
  return key ? read().mistakes.find(item => exactMistakeKey(item) === key) : undefined;
}

export function reviewStudyMistake(id: string, reviewed: boolean) {
  return change(s => ({
    ...s, mistakes: s.mistakes.map(m => m.id === id ? { ...nextReview(m, Date.now(), reviewed ? 3 : 1, reviewed), reviewOutcome: reviewed ? "got-it" : "not-yet" } : m),
  }));
}
export function appendStudyMistakeReason(id: string, input: string) {
  const reason = input.trim().slice(0,160);
  const item = read().mistakes.find(m=>m.id===id);
  if (!item || !reason) return false;
  const notes = item.notes.split("\n");
  if (notes.includes(reason)) return true;
  const next = [item.notes,reason].filter(Boolean).join("\n");
  if(next.length>800)return false;
  return change(s=>({ ...s, mistakes:s.mistakes.map(m=>m.id===id ? {...m,notes:next} : m) }));
}

export function removeStudyMistake(id: string) {
  return removeStudyMistakes([id]);
}

export function removeStudyMistakes(ids: readonly string[]) {
  const removing = new Set(ids);
  return change(s => ({ ...s, mistakes: s.mistakes.filter(m => !removing.has(m.id)) }));
}

export function saveGuidedMistakeMark(id: string, title: string, question: string, score: BankQuestionScore, previous?: BankQuestionScore) {
  if (!pilotQuestionId(id)) return;
  const now = Date.now();
  const href = pilotCoursePath + "/question-bank?item=" + encodeURIComponent(id);
  const workspace = read();
  const key = exactMistakeKey({ href, question });
  const existing = workspace.mistakes.filter(m => exactMistakeKey(m) === key).sort((a,b) => b.createdAt-a.createdAt)[0];
  if (existing && existing.dueAt > now) return;
  if (!existing && workspace.mistakes.length >= 250) return;
  const next = gradeRetry(existing?.guidedReview, previous, score, now);
  if (!next) return;
  const entry: Mistake = {
    ...(existing ?? { id: crypto.randomUUID(), notes: "", subject: "AQA GCSE Biology", createdAt: now, title, question, href }),
    dueAt: next.dueAt, reviewedAt: now, reviewOutcome: score.awarded === score.max ? "got-it" : "not-yet", guidedReview: next.history,
  };
  if (change(s => ({ ...s, mistakes: existing ? s.mistakes.map(m => m.id === existing.id ? entry : exactMistakeKey(m) === key ? { ...m, dueAt: entry.dueAt, reviewedAt: entry.reviewedAt, reviewOutcome: entry.reviewOutcome, guidedReview: next.history } : m) : [entry, ...s.mistakes] }))) return next;
}
