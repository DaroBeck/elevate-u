import assert from "node:assert/strict";
import { test } from "node:test";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import cambridge from "../src/lib/paperArchives/addons/cambridge-historical-exams.json";
import ccea from "../src/lib/paperArchives/addons/ccea-cleared-exams.json";
import ocr from "../src/lib/paperArchives/addons/ocr-legacy-biocs-official.json";
import applied from "../src/lib/paperArchives/addons/aqa-applied-general-public.json";

test("batch adds genuine exams on the exact routes with official source links", () => {
  const groups = [cambridge, ccea, ocr, applied];
  for (const group of groups) for (const [route, entry] of Object.entries(group)) {
    const [level, subject, board] = route.split("/");
    const papers = getExactPastPapers(level, subject, board)!.papers;
    for (const p of entry.papers) {
      const visible = papers.find(row => row.questionPaper === p.questionPaper);
      assert.ok(visible, route + " " + p.code);
      assert.equal(visible.session, p.session);
      assert.equal(visible.code, p.code);
      assert.ok(
        ["aqa.org.uk", "cambridgeinternational.org", "ccea.org.uk", "ocr.org.uk"]
          .some(root => new URL(visible.questionPaper!).hostname.replace(/^www\./, "") === root),
        visible.questionPaper,
      );
      assert.ok(!(p.year >= 2026) || (board === "aqa" && p.session === "January 2026" && route.startsWith("level-3/applied-general-")));
      assert.ok(!/\bshadow\b/i.test(p.title + " " + visible.questionPaper));
    }
  }
});
test("AS and A level OCR legacy options remain separate", () => {
  const as = getExactPastPapers("as-level", "biology", "ocr-a")!.papers;
  const a2 = getExactPastPapers("a-level", "biology", "ocr-a")!.papers;
  assert.ok(as.some(p => p.session === "June 2017" && p.code?.startsWith("F211")));
  assert.ok(a2.some(p => p.session === "June 2017" && p.code?.startsWith("F215")));
  assert.ok(!as.some(p => p.code?.startsWith("F215")));
  assert.ok(as.some(p => p.session === "June 2016" && p.code?.startsWith("F212") && p.durationMinutes === 105 && p.examinerReport));
});
