import assert from "node:assert/strict";
import { test } from "node:test";
import { getQuestionBankPilot } from "../src/lib/questionBankPilot";
import { checkBankChoices, estimateBankDifficulty, parseBankScores, recordableBankScore } from "../src/lib/questionBankMarks";

test("all real pilot parts get an estimate; only verified objective parts are auto-checked", () => {
  const rows = getQuestionBankPilot("gcse","biology","aqa");
  const objective = rows.filter(q=>q.objective);
  assert.equal(rows.length,34);
  assert.equal(objective.length,10);
  assert.equal(new Set(rows.map(q=>q.difficulty)).size,4);
  for (const row of objective) {
    assert.ok(row.objective);
    assert.deepEqual(checkBankChoices(row.objective,row.objective.answers,row.marks),{awarded:row.marks,max:row.marks,method:"checked"});
  }
  const q = objective.find(q=>q.id==="aqa-8461-2022-F-04.6");
  assert.ok(q?.objective);
  assert.deepEqual(checkBankChoices(q.objective,[3,4],2),{awarded:1,max:2,method:"checked"});
  assert.equal(checkBankChoices(q.objective,[3],2),undefined);
  assert.equal(checkBankChoices(q.objective,[3,3],2),undefined);
  assert.equal(checkBankChoices(q.objective,[0,5],2),undefined);
});

test("a one-mark question accepts the options its mark scheme also allows", () => {
  const key = { optionCount: 4, answers: [2], letters: true, alsoAccepted: [1] };
  assert.deepEqual(checkBankChoices(key,[2],1),{awarded:1,max:1,method:"checked"});
  assert.deepEqual(checkBankChoices(key,[1],1),{awarded:1,max:1,method:"checked"});
  assert.deepEqual(checkBankChoices(key,[3],1),{awarded:0,max:1,method:"checked"});
});

test("self-marks accept bounded integers and preserve who marked them", () => {
  assert.deepEqual(recordableBankScore("0",5),{awarded:0,max:5,method:"self"});
  assert.deepEqual(recordableBankScore(" 4 ",5),{awarded:4,max:5,method:"self"});
  for (const raw of ["","-1","1.5","6","1e0"]) assert.equal(recordableBankScore(raw,5),undefined);
  assert.deepEqual(parseBankScores(JSON.stringify({
    good:{awarded:1,max:1,method:"checked"}, goodZero:{awarded:0,max:3,method:"self"},
    tooHigh:{awarded:5,max:3,method:"self"}, fractional:{awarded:1.5,max:3,method:"self"},
    guessed:{awarded:3,max:3,method:"ai"},
  })),{good:{awarded:1,max:1,method:"checked"},goodZero:{awarded:0,max:3,method:"self"}});
});

test("difficulty labels distinguish single recall from multi-step calculations", () => {
  assert.equal(estimateBankDifficulty(1,"multiple-choice",[]),"warm-up");
  assert.equal(estimateBankDifficulty(1,"short-answer",["practical"]),"core");
  assert.equal(estimateBankDifficulty(2,"structured",["calculation"]),"stretch");
  assert.equal(estimateBankDifficulty(5,"structured",["calculation"]),"challenge");
});
