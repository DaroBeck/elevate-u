import assert from "node:assert/strict";
import test from "node:test";
import { visiblePickerCourses, type CoursePickerSubject } from "../src/lib/studyCoursePicker";

const board=(code:string,name:string,spec:string)=>({code,name,specifications:[{code:spec,name}]});
const fixture: CoursePickerSubject[] = [
  {level:"gcse",slug:"biology",label:"Biology",boards:[board("aqa","AQA","8461"),board("ocr-a","OCR A","J247")]},
  {level:"igcse",slug:"biology",label:"Biology",boards:[board("edexcel","Edexcel","4BI1")]},
  {level:"as-level",slug:"further-mathematics",label:"Further Mathematics",boards:[board("ocr-b","OCR B (MEI)","H635")]},
  {level:"a-level",slug:"further-mathematics",label:"Further Mathematics",boards:[board("ocr-b","OCR B (MEI)","H645")]},
];
test("natural subject and board search respects an explicit level and handles common aliases", () => {
  assert.deepEqual(visiblePickerCourses(fixture,"A Level OCR MEI Further Maths").map(r=>r.level),["a-level"]);
  assert.deepEqual(visiblePickerCourses(fixture,"International GCSE biology").map(r=>r.level),["igcse"]);
  assert.deepEqual(visiblePickerCourses(fixture,"biology","gcse").map(r=>r.level),["gcse"]);
});
test("exact specification or paper lookup narrows to the supplied board", () => {
  assert.deepEqual(visiblePickerCourses(fixture,"8461")[0].boards.map(b=>b.code),["aqa"]);
  assert.deepEqual(visiblePickerCourses(fixture,"8461/1H","",["/gcse/biology/aqa"])[0].boards.map(b=>b.code),["aqa"]);
  assert.equal(visiblePickerCourses(fixture,"8461/1H","igcse",["/gcse/biology/aqa"]).length,0);
  assert.deepEqual(visiblePickerCourses(fixture,"H645").map(r=>r.level),["a-level"]);
});
