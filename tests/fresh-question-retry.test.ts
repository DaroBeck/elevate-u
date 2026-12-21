import assert from "node:assert/strict";
import test from "node:test";
import { getCourseOverview } from "../src/lib/courseOverview";
import { pickFreshCalculation, RECENT_RETRY_MS, recentRetryViews } from "../src/lib/freshQuestionRetry";
import { buildBankOutline, getBankPickerLabels } from "../src/lib/questionBank";
import { getBankResultTags, type BankQuestionRef, type BankResultTag } from "../src/lib/questionBankIndex";
import { getIndexedQuestionRefs } from "../src/lib/questionBankIndexed";
import { getBankSpecificationDetails } from "../src/lib/questionBankSpecDetails";

const tags = new Map<string, BankResultTag>([
  ["4", { code: "4", ids: ["conc", "mass"], title: "Quantitative chemistry", parent: "Chemistry" }],
  ["4.1", { code: "4.1", ids: ["conc"], title: "Concentration", parent: "Quantitative chemistry" }],
  ["4.2", { code: "4.2", ids: ["mass"], title: "Mass", parent: "Quantitative chemistry" }],
]);
const row = (id: string, overrides: Partial<BankQuestionRef> = {}): BankQuestionRef => ({
  id, ref: "2(a)", paperId: ":Paper 1", paperCode: "8462/1H", year: 2024,
  sitting: "June 2024", tier: "higher", subjectName: "Chemistry", boardName: "AQA",
  title: "Concentration", preview: "", format: "structured", difficulty: "core",
  marks: 3, codes: ["4", "4.1"], skills: ["calculation"], questionPage: 1,
  contextPage: 1, schemePage: 1, questionPdf: "https://example.invalid/paper.pdf",
  schemePdf: "https://example.invalid/mark.pdf", ...overrides,
});

test("prefers exact marks and a different sitting after a missed calculation", () => {
  const source = row("source");
  const different = row("fresh", { sitting: "June 2023", year: 2023 });
  assert.equal(pickFreshCalculation(source, [
    row("near", { marks: 2, year: 2025, sitting: "June 2025" }),
    row("same-paper", { ref: "3(a)" }),
    different,
  ], tags, new Set())?.id, "fresh");
});

test("rejects the same printed question, sibling, twin or a recent question", () => {
  const source = row("source", { preview: "Work out the concentration of the solution from the mass and volume." });
  const next = row("next", { sitting: "June 2020", year: 2020 });
  const choices = [
    source,
    row("other-part", { ref: "2(b)" }),
    row("duplicate", { preview: source.preview, sitting: "June 2025", year: 2025 }),
    row("twin", { sitting: "June 2025", twin: { id: "seen", ref: "5(a)", tier: "foundation" } }),
    row("seen", { sitting: "June 2024", ref: "6" }),
    next,
  ];
  assert.equal(pickFreshCalculation(source, choices, tags, new Set(["seen"]))?.id, "next");
  assert.equal(pickFreshCalculation(source, choices, tags, new Set(["seen", "next"])), undefined);
});

test("excludes other topics, broader tags, difficulty, tier, AS/A level and formats", () => {
  const source = row("source", { qualLevel: "a-level" });
  const base = row("other", { qualLevel: "a-level", sitting: "June 2023" });
  const candidates = [
    { ...base, codes: ["4", "4.2"] },
    { ...base, codes: ["4"] },
    { ...base, codes: ["4.1", "unknown"] },
    { ...base, difficulty: "challenge" as const },
    { ...base, tier: "foundation" },
    { ...base, qualLevel: "as-level" as const },
    { ...base, format: "multiple-choice" },
    { ...base, skills: ["calculation", "data-interpretation"] },
  ];
  assert.equal(pickFreshCalculation(source, candidates, tags, new Set()), undefined);
  assert.equal(pickFreshCalculation(row("source", { codes: ["4"] }), [base], tags, new Set()), undefined);
});

test("only retains valid browser view timestamps within the last fortnight", () => {
  const time = RECENT_RETRY_MS * 2;
  assert.deepEqual(recentRetryViews(JSON.stringify({
    recent: time - 400, old: time - RECENT_RETRY_MS, future: time + 500, malformed: "ok",
  }), time), { recent: time - 400 });
  assert.deepEqual(recentRetryViews("broken JSON", time), {});
});

test("real AQA GCSE Chemistry index offers a comparable unseen calculation", async () => {
  const [level, subject, board] = ["gcse", "chemistry", "aqa"];
  const rows = getIndexedQuestionRefs(level, subject, board);
  const [outline] = buildBankOutline(getCourseOverview(level, subject, board), level, subject, board,
    await getBankSpecificationDetails(level, subject, board));
  const routeTags = getBankResultTags(outline, getBankPickerLabels(outline.groups));
  const match = rows.find(q => pickFreshCalculation(q, rows, routeTags, new Set()));
  assert.ok(match, "at least one indexed calculation should have a comparable alternative");
  const result = pickFreshCalculation(match, rows, routeTags, new Set());
  assert.ok(result && result.id !== match.id);
  assert.equal(result.tier, match.tier);
  assert.equal(result.difficulty, match.difficulty);
  assert.notEqual(pickFreshCalculation(match, rows, routeTags, new Set([result.id]))?.id, result.id);
});
