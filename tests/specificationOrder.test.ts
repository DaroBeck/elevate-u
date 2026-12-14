import assert from "node:assert/strict";
import { test } from "node:test";
import { byExamYears, nextExamYear } from "../src/lib/specifications";

const doc = (label: string) => ({ label, url: `https://example.org/${label.replace(/\W+/g, "-")}.pdf` });

test("the syllabus for the next exams comes first, finished editions last", () => {
  const docs = [doc("9680 · 2025 syllabus"), doc("9680 · 2026 syllabus"), doc("9680 · 2027 syllabus"), doc("9865 · 2029 - 2031 syllabus")];
  assert.deepEqual(byExamYears(docs, 2027).map((d) => d.label),
    ["9680 · 2027 syllabus", "9865 · 2029 - 2031 syllabus", "9680 · 2026 syllabus", "9680 · 2025 syllabus"]);
});

test("undated documents keep their place", () => {
  const docs = [doc("Specification"), doc("Insert")];
  assert.deepEqual(byExamYears(docs, 2027), docs);
});

test("the next exam series rolls over in July", () => {
  assert.equal(nextExamYear(new Date(2026, 11, 14)), 2027);
  assert.equal(nextExamYear(new Date(2027, 2, 1)), 2027);
});
