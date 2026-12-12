import assert from "node:assert/strict";
import { test } from "node:test";
import { getPastPapers } from "../src/lib/paperCatalog";
import { pastPaperKey } from "../src/lib/pastPapers";
import { examBoardsFor, gcseSubjects, slugify } from "../src/lib/subjects";

test("all configured GCSE qualifications have a public paper or sample archive", () => {
  for (const subject of gcseSubjects) {
    if (subject === "Other Subjects") continue;
    for (const board of examBoardsFor("gcse", subject)) {
      const route = `${subject}/${board.code}`;
      const archive = getPastPapers("gcse", slugify(subject), board.code);
      assert.ok(archive?.papers.length, route);
      assert.ok(archive.source?.url.startsWith("https://"), route);
      assert.equal(new Set(archive.papers.map(pastPaperKey)).size, archive.papers.length, route);
      for (const p of archive.papers) {
        assert.ok(p.questionPaper || p.markScheme || p.examinerReport, route);
        assert.ok(!p.questionPaper?.includes("/secure/"), route);
      }
    }
  }
});
