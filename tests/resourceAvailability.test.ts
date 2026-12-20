import assert from "node:assert/strict";
import { test } from "node:test";
import type { CourseTopic } from "../src/lib/course";
import { getAvailableResources, hasContentBlock, hasRichContent } from "../src/lib/resourceAvailability";

const blank = {
  pastPapers: null,
  mastery: { topics: [] },
  revisionNotes: { topics: [] },
  topicalQuestions: { topics: [] },
  course: { topics: [] },
};

test("blank editor blocks don't make a resource available", () => {
  assert.equal(hasRichContent("<p>&nbsp;<br /></p>"), false);
  assert.equal(hasRichContent('<p><img src="/graph.png"></p>'), true);
  assert.equal(hasContentBlock({ id: "1", type: "heading", text: " ", size: "md" }), false);
  assert.equal(hasContentBlock({ id: "2", type: "embed", url: "", size: "full" }), false);
  assert.equal(hasContentBlock({ id: "3", type: "text", html: "<p>Actual syllabus</p>" }), true);
  assert.ok(Object.values(getAvailableResources(blank)).every((value) => !value));
});

test("Past Papers requires a document, not just a published title", () => {
  const paper = { year: 2025, session: "June 2025", group: "Paper 1", title: "Paper 1" };
  const availabilityFor = (extra = {}) => getAvailableResources({
    ...blank, pastPapers: { papers: [{ ...paper, ...extra }] },
  })["past-papers"];
  assert.equal(availabilityFor(), false);
  assert.equal(availabilityFor({ questionPaper: " " }), false);
  assert.equal(availabilityFor({ questionPaper: "https://example.com/qp.pdf" }), true);
  assert.equal(availabilityFor({ extras: [{ label: "Insert", url: "https://example.com/insert.pdf" }] }), true);
});

test("saved outlines don't count; usable lesson material does", () => {
  const outline: CourseTopic = { id: "1", title: "Topic", subtopics: [
    { id: "2", title: "Subtopic", lessons: [{ id: "3", title: "Lesson", resources: [] }] },
  ] };
  assert.equal(getAvailableResources({ ...blank, course: { topics: [outline] } })["full-course"], false);
  outline.subtopics[0].lessons[0].resources = [{ label: "Handout", url: "https://example.com/handout.pdf" }];
  assert.equal(getAvailableResources({ ...blank, course: { topics: [outline] } })["full-course"], true);
});

test("a private PDF with readable preview pages is a published revision resource", () => {
  const revisionNotes = {topics:[{id:"cells",title:"Cells",subtopics:[{
    id:"n",title:"Cell structures",html:"",
    bundle:{id:"df1561b0-ccda-444e-a067-3af257115285",pages:2},
  }]}]};
  assert.equal(getAvailableResources({...blank,revisionNotes})["revision-notes"],true);
});
