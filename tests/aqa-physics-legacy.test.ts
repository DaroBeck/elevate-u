import assert from "node:assert/strict";
import { test } from "node:test";
import { getExactPastPapers, getPastPapers } from "../src/lib/paperCatalog";
import { pastPaperKey } from "../src/lib/pastPapers";
import { verifiedLegacySupport } from "../src/lib/paperArchives/freeExamPapersArchive";

test("legacy AQA Physics appears at the correct level without duplicating AS on its combined archive", () => {
  const as = getExactPastPapers("as-level", "physics", "aqa")!.papers.filter(row => row.legacy);
  const a2 = getExactPastPapers("a-level", "physics", "aqa")!.papers.filter(row => row.legacy);
  assert.ok(as.length >= 28 && as.every(row => /^PHYA[12]$/.test(row.code!)));
  assert.ok(a2.every(row => !/^PHYA[12]$/.test(row.code!)));
  assert.ok(as.some(row => row.session === "January 2009" && row.code === "PHYA1" && row.examinerReport));
  const combined = getPastPapers("a-level", "physics", "aqa")!.papers.filter(row => row.legacy);
  const matching = combined.filter(row => row.session === "June 2014" && row.code === "PHYA1");
  assert.equal(matching.length, 1);
  assert.equal(matching[0].qualificationLevel, "as-level");
  assert.equal(pastPaperKey(matching[0]), "2014|June 2014|PHYA1|PHYA1 (old spec)|PHYA1||");
});

test("legacy AQA Physics resit releases and specimens use the correct companions", () => {
  const as = getExactPastPapers("as-level", "physics", "aqa")!.papers;
  const a = getExactPastPapers("a-level", "physics", "aqa")!.papers;
  assert.equal(as.find(row => row.session === "June 2017" && row.code === "PHYA2")?.maxMarks, 70);
  assert.ok(as.find(row => row.session === "June 2017" && row.code === "PHYA1")?.markScheme?.includes("Jun17"));
  assert.equal(as.filter(row => row.kind === "specimen" && row.legacy).length, 2);
  assert.ok(a.some(row => row.session === "June 2015" && row.code === "PHYA5/2AR" && row.markScheme?.includes("2AR")));
  assert.ok(a.some(row => row.session === "June 2017" && row.code === "PHYA5BD" && row.markScheme?.includes("2D")));
  assert.ok(verifiedLegacySupport("as-level/physics/aqa").some(item => item.href.includes("AS-DFB")));
  assert.ok(!verifiedLegacySupport("as-level/physics/aqa").some(item => item.href.includes("A2-DFB")));
});
