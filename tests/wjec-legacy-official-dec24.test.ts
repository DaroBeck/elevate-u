import assert from "node:assert/strict";
import {test} from "node:test";
import newDocs from "../src/lib/paperArchives/addons/wjec-legacy-official-dec24.json";
import {getArchiveResourceEntry,isArchiveQuestionPaper} from "../src/lib/withdrawnQualificationResources";

test("verified WJEC additional archive links appear once on exact legacy subject routes",()=>{
 const docs=new Set<string>();
 for(const [key,items] of Object.entries(newDocs)){
  const [category,subject]=key.split("/");
  assert.equal(category,"legacy-wjec-gcse-2015-2021-specifications");
  const result=getArchiveResourceEntry(category,subject);assert.ok(result,key);
  for(const doc of items){
   assert.match(doc.href,/^https:\/\/(?:www\.wjec\.co\.uk|pastpapers\.download\.wjec\.co\.uk|www\.eduqas\.co\.uk)\//);
   assert.equal(result.resources.filter(row=>row.href===doc.href).length,1);
   if(doc.label.includes("paper insert or companion"))assert.equal(isArchiveQuestionPaper(doc),false);
   assert.ok(!docs.has(doc.href),doc.href);docs.add(doc.href);
  }
 }
 assert.equal(Object.keys(newDocs).length,17);
 assert.equal(docs.size,226);
});

import extraDocs from "../src/lib/paperArchives/addons/wjec-legacy-official-dec24-extra.json";
test("extra WJEC legacy subjects preserve the old entry codes, specifications and official papers",()=>{
 const expected={"german":"3820QS","physical-education":"3550QS","physical-education-short-course":"3555QT","applied-science-single-award":"3440QS","applied-science-double-award":"3445QD"} as const;
 const urls=new Set<string>();
 for(const [key,docs] of Object.entries(extraDocs)){
  const [category,subject]=key.split("/");
  const entry=getArchiveResourceEntry(category,subject);
  assert.ok(entry,key);
  assert.equal(entry.code,expected[subject as keyof typeof expected]);
  assert.equal(entry.group.classification,"superseded-specification");
  assert.ok(entry.resources.some(r=>/specification \(teaching from 201[67]\)/.test(r.label)));
  for(const doc of docs){
   assert.equal(entry.resources.filter(r=>r.href===doc.href).length,1);
   assert.ok(!urls.has(doc.href));urls.add(doc.href);
   if(doc.label.includes("paper insert or companion"))assert.equal(isArchiveQuestionPaper(doc),false);
  }
 }
 assert.equal(Object.keys(extraDocs).length,5);
 assert.equal(urls.size,466);
});
