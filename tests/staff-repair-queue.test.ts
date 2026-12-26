import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { indexedRepairs, parseRepairUsage, rankRepairs, reportedRepairs } from "../src/lib/staffRepairQueue";
import { getIndexedQuestionRefs, indexedQuestionRoutes } from "../src/lib/questionBankIndexed";
import type { BankQuestionRef } from "../src/lib/questionBankIndex";

const questionPage = "/gcse/biology/aqa/question-bank";
const questionId = "gcse-biology-aqa-2025-june-8461-1h-1";
function report(kind: string, section: string, item: string, exact?: string) {
  return `Resource report: ${kind}\nCourse: GCSE Biology AQA\nSection: Intro\nPage: /gcse/biology/aqa/${section}\nDocument or sitting: ${item}${exact ? "\nQuestion reference: " + exact : ""}\n\nPlease check this resource.`;
}

test("repair reports retain exact course and question, group equivalent references and ignore resolved reports", () => {
  const crop = report("Broken resource", "question-bank", "Broken crop Q1", questionId);
  const found = reportedRepairs([
    { id: "one", message: crop }, { id: "two", message: crop, status: "in-review" },
    { id: "closed", message: crop, status: "resolved" },
    { id: "tier", message: report("Broken resource", "question-bank", "Suspect tier match", questionId) },
    { id: "insert", message: report("Missing resource", "past-papers", "June 2025 data booklet") },
    { id: "link", message: report("Broken resource", "specification", "Specification PDF") },
    { id: "unknown", message: report("Missing resource", "past-papers", "I want more worksheets") },
  ], () => true);
  assert.deepEqual(found.map(item => item.category), ["crop", "tier", "insert", "link"]);
  assert.equal(found[0].href, questionPage + "?item=" + questionId);
  assert.deepEqual(found[0].reportIds, ["one", "two"]);
  assert.ok(found.every(item => item.status === "review"));
});

test("real indexed bank data is readable; a broken crop or tier mismatch is distinct from a PDF-only reference", () => {
  for (const route of indexedQuestionRoutes()) {
    const [level, subject, board] = route.split("/");
    const findings = indexedRepairs(`/${route}/question-bank`, getIndexedQuestionRefs(level, subject, board));
    assert.ok(findings.every(finding => finding.href?.startsWith(`/${route}/question-bank?item=`)));
  }
  const q = getIndexedQuestionRefs("gcse", "biology", "aqa").find(row => row.tier === "higher")!;
  assert.ok(q);
  const candidate: BankQuestionRef = { ...q, tier: "foundation", images: { ...q.images!, question: [["bad", 10, 0]] } };
  assert.deepEqual(indexedRepairs(questionPage, [candidate]).map(repair => repair.category), ["crop", "tier"]);
  assert.equal(indexedRepairs(questionPage, [{ ...q, images: undefined, twin: undefined }]).length, 0);
});

test("traffic ordering uses only fresh aggregate data; zero is not missing and no data falls back to reports", () => {
  const now = new Date("2026-12-21");
  const paper = "/gcse/biology/aqa/past-papers";
  const data = (through: string) => JSON.stringify({ from: "2026-10-15", through, pageViews: {
    [questionPage]: 0, [paper]: 230, "/gcse/biology/aqa/specification": "50", "/staff": 9999,
  } });
  const usage = parseRepairUsage(data("2026-12-20"), now);
  assert.deepEqual([...usage!.views.entries()], [[questionPage, 0], [paper, 230]]);
  assert.equal(parseRepairUsage(data("2026-10-16"), now), undefined);
  assert.equal(parseRepairUsage(data("2027-01-01"), now), undefined);
  const items = reportedRepairs([
    { id: "crop", message: report("Broken resource", "question-bank", "Broken crop Q1", questionId) },
    { id: "insert", message: report("Missing resource", "past-papers", "June 2025 data booklet") },
  ], () => true);
  items[0].status = "confirmed";
  assert.equal(rankRepairs(items, usage)[0].category, "insert");
  assert.equal(rankRepairs(items)[0].category, "crop");
});

test("the actual Admin View entry guards data reads and cannot appear in the standard Staff menu", () => {
  const page = readFileSync(new URL("../src/app/staff/repair-queue/page.tsx", import.meta.url), "utf8");
  assert.match(page, /await requireStaffResourceAdmin\(true\)/);
  assert.ok(page.indexOf("await requireStaffResourceAdmin(true)") < page.indexOf("recentReports(), checkedSourceFailures()"));
  assert.doesNotMatch(page, /\bfetch\s*\(/);
  const layout = readFileSync(new URL("../src/app/staff/layout.tsx", import.meta.url), "utf8");
  assert.match(layout, /href: "\/staff\/repair-queue", label: "Repair Queue", adminOnly: true/);
  assert.match(layout, /!item\.adminOnly \|\| adminView/);
});

test("reviewed Biology prompt repairs correspond to real outline codes and unresolved items distinguish absent crops from broken ones", async () => {
  const { buildBankOutline } = await import("../src/lib/questionBank");
  const { bankTopicCodeIndex } = await import("../src/lib/questionBankIndex");
  const { getCourseOverview } = await import("../src/lib/courseOverview");
  const { getBankSpecificationDetails } = await import("../src/lib/questionBankSpecDetails");
  const repairs = JSON.parse(readFileSync(new URL("../src/lib/questionBankData/biology-topic-repairs.json", import.meta.url), "utf8")) as Record<string, { code: string; sitting: string; ref: string; prompt: string; topics: string[] }[]>;
  let repaired = 0, untagged = 0, missingSchemes = 0;
  for (const route of indexedQuestionRoutes().filter(route => /^(?:as|a)-level\/biology\//.test(route))) {
    const [level, subject, board] = route.split("/");
    const rows = getIndexedQuestionRefs(level, subject, board);
    const findings = indexedRepairs(`/${route}/question-bank`, rows);
    const missingTags = findings.filter(item => item.category === "topic");
    const schemes = findings.filter(item => item.category === "scheme");
    assert.equal(missingTags.length, rows.filter(q => q.images && !q.codes.length).length);
    assert.equal(schemes.length, rows.filter(q => q.images && !q.images.scheme.length).length);
    assert.ok([...missingTags, ...schemes].every(item => item.status === "unavailable" && item.href?.includes("?item=")));
    untagged += missingTags.length;
    missingSchemes += schemes.length;
    if (!repairs[route]) continue;
    const outlines = buildBankOutline(getCourseOverview(level, subject, board), level, subject, board, await getBankSpecificationDetails(level, subject, board));
    const codes = new Set(outlines.flatMap(outline => [...bankTopicCodeIndex(outline).keys()]));
    for (const repair of repairs[route]) {
      const question = rows.find(q => q.paperCode === repair.code && q.sitting === repair.sitting && q.ref === repair.ref && q.preview === repair.prompt);
      assert.ok(question, `${route}: ${repair.ref}`);
      assert.ok(repair.topics.every(code => question.codes.includes(code)));
      assert.ok(repair.topics.every(code => codes.has(code)), `${route}: ${repair.topics.join(",")}`);
      repaired++;
    }
  }
  assert.equal(repaired, 36);
  assert.equal(untagged, 57); // 18 further Cambridge gaps resolved by the new source patch.
  assert.equal(missingSchemes, 0); // the seven WJEC/Eduqas gaps now have their own scheme crops
});

test("the seven formerly missing Biology scheme crops keep exact verified PDF pages and now have crops", () => {
  const repairs = JSON.parse(readFileSync(new URL("../src/lib/questionBankData/biology-scheme-pages.json", import.meta.url), "utf8")) as Record<string, { code: string; sitting: string; ref: string; url: string; page: number }[]>;
  let checked = 0;
  for (const [route, entries] of Object.entries(repairs)) {
    const [level, subject, board] = route.split("/");
    const rows = getIndexedQuestionRefs(level, subject, board);
    for (const expected of entries) {
      const question = rows.find(q => q.paperCode === expected.code && q.sitting === expected.sitting && q.ref === expected.ref)!;
      assert.ok(question);
      assert.equal(question.schemePdf, expected.url);
      assert.equal(question.schemePage, expected.page);
      assert.ok(question.images?.scheme.length);
      assert.equal(indexedRepairs(`/${route}/question-bank`, [question]).find(f => f.category === "scheme"), undefined);
      checked++;
    }
  }
  assert.equal(checked, 7);
});
