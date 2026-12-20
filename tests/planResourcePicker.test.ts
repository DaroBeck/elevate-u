import assert from "node:assert/strict";
import test from "node:test";
import { getCourseOverview } from "../src/lib/courseOverview";
import { getPastPapers } from "../src/lib/paperCatalog";
import { buildBankOutline } from "../src/lib/questionBank";
import { getBankSpecificationDetails } from "../src/lib/questionBankSpecDetails";
import { searchablePlanPapers, searchablePlanTopics } from "../src/lib/planResourceCatalogue";
import { parsePlanResource } from "../src/lib/planResourceLinks";
import { findSharedPaper } from "../src/lib/sharedPaper";
import type { PastPaper } from "../src/lib/pastPapers";

const exact="/a-level/biology/ocr-a";
const topicFixture=[
  {id:"a",label:"Specification A",groups:[{id:"m2",title:"Foundations in biology",topics:[{id:"cells",title:"Cell structure",displayNumber:"2.1.1",
    children:[{id:"membranes",title:"Membranes",displayNumber:"2.1.1a"}]}]}]},
  {id:"b",label:"Specification B",groups:[{id:"m2",title:"Foundations in biology",topics:[{id:"cells",title:"Cell structure",displayNumber:"2.1.1"}]}]},
];
const paper:PastPaper={year:2025,session:"June 2025",group:"Paper 1",title:"Biological processes",code:"H420/01",questionPaper:"https://ocr.org.uk/official.pdf",qualificationLevel:"a-level",durationMinutes:135};

test("nested syllabus topics search by label, code and context using the exact checklist identity",()=>{
  const [child]=searchablePlanTopics(exact,topicFixture,"Membranes foundations");
  assert.equal(child.label,"2.1.1a Membranes");
  const url=new URL(child.href,"https://elevateu.invalid");
  assert.equal(url.pathname,exact+"/learning-checklist");
  assert.deepEqual(JSON.parse(url.searchParams.get("topic")!),["a","m2","cells","membranes"]);
  const close=searchablePlanTopics(exact,topicFixture,"2.1.1");
  assert.equal(close.filter(row=>row.label==="2.1.1 Cell structure").length,2);
  assert.notEqual(close[0].href,close[1].href);
});

test("paper search uses official sitting/code and preserves archive focus without spreading across qualification levels",()=>{
  const rows=[
    paper,
    {...paper,year:2024,session:"June 2024"},
    {...paper,qualificationLevel:"as-level" as const,code:"H020/01"},
    {...paper,code:"H420/02",questionPaper:undefined},
    {...paper,code:"H420/03",modified:true},
  ];
  const result=searchablePlanPapers(exact,rows,"June 2025 h42001");
  assert.equal(result.length,1);
  assert.equal(result[0].duration,135);
  const url=new URL(result[0].href,"https://elevateu.invalid");
  assert.equal(url.pathname,exact+"/past-papers");
  assert.equal(findSharedPaper(rows,url.searchParams.get("focusPaper")),paper);
  assert.equal(searchablePlanPapers(exact,rows,"H020").length,0);
  assert.equal(searchablePlanPapers(exact,[paper,paper],"").length,0);
});

test("a saved resource cannot point to another course, arbitrary page, or multiple query parameters",()=>{
  const [valid]=searchablePlanPapers(exact,[paper],"");
  assert.ok(parsePlanResource(valid,exact));
  assert.equal(parsePlanResource(valid,"/as-level/biology/ocr-a"),undefined);
  assert.equal(parsePlanResource({...valid,href:"https://example.com/"+valid.href},exact),undefined);
  assert.equal(parsePlanResource({...valid,href:valid.href+"&other=1"},exact),undefined);
  assert.equal(parsePlanResource({kind:"topic",label:"X",href:exact+"/learning-checklist?topic=foo"},exact),undefined);
});


test("the real GCSE AQA Biology catalogue yields both syllabus topics and paper by sitting and code",async()=>{
  const course="/gcse/biology/aqa";
  const [level,subject,board]=course.slice(1).split("/");
  const outline=buildBankOutline(getCourseOverview(level,subject,board),level,subject,board,await getBankSpecificationDetails(level,subject,board));
  const topics=searchablePlanTopics(course,outline,"cell structure");
  assert.ok(topics.some(row=>/cell structure/i.test(row.label)&&row.href.startsWith(course+"/learning-checklist?topic=")));
  const archive=getPastPapers(level,subject,board);
  assert.ok(archive);
  const papers=searchablePlanPapers(course,archive.papers,"June 2023 8461/1H");
  assert.ok(papers.some(row=>row.label.includes("June 2023")&&row.href.startsWith(course+"/past-papers?focusPaper=")));
  for(const row of papers)assert.ok(findSharedPaper(archive.papers,new URL(row.href,"https://elevateu.invalid").searchParams.get("focusPaper")));
});
