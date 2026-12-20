import assert from "node:assert/strict";
import test from "node:test";
import domestic from "../src/lib/paperArchives/addons/verified-cambridge-domestic-historical-20261220.json";
import international from "../src/lib/paperArchives/addons/verified-cambridge-withdrawn-0610-20261220.json";
import { archiveResourceCollections, getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

test("Cambridge publisher archive documents land on their exact subject and qualification", () => {
  const urls = new Set<string>();
  for (const [key, { title, resources }] of Object.entries(domestic)) {
    const [category, subject] = key.split("/");
    const entry = getArchiveResourceEntry(category, subject);
    assert.ok(entry, key);
    assert.equal(entry.record.title, title);
    if (category !== "domestic-o-level") assert.equal(entry.group.classification, "superseded-specification");
    for (const resource of resources) {
      assert.equal(entry.resources.filter(({ href }) => href === resource.href).length, 1);
      assert.match(resource.href, /^https:\/\/www\.cambridgeassessment\.org\.uk\/Images\//i);
      assert.equal(isArchiveQuestionPaper(resource), /\bquestion paper\b/i.test(resource.label));
      assert.ok(!urls.has(resource.href.toLowerCase()));
      urls.add(resource.href.toLowerCase());
    }
  }
  assert.ok(urls.size > 100);
  assert.equal(archiveResourceCollections.filter(g => g.id.startsWith("legacy-cambridge-domestic-")).length, 2);
});

test("withdrawn Cambridge international companion documents keep the exact exam code and are not counted as papers", () => {
  for (const [key, resources] of Object.entries(international)) {
    const [category, subject] = key.split("/");
    const entry = getArchiveResourceEntry(category, subject);
    assert.ok(entry, key);
    for (const resource of resources) {
      assert.ok(resource.label.endsWith(entry.code!) || resource.label.includes(entry.code + "/"), resource.label);
      assert.equal(entry.resources.filter(({ href }) => href === resource.href).length, 1);
      assert.equal(isArchiveQuestionPaper(resource), /\bquestion paper\b/i.test(resource.label));
    }
  }
});
