import assert from "node:assert/strict";
import test from "node:test";
import { listPaperRetries, paperReviewDocument, paperRetryHref, paperReviewRecommendation, parsePaperRetryDate } from "../src/lib/paperReview";
import { parseStudy, type Mistake } from "../src/lib/studyWorkspace";

test("retry dates reject past, impossible, and non-calendar values and schedule local midnight", () => {
  const now = new Date(2026, 11, 14, 20);
  for (const bad of ["2026-12-13", "2027-02-29", "2026-12-40", "2026-12-14T12:00:00", "", "2026-9-01"]) {
    assert.equal(parsePaperRetryDate(bad, now), undefined, bad);
  }
  assert.equal(parsePaperRetryDate("2026-12-14", now), +new Date(2026, 11, 14));
  assert.equal(parsePaperRetryDate("2027-01-01", now), +new Date(2027, 0, 1));
});

test("Hub separates due and upcoming paper retries and retains scheduled legacy reviews", () => {
  const make = (id: string, dueAt: number, extra?: Partial<Mistake>): Mistake => ({
    id, title: id, subject: "Biology", question: "2(a)", notes: "", createdAt: 10, dueAt, ...extra,
  });
  const raw = [
    make("upcoming", 100, {paperRetry:true}),
    make("saved-only", 10, {paperUrl:"https://www.aqa.org.uk/example.pdf"}),
    make("legacy", 80, {paperUrl:"https://www.aqa.org.uk/example.pdf"}),
    make("ordinary", 50),
    make("same-day", 5, {paperRetry:true}),
  ];
  const parsed = parseStudy(JSON.stringify({mistakes:raw}));
  const {entries,due} = listPaperRetries(parsed.mistakes,80);
  assert.deepEqual(entries.map(x=>x.id),["same-day","legacy","upcoming"]);
  assert.equal(due,2);
  assert.equal(paperRetryHref("same-day"),"/hub?view=mistakes&review=same-day");
});

test("mark scheme links reject credentials, insecure and script URLs", () => {
  for (const bad of [undefined,"javascript:alert(1)","http://example.org/p.pdf","https://user:pass@example.org/p.pdf","//example.org/p.pdf"]) assert.equal(paperReviewDocument(bad),undefined);
  assert.equal(paperReviewDocument("https://www.ocr.org.uk/Images/p.pdf"),"https://www.ocr.org.uk/Images/p.pdf");
});

test("after-score guidance targets one mistake when the exact scheme is linked, otherwise a retry",()=>{
  const scheme="https://www.aqa.org.uk/example.pdf";
  assert.equal(paperReviewRecommendation(scheme).action,"mistake");
  assert.match(paperReviewRecommendation(scheme).instruction,/pick one question/);
  assert.equal(paperReviewRecommendation(undefined).action,"retry");
  assert.equal(paperReviewRecommendation("http://unsafe.test/").action,"retry");
});
