import assert from "node:assert/strict";
import test from "node:test";
import { archiveSubjectKey, getArchiveResourceEntry, archiveDirectoryEntries } from "../src/lib/withdrawnQualificationResources";
import specs from "../src/lib/paperArchives/addons/pearson-legacy-route-specs-dec24.json";

test("exact publisher-verified old Pearson specifications have distinct archived subjects and correct codes", () => {
  const directory = archiveDirectoryEntries();
  let total = 0;
  for (const [group, rows] of Object.entries(specs)) {
    assert.equal(directory.filter(g => g.id === group).length, 1);
    for (const record of rows) {
      total++;
      const entry = getArchiveResourceEntry(group, archiveSubjectKey(record));
      assert.equal(entry?.record.code, record.code);
      assert.equal(entry?.group.classification, "superseded-specification");
      assert.ok(entry?.resources.some(doc => doc.href === record.resources[0].href));
      assert.match(record.source, /^https:\/\/qualifications\.pearson\.com\/content\/dam\/pdf\//);
    }
  }
  assert.equal(total, 22);
  assert.match(specs["legacy-pearson-gce-2008"].find(r => r.title === "Mathematics (modular)")!.code, /9371.*9372.*9373.*9374/);
  assert.match(specs["legacy-pearson-gce-2008"].find(r => r.title.includes("Product Design"))!.code, /9RM01.*9GR01/);
  assert.equal(specs["legacy-pearson-gce-2008"].find(r => r.title === "Global Development")!.code, "8GL01");
});
