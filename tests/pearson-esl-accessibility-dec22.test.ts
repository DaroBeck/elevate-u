import assert from "node:assert/strict";
import test from "node:test";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import type { PastPaper } from "../src/lib/pastPapers";

test("public 4ES1 accessibility bundles appear once on the exact Edexcel ESL route", () => {
  const archive = getExactPastPapers("igcse", "english-as-2nd-language", "edexcel");
  assert.ok(archive);
  const days = ["June 2019", "November 2020", "June 2022", "January 2023", "June 2023", "June 2024", "June 2025"];
  for (const session of days) {
    const packs: PastPaper[] = archive.papers.filter(p => p.code === "4ES1" && p.session === session && p.questionPaper?.includes("/modified-papers-4es1-"));
    assert.equal(packs.length, 1, session);
    assert.equal(packs[0].modified, true);
    assert.equal(packs[0].legacy, true);
    assert.equal(packs[0].questionPaperOutboundOnly, true);
    assert.match(packs[0].questionPaper ?? "", /^https:\/\/qualifications\.pearson\.com\/.+\.zip$/);
  }
  assert.ok(archive.papers.some(p => p.code?.startsWith("4WES1/") && !p.modified));
  assert.ok(archive.papers.some(p => p.code === "4WES" && p.modified), "Existing modular bundle is preserved");
});
