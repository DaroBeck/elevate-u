import assert from "node:assert/strict";
import { test } from "node:test";
import { DAY, EMPTY_STUDY, mistakeIsDue, nextReview, officialPaperLink, parseStudy, studyLink, studyResumeHref } from "../src/lib/studyWorkspace";
import { examBoardsFor, resolveSubjectForLevel } from "../src/lib/subjects";
import { getExactPastPapers } from "../src/lib/paperCatalog";

const aqa = { path: "/gcse/biology/aqa", name: "Biology", level: "GCSE", board: "AQA" };
test("resume keeps a qualification and board and strips unrelated URL parameters", () => {
  assert.equal(studyLink("/gcse/biology/aqa/past-papers?session=June+2025&attempt=x&private=foo", aqa.path),
    "/gcse/biology/aqa/past-papers?session=June+2025&attempt=x");
  for (const url of ["//other.example/a", "https://other.example/a", "/staff", "/gcse/biology/edexcel"] ) {
    assert.equal(studyLink(url, aqa.path), undefined);
  }
  assert.equal(studyResumeHref(aqa, { subject: aqa, href: "/staff/users", label: "bad", at: 0 }), aqa.path);
});
test("mistake bank protects browser state from malformed or non-public source links", () => {
  assert.equal(parseStudy("Not JSON"), EMPTY_STUDY);
  assert.equal(officialPaperLink("https://www.ocr.org.uk/Images/paper.pdf"), "https://www.ocr.org.uk/Images/paper.pdf");
  assert.equal(officialPaperLink("https://files.example.org/file.pdf?X-Amz-Credential=secret"), undefined);
  assert.equal(officialPaperLink("javascript:alert(1)"), undefined);
  const cleaned = parseStudy(JSON.stringify({ subjects: [aqa], recent: [{ subject: aqa, href: "/staff/users", label: "", at: 10 }], mistakes: [{}] }));
  assert.deepEqual(cleaned, { subjects: [aqa], recent: [], mistakes: [] });
});
test("practised mistakes return to the queue, without marking snoozed mistakes as reviewed", () => {
  const m = { id: "x", title: "Membranes", subject: "Biology", question: "5b", notes: "", createdAt: 10, dueAt: 10 };
  assert.equal(mistakeIsDue(m, 10), true);
  assert.deepEqual(nextReview(m, 50, 1, false), { ...m, dueAt: 50 + DAY, reviewedAt: undefined });
  const r = nextReview(m, 50, 3, true);
  assert.equal(r.reviewedAt, 50);
  assert.equal(mistakeIsDue(r, 50), false);
  assert.equal(mistakeIsDue(r, 50 + 3 * DAY), true);
});
test("Pearson BTEC routes are removed without losing other awards or boards", () => {
  assert.equal(resolveSubjectForLevel("level-2", "animal-care"), undefined);
  assert.ok(!examBoardsFor("level-3", "Applied Science").some(b => b.code === "edexcel"));
  assert.ok(examBoardsFor("level-3", "Applied Science").some(b => b.code === "ocr"));
  assert.equal(getExactPastPapers("level-2", "animal-care", "edexcel"), undefined);
  assert.ok(getExactPastPapers("level-3", "criminology", "wjec")?.papers.length);
  assert.ok(examBoardsFor("level-2", "Extended Mathematics").some(b => b.code === "edexcel"));
});

test("stored mistake outcomes retain the previous successful review and notes", () => {
  const restored = parseStudy(JSON.stringify({mistakes:[{id:"retry-1",title:"Graphs",subject:"Biology",question:"2a",notes:"Check axes",createdAt:10,reviewedAt:20,dueAt:30,reviewOutcome:"not-yet"}]}));
  assert.equal(restored.mistakes[0].reviewOutcome,"not-yet");
  assert.equal(restored.mistakes[0].reviewedAt,20);
  assert.equal(restored.mistakes[0].notes,"Check axes");
});
