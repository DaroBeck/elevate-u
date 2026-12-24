import assert from "node:assert/strict";
import test from "node:test";
import docs from "../src/lib/paperArchives/addons/ocr-cambridge-nationals-legacy-dec24.json";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

test("withdrawn Cambridge Nationals routes use their earlier course codes and public original documents", () => {
  const expected: Record<string, string> = {
    "sport-science": "J802 / J812", "sport-studies": "J803 / J813",
    "health-and-social-care": "J801 / J811", "engineering-design": "J831 / J841",
    "engineering-manufacture": "J832 / J842", "principles-in-engineering-and-engineering-business": "J830 / J840",
    "systems-control-in-engineering": "J833 / J843", "creative-imedia": "J807 / J817",
    "child-development": "J818", "enterprise-and-marketing": "J819", "information-technologies": "J808",
  };
  let count = 0;
  const distinct = new Set<string>();
  for (const [key, resources] of Object.entries(docs)) {
    const [category, subject] = key.split("/");
    const entry = getArchiveResourceEntry(category, subject);
    assert.equal(entry?.code, expected[subject]);
    assert.match(entry!.record.date!, /June 2023.*January 2024/);
    assert.ok(resources.some(r => r.label.includes("Official specification")));
    for (const resource of resources) {
      assert.match(resource.href, /^https:\/\/www\.ocr\.org\.uk\/images\/.+\.pdf$/i);
      assert.equal(entry!.resources.filter(r => r.href === resource.href).length, 1);
      assert.equal(isArchiveQuestionPaper(resource), /question paper|specimen paper/i.test(resource.label));
      assert.doesNotMatch(resource.label, /2026.*question paper/);
      distinct.add(resource.href.toLowerCase());
      count++;
    }
  }
  assert.equal(Object.keys(docs).length, 11);
  assert.equal(count, 209);
  assert.equal(distinct.size, 65);
});
test("mixed and new specification grade boundary files are not mislabelled as old papers", () => {
  const resources = Object.values(docs).flat();
  assert.ok(!resources.some(item => /710125-|716322-|729177-|716340-/.test(item.href)));
  const sport = getArchiveResourceEntry("legacy-ocr-cambridge-nationals", "sport-science")!;
  assert.ok(!sport.resources.some(item => /710129-/.test(item.href)));
  const care = getArchiveResourceEntry("legacy-ocr-cambridge-nationals", "health-and-social-care")!;
  assert.ok(care.resources.some(item => /710129-/.test(item.href)));
});
