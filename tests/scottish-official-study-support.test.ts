import assert from "node:assert/strict";
import test from "node:test";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { getSpecificationDocs } from "../src/lib/specifications";
import study from "../src/lib/paperArchives/addons/scottish-official-study-support-dec21.json";
import legacy from "../src/lib/paperArchives/addons/scottish-cfe-legacy-specifications-dec21.json";

test("Scottish exemplars are official support links, not exam rows", () => {
  assert.equal(Object.keys(study).length, 111);
  const urls = new Set<string>();
  for (const [route, feed] of Object.entries(study)) {
    const [level, subject, board] = route.split("/");
    assert.equal(feed.papers.length, 0);
    const actual = getExactPastPapers(level, subject, board);
    assert.ok(actual?.collections, route);
    for (const item of feed.collections) {
      assert.ok(actual.collections.some(doc => doc.url === item.url), route);
      assert.ok(!actual.papers.some(p => p.questionPaper === item.url), route);
      assert.match(item.url, /^https:\/\/www\.(?:sqa\.org\.uk|understandingstandards\.org\.uk)\//i);
      urls.add(item.url);
    }
  }
  assert.equal(urls.size, 2016);
});

test("superseded Scottish course specifications supplement rather than replace the active documents", () => {
  assert.equal(Object.values(legacy).flat().length, 28);
  for (const [route, old] of Object.entries(legacy)) {
    const [level, subject, board] = route.split("/");
    const actual = getSpecificationDocs(level, subject, board);
    assert.ok(actual.length > old.length, route);
    for (const doc of old) {
      assert.ok(actual.some(d => d.url === doc.url && /legacy/i.test(d.label)), route);
    }
  }
});
