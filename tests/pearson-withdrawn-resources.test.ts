import test from "node:test";
import assert from "node:assert/strict";
import gcse from "../src/lib/paperArchives/addons/verified-pearson-withdrawn-gcse.json";
import aea from "../src/lib/paperArchives/addons/verified-pearson-withdrawn-aea.json";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

test("verified withdrawn Pearson resources resolve only to their exact subjects", () => {
  const added = [...Object.entries(gcse),...Object.entries(aea)];
  for (const [route, resources] of added) {
    const [category,slug] = route.split("/");
    const resolved = getArchiveResourceEntry(category,slug);
    assert.ok(resolved,route);
    assert.equal(new Set(resources.map(record=>record.href)).size,resources.length,route);
    for (const record of resources) {
      assert.match(record.href,/^https:\/\/qualifications\.pearson\.com\/content\/dam\/pdf\/.*\.pdf$/i);
      assert.ok(!record.label.includes("2026"));
      assert.equal(resolved.resources.filter(item=>item.href===record.href).length,1,record.href);
    }
  }
  const history=getArchiveResourceEntry("aea","history")!;
  const exam=history.resources.find(r=>r.href.endsWith("9846_01_que_20090618.pdf"))!;
  assert.ok(isArchiveQuestionPaper(exam));
  assert.match(exam.label,/9846\/01$/);
  assert.ok(!getArchiveResourceEntry("aea","mathematics")?.resources.some(r=>r.href===exam.href));
});
