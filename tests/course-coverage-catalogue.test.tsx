import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CoverageCatalogueView } from "../src/app/staff/resource-coverage/catalogue/CoverageCatalogueView";
import {
  buildCoverageCatalogue, catalogueSheets, coverageCsv, describePapers, describeSpecification, exactCoverageCourses, filterCoverageCatalogue,
} from "../src/lib/courseCoverageCatalogue";
import type { PastPaper } from "../src/lib/pastPapers";

test("every exact route is covered by one workbook row in each tab",()=>{
  const rows = buildCoverageCatalogue();
  const routes=exactCoverageCourses().map(c=>c.path);
  const sheet=catalogueSheets(rows,"2026-12-17");
  assert.equal(rows.length,1549); // 1414 before the Scottish levels added 135 courses
  assert.equal(sheet.courseCount,1549);
  for(const tab of [sheet.pastPapers,sheet.specifications,sheet.otherResources]){
    assert.deepEqual(tab.map(row=>new URL(row["Course URL"]).pathname),routes);
    assert.ok(tab.every(r=>r.Level&&r.Subject&&r.Board&&r.Status));
    assert.equal(new Set(tab.map(row=>row["Course URL"])).size,1549);
  }
  const fsmq=sheet.pastPapers.find(row=>row["Course URL"].endsWith("/level-3/additional-maths/ocr"))!;
  assert.equal(fsmq["Current years"],"2019–2025");
  assert.equal(fsmq["Legacy years"],"2003–2018");
  assert.equal(fsmq["Legacy completeness"],"Not verified");
  assert.equal(fsmq["Specimen papers"],2);
  assert.equal(fsmq["Status"],"Needs verification");
  assert.equal(fsmq["Legacy sittings"],16);
  assert.equal(fsmq["Legacy papers"],16);
  assert.equal(fsmq["Known missing"],0);
  assert.equal(fsmq["Practice papers"],0); // Teacher-only rows are not public PDFs.
  const archive=rows.find(r=>r.course.path==="/level-3/additional-maths/ocr")!.pastPapers;
  assert.ok(archive.furtherCheck.some(issue=>issue.label==="June 2008 · 6993/01: Examiner report"));
  assert.ok(sheet.specifications.some(r=>r["Linked document edition stated"]==="Version 2.0 (June 2026)"&&r["First assessment stated"]==="2019"));
  assert.equal(sheet.specifications.filter(r=>r["Direct specification PDFs"]>0).length,1526); // includes the 135 Scottish courses
  assert.equal(sheet.otherResources.find(x=>x["Course URL"].endsWith("/level-3/additional-maths/ocr"))?.["Topic Practice"],"37 packs, with worked solutions");
  const edexcel=sheet.otherResources.find(x=>x["Course URL"].endsWith("/a-level/chemistry/edexcel"))!;
  assert.match(edexcel["Question Bank"],/indexed question parts/);
});

test("date categories stay distinct and server upload paths do not become course editions",()=>{
  const unrelated={label:"Specification",url:"https://www.oxfordaqa.com/wp-content/uploads/2026/03/example.pdf"};
  assert.equal(describeSpecification(unrelated).specYear,"");
  assert.equal(describeSpecification(unrelated).firstAssessment,"");
  assert.equal(describeSpecification(unrelated).edition,"");
  const cambridge=describeSpecification({label:"Cambridge Biology syllabus",url:"https://www.cambridgeinternational.org/Images/697203-2026-2028-syllabus.pdf"});
  assert.equal(cambridge.examYears,"2026–2028");
  assert.equal(cambridge.specYear,"");
  const ib=describeSpecification({label:"IB subject brief (first assessment 2029)",url:"https://www.ibo.org/example.pdf"});
  assert.equal(ib.firstAssessment,"2029");
  assert.equal(ib.examYears,"");
});

test("paper spans never use samples, mark scheme shells, modified files or released sections",()=>{
  const course=exactCoverageCourses().find(c=>c.path==="/gcse/biology/aqa")!;
  const a=(year:number,extra:Partial<PastPaper>={}):PastPaper=>({
    year,session:"June "+year,group:"Paper 1",title:"Paper 1",questionPaper:"/mock.pdf",...extra,
  });
  const report=describePapers(course,{papers:[
    a(2027,{kind:"specimen"}),
    a(2026,{kind:"sample"}),
    a(2025,{assessmentType:"free-response"}),
    a(2024,{modified:true}),
    a(2023,{markScheme:"/ms.pdf",questionPaper:undefined}),
    a(2022,{examinerReport:"/report.pdf",questionPaper:undefined}),
    a(2021),a(2021),
    a(2020,{legacy:true}),
  ]});
  assert.equal(report.current.range,"2021");
  assert.equal(report.current.papers,1);
  assert.equal(report.legacy.range,"2020");
  assert.equal(report.specimen,1);
  assert.equal(report.sample,1);
  assert.equal(report.modified,1);
  assert.equal(report.limited,1);
  assert.equal(report.attachmentsOnly,2);
  assert.equal(report.status,"Needs verification");
  assert.equal(report.confirmed.length,0);
});

test("verified release missing from the store is distinct from an ordinary unverified companion",()=>{
  const course=exactCoverageCourses().find(c=>c.path==="/a-level/biology/ocr-a")!;
  const out=describePapers(course,{papers:[]});
  assert.equal(out.status,"Missing on ElevateU");
  assert.ok(out.confirmed.some(x=>x.label.includes("H420/01")&&x.source?.includes("ocr.org.uk")));
  assert.equal(out.furtherCheck.length,0);
});

test("the verified FSMQ legacy gap disappears when its real linked sitting is present",()=>{
  const fsmq=exactCoverageCourses().find(c=>c.path==="/level-3/additional-maths/ocr")!;
  const paper:PastPaper={year:2013,session:"June 2013",group:"Paper 1",title:"Paper 1",code:"6993/01",legacy:true,questionPaper:"/present.pdf",markScheme:"/present.pdf"};
  assert.equal(describePapers(fsmq,{papers:[paper]}).confirmed.length,10);
  assert.equal(describePapers(fsmq,{papers:[{...paper,questionPaper:undefined}]}).confirmed.length,11);
  const partial=describePapers(fsmq,{papers:[{...paper,markScheme:undefined}]}).confirmed;
  assert.match(partial.find(x=>x.label.startsWith("2013"))!.label,/legacy mark scheme not listed/);
});

test("catalogue filters by level, exact code, status and resource type, and renders a paginated tab",()=>{
  const rows=buildCoverageCatalogue();
  const selected=filterCoverageCatalogue(rows,{level:"gcse",tab:"specifications",status:"Listed",query:"aqa 8461"});
  assert.equal(selected.length,1);
  const html=renderToStaticMarkup(<CoverageCatalogueView rows={rows} params={{level:"gcse",tab:"specifications",status:"Listed",q:"aqa 8461",page:"999"}}/>);
  assert.match(html,/Showing 1–1 of 1 courses/);
  assert.match(html,/Download filtered CSV/);
  assert.match(html,/Version 1.0 \(21 April 2016\)/);
  assert.doesNotMatch(html,/Paper 1/);
});

test("CSV carries no executable spreadsheet formula and retains a header on empty exports",()=>{
  assert.equal(coverageCsv([],["Status"]),'"Status"\r\n');
  assert.match(coverageCsv([{Example:'=HYPERLINK("x")',Number:2}]),/"'=HYPERLINK\(""x""\)","2"/);
});


test("the Other resources filter treats an outline differently from released material",()=>{
  const data=buildCoverageCatalogue();
  const missing=filterCoverageCatalogue(data,{tab:"other-resources",resource:"practice",status:"Missing on ElevateU"});
  assert.ok(missing.length>1000);
  assert.ok(missing.some(row=>row.course.path==="/gcse/biology/aqa"));
  assert.ok(!missing.some(row=>row.course.path==="/level-3/additional-maths/ocr"));
  assert.equal(filterCoverageCatalogue(data,{tab:"other-resources",resource:"revisionNotes",status:"Missing on ElevateU"}).length,0);
  const html=renderToStaticMarkup(<CoverageCatalogueView rows={data} params={{tab:"other-resources",resource:"practice",q:"6993 OCR"}}/>);
  assert.match(html,/name="resource"/);
  assert.match(html,/37 packs/);
});
