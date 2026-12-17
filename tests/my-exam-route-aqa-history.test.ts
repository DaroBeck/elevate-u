import assert from "node:assert/strict";
import test from "node:test";
import { aqaHistoryGroups, aqaHistoryPaperCodes, compactAqaHistoryCode } from "../src/lib/myExamRouteAqaHistory";
import { examRoutePaperCodes, paperMatchesExamRoute } from "../src/lib/myExamRoute";
import timetable from "../src/lib/examRunway2027.json";
import { getExactPastPapers } from "../src/lib/paperCatalog";

test("AQA 8145 chooses one independently from each published group",()=>{
  assert.deepEqual(aqaHistoryGroups.map(x=>x.choices.length),[4,5,3,4]);
  const selected=Object.fromEntries(aqaHistoryGroups.map(g=>[g.id,g.choices[0].id]));
  assert.equal(aqaHistoryPaperCodes({...selected,[aqaHistoryGroups[0].id]:"8145/2AA"}),undefined);
  const codes=aqaHistoryPaperCodes(selected);
  assert.ok(codes?.has("8145/1AA")&&codes.has("8145/2BA"));
  assert.ok(codes?.has("8145/1B")&&!codes.has("8145/1AB"));
  assert.equal(compactAqaHistoryCode("8145/1A/AA"),"8145/1AA");
  assert.equal(compactAqaHistoryCode("8145/2B/D"),"8145/2BD");
  assert.equal(compactAqaHistoryCode("8145/1A/A"),"8145/1AA");
  assert.equal(compactAqaHistoryCode("8145/3/01"),"8145/3/01");
  const archive=getExactPastPapers("gcse","history","aqa");
  assert.ok(archive?.papers.some(p=>!p.legacy && p.code==="8145/1AA"));
  assert.ok(archive?.papers.some(p=>!p.legacy && p.code==="8145/1AB"));
});

test("verified History route filters exactly the current archive, with two required board sessions",()=>{
  const path="/gcse/history/aqa";
  const choices=Object.fromEntries(aqaHistoryGroups.map(g=>[g.id,g.choices[0].id]));
  const codes=examRoutePaperCodes(path,{version:1,variant:"aqa-8145",papers:[],choices});
  assert.ok(codes?.has("8145/1AA"));
  assert.ok(paperMatchesExamRoute({code:"8145/1A/AA"},path,codes!));
  assert.ok(paperMatchesExamRoute({code:"8145/1B"},path,codes!));
  assert.ok(!paperMatchesExamRoute({code:"8145/1AB"},path,codes!));
  assert.ok(!paperMatchesExamRoute({code:"8145/1AA",legacy:true},path,codes!));
  assert.deepEqual(timetable.exams.filter(e=>e.subjectPath===path).map(e=>[e.codes[0],e.date,e.session]),[
    ["8145/1","2027-05-20","AM"],["8145/2","2027-05-28","AM"],
  ]);
});
