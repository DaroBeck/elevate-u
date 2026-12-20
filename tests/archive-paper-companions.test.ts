import assert from "node:assert/strict";
import { test } from "node:test";
import companions from "../src/lib/paperArchives/addons/verified-withdrawn-paper-companions.json";
import aea from "../src/lib/paperArchives/aeaMathematics.json";
import { getArchiveResourceEntry, isArchiveQuestionPaper, isExamMaterial } from "../src/lib/withdrawnQualificationResources";

test("verified companions appear on the exact archived subject under exam materials", () => {
  for (const [key, additions] of Object.entries(companions)) {
    const [category, subject] = key.split("/");
    const entry = getArchiveResourceEntry(category, subject);
    if (!entry) assert.fail(`Unrecognised archive entry: ${key}`);
    for (const addition of additions) {
      assert.ok(entry.resources.some(row => row.href === addition.href || row.href.replace("://www.freeexampapers.com/", "://freeexampapers.com/") === addition.href.replace("://www.freeexampapers.com/", "://freeexampapers.com/")), addition.href);
      assert.ok(isExamMaterial(addition), addition.label);
      assert.match(addition.href, /^https:\/\//);
      if (/mark (?:scheme|instructions)|marking instructions|examiner report|transcript/i.test(addition.label)) {
        assert.equal(isArchiveQuestionPaper(addition), false, addition.label);
      }
    }
  }
});

test("Pearson publishes the five earliest previously omitted AEA mathematics sittings with matched support", () => {
  for (const year of [2002, 2003, 2004, 2005, 2007]) {
    const rows = aea.papers.filter(row => row.year === year && row.kind === "past");
    assert.equal(rows.length, 1);
    const [row] = rows;
    assert.equal(row.code, "9801/01");
    for (const url of [row.questionPaper, row.markScheme, row.examinerReport]) {
      if (!url) assert.fail(`Missing Pearson document for ${year}`);
      assert.match(url, /^https:\/\/qualifications\.pearson\.com\/.*\/2013\/Exam%20materials\//);
    }
  }
});
