import assert from "node:assert/strict";
import { test } from "node:test";
import { exactQualificationMatches, qualificationSearchCode, type CoursePickerSubject } from "../src/lib/studyCoursePicker";

test("qualification search recognises number and letter codes without confusing prose or component codes", () => {
  assert.equal(qualificationSearchCode(" 1et0 "), "1ET0");
  assert.equal(qualificationSearchCode("0620"), "0620");
  for (const input of ["Biology", "Paper 1", "1ET0/01", "x".repeat(15)]) assert.equal(qualificationSearchCode(input), undefined);
});

test("code results link only to boards with an exact specification match", () => {
  const original: CoursePickerSubject[] = [{
    level:"gcse", slug:"english-literature", label:"English Literature", boards:[
      {code:"edexcel", name:"Pearson Edexcel", specifications:[{code:"1ET0",name:"GCSE English Literature"}]},
      {code:"aqa", name:"AQA", specifications:[{code:"8702",name:"GCSE English Literature"}]},
    ],
  }];
  assert.deepEqual(exactQualificationMatches(original,"1et0").flatMap(row=>row.boards.map(board=>board.code)),["edexcel"]);
  assert.deepEqual(exactQualificationMatches(original,"1ET"),[]);
  assert.equal(original[0].boards.length,2);
});
