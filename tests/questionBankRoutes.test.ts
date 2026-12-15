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

test("marks are summed per topic, weakest first", async () => {
  const { topicScores, weakTopics, topicHref } = await import("../src/lib/questionBankRoutes");
  const p = "/a-level/biology/ocr-a", id = (n: number) => `a-level-biology-ocr-a-2024-june-2024-h420-01-${n}`;
  const data = { codes: { [id(1)]: ["2.1.1", "2.1.2"], [id(2)]: ["2.1.1"], [id(3)]: ["2.1.2"], [id(4)]: ["3.1"] }, titles: { "2.1.1": "Cells", "2.1.2": "Membranes" } };
  const scores = { [id(1)]: { awarded: 1, max: 4 }, [id(2)]: { awarded: 2, max: 2 }, [id(3)]: { awarded: 3, max: 3 }, [id(4)]: { awarded: 0, max: 2 },
    "a-level-chemistry-edexcel-x": { awarded: 0, max: 5 } };
  const list = topicScores(p, scores, data);
  assert.deepEqual(list.map(t => [t.code, t.title, t.questions, t.awarded, t.max, t.retry]),
    [["3.1", "3.1", 1, 0, 2, 1], ["2.1.1", "Cells", 2, 3, 6, 1], ["2.1.2", "Membranes", 2, 4, 7, 1]]);
  // One question isn't enough to call a topic weak.
  assert.deepEqual(weakTopics(list).map(t => t.code), ["2.1.1", "2.1.2"]);
  assert.equal(topicHref(p, "2.1.1", true), "/a-level/biology/ocr-a/question-bank?topic=2.1.1&progress=retry");
});
