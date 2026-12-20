import { coursePlanKey, coursePlanLink, parseCoursePlanRequest, type CoursePlanRequest, type CoursePlanUnit } from "./coursePlan";
import { parseMistakeReviewHref } from "./paperQuestionRetry";
import { parsePlanResource, planCoursePattern } from "./planResourceLinks";
import { parseNotebookHref, type PlannerEntry, type PlannerResourceKind } from "./studyPlanner";

const changeEvent = "elevateu:course-work";
const keyFor = (userId: string) => changeEvent + ":v1:" + userId;
const limit = 500;
export const STUDY_INBOX_DRAG_TYPE = "application/x-elevateu-study-inbox";
const inboxId = /^[a-zA-Z0-9_-]{1,128}$/;

export type StudyInboxTask = {
  kind: "task";
  id: string;
  title: string;
  duration: number;
  createdAt: number;
  pinned: boolean;
  subjectKey?: string;
  sourceHref?: string;
  resourceKind?: PlannerResourceKind;
};

export type StudyInboxCourseTask = {
  kind: "course";
  id: string;
  request: CoursePlanRequest;
  unit: CoursePlanUnit;
};

export type StudyInboxItem = StudyInboxTask | StudyInboxCourseTask;
export type NewStudyInboxTask = Pick<StudyInboxTask, "title"> & Partial<Pick<StudyInboxTask, "duration" | "pinned" | "subjectKey" | "sourceHref" | "resourceKind">>;
export type InboxResult = { ok: true; id: string } | { ok: false; message: string };

const failure = (message: string): InboxResult => ({ ok: false, message });
const unavailable = "Couldn’t save to this browser. Your inbox hasn’t changed.";

function parseTask(value: Record<string, unknown>): StudyInboxTask | undefined {
  const title = typeof value.title === "string" ? value.title.trim() : "";
  const { id, duration, createdAt } = value;
  if (!title || title.length > 100 || /[\r\n\u0000-\u001f]/.test(title) || typeof id !== "string" || !inboxId.test(id) ||
      typeof duration !== "number" || !Number.isInteger(duration) || duration < 5 || duration > 480 ||
      typeof createdAt !== "number" || !Number.isSafeInteger(createdAt) || createdAt < 0) return;
  const subjectKey = typeof value.subjectKey === "string" && value.subjectKey.length <= 210 && planCoursePattern.test(value.subjectKey) ? value.subjectKey : undefined;
  const linked = parsePlanResource({ kind: value.resourceKind, label: title, href: value.sourceHref }, subjectKey);
  const cards = value.resourceKind === "cards" && subjectKey && value.sourceHref === subjectKey + "/flashcards";
  const note = value.resourceKind === undefined ? (parseNotebookHref(value.sourceHref) ?? parseMistakeReviewHref(value.sourceHref)) : undefined;
  return {
    kind: "task",
    id,
    title,
    duration,
    createdAt,
    pinned: value.pinned === true,
    ...(subjectKey ? { subjectKey } : {}),
    ...(linked ? { sourceHref: linked.href, resourceKind: linked.kind } : cards ? { sourceHref: subjectKey + "/flashcards", resourceKind: "cards" } : note ? { sourceHref: note } : {}),
  };
}

/** Keep reading the original untagged course records: this is the existing Work to cover store. */
export function parseStudyInbox(raw: string): StudyInboxItem[] {
  try {
    const rows: unknown = JSON.parse(raw);
    if (!Array.isArray(rows)) return [];
    const seen = new Set<string>();
    return rows.slice(0, limit).flatMap((row: unknown): StudyInboxItem[] => {
      if (!row || typeof row !== "object") return [];
      const record = row as Record<string, unknown>;
      const request = record.kind === "task" ? undefined : parseCoursePlanRequest(JSON.stringify(row));
      const item: StudyInboxItem | undefined = request
        ? { kind: "course", id: coursePlanKey(request, request.units[0]), request, unit: request.units[0] }
        : record.kind === "task" ? parseTask(record) : undefined;
      if (!item || seen.has(item.id)) return [];
      seen.add(item.id);
      return [item];
    });
  } catch { return []; }
}

const serialize = (items: StudyInboxItem[]) => JSON.stringify(items.map(item => item.kind === "course" ? { ...item.request, units: [item.unit] } : item));
export function readStudyInboxSnapshot(userId: string) {
  try { return localStorage.getItem(keyFor(userId)) ?? "[]"; } catch { return "[]"; }
}

export function subscribeStudyInbox(listener: () => void) {
  window.addEventListener(changeEvent, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(changeEvent, listener);
    window.removeEventListener("storage", listener);
  };
}

export const serverStudyInboxSnapshot = () => "[]";

function save(userId: string, items: StudyInboxItem[]) {
  try {
    localStorage.setItem(keyFor(userId), serialize(items));
    window.dispatchEvent(new Event(changeEvent));
    return true;
  } catch { return false; }
}

function matchesTask(a: StudyInboxTask, b: StudyInboxTask) {
  if (parseMistakeReviewHref(a.sourceHref) && a.sourceHref === b.sourceHref) return true;
  const normalTitle = (s: string) => s.normalize("NFKC").toLowerCase().replace(/\s+/gu, " ");
  return a.subjectKey === b.subjectKey && a.sourceHref === b.sourceHref && normalTitle(a.title) === normalTitle(b.title);
}

export function addStudyInboxTask(userId: string, input: NewStudyInboxTask): InboxResult {
  try {
    const items = parseStudyInbox(readStudyInboxSnapshot(userId));
    if (items.length >= limit) return failure("Your inbox is full. Schedule or remove a task first.");
    const task = parseTask({ ...input, id: crypto.randomUUID(), createdAt: Date.now(), duration: input.duration ?? 25 });
    if (!task || (input.sourceHref && !task.sourceHref)) return failure("Enter a task name up to 100 characters and a valid resource.");
    if (items.some(item => item.kind === "task" && matchesTask(item, task))) return failure("That task is already in your inbox.");
    return save(userId, [...items, task]) ? { ok: true, id: task.id } : failure(unavailable);
  } catch { return failure(unavailable); }
}

export function editStudyInboxTask(userId: string, id: string, input: NewStudyInboxTask): InboxResult {
  const items = parseStudyInbox(readStudyInboxSnapshot(userId));
  const current = items.find(item => item.id === id);
  if (current?.kind !== "task") return failure("That task is no longer in your inbox.");
  const updated = parseTask({ ...input, id, createdAt: current.createdAt, duration: input.duration ?? current.duration });
  if (!updated || (input.sourceHref && !updated.sourceHref)) return failure("Enter a task name, a valid resource and a length between 5 and 480 minutes.");
  if (items.some(item => item.kind === "task" && item.id !== id && matchesTask(item, updated))) return failure("That task is already in your inbox.");
  return save(userId, items.map(item => item.id === id ? updated : item)) ? { ok: true, id } : failure(unavailable);
}

export function addStudyInboxCourseTask(userId: string, request: CoursePlanRequest, unit: CoursePlanUnit, entries: readonly PlannerEntry[]): InboxResult {
  const id = coursePlanKey(request, unit);
  const items = parseStudyInbox(readStudyInboxSnapshot(userId));
  if (items.some(item => item.id === id) || entries.some(entry => entry.planKey === id && entry.status !== "skipped")) return failure("This topic is already in your plan.");
  if (items.length >= limit) return failure("Your inbox is full. Schedule or remove a task first.");
  return save(userId, [...items, { kind: "course", id, request, unit }]) ? { ok: true, id } : failure(unavailable);
}

export function removeStudyInboxItem(userId: string, id: string): InboxResult {
  const items = parseStudyInbox(readStudyInboxSnapshot(userId));
  if (!items.some(item => item.id === id)) return { ok: true, id };
  return save(userId, items.filter(row => row.id !== id)) ? { ok: true, id } : failure(unavailable);
}

export function restoreStudyInboxItem(userId: string, item: StudyInboxItem): boolean {
  const items = parseStudyInbox(readStudyInboxSnapshot(userId));
  if (items.some(row => row.id === item.id)) return true;
  if (items.length >= limit) return false;
  return save(userId, [...items, item]);
}

export function inboxItemDetails(item: StudyInboxItem) {
  return item.kind === "course"
    ? { title: item.unit.title, subjectKey: item.request.course.path, duration: 25, sourceHref: coursePlanLink(item.request, item.unit), resourceKind: undefined, pinned: false, createdAt: 0 }
    : item;
}

/** Calendar never accepts titles, URLs or other task fields from dragged data. */
export function readStudyInboxDrop(transfer: Pick<DataTransfer, "getData">) {
  const data = transfer.getData(STUDY_INBOX_DRAG_TYPE);
  return typeof data === "string" && data.length >= 1 && data.length <= 691 && !/[\u0000-\u001f\u007f]/.test(data) ? data : undefined;
}

export function sortStudyInboxItems(items: StudyInboxItem[]) {
  return [...items].sort((a, b) => {
    const x = inboxItemDetails(a), y = inboxItemDetails(b);
    return Number(y.pinned) - Number(x.pinned) || y.createdAt - x.createdAt || x.title.localeCompare(y.title);
  });
}
