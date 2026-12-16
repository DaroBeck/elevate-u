import test from "node:test";
import assert from "node:assert/strict";
import { sharedPaperUrl, findSharedPaper, sharedPaperParam } from "../src/lib/sharedPaper";
import { archiveDocumentStatuses } from "../src/lib/paperDocumentAvailability";
import { ocrFsmq } from "../src/lib/paperArchives/ocrFsmq";
import { pastPaperKey, type PastPaper } from "../src/lib/pastPapers";
import { scoresByAttemptMode, paperBoundaryExplanation } from "../src/lib/paperScoreTrends";

const base: PastPaper = { year: 2025, session: "June 2025", title: "Paper 1", group: "Paper 1", code: "8461/1H", variant: "Higher", questionPaper: "/paper.pdf" };

test("share url targets one exact sitting, component and tier, without private params", () => {
  const shared = new URL(sharedPaperUrl(new URL("https://example.com/gcse/biology/aqa/past-papers?attempt=secret&score=55&tier=Foundation&unfinished=1&private=true#notes"), base)!);
  assert.deepEqual([...shared.searchParams.keys()], [sharedPaperParam]);
  assert.equal(shared.hash, "");
  const options = [{...base, session: "November 2025"}, {...base, code: "8461/1F", variant: "Foundation"}, {...base, modified: true}, base];
  assert.equal(findSharedPaper(options, shared.searchParams.get(sharedPaperParam)), base);
  assert.equal(findSharedPaper([base, base], pastPaperKey(base)), undefined);
  assert.equal(findSharedPaper(options, "other"), undefined);
  assert.equal(sharedPaperUrl(new URL("https://example.com/student-progress"), base), undefined);
});

test("document availability distinguishes explicit nonrelease, absence of evidence and no sitting report", () => {
  const fsmq = ocrFsmq.papers.find(p => p.year === 2026)!;
  assert.equal(archiveDocumentStatuses(fsmq, false).length, 3);
  assert(archiveDocumentStatuses(fsmq, false).every(status => status.state === "not-released" && status.source?.includes("ocr.org.uk")));
  assert.deepEqual(archiveDocumentStatuses(base, false), [
    { document: "markScheme", state: "unverified" }, { document: "examinerReport", state: "unverified" },
  ]);
  assert.deepEqual(archiveDocumentStatuses(base, true), []);
  const specimen = {...base, kind: "specimen" as const, markScheme: "/scheme.pdf"};
  assert.deepEqual(archiveDocumentStatuses(specimen, false), [{ document: "examinerReport", state: "not-applicable" }]);
  const missing = {...base, documentAvailability: { markScheme: { state: "missing" as const, source: "https://example.com", checkedOn: "2026-12-16" } }};
  assert.equal(archiveDocumentStatuses(missing, false)[0].state, "missing");
});

test("show latest within each attempt mode, never treating unlike or legacy scores as comparable", () => {
  const key = pastPaperKey(base);
  const score = { key, label: base.title, value: "91", max: 100 };
  const results = scoresByAttemptMode([score], {[key]: [
    { id: "a", value: "50", mode: "timed", at: 1 },
    { id: "b", value: "80", mode: "open-book", at: 2 },
    { id: "c", value: "65", mode: "timed", at: 3 },
    { id: "d", value: "70", mode: "untimed", at: 4 },
    { id: "e", value: "91", at: 5 },
  ]});
  assert.deepEqual(results.map(({ mode, value }) => [mode, value]), [[undefined, "91"], ["untimed", "70"], ["timed", "65"], ["open-book", "80"]]);
  assert.match(paperBoundaryExplanation("notional"), /not the overall grade/);
  assert.match(paperBoundaryExplanation("qualification"), /this paper alone/);
});
