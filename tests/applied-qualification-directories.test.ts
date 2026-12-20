import assert from "node:assert/strict";
import test from "node:test";
import { otherDropdown } from "../src/lib/navigation";
import { addedQualifications } from "../src/lib/qualificationAdditions";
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
