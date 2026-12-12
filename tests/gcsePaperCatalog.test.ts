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
      assert.ok(archive && (archive.papers.length || archive.archiveNote && archive.source), route);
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
        assert.ok(archive && (archive.papers.length || archive.archiveNote && archive.source), route);
        assert.equal(new Set(archive.papers.map(pastPaperKey)).size, archive.papers.length, route);
        assert.ok(archive.papers.every((paper) => Boolean(paper.questionPaper || paper.markScheme || paper.examinerReport)), route);
      }
    }
  }
});

test("IB bookmarks distinguish official guides from available public specimens", () => {
  for (const subject of allSubjectsForLevel("ib")) {
    for (const board of examBoardsFor("ib", subject)) {
      const archive = getPastPapers("ib", slugify(subject), board.code);
      assert.ok(archive && archive.source && /^(www\.)?ibo\.org$/.test(new URL(archive.source.url).hostname), `${subject}/${board.code}`);
      assert.ok(archive.archiveNote || archive.papers.length, subject);
      for (const p of archive.papers) assert.equal(p.kind, "specimen");
    }
  }
  assert.equal(getPastPapers("ib", "mathematics-analysis-and-approaches", "hl")?.papers.length, 3);
  assert.equal(getPastPapers("ib", "theory-of-knowledge", "core")?.papers.length, 0);
});

test("AP uses public released sections and coursework rather than fake full exams", () => {
  for (const subject of allSubjectsForLevel("ap")) {
    const archive = getPastPapers("ap", slugify(subject), "collegeboard");
    assert.ok(archive && archive.source?.url.startsWith("https://apcentral.collegeboard.org/"), subject);
    assert.ok(archive.archiveNote, subject);
    for (const paper of archive.papers) {
      assert.ok(paper.assessmentType === "free-response" || paper.assessmentType === "coursework");
      assert.ok(paper.questionPaperLabel && !paper.questionPaper?.includes("drive.google"));
    }
  }
  assert.ok(getPastPapers("ap", "ap-calculus-ab", "collegeboard")?.papers.some(p => p.assessmentType === "free-response"));
  assert.equal(getPastPapers("ap", "ap-networking", "collegeboard")?.papers.length, 0);
});
