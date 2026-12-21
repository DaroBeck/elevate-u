import assert from "node:assert/strict";
import test from "node:test";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { isSpoilerDocument } from "../src/lib/paperPractice";

test("AQA legacy listening transcripts attach to one exact paper, preserve listening audio and are marked as spoilers", () => {
  for (const [subject, code] of [["french", "8658"], ["german", "8668"], ["spanish", "8698"]]) {
    const papers = getExactPastPapers("gcse", subject, "aqa")!.papers;
    for (const year of [2022, 2023]) for (const tier of ["LF", "LH"]) {
      const transcript = `https://filestore.aqa.org.uk/sample-papers-and-mark-schemes/${year}/june/AQA-${code}${tier}-TR-JUN${year % 100}.PDF`;
      const rows = papers.filter(p => p.extras?.some(item => item.url === transcript));
      assert.equal(rows.length, 1);
      assert.match(rows[0].questionPaper ?? "", new RegExp(`${code}${tier}-QP-JUN${year % 100}\\.pdf$`, "i"));
      assert.equal(rows[0].year, year);
      const extras = rows[0].extras ?? [];
      assert.ok(extras.some(item => item.label === "Listening audio" && !isSpoilerDocument(item.label)));
      assert.ok(extras.some(item => item.url === transcript && isSpoilerDocument(item.label)));
    }
  }
});
