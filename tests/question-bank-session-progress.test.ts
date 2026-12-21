import test from "node:test";
import assert from "node:assert/strict";
import { mergeBankScores, type BankQuestionScore } from "../src/lib/questionBankMarks";

test("completed practice marks update progress without changing solo answers or scores", () => {
  const score = (awarded: number, at: number): BankQuestionScore => ({ awarded, max: 3, method: "self", at });
  const solo = { q1: score(1, 5), q2: score(3, 12), q3: score(0, 21) };
  const session = { q1: score(3, 8), q2: score(1, 7), q3: score(2, 21), q4: score(2, 2) };
  const progress = mergeBankScores(solo, session);
  assert.deepEqual(progress, { q1: session.q1, q2: solo.q2, q3: solo.q3, q4: session.q4 });
  assert.equal(solo.q1.awarded, 1);
});
