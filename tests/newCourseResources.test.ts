import assert from "node:assert/strict";
import { test } from "node:test";
import { getExactPastPapers, getPastPapers } from "../src/lib/paperCatalog";
import { getSpecificationDocs } from "../src/lib/specifications";

test("CCEA official archives are collections, not mislabeled exam sessions", () => {
  const gcse = getExactPastPapers("gcse", "biology", "ccea")!;
  assert.equal(gcse.papers.length, 0);
  assert.equal(gcse.source?.url, "https://apps.ccea.org.uk/pastpapers/GCSE/biology/biology-gcse.zip");
  assert.ok(gcse.collections?.some(x => x.label.includes("specimen")));
  const as = getExactPastPapers("as-level", "biology", "ccea")!;
  assert.ok(as.source?.label.includes("combined AS and A Level"));
  assert.ok(getSpecificationDocs("gcse", "biology", "ccea").some(x => x.url.includes("/Specifications/")));
});

test("OxfordAQA retains a verified live AS sitting and distinguishes it from specimens", () => {
  const as = getExactPastPapers("as-level", "english-language", "oxfordaqa")!;
  assert.ok(as.papers.some(x => x.session === "January 2021" && x.kind === "past"));
  const full = getPastPapers("a-level", "economics", "oxfordaqa")!;
  assert.ok(full.papers.some(x => x.qualificationLevel === "a-level" && x.kind === "specimen"));
  assert.ok(full.papers.some(x => x.qualificationLevel === "as-level" && x.kind === "specimen"));
});

test("new IB school-based subjects link official guides without inventing exams", () => {
  const docs = getSpecificationDocs("ib", "astronomy", "sl");
  assert.ok(docs.some(d => d.url.endsWith("astronomy-guide-sbs.pdf")));
  const archive = getExactPastPapers("ib", "astronomy", "sl")!;
  assert.equal(archive.papers.length, 0);
  assert.match(archive.archiveNote ?? "", /does not list public sample exam papers/);
});
