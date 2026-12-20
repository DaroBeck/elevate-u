import test from "node:test";
import assert from "node:assert/strict";
import data from "../src/lib/paperArchives/addons/pearson-modular-mathematics-legacy.json";
import { getExactPastPapers, getPastPapers } from "../src/lib/paperCatalog";
import { pastPaperKey } from "../src/lib/pastPapers";

test("verified modular records retain exact date, paper, and region keys", () => {
  const id = data.map(row => row.slice(0,4).join("|"));
  assert.equal(new Set(id).size,id.length);
  assert.ok(data.length >= 390);
  assert.ok(data.some(row => row[3] === "01R"));
  assert.ok(data.every(row => Number(row[0]) < 2020));
});
test("the existing June 2018 Edexcel C1 signal keeps its progress key through AS classification", () => {
  const as = getExactPastPapers("as-level", "mathematics", "edexcel")!;
  const combined = getPastPapers("a-level", "mathematics", "edexcel")!;
  const c1 = as.papers.find(row => row.legacy && row.session === "June 2018" && row.code === "6663")!;
  assert.equal(c1.qualificationLevel, "as-level");
  assert.match(c1.questionPaper ?? "", /^https:\/\/qualifications\.pearson\.com\/.*6663_01_que_20180517\.pdf$/);
  assert.equal(pastPaperKey(c1), pastPaperKey({year:2018,session:"June 2018",group:"Legacy C1",title:"Legacy C1",code:"6663",legacy:true}));
  const matching = combined.papers.filter(row => row.questionPaper === c1.questionPaper);
  assert.equal(matching.length, 1);
  assert.equal(pastPaperKey(matching[0]), pastPaperKey(c1));
  assert.ok(!as.papers.some(row => row.legacy && row.code?.startsWith("6666")));
});
test("the modular Further Maths set stays separate from Maths core and IAL", () => {
  const further = getPastPapers("a-level","further-mathematics","edexcel")!;
  assert.ok(further.papers.some(row => row.legacy && row.code?.startsWith("6668/")));
  assert.ok(!further.papers.some(row => row.legacy && row.code?.startsWith("6663")));
  const ial = getExactPastPapers("a-level","further-mathematics","edexcel-ial")!;
  assert.ok(!ial.papers.some(row => row.legacy && row.code?.startsWith("6668/")));
});
