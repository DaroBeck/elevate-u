import assert from "node:assert/strict";
import { test } from "node:test";
import { getPastPapers } from "../src/lib/paperCatalog";
import { pastPaperKey } from "../src/lib/pastPapers";
import { allSubjectsForLevel, examBoardsFor, gcseSubjects, slugify } from "../src/lib/subjects";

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

test("each configured International GCSE and O Level route has an official archive record", () => {
  for (const level of ["igcse", "o-level"] as const) {
    for (const subject of allSubjectsForLevel(level)) {
      if (slugify(subject) === "other-subjects") continue;
      for (const board of examBoardsFor(level, subject)) {
        const route = `${level}/${subject}/${board.code}`;
        const archive = getPastPapers(level, slugify(subject), board.code);
        assert.ok(archive?.papers.length, route);
        assert.equal(new Set(archive.papers.map(pastPaperKey)).size, archive.papers.length, route);
        assert.ok(archive.papers.every((paper) => Boolean(paper.questionPaper || paper.markScheme || paper.examinerReport)), route);
      }
    }
  }
});
