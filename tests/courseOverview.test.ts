import assert from "node:assert/strict";
import test from "node:test";
import { getCourseOverview } from "../src/lib/courseOverview";

const pilotRoutes = [
  ["gcse", "biology", "aqa"],
  ["igcse", "biology", "edexcel"],
  ["a-level", "history", "aqa"],
] as const;

test("Course Overview pilots use exact qualification routes and valid paper references", () => {
  for (const [level, subject, board] of pilotRoutes) {
    const variants = getCourseOverview(level, subject, board);
    assert.ok(variants?.length);
    for (const variant of variants) {
      const ids = new Set(variant.assessments.map(paper => paper.id));
      assert.equal(ids.size, variant.assessments.length);
      assert.equal(variant.assessments.reduce((sum, paper) => sum + parseFloat(paper.weight), 0), 100);
      assert.ok(variant.sources.length >= 2);
      for (const topic of variant.topics ?? []) {
        assert.ok(topic.assessedIn.length && topic.assessedIn.every(id => ids.has(id)));
      }
    }
  }
  assert.equal(getCourseOverview("gcse", "chemistry", "aqa"), undefined);
  assert.equal(getCourseOverview("igcse", "biology", "cambridge"), undefined);
});

test("Course Overview distinguishes AQA topics, Edexcel linear and modular, and AQA History coursework", () => {
  const [biology] = getCourseOverview("gcse", "biology", "aqa")!;
  assert.equal(biology.requirements[0].items?.length, 10);
  assert.deepEqual(biology.topics?.map(t => t.assessedIn.join("+")), [
    "paper-1", "paper-1", "paper-1", "paper-1", "paper-2", "paper-2", "paper-2", "paper-1+paper-2",
  ]);
  const [linear, modular] = getCourseOverview("igcse", "biology", "edexcel")!;
  assert.deepEqual([linear.code, modular.code], ["4BI1", "4XBI1"]);
  assert.equal(linear.topics?.length, 5);
  assert.equal(linear.topics?.[1].subtopics?.length, 10);
  assert.equal(modular.topics?.length, 6);
  assert.equal(modular.topics?.[1].subtopics?.length, 7);
  assert.equal(modular.topics?.[2].subtopics?.length, 3);
  assert.deepEqual(modular.assessments.map(a => a.minutes), [100, 100]);

  const [history] = getCourseOverview("a-level", "history", "aqa")!;
  assert.equal(history.assessments[2].weight, "20%");
  assert.deepEqual(history.options?.map(group => group.choices.length), [11, 19]);
  assert.deepEqual(history.options?.flatMap(g => g.choices.filter(o => o.british).map(o => o.code)), [
    "1C", "1D", "1F", "1G", "1J", "2A", "2B", "2D", "2E", "2M", "2S",
  ]);
});
