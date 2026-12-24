import test from "node:test";
import assert from "node:assert/strict";
import docs from "../src/lib/paperArchives/addons/aqa-certificates-dec24.json";
import { getArchiveResourceEntry,isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";
test("withdrawn AQA certificate tables show actual subject codes, distinct courses and page anchors",()=>{
  const unique=new Set<string>();let placements=0;
  for(const [key,resources] of Object.entries(docs)){
    const [category,subject]=key.split("/");
    const entry=getArchiveResourceEntry(category,subject)!;
    assert.ok(entry?.code,key);
    for(const r of resources){
      assert.ok(r.label.includes("("+entry.code),r.label);
      assert.match(r.href,/^https:\/\/filestore\.aqa\.org\.uk\/over\/stat_pdf\/[^#]+\.PDF#page=\d+$/);
      assert.equal(entry.resources.filter(x=>x.href===r.href).length,1);
      assert.equal(isArchiveQuestionPaper(r),false,r.label);
      unique.add(r.href.split("#")[0]);placements++;
    }
  }
  assert.equal(Object.keys(docs).length,18);
  assert.equal(unique.size,20);assert.equal(placements,95);
  assert.equal(getArchiveResourceEntry("legacy-aqa-certificates","preparation-for-working-life-short-course")?.code,"4800");
  assert.equal(getArchiveResourceEntry("legacy-aqa-certificates","preparation-for-working-life-full-course")?.code,"4801");
  const uom=getArchiveResourceEntry("legacy-aqa-certificates","use-of-mathematics")!;
  assert.ok(uom.resources.every(r=>r.label.includes("Core unit only")));
  assert.ok(!docs["legacy-aqa-certificates/engineering-and-innovation"].some(r=>r.label.startsWith("June 2014")));
});
