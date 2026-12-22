import assert from "node:assert/strict";
import test from "node:test";
import { gcseHeaderGroups } from "../src/lib/gcseHeaderMenu";
import { allSubjectsForLevel, subjectsForLevel, examBoardsFor, internationalExamBoardRank, OTHER_SUBJECTS_LABEL, slugify } from "../src/lib/subjects";

const internationalLabels = ["International Edexcel", "International Cambridge", "International Oxford AQA"];

test("GCSE and IGCSE Biology share one flyout with domestic courses followed by the three international boards", () => {
  const biology = gcseHeaderGroups().find(group => group.key === "biology");
  assert.ok(biology);
  assert.deepEqual(biology.entries.slice(-3).map(entry => entry.label), internationalLabels);
  assert.deepEqual(biology.entries.slice(-3).map(entry => entry.directHref), [
    "/igcse/biology/edexcel", "/igcse/biology/cambridge", "/igcse/biology/oxfordaqa",
  ]);
  assert.ok(biology.entries.slice(0, -3).every(entry => entry.directHref.startsWith("/gcse/")));
});

test("every featured GCSE and IGCSE board route appears once, with international alternatives last", () => {
  const groups = gcseHeaderGroups();
  const actual = groups.flatMap(group => group.entries.map(entry => entry.directHref));
  const expected = (["gcse", "igcse"] as const).flatMap(level =>
    subjectsForLevel(level).filter(name => name !== OTHER_SUBJECTS_LABEL).flatMap(name =>
      examBoardsFor(level, name).map(board => `/${level}/${slugify(name)}/${board.code}`)));
  assert.equal(new Set(actual).size, actual.length);
  assert.deepEqual(actual.sort(), [...new Set(expected)].sort());
  for (const group of groups) {
    const qualifications = group.entries.map(entry => Number(entry.directHref.startsWith("/igcse/")));
    assert.deepEqual(qualifications, qualifications.slice().sort(), group.label);
  }
});

test("all AS, A Level and IGCSE subjects use one standard board order and explicit labels", () => {
  for (const level of ["as-level", "a-level", "igcse"] as const) {
    for (const subject of allSubjectsForLevel(level)) {
      const boards = examBoardsFor(level, subject);
      const ranks = boards.map(board => internationalExamBoardRank(level, board.code));
      assert.deepEqual(ranks, ranks.slice().sort((a, b) => a - b), `${level}/${subject}`);
      for (const board of boards) {
        const rank = internationalExamBoardRank(level, board.code);
        if (rank) assert.equal(board.name, internationalLabels[rank - 1]);
      }
    }
  }
  for (const level of ["as-level", "a-level"] as const) {
    assert.deepEqual(examBoardsFor(level, "Biology").slice(-3).map(board => board.name), internationalLabels);
  }
});

test("UK Edexcel and Cambridge O Level labels remain unchanged", () => {
  assert.equal(examBoardsFor("gcse", "Biology").find(board => board.code === "edexcel")?.name, "Edexcel");
  assert.equal(examBoardsFor("o-level", "Biology").find(board => board.code === "cambridge")?.name, "Cambridge");
});

test("the compact header shows only the original featured subjects", () => {
  const groups = gcseHeaderGroups();
  const featured = new Set([...subjectsForLevel("gcse"), ...subjectsForLevel("igcse")].filter(subject => subject !== OTHER_SUBJECTS_LABEL).map(slugify));
  assert.deepEqual(new Set(groups.map(group => group.key)), featured);
  assert.ok(!groups.some(group => group.key === "accounting" || group.key === "business"));
  for (const level of ["gcse", "igcse", "as-level", "a-level"] as const) {
    const full = allSubjectsForLevel(level).filter(subject => subject !== OTHER_SUBJECTS_LABEL);
    const main = subjectsForLevel(level);
    assert.ok(full.some(subject => !main.includes(subject)), level);
    assert.ok(main.every(subject => full.includes(subject)), level);
  }
});
