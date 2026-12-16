import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { GET } from "../src/app/api/hub/course-picker/route";
import { alternativeHubSteps, hubFirstStep } from "../src/lib/hubFirstStep";
import { courseAvailabilityLabel, matchingPickerBoards, type CoursePickerSubject } from "../src/lib/studyCoursePicker";
import type { TodayStudyAction } from "../src/lib/todayStudyAction";

const subject = { path: "/a-level/further-mathematics/ocr-b", name: "Further Mathematics", level: "A Level", board: "OCR B (MEI)" };
const action: TodayStudyAction = { kind: "practice", title: "Try a short section", reason: "Try a paper", instruction: "Mark one question", href: subject.path + "/past-papers", button: "Open past papers" };
const overviewOnly = { papers: false, bank: false, practice: false, flashcards: false, overview: true, specification: true };

test("Hub newcomer gets a single add step and returning learner resumes before generic practice", () => {
  assert.deepEqual(hubFirstStep({ subjects: [], recommendation: action, availability: {} }), { kind: "add" });
  const latest = { subject, label: "June 2025", at: 1, href: subject.path + "/past-papers?session=June+2025" };
  const resume = hubFirstStep({ subjects: [subject], latest, recommendation: action, availability: {} });
  assert.equal(resume.kind, "open");
  if (resume.kind === "open") assert.equal(resume.href, latest.href);
  const retry = hubFirstStep({ subjects: [subject], latest, recommendation: { ...action, kind: "retry", href: "/hub?view=mistakes&review=123" }, availability: {} });
  if (retry.kind === "open") assert.equal(retry.href, "/hub?view=mistakes&review=123");
});

test("Overview-only courses do not advertise available question papers or practice", () => {
  const result = hubFirstStep({ subjects: [subject], recommendation: action, availability: { [subject.path]: overviewOnly } });
  assert.equal(result.kind, "open");
  if (result.kind === "open") assert.equal(result.href, subject.path);
  assert.equal(courseAvailabilityLabel(overviewOnly), "Course overview · Specification · No practice resources yet");
  assert.equal(courseAvailabilityLabel(), "Resource availability not confirmed");
});

test("the real course picker supports board/subject aliases and exact official codes", async () => {
  const response = GET(new NextRequest("https://elevate-u.example/api/hub/course-picker"));
  assert.equal(response.status, 200);
  const rows = await response.json() as CoursePickerSubject[];
  for (const term of ["OCR MEI Further Maths", "OCR MEI FM", "H645"]) {
    const matches = rows.flatMap(row => matchingPickerBoards(row, term).map(board => `${row.level}/${row.slug}/${board.code}`));
    assert.ok(matches.includes("a-level/further-mathematics/ocr-b"), term);
    if (term === "H645") assert.deepEqual(matches, ["a-level/further-mathematics/ocr-b"]);
  }
  assert.deepEqual(rows.flatMap(row => matchingPickerBoards(row, "H635").map(board => `${row.level}/${row.slug}/${board.code}`)), ["as-level/further-mathematics/ocr-b"]);
});


test("Today gives the exact due retry even with no pinned subjects", () => {
  const first = hubFirstStep({ subjects: [], recommendation: { ...action, kind: "retry", minutes: 15, href: "/hub?view=mistakes&review=first" }, availability: {} });
  assert.equal(first.kind, "open");
  if (first.kind !== "open") return;
  assert.equal(first.href, "/hub?view=mistakes&review=first");
  const choices = alternativeHubSteps({ first, subjects: [], visits: [], availability: {}, retries: [] });
  assert.deepEqual(choices.map(x => x.href), ["/hub?view=plan"]);
});

test("alternatives do not repeat the active action or invent available practice", () => {
  const due:TodayStudyAction = { ...action, kind: "retry", href: "/hub?view=mistakes&review=due", minutes: 15 };
  const first = hubFirstStep({ subjects: [subject], recommendation: due, availability: {} });
  if (first.kind !== "open") assert.fail("Expected actionable retry");
  const second = { ...due, href: "/hub?view=mistakes&review=second" };
  const choices = alternativeHubSteps({ first, subjects: [subject], visits: [], retries: [due, second, second],
    availability: { [subject.path]: overviewOnly } });
  assert.deepEqual(choices.map(x => x.href), [second.href, "/hub?view=plan"]);
  assert.ok(choices.every(x => x.minutes));
});
