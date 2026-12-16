import test from "node:test";
import assert from "node:assert/strict";
import { parseContactMessage, publicReportCourse, publicReportSection } from "../src/lib/publicSupport";
import { paperDocuments } from "../src/lib/resourceInbox";

test("guest contact requires only a valid reply email and bounded message, not a name or account", () => {
  const fields = new FormData();
  fields.set("email", "example@student.example");
  fields.set("message", "Could you help me with this course?");
  assert.deepEqual(parseContactMessage(fields), {name:"", email:"example@student.example", message:"Could you help me with this course?"});
  fields.set("email", "example@student.example\nBCC: another@example.org");
  assert.equal(parseContactMessage(fields), undefined);
  fields.set("email", "example@student.example");
  fields.set("website", "bot");
  assert.equal(parseContactMessage(fields), undefined);
  fields.delete("website");
  fields.set("message", "a".repeat(2501));
  assert.equal(parseContactMessage(fields), undefined);
});

test("resource report prefill recognizes exact catalogue paths and excludes external or private URLs", () => {
  const course = publicReportCourse("/gcse/biology/aqa");
  assert.equal(course?.board, "aqa");
  assert.match(course?.label ?? "", /GCSE.*Biology.*AQA/);
  for (const path of ["//example.org/gcse/biology/aqa", "/gcse/biology/not-a-board", "/gcse/biology/aqa/past-papers",
      "/staff/resource-reports/x", "/gcse/biology/aqa?score=44", "/gcse/biology/aqa#private", "/__proto__/biology/aqa",
      "/gcse/other-subjects/aqa"]) {
    assert.equal(publicReportCourse(path), undefined, path);
  }
  assert.equal(publicReportSection("past-papers"), "Past Papers");
  assert.equal(publicReportSection("specification"), "Specification or syllabus");
  assert.equal(publicReportSection("staff"), undefined);
});

test("the exact paper report can specify a missing mark scheme without exposing file URLs", () => {
  const paper = {year:2025, session:"June 2025", group:"Paper 1", title:"Paper 1 · Higher", questionPaper:"/sample.pdf"};
  const fields = paperDocuments(paper).map(({field,label}) => ({field,label}));
  assert(fields.some(field=>field.field==="markScheme"));
  assert(fields.every(field=>!Object.hasOwn(field,"url")));
});
