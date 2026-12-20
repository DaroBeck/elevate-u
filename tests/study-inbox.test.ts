import assert from "node:assert/strict";
import { test } from "node:test";
import {
  STUDY_INBOX_DRAG_TYPE, addStudyInboxCourseTask, addStudyInboxTask, editStudyInboxTask,
  inboxItemDetails, parseStudyInbox, readStudyInboxDrop, readStudyInboxSnapshot, removeStudyInboxItem,
  restoreStudyInboxItem, sortStudyInboxItems,
} from "../src/lib/studyInboxStorage";
import { parseNotebookHref, parsePlanner } from "../src/lib/studyPlanner";

const course = { path: "/gcse/biology/aqa", name: "Biology", level: "GCSE", board: "AQA" };
const unit = { key: "cells", title: "Cell structure", item: "ch-1" };
const request = { course, title: "Biology course", units: [unit] };
const note = "/hub?view=notebook&noteId=id_1";

test("legacy undated course topics and new tasks appear together exactly once", () => {
  const raw = JSON.stringify([request, { kind: "task", id: "a", title: "Redo question 6", duration: 25, createdAt: 1, pinned: true }, request, { kind: "task", id: "stray" }]);
  const parsed = parseStudyInbox(raw);
  assert.deepEqual(parsed.map(item => item.kind), ["course", "task"]);
  assert.deepEqual(sortStudyInboxItems(parsed).map(entry => inboxItemDetails(entry).title), ["Redo question 6", "Cell structure"]);
  assert.equal(inboxItemDetails(parsed[0]).sourceHref, "/gcse/biology/aqa/full-course?item=ch-1");
  assert.deepEqual(parseStudyInbox("{"), []);
});

test("keeps only exact safe notebook and matching course resource links", () => {
  assert.equal(parseNotebookHref(note), note);
  for (const bad of ["//evil.invalid/hub?view=notebook&noteId=id", "/hub?view=notebook&noteId=a&next=https://evil.invalid", "/hub?view=notebook&noteId=../a", "/hub?view=notebook&noteId=%0a", "/hub?view=notebook&noteId=id#other"]) {
    assert.equal(parseNotebookHref(bad), undefined);
  }
  const paper = "/gcse/biology/aqa/past-papers?" + new URLSearchParams({ focusPaper: "8461/1H 2024" });
  const common = { kind: "task", title: "Paper", subjectKey: course.path, duration: 90, createdAt: 4 };
  const rows = parseStudyInbox(JSON.stringify([
    { ...common, id: "one", resourceKind: "paper", sourceHref: paper },
    { ...common, id: "two", resourceKind: "paper", sourceHref: paper.replace("/biology/", "/chemistry/") },
    { ...common, id: "three", sourceHref: note },
  ]));
  assert.equal(inboxItemDetails(rows[0]).sourceHref, paper);
  assert.equal(inboxItemDetails(rows[1]).sourceHref, undefined);
  assert.equal(inboxItemDetails(rows[2]).sourceHref, note);
  const [planner] = parsePlanner(JSON.stringify([{ id: "one", title: "Notebook reminder", date: "2026-12-19", time: "13:00", duration: 10, sourceHref: note }]));
  assert.equal(planner.sourceHref, note);
});

test("drag payloads only supply bounded lookup IDs, never independent event fields", () => {
  assert.equal(readStudyInboxDrop({ getData: type => type === STUDY_INBOX_DRAG_TYPE ? course.path + "|cells" : "" }), course.path + "|cells");
  assert.equal(readStudyInboxDrop({ getData: () => "x".repeat(692) }), undefined);
  assert.equal(readStudyInboxDrop({ getData: () => "a\nb" }), undefined);
});

test("captures, edits, pins, removes and restores without overwriting existing undated work", () => {
  const store = new Map<string, string>();
  const browser = new EventTarget();
  const st = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const wt = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, raw: string) => store.set(key, raw) } });
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  try {
    assert.equal(addStudyInboxCourseTask("fixture", request, unit, []).ok, true);
    const added = addStudyInboxTask("fixture", { title: " Revise circles ", sourceHref: note, duration: 35 });
    assert.equal(added.ok, true);
    if (!added.ok) return;
    assert.equal(addStudyInboxTask("fixture", { title: "revise  circles", sourceHref: note }).ok, false);
    assert.equal(addStudyInboxCourseTask("fixture", request, unit, []).ok, false);
    assert.equal(editStudyInboxTask("fixture", added.id, { title: "Review equations", pinned: true, sourceHref: note }).ok, true);
    const parsed = parseStudyInbox(readStudyInboxSnapshot("fixture"));
    const item = parsed.find(row => row.id === added.id);
    assert.equal(item?.kind, "task");
    if (!item || item.kind !== "task") return;
    assert.equal(item.pinned, true);
    assert.equal(item.duration, 35);
    assert.equal(removeStudyInboxItem("fixture", item.id).ok, true);
    assert.equal(parseStudyInbox(readStudyInboxSnapshot("fixture")).length, 1);
    assert.equal(restoreStudyInboxItem("fixture", item), true);
    assert.equal(parseStudyInbox(readStudyInboxSnapshot("fixture")).length, 2);
    assert.deepEqual(parseStudyInbox(readStudyInboxSnapshot("other fixture")), []);
  } finally {
    if (st) Object.defineProperty(globalThis, "localStorage", st); else Reflect.deleteProperty(globalThis, "localStorage");
    if (wt) Object.defineProperty(globalThis, "window", wt); else Reflect.deleteProperty(globalThis, "window");
  }
});
