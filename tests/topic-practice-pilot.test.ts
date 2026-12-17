import assert from "node:assert/strict";
import test from "node:test";
import { getCourseOverview } from "../src/lib/courseOverview";
import { ocrFsmqTopics } from "../src/lib/ocrFsmqTopics";
import { buildBankOutline, bankTopicTitleKey, getBankPickerLabels } from "../src/lib/questionBank";
import { getBankSpecificationDetails } from "../src/lib/questionBankSpecDetails";
import { allFsmqPractice, fsmqPracticeMetadata } from "../src/lib/topicPracticeFsmq";
import { isPracticeKind, isPracticeSolution, practiceDocumentHref, practiceExerciseSet } from "../src/lib/topicPracticeDocuments";
import { renderTopicPracticeWord } from "../src/lib/topicPracticeWord";
import { topicPracticePreviewEnabled } from "../src/lib/topicPracticePreview";

test("only review deployments and deliberately enabled local development expose pilot documents", () => {
  assert.equal(topicPracticePreviewEnabled({VERCEL_ENV:"preview",NODE_ENV:"production"}),true);
  assert.equal(topicPracticePreviewEnabled({NODE_ENV:"development"}),true);
  assert.equal(topicPracticePreviewEnabled({ELEVATE_TOPIC_PRACTICE_PREVIEW:"1"}),true);
  assert.equal(topicPracticePreviewEnabled({VERCEL_ENV:"production",NODE_ENV:"development",ELEVATE_TOPIC_PRACTICE_PREVIEW:"1"}),false);
  assert.equal(topicPracticePreviewEnabled({NODE_ENV:"production"}),false);
});

test("practice packs use unique stable IDs and publish prompts and worked steps in both sets", () => {
  const keys=new Set<string>();
  for(const pack of allFsmqPractice){
    assert.match(pack.key,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(!keys.has(pack.key),"duplicate practice key "+pack.key);
    keys.add(pack.key);
    assert.ok(pack.spec.trim(),pack.key+" has no OCR reference");
    const chapter=ocrFsmqTopics.flatMap(section=>section.topics).find(topic=>topic.title===pack.chapter);
    assert.ok(chapter,pack.key+" has no matching chapter: "+pack.chapter);
    if(pack.skill)assert.ok(chapter.skills.includes(pack.skill),pack.key+" has no matching skill: "+pack.skill);
    assert.ok(pack.worksheet.length>=3,pack.key+" has too few worksheet questions");
    assert.ok(pack.exam.length>=1,pack.key+" has no exam-style questions");
    for(const exercise of [...pack.worksheet,...pack.exam]){
      assert.ok(exercise.prompt.trim()&&exercise.steps.length>=1,pack.key+" has an incomplete question");
      assert.ok(exercise.steps.every(step=>step.trim()),pack.key+" has empty worked steps");
    }
    assert.ok(pack.exam.every(item=>Number.isInteger(item.marks)&&(item.marks??0)>0),pack.key+" has unmarked exam questions");
  }
  assert.ok(keys.has("simplifying-algebraic-fractions"));
  assert.ok(keys.has("surds-and-indices"));
  assert.equal(fsmqPracticeMetadata.length,allFsmqPractice.length);
  assert.ok(fsmqPracticeMetadata.every(item=>!("exam" in item)&&!("worksheet" in item)));
});

test("every FSMQ worksheet maps to exactly one visible chapter or skill in the Question Bank outline", async () => {
  const level="level-3",subject="additional-maths",board="ocr";
  const bank=buildBankOutline(getCourseOverview(level,subject,board),level,subject,board,await getBankSpecificationDetails(level,subject,board));
  const outline=bank.find(spec=>spec.id==="ocr-6993");
  assert.ok(outline);
  const labels=getBankPickerLabels(outline.groups);
  const title=(id:string,fallback:string)=>bankTopicTitleKey(labels.topics.get(id)?.title??fallback);
  const chapters=outline.groups.flatMap(group=>group.topics);
  for(const pack of fsmqPracticeMetadata){
    const matches=chapters.filter(node=>title(node.id,node.title)===bankTopicTitleKey(pack.chapter));
    assert.equal(matches.length,1,pack.key+" chapter placement");
    if(pack.skill)assert.equal(matches[0].children?.filter(node=>title(node.id,node.title)===bankTopicTitleKey(pack.skill!)).length,1,pack.key+" skill placement");
  }
});

test("document URLs are same-origin and reject unknown variants", ()=>{
  assert.equal(practiceDocumentHref("surds-and-indices","worksheet-solutions"),"/api/topic-practice/fsmq/surds-and-indices/worksheet-solutions");
  assert.equal(practiceDocumentHref("surds-and-indices","exam-solutions"),"/api/topic-practice/fsmq/surds-and-indices/exam-solutions");
  assert.equal(isPracticeKind("solutions"),false);
  assert.equal(isPracticeSolution("exam"),false);
  assert.equal(isPracticeSolution("worksheet-solutions"),true);
  assert.equal(practiceExerciseSet("exam-solutions"),"exam");
  assert.equal(practiceExerciseSet("worksheet-solutions"),"worksheet");
  assert.equal(isPracticeKind("exam"),true);
  assert.equal(isPracticeKind("constructor"),false);
  assert.equal(isPracticeKind("answer"),false);
});

test("Word solution packages contain only their own set, editable maths and branding", () => {
  const pack = {
    key:"test", chapter:"Test", title:"Indices & roots", spec:"AL1",
    worksheet:[{prompt:"Worksheet: simplify √4",steps:["Square root = 2"]}],
    exam:[{marks:3,prompt:"Exam: solve a < 7",steps:["All a less than 7"]}],
  };
  const ws = renderTopicPracticeWord(pack,"worksheet-solutions",new Uint8Array([137,80,78,71]));
  const exam = renderTopicPracticeWord(pack,"exam-solutions",new Uint8Array([137,80,78,71]));
  for (const buf of [ws,exam]) {
    assert.equal(buf.readUInt32LE(0),0x04034b50);
    const xml=buf.toString("utf8");
    assert.match(xml,/Indices &amp; roots/);
    assert.match(xml,/\[Content_Types\]\.xml/);
    assert.match(xml,/word\/media\/logo\.png/);
    assert.match(xml,/© 2026 ElevateU/);
  }
  assert.match(ws.toString("utf8"),/Worksheet: simplify √4/);
  assert.doesNotMatch(ws.toString("utf8"),/All a less than 7/);
  assert.match(exam.toString("utf8"),/Exam: solve a &lt; 7 \[3 marks\]/);
  assert.doesNotMatch(exam.toString("utf8"),/Square root = 2/);
});
