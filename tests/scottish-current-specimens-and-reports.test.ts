import assert from "node:assert/strict";
import test from "node:test";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import data from "../src/lib/paperArchives/addons/scottish-current-specimens-and-reports-20261220.json";

test("2027 Scottish specimens are separate from real exam diets and link to exact official marking pages", () => {
  for (const [level, subject] of [
    ["national-5","chemistry"],["higher","chemistry"],["advanced-higher","chemistry"],
    ["national-5","physics"],["higher","physics"],["advanced-higher","physics"],
    ["national-5","practical-cookery"],
  ]) {
    const papers = getExactPastPapers(level, subject, "sqa")!.papers;
    const specimen = papers.find(p => p.session === "Specimen (2027 exam format)");
    assert.equal(specimen?.kind, "specimen");
    assert.match(specimen?.markScheme ?? "", /^https:\/\/www\.sqa\.org\.uk\/.+\.pdf#page=\d+$/);
    assert.ok(papers.some(p => p.kind === "past" && p.year === 2025));
  }
});

test("board reports fill existing sittings; undated specimens stay as official resource links", () => {
  const n5 = getExactPastPapers("national-5", "electronics", "sqa")!;
  assert.ok(n5.papers.find(p => p.year === 2024)?.examinerReport?.includes("course-report-practical-electronics"));
  for (const row of Object.values(data)) {
    for (const link of ("collections" in row ? row.collections ?? [] : [])) {
      assert.equal(new URL(link.url).hostname, "www.sqa.org.uk");
      assert.match(link.label, /specimen question paper/i);
      assert.doesNotMatch(link.label, /gaelic medium|gaelic translation/i);
    }
  }
});
