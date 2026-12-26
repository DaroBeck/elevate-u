import assert from "node:assert/strict";
import test from "node:test";
import docs from "../src/lib/paperArchives/addons/wjec-withdrawn-applied-dec24.json";
import {getArchiveResourceEntry,isArchiveQuestionPaper} from "../src/lib/withdrawnQualificationResources";

test("earlier WJEC applied qualification archive preserves exact codes and distinct document types",()=>{
 const codes = {"medical-science":"601/7651/9 · 601/7644/1","health-and-social-care":"603/0856/4 · 603/0857/6","professional-construction-practice":"603/0822/9","applied-business":"603/0820/5 · 603/0821/7","event-operations":"601/7702/0"} as const;
 let total=0;
 for (const [key,items] of Object.entries(docs)) {
  const [category,subject]=key.split("/");
  const result=getArchiveResourceEntry(category,subject);
  assert.ok(result,key);
  assert.equal(result.code,codes[subject as keyof typeof codes]);
  assert.equal(result.group.classification,"superseded-specification");
  assert.ok(items.some(item=>item.label.includes("Specification")));
  for (const item of items) {
   assert.match(item.href,/^https:\/\/(?:pastpapers\.download\.wjec\.co\.uk|www\.wjec\.co\.uk|www\.eduqas\.co\.uk)\//);
   assert.equal(result.resources.filter(resource=>resource.href===item.href).length,1);
   if (/paper insert or companion|mark scheme|examiner|specification/i.test(item.label)) assert.equal(isArchiveQuestionPaper(item),false,item.label);
   if (/^\d{4} (?:modified )?question paper/i.test(item.label)) assert.equal(isArchiveQuestionPaper(item),true,item.label);
   assert.ok(!/^2026 .*question paper/i.test(item.label));
   total++;
  }
 }
 assert.equal(total,212);
 assert.match(getArchiveResourceEntry("wjec-withdrawn-applied-level-3","medical-science")?.record.date??"",/2027/);
});
