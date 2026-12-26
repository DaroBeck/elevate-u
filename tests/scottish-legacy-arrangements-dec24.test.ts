import assert from "node:assert/strict";
import test from "node:test";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

test("official old Scottish specifications remain on exact archive routes", () => {
  const examples = [
    ["scottish-standard-grade", "mathematics", "Mathematics.pdf"],
    ["scottish-standard-grade", "physics", "SG_Physics.pdf"],
    ["scottish-standard-grade", "urdu", "ModLang100001_ed2.pdf"],
    ["scottish-intermediate-1", "accounting", "Accounting%28Int1%29.pdf"],
    ["scottish-intermediate-1", "chinese-languages", "ModLang_C06210_ED8.pdf"],
    ["scottish-intermediate-2", "biology", "Biology_Int2_ed3.pdf"],
    ["scottish-intermediate-2", "classical-greek", "Latin_Classical_Greek_Int2.pdf"],
    ["scottish-access-3", "spanish", "ModLang_C24809_ED5.pdf"],
    ["scottish-access-2", "computing-studies", "Computing_Studies_Access%202.pdf"],
    ["scottish-higher-legacy", "physics", "PhysicsH5th.pdf"],
  ];
  for (const [group, subject, filename] of examples) {
    const entry = getArchiveResourceEntry(group, subject);
    assert.ok(entry, group + "/" + subject);
    const result = entry.resources.find(r => r.href.endsWith(filename));
    assert.ok(result, filename);
    assert.match(result.href, /^https:\/\/www\.sqa\.org\.uk\/files\/nq\//);
    assert.match(result.label, /course arrangements/i);
    assert.ok(!isArchiveQuestionPaper(result));
  }
  assert.ok(!getArchiveResourceEntry("scottish-intermediate-2", "chinese-languages")?.resources.some(r => r.href.includes("ModLangC06211_ED6")));
});


test("earlier discontinued courses with arrangements but no surviving paper get exact archive entries",()=>{
 const economics=getArchiveResourceEntry("scottish-intermediate-1","economics");
 assert.equal(economics?.code,"C038 10");
 assert.match(economics?.record.date??"",/2010/);
 assert.equal(economics?.resources.filter(r=>r.label.includes("course arrangements")).length,2);
 const electrical=getArchiveResourceEntry("scottish-higher-legacy","electrical-engineering");
 assert.ok(electrical?.resources.some(r=>r.href.endsWith("Electrical%20Engineering_Higher_ed3.pdf")));
 assert.equal(electrical?.resources.filter(isArchiveQuestionPaper).length,0);
});
