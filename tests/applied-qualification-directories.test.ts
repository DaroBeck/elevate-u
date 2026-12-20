import assert from "node:assert/strict";
import test from "node:test";
import { otherDropdown } from "../src/lib/navigation";
import { addedQualifications, deferredQualifications } from "../src/lib/qualificationAdditions";
import { appliedFamily } from "../src/lib/qualificationFamilies";
import { getSpecificationDocs } from "../src/lib/specifications";
import { allSubjectsForLevel, examBoardsFor, resolveSubjectForLevel, slugify } from "../src/lib/subjects";

test("Other opens separate directories without changing existing course routes", () => {
  assert.deepEqual(otherDropdown.slice(0,4).map(item => item.href), ["/level-2", "/level-3", "/t-levels", "/btecs"]);
  const suites = addedQualifications.filter(row => appliedFamily(row.subject));
  assert.ok(suites.filter(row => appliedFamily(row.subject) === "t-levels").length >= 30);
  assert.ok(suites.filter(row => appliedFamily(row.subject) === "btecs").length >= 20);
  for (const row of suites) {
    if (row.level !== "level-2" && row.level !== "level-3") continue;
    const slug = slugify(row.subject);
    assert.equal(resolveSubjectForLevel(row.level, slug), row.subject);
    assert.ok(examBoardsFor(row.level, row.subject).some(board => board.code === row.board.code), row.subject);
    assert.ok(getSpecificationDocs(row.level, slug, row.board.code).length, row.subject);
  }
});

test("Gaelic-medium and Welsh-medium first-language courses are out of current browse", () => {
  for (const level of ["national-5", "higher", "advanced-higher"] as const) {
    assert.equal(resolveSubjectForLevel(level, "gaidhlig"), undefined);
    assert.ok(allSubjectsForLevel(level).includes("Gaelic (Learners)"));
  }
  assert.equal(resolveSubjectForLevel("gcse", "cymraeg-language-and-literature"), undefined);
  assert.equal(resolveSubjectForLevel("gcse", "welsh-literature"), undefined);
  assert.equal(resolveSubjectForLevel("gcse", "core-cymraeg"), "Core Cymraeg");
});

test("new English-medium listings have exact routes and official specification links", () => {
  assert.ok(resolveSubjectForLevel("igcse", "american-history-us"));
  for (const row of addedQualifications.filter(row => row.level === "level-2" && /functional skills|working with children/i.test(row.subject))) {
    const slug = slugify(row.subject);
    assert.ok(resolveSubjectForLevel("level-2", slug));
    assert.ok(getSpecificationDocs("level-2", slug, row.board.code).length);
  }
});

test("the curated lists hide paused awards but preserve their source rows", () => {
  assert.ok(deferredQualifications.some(row => row.board.code === "ual"));
  assert.ok(deferredQualifications.some(row => row.subject === "Business" && row.board.code === "wjec"));
  assert.ok(deferredQualifications.some(row => row.subject === "Applied General Business" && row.board.code === "aqa"));
  for (const row of deferredQualifications) {
    if (row.level !== "level-2" && row.level !== "level-3") continue;
    assert.ok(!examBoardsFor(row.level,row.subject).some(board=>board.code===row.board.code));
    assert.ok(row.docs.length);
  }
  for (const [level,subject,board] of [
    ["level-2","Further Maths","aqa"],["level-2","Additional Maths","wjec"],
    ["level-2","Functional Skills Mathematics","edexcel"],["level-2","Creative iMedia","ocr"],
    ["level-3","Additional Maths","ocr"],["level-3","Criminology","wjec"],
    ["level-3","Extended Project","aqa"],["level-3","Core Maths","aqa"],
    ["level-3","Applied Science","ocr"],["gcse","Business","aqa"],["a-level","Business","aqa"],
  ] as const) assert.ok(examBoardsFor(level,subject).some(item=>item.code===board), subject);
});
