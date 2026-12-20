import assert from "node:assert/strict";
import { test } from "node:test";
import data from "../src/lib/paperArchives/addons/verified-wjec-legacy-0410-20261220.json";
import { getArchiveResourceEntry, isArchiveQuestionPaper, isExamMaterial } from "../src/lib/withdrawnQualificationResources";

test("withdrawn WJEC documents are indexed exactly once and mark schemes are not counted as papers", () => {
  const urls = new Set<string>();
  let questions = 0;
  for (const [route, records] of Object.entries(data)) {
    const [category, subject] = route.split("/");
    const entry = getArchiveResourceEntry(category,subject);
    assert.ok(entry, route);
    for (const item of records) {
      assert.match(item.href,/^https:\/\/(?:pastpapers\.download\.wjec\.co\.uk|(?:www\.)?freeexampapers\.com)\//);
      assert.equal(entry.resources.filter(r=>r.href===item.href).length,1,item.href);
      assert.equal(isExamMaterial(item),true);
      assert.ok(!urls.has(item.href),item.href);
      urls.add(item.href);
      if (item.label.endsWith("question paper")) questions++;
      assert.equal(isArchiveQuestionPaper(item),item.label.endsWith("question paper"),item.label);
    }
  }
  assert.deepEqual([urls.size,questions],[101,49]);
});
