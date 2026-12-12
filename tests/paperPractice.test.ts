import assert from "node:assert/strict";
import { test } from "node:test";
import { filterArchive, formatClock, hasRecordedScore, readArchiveSelection, secondsRemaining, writeArchiveSelection } from "../src/lib/paperPractice";
import { getPastPapers, pastPaperKey } from "../src/lib/pastPapers";

const biology = getPastPapers("gcse", "biology", "aqa")!;
const all = { group: "", year: "", variant: "", order: "newest" as const };

test("the pilot is limited to standalone AQA GCSE Biology", () => {
  assert.ok(biology?.papers.length);
  assert.equal(getPastPapers("gcse", "chemistry", "aqa"), undefined);
  assert.equal(getPastPapers("gcse", "biology", "edexcel"), undefined);
  assert.equal(getPastPapers("a-level", "biology", "aqa"), undefined);
  const keyed = new Set(biology.papers.map(pastPaperKey));
  assert.equal(keyed.size, biology.papers.length);
  for (const year of ["2022", "2023", "2024", "2025"]) {
    assert.deepEqual(filterArchive(biology.papers, { ...all, year }).map((paper) => paper.code),
      ["8461/1F", "8461/1H", "8461/2F", "8461/2H"]);
  }
  assert.ok(biology.papers.every((paper) => paper.durationMinutes === 105 &&
    paper.questionPaper?.startsWith("https://www.aqa.org.uk/files/") &&
    paper.markScheme?.startsWith("https://www.aqa.org.uk/files/")));
});

test("archive can combine filters and sort by year in either direction", () => {
  const matched = filterArchive(biology.papers, { ...all, group: "Paper 2", year: "2024", variant: "Higher" });
  assert.deepEqual(matched.map((paper) => paper.code), ["8461/2H"]);
  assert.equal(filterArchive(biology.papers, all)[0].year, 2025);
  assert.equal(filterArchive(biology.papers, { ...all, order: "oldest" })[0].year, 2016);
  assert.equal(filterArchive(biology.papers, { ...all, year: "2017" }).length, 0);
});

test("the timer is deadline-based and stops counting at zero", () => {
  assert.equal(formatClock(105 * 60), "01:45:00");
  assert.equal(secondsRemaining(60001, 1), 60);
  assert.equal(secondsRemaining(60500, 60000), 1);
  assert.equal(secondsRemaining(60000, 75000), 0);
  assert.equal(formatClock(0), "00:00:00");
});

test("shared links restore public filters without sharing completion data", () => {
  const source = new URL("https://example.test/past-papers?keep=1#papers");
  const selection = {
    legacy: false, modified: false, groupBy: "group" as const,
    filters: { group: "Paper 2", year: "2024", variant: "Higher", order: "oldest" as const },
  };
  const shared = writeArchiveSelection(source, selection);
  assert.deepEqual(readArchiveSelection(shared.searchParams, biology.papers), selection);
  assert.equal(shared.searchParams.get("keep"), "1");
  assert.equal(shared.hash, "#papers");
  assert.equal(shared.searchParams.has("hideCompleted"), false);
  assert.deepEqual(readArchiveSelection(new URLSearchParams("tier=unknown&paper=bogus&year=0000&sort=bad"), biology.papers).filters, all);
});

test("completion needs a saved score and zero marks counts", () => {
  assert.equal(hasRecordedScore("0"), true);
  assert.equal(hasRecordedScore(""), false);
  assert.equal(hasRecordedScore("NaN"), false);
  assert.equal(hasRecordedScore(undefined), false);
});
