import { test } from "node:test";
import assert from "node:assert/strict";
import { describePaperTile, describeResourceTiles } from "../src/lib/courseTileAvailability";
import { getIndexedQuestionRefs, indexedQuestionPartCount } from "../src/lib/questionBankIndexed";
import type { PastPaper } from "../src/lib/pastPapers";

const empty={pastPapers:null, mastery:{topics:[]}, revisionNotes:{topics:[]}, course:{topics:[]}, indexedParts:0, includesAs:false, practicePacks:0};
test("empty outlines and unavailable resources are not presented as published",()=>{
  const tiles=describeResourceTiles(empty);
  assert.equal(tiles["question-bank"],"No indexed questions yet");
  assert.equal(tiles["revision-notes"],"Coming soon");
  assert.equal(tiles["learning-checklist"],"Personal study tool");
  assert.match(tiles.flashcards,/Make your own/);
  assert.equal(tiles["topic-practice"],"Topic list · packs coming soon");
  assert.equal(tiles["full-course"],"Course outline · lessons coming soon");
});
test("linked real question documents are distinct, with non-consecutive years and legacy separated",()=>{
  const paper:PastPaper={year:2025,session:"June 2025",group:"Paper 1",title:"Higher",questionPaper:"https://example.com/2025.pdf"};
  const rows=[paper,{...paper, title:"Duplicate", questionPaper: paper.questionPaper+"#page=2"},
    {...paper,year:2019,session:"June 2019",questionPaper:"/2019.pdf"},
    {...paper,year:2011,session:"June 2011",questionPaper:"/2011.pdf",legacy:true},
    {...paper,year:2020,session:"Specimen",kind:"specimen" as const,questionPaper:"/sample.pdf"},
    {...paper,questionPaper:"/modified.pdf",modified:true},
    {...paper,year:2024,questionPaper:undefined,markScheme:"/ms.pdf"}];
  assert.equal(describePaperTile({papers:rows}),"2 current papers · 2 exam years · 1 legacy paper linked");
  assert.equal(describePaperTile({papers:[{...paper,questionPaper:undefined,markScheme:"/ms.pdf"}]}),"Companion documents only");
  assert.equal(describePaperTile({papers:[{...paper,assessmentType:"free-response"}]}),"1 question document linked (samples or assessment sections)");
});
test("real indexed counts match exact bank route including multipart questions, AS separate",()=>{
  for(const [level,subject,board] of [["gcse","biology","aqa"],["a-level","biology","ocr-a"],["as-level","biology","ocr-a"]]){
    const refs=getIndexedQuestionRefs(level,subject,board);
    assert.equal(indexedQuestionPartCount(level,subject,board),new Set(refs.map(q=>q.id)).size);
    assert.ok(refs.length>0);
  }
  assert.equal(indexedQuestionPartCount("gcse","biology","unlisted"),0);
});
test("course-wide availability never calls draft lesson headings recordings",()=>{
  const course={topics:[{id:"a",title:"Algebra",subtopics:[{id:"b",title:"Chapter",lessons:[{id:"c",title:"Lesson",objectives:["Example"],resources:[]}]}]}]};
  const result=describeResourceTiles({...empty,course,indexedParts:22,includesAs:true,practicePacks:3});
  assert.equal(result["question-bank"],"22 indexed question parts · includes AS");
  assert.equal(result["topic-practice"],"3 practice packs");
  assert.equal(result["full-course"],"1 lesson outline · materials coming soon");
});
