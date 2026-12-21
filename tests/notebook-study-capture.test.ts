import assert from "node:assert/strict";
import test from "node:test";
import {
  NOTEBOOK_STUDY_CAPTURE_URL, buildNotebookStudyCapture, clearNotebookStudyCapture, notebookStudyCaptureStorageKey,
  notebookStudyCaptureTtl, readNotebookStudyCapture, stageNotebookStudyCapture, type NotebookStudyCaptureInput,
} from "../src/lib/notebookStudyCapture";
const subjectPath = "/gcse/biology/aqa";
const blurt = {kind:"blurt",subjectPath,topic:"Cell structure",topicId:"aqa-8461-cell-structure",
  recall:"Mitochondria release energy.\n\nLines I wrote myself. <em>not HTML</em>",timerSeconds:120,timedOut:false,pointCount:6,mentionCount:2} satisfies NotebookStudyCaptureInput;
const question = {kind:"question",subjectPath,questionId:"aqa-8461-2022-F-01.1",ref:"01.1",sitting:"June 2022",paperCode:"8461/1F"} satisfies NotebookStudyCaptureInput;
function fixture() {
  const data=new Map<string,string>();
  return {data,storage:{getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);},removeItem:(key:string)=>{data.delete(key);}}};
}
test("blurt includes the learner's authored response, exact topic source, and aggregate timer information only",()=>{
  const capture=buildNotebookStudyCapture({...blurt,...{points:["PROTECTED REFERENCE TEXT"],sourceUrl:"https://example.test/private"}})!;
  assert.equal(capture.title,"Blurt · Cell structure");
  assert.equal(capture.resource.href,subjectPath+"/blurt-mode?topic=aqa-8461-cell-structure");
  assert.match(JSON.stringify(capture.content),/matching words for 2 of 6/);
  assert.match(JSON.stringify(capture.content),/not a mark/);
  assert.match(JSON.stringify(capture.content),/Lines I wrote myself. <em>not HTML<\/em>/);
  assert.match(JSON.stringify(capture.content),/hardBreak/);
  assert.doesNotMatch(JSON.stringify(capture),/PROTECTED|example.test/);
  const custom=buildNotebookStudyCapture({...blurt,topic:"Private custom title",topicId:undefined})!;
  assert.equal(custom.resource.href,subjectPath+"/blurt-mode");
  assert.doesNotMatch(NOTEBOOK_STUDY_CAPTURE_URL,/Private|Cell/);
  assert.equal(buildNotebookStudyCapture({...blurt,recall:" "}),null);
});
test("question capture uses exact indexed item and does not record question wording, crop or mark scheme",()=>{
  const capture=buildNotebookStudyCapture({...question,...{title:"VERBATIM STEM",schemePdf:"https://example.test/mark-scheme.pdf",images:["secret-crop"]}})!;
  assert.equal(capture.resource.href,subjectPath+"/question-bank?item=aqa-8461-2022-F-01.1");
  assert.equal(capture.title,"Q01.1 · June 2022 · 8461/1F");
  assert.match(JSON.stringify(capture.content),/My working/);
  assert.doesNotMatch(JSON.stringify(capture),/VERBATIM|mark-scheme\.pdf|secret-crop/);
});
test("staging isolates account, guards substitute capture IDs and expires abandoned drafts",()=>{
  const {data,storage}=fixture();const now=Date.now();
  const first=stageNotebookStudyCapture(blurt,"visitor",storage,now);
  assert.ok(first.ok);
  if(!first.ok)return;
  assert.equal(readNotebookStudyCapture("acct",storage,now),null);
  assert.equal(readNotebookStudyCapture(null,storage,now),null);
  assert.equal(stageNotebookStudyCapture(question,null,storage,now).ok,false);
  assert.equal(readNotebookStudyCapture("visitor",storage,now)?.id,first.capture.id);
  const second=stageNotebookStudyCapture(question,"visitor",storage,now);
  assert.equal(second.ok,false);
  assert.equal(readNotebookStudyCapture("visitor",storage,now)?.id,first.capture.id);
  assert.equal(clearNotebookStudyCapture("visitor",first.capture.id,storage),true);
  const replacement=stageNotebookStudyCapture(question,"visitor",storage,now);
  assert.ok(replacement.ok);
  if(!replacement.ok)return;
  assert.equal(clearNotebookStudyCapture("visitor",first.capture.id,storage),false);
  assert.equal(readNotebookStudyCapture("visitor",storage,now)?.id,replacement.capture.id);
  assert.equal(readNotebookStudyCapture("visitor",storage,now+notebookStudyCaptureTtl+1),null);
  assert.equal(data.has(notebookStudyCaptureStorageKey("visitor")),false);
});
test("capture source rejects redirects, mismatched course and unexpected private URL parameters",()=>{
  const {data,storage}=fixture();const now=Date.now();
  for(const href of ["//outside.test/question-bank?item=whatever","/igcse/biology/aqa/question-bank?item=known","/gcse/biology/aqa/question-bank?item=good&token=private","/gcse/biology/aqa/question-bank?item=../secret#section"]){
    const capture=buildNotebookStudyCapture(question,now)!;
    data.set(notebookStudyCaptureStorageKey("visitor"),JSON.stringify({...capture,resource:{...capture.resource,href}}));
    assert.equal(readNotebookStudyCapture("visitor",storage,now),null,href);
  }
  assert.equal(buildNotebookStudyCapture({...question,subjectPath:"https://outside.test/gcse/biology/aqa"}),null);
});

test("a correction keeps three editable columns and an exact question link without copying exam material",()=>{
  const correction={...question,kind:"correction" as const,original:"x = 3\nThen substituted <script>",reason:"I used the wrong units.",corrected:"x = 3 mol.",awarded:1,max:2};
  const {storage}=fixture();
  const saved=stageNotebookStudyCapture({...correction,...{questionPdf:"https://example.test/protected.pdf",images:["PRIVATE CROP"],scheme:"MODEL ANSWER"}},"student",storage);
  assert.equal(saved.ok,true);
  const result=readNotebookStudyCapture("student",storage)!;
  assert.equal(result.kind,"correction");
  assert.match(result.title,/^Correction · Q01.1/);
  assert.equal(result.resource.href,subjectPath+"/question-bank?item=aqa-8461-2022-F-01.1");
  const table=result.content.content?.find(n=>n.type==="table");
  assert.equal(table?.content?.[0].content?.length,3);
  assert.deepEqual(table?.content?.[0].content?.map(n=>n.content?.[0].content?.[0].text),["My original answer","Why I lost marks","My corrected answer"]);
  assert.deepEqual(table?.content?.[1].content?.map(n=>n.content?.[0].content?.[0].text),["x = 3","I used the wrong units.","x = 3 mol."]);
  assert.match(JSON.stringify(table),/hardBreak/);
  assert.doesNotMatch(JSON.stringify(result),/PRIVATE CROP|MODEL ANSWER|example\.test/);
  assert.equal(readNotebookStudyCapture("another-student",storage),null);
  assert.equal(buildNotebookStudyCapture({...correction,awarded:2}),null);
  assert.equal(buildNotebookStudyCapture({...correction,corrected:" "}),null);
  assert.equal(buildNotebookStudyCapture({...correction,reason:" "}),null);
});
