import assert from "node:assert/strict";
import { test } from "node:test";
import { examBoardSwitchContext } from "../src/lib/examBoardSwitch";

test("GCSE and IGCSE keep their own options for the same subject", () => {
  const gcse = examBoardSwitchContext("gcse", "biology", "aqa");
  assert.equal(gcse?.root, "/gcse/biology");
  assert.ok(gcse?.alternatives.some(board => board.code === "edexcel"));
  assert.ok(gcse?.alternatives.every(board => !["aqa", "cambridge", "oxfordaqa"].includes(board.code)));
  const igcse = examBoardSwitchContext("igcse", "biology", "cambridge");
  assert.equal(igcse?.root, "/igcse/biology");
  assert.deepEqual(igcse?.alternatives.map(board => board.code), ["edexcel", "oxfordaqa"]);
});

test("AS and A Level keep their own qualification routes", () => {
  assert.equal(examBoardSwitchContext("as-level", "biology", "aqa")?.root, "/as-level/biology");
  assert.equal(examBoardSwitchContext("a-level", "biology", "aqa")?.root, "/a-level/biology");
});

test("single-board and invalid routes do not show an empty switcher", () => {
  assert.equal(examBoardSwitchContext("o-level", "biology", "cambridge"), null);
  assert.equal(examBoardSwitchContext("ib", "biology", "hl"), null);
  assert.equal(examBoardSwitchContext("gcse", "biology", "cambridge"), null);
  assert.equal(examBoardSwitchContext("gcse", "not-a-subject", "aqa"), null);
  assert.equal(examBoardSwitchContext("constructor", "biology", "aqa"), null);
});
