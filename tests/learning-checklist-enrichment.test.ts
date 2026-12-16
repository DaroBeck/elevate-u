import assert from "node:assert/strict";
import test from "node:test";
import { learningChecklists } from "../src/lib/learningChecklist";
import { enrichedChecklistRoutes } from "../src/lib/learningChecklistEnrichment";

test("curated mastery rows extend exact existing official parents with unique keys", async () => {
  const counts: Record<string, number> = {};
  for (const route of enrichedChecklistRoutes()) {
    const variants = await learningChecklists(...route.split("/") as [string, string, string]);
    assert.ok(variants.length, route);
    counts[route] = 0;
    for (const v of variants) {
      for (const g of v.groups) {
        const rows = g.rows;
        const keys = new Map(rows.map(r => [r.key, r]));
        assert.equal(keys.size, rows.length, route);
        for (const r of rows) {
          const segments = JSON.parse(r.key) as string[];
          if (!segments.at(-1)?.startsWith("skill:")) continue;
          const parent = keys.get(JSON.stringify(segments.slice(0, -1)));
          assert.ok(parent && v.source && r.depth === parent.depth + 1, route + ": " + r.title);
          counts[route]++;
        }
      }
    }
    assert.ok(counts[route], route);
  }
  assert.equal(Object.keys(counts).length, 47);
  assert.equal(Object.values(counts).reduce((a,b)=>a+b,0), 907);
  assert.equal(counts["gcse/history/edexcel"], 40);
  assert.equal(counts["igcse/biology/cambridge"], 136);
  assert.equal(counts["gcse/english-literature/ocr"], 24);
  assert.equal(counts["gcse/french/aqa"], 18);
  assert.equal(counts["gcse/spanish/aqa"], 18);
  assert.equal(counts["a-level/biology/aqa"], 28);
  assert.equal(counts["gcse/geography/edexcel-a"], 18);
  assert.equal(counts["gcse/geography/edexcel-b"], 18);
  console.log("Added checklist rows by exact course:", counts);
});

test("combined science does not inherit separate-science-only titration or yield rows", async () => {
  const variants = await learningChecklists("gcse", "combined-science", "aqa");
  const rows = variants.flatMap(v => v.groups.flatMap(g => g.rows)).filter(r => r.key.includes("skill:"));
  assert.ok(rows.some(r => r.title.includes("partially permeable")));
  assert.ok(!rows.some(r => /titre|percentage yield/i.test(r.title)));
});
