import { test } from "node:test";
import assert from "node:assert/strict";
import { parseQuickAdd } from "../src/lib/quickAdd";

// 2026-12-16 is a Wednesday.
const today = "2026-12-16";
const subjects = [{ key: "gcse/chemistry/aqa", label: "Chemistry" }, { key: "gcse/maths/edexcel", label: "Maths" }];

test("reads day, time, length and subject", () => {
  assert.deepEqual(parseQuickAdd("Chemistry papers fri 5pm 1h", today, subjects),
    { title: "Chemistry papers", date: "2026-12-18", time: "17:00", duration: 60, subjectKey: "gcse/chemistry/aqa" });
});

test("time ranges set the length", () => {
  const r = parseQuickAdd("maths revision tomorrow 4-5:30pm", today, subjects);
  assert.equal(r?.date, "2026-12-17");
  assert.equal(r?.time, "16:00");
  assert.equal(r?.duration, 90);
  assert.equal(r?.subjectKey, "gcse/maths/edexcel");
  assert.equal(r?.title, "maths revision");
});

test("next weekday, dates and 24-hour times", () => {
  assert.equal(parseQuickAdd("essay next mon", today)?.date, "2026-12-21");
  assert.equal(parseQuickAdd("essay next fri", today)?.date, "2026-12-25");
  assert.equal(parseQuickAdd("essay wed", today)?.date, "2026-12-16");
  const r = parseQuickAdd("Mock prep 3 Jan at 09:30 for 45 mins", today);
  assert.deepEqual(r, { title: "Mock prep", date: "2027-01-03", time: "09:30", duration: 45, subjectKey: undefined });
  assert.equal(parseQuickAdd("flashcards in 3 days", today)?.date, "2026-12-19");
});

test("plain titles keep today and leave time open", () => {
  assert.deepEqual(parseQuickAdd("Biology flashcards", today), { title: "Biology flashcards", date: today, time: undefined, duration: undefined, subjectKey: undefined });
  assert.equal(parseQuickAdd("   ", today), undefined);
});
