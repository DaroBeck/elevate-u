import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { pastPaperKey, type PastPaper } from "../src/lib/pastPapers";
import { collectResourceGaps, verifiedStaffReleases } from "../src/lib/staffResourceGaps";

const hash = (key: string) => createHash("sha256").update(key).digest("hex");
const key = "/a-level/biology/ocr-a";
const source = "https://www.ocr.org.uk/qualifications/biology";
const doc = "https://www.ocr.org.uk/Images/biology-q.pdf";
const paper: PastPaper = { year:2025, session:"June 2025", code:"H420/01", group:"Paper 1", title:"Biological processes", questionPaper:doc };
const target = (p: PastPaper, field = "questionPaper") => `Resource report: Broken resource\nPage: ${key}/past-papers\nArchive reference: ${hash(pastPaperKey(p))}\nFile: ${field}\n\nStudent report`;
const route = {key, name:"Biology A", rank:0, source};

test("only checked current URLs can be broken; exact report traces and missing schemes stay distinct", () => {
  const gaps = collectResourceGaps([{ ...route, papers:[paper] }], [], [{url:doc,status:404}], [
    {id:"open1",message:target(paper),status:"open"}, {id:"old2",message:target(paper),status:"resolved"},
    {id:"wrong3",message:target({...paper,session:"November 2025"})},
  ], hash, 2026);
  assert.deepEqual(gaps.map(x=>[x.kind,x.label,x.reports.map(r=>r.id)]), [
    ["broken","Question paper",["open1","old2"]], ["missing","Mark scheme",[]],
  ]);
  const repaired = {...paper, questionPaper:"https://www.ocr.org.uk/Images/repaired.pdf"};
  const after = collectResourceGaps([{ ...route, papers:[repaired] }], [], [{url:doc,status:404}], [], hash, 2026);
  assert.ok(!after.some(x=>x.kind==="broken"));
});

test("only explicit public release evidence can flag an omitted component or sitting", () => {
  const declarations = ["June 2025","June 2024"].map(session=>({route:key,session,code:"H420/02",source}));
  const gaps=collectResourceGaps([{...route,papers:[paper,{...paper, title:"Insert",code:"H420/02"}]}], declarations, [], [], hash, 2026);
  assert.equal(gaps.find(x=>x.session==="June 2025"&&x.kind==="unlisted")?.label,"Released component not listed");
  assert.equal(gaps.find(x=>x.session==="June 2024")?.label,"Released sitting not listed");
  assert.ok(gaps.every(x=>x.session!=="June 2026"));
});

test("verified OCR releases match the current catalogue without inventing missing entries", () => {
  const courses = [...new Set(verifiedStaffReleases.map(row => row.route))].map((routeKey,rank)=>{
    const [level,subject,board] = routeKey.slice(1).split("/");
    return {key:routeKey,name:subject,rank,papers:getExactPastPapers(level,subject,board)?.papers??[]};
  });
  assert.ok(courses.every(x=>x.papers.length));
  const gaps = collectResourceGaps(courses, verifiedStaffReleases, [], [], hash, 2026);
  assert.deepEqual(gaps.filter(item=>item.kind==="unlisted"), []);
});
