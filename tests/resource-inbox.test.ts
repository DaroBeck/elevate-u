import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { matchedReportPaper, paperDocuments, paperReportLabel, parseReport, publicReplacement, replacePaperDocuments } from "../src/lib/resourceInbox";
import { pastPaperKey, type PastPaper } from "../src/lib/pastPapers";

const paper:PastPaper={year:2025,session:"June 2025",group:"Paper 1",title:"Paper 1 (Foundation)",code:"8461/1F",questionPaper:"https://www.aqa.org.uk/paper.pdf",extras:[{label:"Insert",url:"https://www.aqa.org.uk/insert.pdf"}]};
const other={...paper,variant:"Modified",modified:true};
const prefix="Resource report: Broken resource\nCourse: GCSE · Biology · AQA\nSection: Past Papers\nPage: /gcse/biology/aqa/past-papers";
const hash=(value:string)=>createHash("sha256").update(value).digest("hex");

test("reads existing reports, preserving details without trusting injected header lines",()=>{
  const report=parseReport(prefix+"\nDocument or sitting: "+paperReportLabel(paper)+"\n\nThis paper is broken.\nPage: //forged.test");
  assert.equal(report.route?.board,"aqa");
  assert.equal(report.kind,"Broken resource");
  assert.equal(report.paperHash,undefined);
  assert.equal(report.details,"This paper is broken.\nPage: //forged.test");
  assert.equal(parseReport("Resource report: Broken resource\nPage: //forged.test").route,undefined);
  assert.equal(matchedReportPaper(report,[paper,other],hash),undefined);
  assert.equal(matchedReportPaper(report,[paper],hash),paper);
});

test("new exact IDs disambiguate modified papers and preserve the requested document",()=>{
  const report=parseReport(prefix+"\nArchive reference: "+hash(pastPaperKey(other))+"\nFile: markScheme\n\nScheme does not open");
  assert.equal(matchedReportPaper(report,[paper,other],hash),other);
  assert.equal(report.document,"markScheme");
  assert.equal(paperDocuments(paper).find(x=>x.field==="extra-0")?.label,"Insert");
});

test("preview accepts public HTTPS only",()=>{
  assert.equal(publicReplacement(" https://qualifications.pearson.com/example.pdf "), "https://qualifications.pearson.com/example.pdf");
  for(const url of ["/relative.pdf","javascript:void(0)","data:text/html,hi","https://127.0.0.1","https://[::1]","https://svc.internal","https://host.local","https://user:pass@aqa.org.uk","https://aqa.org.uk:3000","http://aqa.org.uk"])assert.equal(publicReplacement(url),undefined,url);
});

test("overrides only the selected file while preserving progress and never applying to a changed original",()=>{
  const newUrl="https://www.aqa.org.uk/updated.pdf";
  const edits=[{paperHash:hash(pastPaperKey(paper)),field:"markScheme",url:newUrl,originalUrl:null}];
  const edited=replacePaperDocuments(paper,edits);
  assert.equal(edited.markScheme,newUrl);
  assert.equal(edited.questionPaper,paper.questionPaper);
  assert.equal(pastPaperKey(edited),pastPaperKey(paper));
  assert.equal(replacePaperDocuments({...paper,markScheme:"https://www.aqa.org.uk/latest.pdf"},edits).markScheme,"https://www.aqa.org.uk/latest.pdf");
});

test("staff leaderboard priorities use repeat reports for the exact file before editorial picks",async()=>{
  const {exactReportTarget,rankInbox,reportedFileLabel}=await import("../src/lib/resourceInboxPriority");
  const canonical=prefix+"\nArchive reference: "+hash(pastPaperKey(paper));
  const row=(id:string,header:string,file:string,time:number)=>({
    id,createdAt:new Date(time),message:header+(file?"\nFile: "+file:"")+"\n\nThe document link does not load.",
  });
  const core=row("core",canonical,"questionPaper",15000);
  const a=row("older",canonical.replace("/gcse/biology/aqa/","/gcse/biology/ocr-a/"),"markScheme",5000);
  const b=row("newer",canonical.replace("/gcse/biology/aqa/","/gcse/biology/ocr-a/"),"markScheme",6000);
  const c=row("different-file",canonical,"examinerReport",7000);
  const unknown=row("no-file",canonical,"",20000);
  const result=rankInbox([core,a,b,c,unknown],"priority");
  assert.deepEqual(result.map(x=>x.row.id),["newer","older","core","different-file","no-file"]);
  assert.deepEqual(result.map(x=>x.reports),[2,2,1,1,0]);
  assert.equal(rankInbox([a,b,unknown],"newest")[0].row.id,"no-file");
  assert.equal(exactReportTarget(parseReport(unknown.message)),null);
  assert.equal(reportedFileLabel("markScheme"),"Mark scheme");
});
