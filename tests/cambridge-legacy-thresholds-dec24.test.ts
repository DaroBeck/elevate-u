import assert from "node:assert/strict";
import test from "node:test";
import docs from "../src/lib/paperArchives/addons/cambridge-legacy-thresholds-dec24.json";
import {getArchiveResourceEntry,isArchiveQuestionPaper} from "../src/lib/withdrawnQualificationResources";

test("exact Cambridge archive threshold tables and older syllabuses are not mistaken for question papers",()=>{
 let placements=0;
 for(const [key,items] of Object.entries(docs)){
  const [category,subject]=key.split("/");
  const entry=getArchiveResourceEntry(category,subject);assert.ok(entry,key);
  assert.ok(entry.code);
  for (const item of items){
    assert.match(item.href,/^https:\/\/www\.cambridgeinternational\.org\/images\//i);
    assert.equal(entry.resources.filter(r=>r.href===item.href).length,1,item.href);
    assert.ok(item.label.includes(entry.code!),item.label);
    if(/threshold|syllabus/i.test(item.label)) assert.equal(isArchiveQuestionPaper(item),false,item.label);
    if(/question paper/i.test(item.label)) assert.equal(isArchiveQuestionPaper(item),true,item.label);
    assert.ok(!/2026.*question paper/i.test(item.label));
    placements++;
  }
 }
 assert.equal(placements,124);
 for(const [subject,code,date] of [
  ["international-as-level-french-language","8682","November 2024"],
  ["international-a-level-french","9716","June 2024"],
  ["international-as-level-german-language","8683","November 2024"],
  ["international-a-level-german","9717","November 2024"],
  ["igcse-mathematics-us","0444","June 2025"],
  ["igcse-arabic-first-language-9-1","7184","November 2026"],
  ["igcse-literature-spanish","0488","November 2024"],
 ]){
  const entry=getArchiveResourceEntry("legacy-cambridge-international-2024-2026",subject);
  assert.equal(entry?.code,code);assert.equal(entry?.record.date,date);
  assert.ok(entry?.resources.some(r=>/threshold/i.test(r.label)));
 }
});
test("regional Cambridge exceptions remain clearly distinguished",()=>{
 for(const subject of ["o-level-design-and-communication","o-level-design-and-technology","international-as-and-a-level-design-and-textiles","international-a-level-hindi","international-as-level-hindi-language","international-as-level-hindi-literature"]){
  const entry=getArchiveResourceEntry("legacy-cambridge-international-2021-2024",subject);
  assert.match(entry?.record.detail??"",/Mauritius/);
  assert.match(entry?.record.detail??"",/not a worldwide withdrawal/);
 }
});
test("earlier Marine Science guide is on the superseded syllabus archive, not a past paper",()=>{
 const entry=getArchiveResourceEntry("legacy-ib-dp-syllabuses","marine-science");
 assert.equal(entry?.group.classification,"superseded-specification");
 assert.ok(entry?.resources.some(r=>r.href.includes("last-assessment-2025")&&!isArchiveQuestionPaper(r)));
});
