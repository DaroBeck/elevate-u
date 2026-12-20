import assert from "node:assert/strict";
import test from "node:test";
import sqaPapers from "../src/lib/paperArchives/addons/sqa-past-papers.json";
import { getCourseOverview } from "../src/lib/courseOverview";
import { headerLevelMenus, levelNav } from "../src/lib/navigation";
import { SCOTTISH_LEVELS, sqaCategoriesFor, sqaSubjectsFor } from "../src/lib/sqaCourses";
import { getSpecificationDocs } from "../src/lib/specifications";
import { examBoardsFor, resolveSubjectForLevel, slugify } from "../src/lib/subjects";

test("the Scotland menu offers National 5, Higher and Advanced Higher", () => {
  const menu = headerLevelMenus.find(item => item.label === "SCOTLAND");
  assert.deepEqual(menu?.levels.map(level => level.href), ["/national-5", "/higher", "/advanced-higher"]);
  for (const href of ["/national-5", "/higher", "/advanced-higher"]) assert.ok(levelNav.some(item => item.href === href));
});

test("every Scottish course has one board, an official specification and an assessment model", () => {
  let routes = 0;
  for (const level of SCOTTISH_LEVELS) {
    assert.equal(sqaCategoriesFor(level).flatMap(c => c.subjects).length, sqaSubjectsFor(level).length);
    for (const name of sqaSubjectsFor(level)) {
      const slug = slugify(name);
      assert.equal(resolveSubjectForLevel(level, slug), name);
      assert.deepEqual(examBoardsFor(level, name).map(board => board.code), ["sqa"]);
      const docs = getSpecificationDocs(level, slug, "sqa");
      assert.ok(docs.some(doc => /^https:\/\/www\.sqa\.org\.uk\/.+\.pdf$/.test(doc.url)), `${level}/${slug}`);
      const overview = getCourseOverview(level, slug, "sqa")?.[0];
      assert.ok(overview?.assessments.length && overview.topics?.length, `${level}/${slug}`);
      assert.match(overview!.code, /^C\d{3} 7[567]$/);
      routes++;
    }
  }
  assert.equal(routes, 135);
});

test("Scottish courses that sit exams list official past papers", () => {
  const catalogue = sqaPapers as Record<string, { papers: { questionPaper?: string; markScheme?: string; extras?: { url: string }[] }[] }>;
  for (const route of ["national-5/biology/sqa", "higher/mathematics/sqa", "advanced-higher/physics/sqa", "national-5/gaidhlig/sqa", "higher/gaelic-learners/sqa"]) {
    assert.ok(catalogue[route]?.papers.length, route);
  }
  for (const [route, archive] of Object.entries(catalogue)) {
    for (const paper of archive.papers) {
      for (const url of [paper.questionPaper, paper.markScheme, ...(paper.extras ?? []).map(extra => extra.url)]) {
        if (url) assert.match(url, /^https:\/\/www\.sqa\.org\.uk\//, route);
      }
    }
  }
});

test("accented course names get plain URLs", () => {
  assert.equal(slugify("Gàidhlig"), "gaidhlig");
  assert.equal(slugify("Arabic (9–1)"), "arabic-9-1");
});
