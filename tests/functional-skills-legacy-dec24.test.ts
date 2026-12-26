import assert from "node:assert/strict";
import test from "node:test";
import docs from "../src/lib/paperArchives/addons/functional-skills-legacy-dec24.json";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

test("public earlier Functional Skills resources remain separated by board, specification and level", () => {
  let placements=0;
  const unique=new Set<string>();
  for (const [key, resources] of Object.entries(docs)) {
    const [group, subject] = key.split("/");
    const entry=getArchiveResourceEntry(group,subject);
    assert.ok(entry,key);
    if(group.includes("functional-skills")) {
      assert.ok(entry.code,key);
      assert.equal(entry.group.classification,"superseded-specification");
    }
    for (const item of resources) {
      assert.match(item.href,/^https:\/\/(?:qualifications\.pearson\.com|www\.ocr\.org\.uk|secure-media\.collegeboard\.org)\//i);
      assert.doesNotMatch(item.href,/\/dam\/secure\/|2026.*question.paper/i);
      assert.equal(entry.resources.filter(r=>r.href===item.href).length,1,item.href);
      if(/\.zip$/i.test(item.href)||/data file companion|specification|marking guidance|learning objectives|course description|mark scheme|examiner report/i.test(item.label)&&!/paper.+and mark scheme/i.test(item.label)) assert.equal(isArchiveQuestionPaper(item),false,item.label);
      if (group==="legacy-pearson-functional-skills-2010") {
        assert.match(item.href,/\/functional-skills\/[^/]+\/2010\//i);
        if(subject.endsWith("entry-1-3")) assert.match(item.href,/\/entry-level\//i);
        if(subject.endsWith("level-1")) assert.doesNotMatch(item.label,/\bLevel 2\b(?!.*Level 1)/i);
        if(subject.endsWith("level-2")) assert.doesNotMatch(item.label,/\bLevel 1\b(?!.*(?:&|and|\/)\s*2)/i);
      }
      unique.add(decodeURIComponent(item.href).toLowerCase());
      placements++;
    }
  }
  assert.equal(placements,307);
  assert.equal(unique.size,303);
});
test("OCR distinct pre-reform and 2019 mathematics entry qualifications keep the correct editions", () => {
  const old=getArchiveResourceEntry("legacy-ocr-functional-skills-2010","mathematics-entry-1-3")!;
  const reformed=getArchiveResourceEntry("legacy-ocr-functional-skills-reformed-2019","mathematics-entry-1-3")!;
  assert.equal(old.code,"09862 / 09863 / 09864");
  assert.equal(reformed.code,"08845 / 08846 / 08847");
  assert.ok(old.resources.some(r=>r.href.includes("75218-")));
  assert.ok(reformed.resources.some(r=>r.href.includes("537864-")));
  assert.ok(!reformed.resources.some(r=>r.href.includes("75218-")));
  assert.ok(getArchiveResourceEntry("legacy-ocr-functional-skills-2010","english-level-2")?.record.detail?.includes("no public original"));
});
