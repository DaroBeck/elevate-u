import assert from "node:assert/strict";
import test from "node:test";
import { sampleCandidates, sampleQuestion } from "../src/lib/sampleQuestion";

test("the home page's question is short, stands alone and changes daily", () => {
  assert.ok(sampleCandidates().length > 50);
  const days = Array.from({ length: 8 }, (_, i) => sampleQuestion(20_000 + i)!);
  for (const { question: q, route } of days) {
    assert.ok(q.id.startsWith(route.path.slice(1).replace(/\//g, "-")));
    assert.ok(q.marks >= 2 && q.marks <= 4 && q.images!.question.length === 1 && !q.images!.stem.length && q.images!.scheme.length);
  }
  assert.ok(new Set(days.map(d => d.question.id)).size === days.length);
  assert.ok(new Set(days.map(d => d.route.path)).size > 1);
  assert.equal(sampleQuestion(20_000)!.question.id, days[0].question.id);
});
