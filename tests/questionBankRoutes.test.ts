import assert from "node:assert/strict";
import test from "node:test";
import { getIndexedQuestionRefs, indexedQuestionRoutes } from "../src/lib/questionBankIndexed";
import { questionBankRoutes, questionIdPrefix, summariseBankScores } from "../src/lib/questionBankRoutes";

test("the hub's list of question banks matches the banks", () => {
  assert.deepEqual(questionBankRoutes.map(r => r.path.slice(1)).sort(), indexedQuestionRoutes().sort());
  for (const route of questionBankRoutes) {
    const [level, subject, board] = route.path.slice(1).split("/");
    const refs = getIndexedQuestionRefs(level, subject, board);
    assert.ok(refs.length > 0, route.path);
    // Every question id starts with its own course's prefix, and no other course's.
    const prefix = questionIdPrefix(route.path);
    assert.ok(refs.every(q => q.id.startsWith(prefix)), route.path);
    const others = questionBankRoutes.filter(r => r !== route && questionIdPrefix(r.path).length >= prefix.length);
    assert.ok(refs.every(q => !others.some(o => q.id.startsWith(questionIdPrefix(o.path)))), route.path);
  }
});

test("bank marking is summed per course", () => {
  const now = Date.UTC(2026, 11, 15);
  const [bio] = getIndexedQuestionRefs("a-level", "biology", "ocr-a");
  const [asBio] = getIndexedQuestionRefs("as-level", "biology", "ocr-a");
  const out = summariseBankScores({
    [bio.id]: { awarded: 1, max: 3, at: now - 864e5 },
    [asBio.id]: { awarded: 2, max: 2 },
    "unknown-question": { awarded: 1, max: 1 },
  }, now);
  assert.equal(out.length, 2);
  assert.deepEqual({ path: out[0].route.path, marked: out[0].marked, retry: out[0].retry, week: out[0].week }, { path: "/a-level/biology/ocr-a", marked: 1, retry: 1, week: 1 });
  assert.deepEqual({ path: out[1].route.path, awarded: out[1].awarded, retry: out[1].retry }, { path: "/as-level/biology/ocr-a", awarded: 2, retry: 0 });
});
