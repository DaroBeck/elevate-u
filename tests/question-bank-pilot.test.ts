import assert from "node:assert/strict";
import { test } from "node:test";
import { getCourseOverview } from "../src/lib/courseOverview";
import { getQuestionBankPilot } from "../src/lib/questionBankPilot";
import { buildBankOutline, getBankPickerLabels } from "../src/lib/questionBank";
import { filterBankQuestionRefs, getBankResultTags, groupBankQuestionRefs, questionPdfPage, type BankQuestionFilter } from "../src/lib/questionBankIndex";
import { getBankSpecificationDetails } from "../src/lib/questionBankSpecDetails";

const rows = getQuestionBankPilot("gcse", "biology", "aqa");
const all: BankQuestionFilter = {
  tier: "all", paper: "all", sitting: "all", era: "current",
  topicIds: new Set(), formats: [], skills: [], skillMode: "include", bands: [], search: "", sort: "newest",
};

test("pilot only exposes verified-source locators for the intended course", async () => {
  assert.equal(rows.length, 34);
  assert.equal(new Set(rows.map(q => q.id)).size, rows.length);
  assert.equal(getQuestionBankPilot("gcse", "biology", "ocr-a").length, 0);
  assert.equal(getQuestionBankPilot("gcse", "chemistry", "aqa").length, 0);
  const [outline] = buildBankOutline(getCourseOverview("gcse","biology","aqa"), "gcse", "biology", "aqa",
    await getBankSpecificationDetails("gcse", "biology", "aqa"));
  const topicCodes = [...outline.groups.flatMap(group => group.topics.flatMap(t => t.children?.map(c => c.displayNumber) ?? []))];
  for (const row of rows) {
    assert.ok(row.codes.every(c => topicCodes.includes(c)), row.id);
    assert.ok(row.contextPage <= row.questionPage && row.schemePage >= 6, row.id);
    assert.equal(new URL(row.questionPdf).hostname, "filestore.aqa.org.uk");
    assert.ok(row.questionPdf.includes("-QP-") && row.schemePdf.includes("-MS-"));
    assert.equal(new URL(questionPdfPage(row.questionPdf,row.questionPage)).hash,`#page=${row.questionPage}`);
  }
});

test("real questions filter by topic, tier, sitting, skills, marks and number", async () => {
  const [outline] = buildBankOutline(getCourseOverview("gcse","biology","aqa"), "gcse", "biology", "aqa",
    await getBankSpecificationDetails("gcse", "biology", "aqa"));
  const cellBiology = outline.groups[0];
  const microscope = cellBiology.topics.flatMap(t=>t.children??[]).find(t=>t.displayNumber==="4.1.1.5");
  assert.ok(microscope);
  const filtered = filterBankQuestionRefs(rows, outline, {...all,topicIds:new Set([microscope.id]),tier:"higher",sitting:"June 2022",skills:["calculation"]});
  assert.deepEqual(filtered.map(q=>q.id),["aqa-8461-2022-H-03.3"]);
  assert.equal(filtered[0].marks,5);
  assert.equal(filtered[0].schemePage,16);
  assert.equal(filtered[0].questionPage,16);
  assert.equal(filtered[0].contextPage,14);
  assert.ok(filterBankQuestionRefs(rows,outline,{...all,bands:["1"]}).every(q=>q.marks===1));
  assert.ok(filterBankQuestionRefs(rows,outline,{...all,skills:["practical"],skillMode:"exclude"}).every(q=>!q.skills.includes("practical")));
  assert.equal(filterBankQuestionRefs(rows,outline,{...all,search:"Q03.3",era:"legacy"}).length,0);
});

test("whole-question mode groups matched parts without mixing tiers or sittings", () => {
  const items=groupBankQuestionRefs(rows,true);
  assert.equal(items.length,12);
  assert.equal(items.flat().length,rows.length);
  for(const group of items){
    assert.equal(new Set(group.map(q=>q.paperCode+q.sitting+q.ref.split(".")[0])).size,1);
  }
});

test("result tags use actual picker numbers and select the matching topic, not a lookalike", async () => {
  const [outline] = buildBankOutline(getCourseOverview("gcse","biology","aqa"), "gcse", "biology", "aqa",
    await getBankSpecificationDetails("gcse", "biology", "aqa"));
  const options = getBankResultTags(outline,getBankPickerLabels(outline.groups));
  const tag = options.get("4.1.1.5");
  assert.ok(tag);
  assert.equal(tag.parent,"Cell structure");
  assert.equal(tag.title,"Microscopy");
  assert.equal(tag.number,"1.1.5");
  const subset=filterBankQuestionRefs(rows,outline,{...all,topicIds:new Set(tag.ids)});
  assert.ok(subset.length && subset.length<rows.length && subset.every(q=>q.codes.includes("4.1.1.5")));
  assert.ok(rows.every(q=>q.preview && q.preview!==q.title));
});
