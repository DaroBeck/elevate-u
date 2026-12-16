import assert from "node:assert/strict";
import test from "node:test";
import { overviewDiff, overviewVersion } from "../src/lib/contentOverviewDiff";
import { type Block } from "../src/lib/contentOverview";

const heading = (id: string, text: string): Block => ({ id, text, type: "heading", size: "md" });
test("diff reports edited text, additions, removals and reordering independently", () => {
  const a = heading("a", "Algebra");
  const b = heading("b", "Biology");
  const c = heading("c", "Chemistry");
  const d = heading("d", "Design");
  assert.deepEqual(overviewDiff([a,b,c], [b,heading("a", "Algebra basics"),d]), {
    added: ["Title: Design"], removed: ["Title: Chemistry"], edited: ["Title: Algebra basics"], reordered: true,
  });
  assert.equal(overviewDiff([a,b], [d,a,b]).reordered, false);
});
test("duplicate legacy IDs, formatting changes, and the empty version remain distinguishable", () => {
  const a = heading("a", "A");
  const b: Block = { id: "a", type: "heading", text: "B", size: "lg" };
  assert.deepEqual(overviewDiff([a,b], [a,{...b, size:"sm"}]).edited, ["Title: B"]);
  assert.equal(overviewVersion(), "unpublished");
  const t = new Date("2026-12-15T23:00:00.000Z");
  assert.notEqual(overviewVersion({ id: "a", updatedAt:t }), overviewVersion({id:"a",updatedAt:new Date(+t + 1)}));
});
