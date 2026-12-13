import assert from "node:assert/strict";
import { test } from "node:test";
import { contentTypes, findContentType } from "../src/lib/subjectContent";
import { onlyTopicalSource, parseTopicalTopics } from "../src/lib/topicalQuestions";
import { getAvailableResources } from "../src/lib/resourceAvailability";

test("Question Bank is the second card and Topic Practice remains separate", () => {
  assert.equal(contentTypes.length, 9);
  assert.equal(contentTypes[1].slug, "question-bank");
  assert.equal(contentTypes[1].description, "Past paper questions organised by topic.");
  assert.equal(contentTypes[5].slug, "topic-practice");
  assert.ok(!contentTypes.some(c => c.slug === "subject-mastery"));
  assert.equal(findContentType("subject-mastery")?.slug, "subject-mastery");
  assert.equal(findContentType("topical-questions")?.slug, "question-bank");
});

test("original, verified past-paper and unclassified sets do not mix", () => {
  const sample = { topics: parseTopicalTopics([{ id:"cell", title:"Cell Biology", subtopics:[{ id:"cell-1", title:"Cell structure", sets:[
    { id:"old", name:"Unclassified", questionPaper:"/documents/unclassified.pdf" },
    { id:"original", name:"Exam-style", sourceKind:"original", questionPaper:"/documents/original.pdf" },
    { id:"past", name:"Authentic past paper extract", sourceKind:"past-paper", questionPaper:"/documents/paper.pdf", legacy:true },
    { id:"no-paper", name:"An outline", sourceKind:"past-paper", markScheme:"/documents/mark-scheme.pdf" },
  ] }] }]) };
  assert.deepEqual(onlyTopicalSource(sample, "past-paper").topics[0].subtopics[0].sets.map(s => s.id), ["past"]);
  assert.deepEqual(onlyTopicalSource(sample, "original").topics[0].subtopics[0].sets.map(s => s.id), ["original"]);
  assert.equal(sample.topics[0].subtopics[0].sets.length, 4);
  const blank = { pastPapers:null, mastery:{ topics:[] }, revisionNotes:{topics:[]}, course:{topics:[]} };
  const originalOnly = getAvailableResources({ ...blank, topicalQuestions:onlyTopicalSource(sample, "original") });
  assert.equal(originalOnly["question-bank"], false);
  assert.equal(originalOnly["topic-practice"], true);
});
