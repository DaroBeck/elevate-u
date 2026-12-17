import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CourseView } from "../src/components/course/CourseView";
import { fsmqFullCourseKey, getFsmqCourseStarter, ocrFsmqSpecificationPdf } from "../src/lib/fsmqFullCoursePreview";

const subject = {path: `/${fsmqFullCourseKey}`, name: "Additional Maths", level: "Level 3", board: "OCR"};

test("Full Course opens on the description and separates the specification and subject resource links", () => {
  const course = getFsmqCourseStarter(fsmqFullCourseKey);
  assert.ok(course);
  const html = renderToStaticMarkup(<CourseView course={course} subjectName={subject.name} boardName={subject.board}
    specificationPdf={ocrFsmqSpecificationPdf} studySubject={subject} />);
  assert.match(html, /aria-current="true"[^>]+><span[^>]*>.*Course Description/);
  assert.match(html, />Specification<\/a>/);
  assert.ok(html.includes(`href="${ocrFsmqSpecificationPdf}"`));
  assert.match(html, /href="\/level-3\/additional-maths\/ocr#subject-resources">Subject resources<\/a>/);
  assert.match(html, /Suggested scheme of work/);
  assert.match(html, /Start Lesson 1/);
  assert.doesNotMatch(html, /Specification and subject resources|Chapter objectives|The outline shows/);
});

test("Full Course works without a direct specification PDF", () => {
  const html = renderToStaticMarkup(<CourseView course={{topics: []}} locked
    subjectName={subject.name} boardName={subject.board} studySubject={subject} />);
  assert.match(html, /href="\/level-3\/additional-maths\/ocr#content-structure-heading">Specification<\/a>/);
  assert.match(html, /Gold members can watch recorded lessons/);
  assert.doesNotMatch(html, /Start Lesson 1/);
});


test("locked courses do not advertise a lesson count or call an authored course unpublished", () => {
  const html = renderToStaticMarkup(<CourseView course={{topics: []}} locked
    subjectName={subject.name} boardName={subject.board} studySubject={subject} />);
  assert.doesNotMatch(html, /[0-9]+ lessons|No lessons published yet/);
  assert.doesNotMatch(html, /Start Lesson 1/);
});
