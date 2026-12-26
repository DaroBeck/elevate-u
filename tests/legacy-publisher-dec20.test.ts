import assert from "node:assert/strict";
import test from "node:test";
import first from "../src/lib/paperArchives/addons/legacy-publisher-1220-1.json";
import other from "../src/lib/paperArchives/addons/legacy-publisher-1220-2.json";
import { archiveDirectoryEntries, archiveSubjectKey, getArchiveResourceEntry } from "../src/lib/withdrawnQualificationResources";

test("verified legacy Pearson and OCR files appear on exact archived subjects", () => {
  const directory = archiveDirectoryEntries();
  const groups = [...first, ...other];
  const resources = new Set<string>();
  let routes = 0;
  for (const group of groups) {
    assert.equal(directory.filter(g => g.id === group.id).length, 1);
    for (const subject of group.records) {
      routes++;
      const entry = getArchiveResourceEntry(group.id, archiveSubjectKey(subject));
      assert.equal(entry?.group.classification, "superseded-specification");
      for (const resource of subject.resources) {
        assert.ok(entry?.resources.some(found => found.href === resource.href), resource.href);
        resources.add(resource.href);
      }
    }
  }
  assert.equal(routes, 91);
  assert.equal(resources.size, 2785); // Existing publisher batches include eight later verified links.
});

test("follow-up OCR and WJEC legacy syllabuses attach to exact archive routes", () => {
  const groups = archiveDirectoryEntries().filter(g => /legacy-ocr-gce-other-specifications|legacy-wjec-gcse-2015-2021-specifications/.test(g.id));
  assert.equal(groups.length, 2);
  const additional = getArchiveResourceEntry("legacy-ocr-gcse-pre-reform", "history-a-schools-history-project");
  assert.ok(additional?.resources.some(r => /specification/i.test(r.label)));
});
