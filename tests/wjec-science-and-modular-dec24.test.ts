import assert from "node:assert/strict";
import test from "node:test";
import docs from "../src/lib/paperArchives/addons/wjec-science-and-modular-dec24.json";
import {getArchiveResourceEntry,isArchiveQuestionPaper} from "../src/lib/withdrawnQualificationResources";

test("WJEC earlier science and modular assessment links stay on six exact archive routes",()=>{
 const expected: Record<string,string> = {
  "legacy-wjec-additional-mathematics/additional-mathematics":"955001 · 500/7929/3",
  "legacy-wjec-gcse-2015-2021-specifications/science-double-award":"3430QD",
  "legacy-wjec-gce-modular/electronics":"214101 (AS) · 314101 (A Level)",
  "legacy-wjec-gce-modular/geology":"221101 (AS) · 321101 (A Level)",
  "legacy-wjec-gcse-pre-reform/electronics":"4160LA · 4160SA",
  "legacy-wjec-gcse-pre-reform/geology":"4250/01",
 };
 let placements=0;
 for(const [key,items] of Object.entries(docs)) {
  const [category,subject]=key.split("/");
  const entry=getArchiveResourceEntry(category,subject);assert.ok(entry,key);
  assert.equal(entry.code,expected[key]);
  assert.equal(entry.group.classification,"superseded-specification");
  for(const item of items) {
   assert.equal(entry.resources.filter(r=>r.href===item.href).length,1);
   assert.match(item.href,/^https:\/\/(?:www\.wjec\.co\.uk|pastpapers\.download\.wjec\.co\.uk)\//);
   if (/paper insert or companion|mark scheme|examiner|specification/i.test(item.label)) assert.equal(isArchiveQuestionPaper(item),false,item.label);
   if (/^\d{4} (?:modified )?question paper/i.test(item.label)) assert.equal(isArchiveQuestionPaper(item),true,item.label);
   assert.ok(!/^2026 .*question paper/i.test(item.label));
   if(key.includes("modular"))assert.ok(!/\b(?:A4[89]0|B4[89]0)/i.test(item.href));
   if(key.includes("science-double"))assert.ok(!/Unit 7/i.test(item.label));
   placements++;
  }
 }
 assert.equal(placements,521);
 const addMath=getArchiveResourceEntry("legacy-wjec-additional-mathematics","additional-mathematics");
 assert.ok(addMath?.resources.some(r=>r.href.endsWith("s11-9550-01.pdf") && isArchiveQuestionPaper(r)));
 assert.match(addMath?.resources.find(r=>r.href.endsWith("a23-9550-01-ms.pdf"))?.label??"",/June \(cover verified\)/);
 const geo=getArchiveResourceEntry("legacy-wjec-gce-modular","geology");
 assert.ok(geo?.resources.some(r=>r.href.endsWith("s17-1212-01b.pdf")&&isArchiveQuestionPaper(r)));
 assert.ok(geo?.resources.some(r=>r.href.endsWith("s17-1212-01b-260417.pdf")&&!isArchiveQuestionPaper(r)));
});
