import assert from "node:assert/strict";
import { test } from "node:test";
import archive from "../src/lib/paperArchives/addons/scottish-specimen-arrangements-dec22.json";
import { archiveDirectoryEntries, getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

test("publisher specimens and arrangements appear only on the exact legacy qualification routes", () => {
  const urls = new Set<string>();
  for (const [key, links] of Object.entries(archive)) {
    const [level, subject] = key.split("/");
    const route = getArchiveResourceEntry(level, subject);
    assert.ok(route, key);
    for (const row of links) {
      assert.ok(route.resources.some(resource => resource.href === row.href), row.href);
      assert.ok(!urls.has(row.href), row.href);
      urls.add(row.href);
      assert.match(row.href, /^https:\/\/www\.sqa\.org\.uk\/files\/nq\/.+\.pdf$/i);
      assert.equal(isArchiveQuestionPaper(row), row.label.startsWith("SQA specimen question paper"), row.label);
      assert.doesNotMatch(row.label, /\bmock\b|\bprelim\b|unreleased/i);
    }
  }
  assert.ok(urls.size > 45);
});
test("a previously uncatalogued course and edition variants retain their identity", () => {
  const structures = archiveDirectoryEntries().find(route => route.id === "scottish-intermediate-2")?.records.find(record => record.subject === "structures");
  assert.equal(structures?.questionPaperCount, 1);
  const psychology = getArchiveResourceEntry("scottish-advanced-higher-legacy", "psychology");
  assert.equal(psychology?.resources.filter(row => row.label.includes("C071/SQP192")).length, 2);
});
