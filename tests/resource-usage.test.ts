import { strict as assert } from "node:assert";
import { test } from "node:test";
import { resourceUsagePath, resourceUsageWindow } from "../src/lib/resourceUsagePath";

test("counts only exact course resource paths, never identities or parameters", () => {
  assert.equal(resourceUsagePath("/as-level/biology/ocr-a/past-papers"), "/as-level/biology/ocr-a/past-papers");
  assert.equal(resourceUsagePath("/advanced-higher/chemistry/sqa/specification"), "/advanced-higher/chemistry/sqa/specification");
  for (const path of ["/hub", "/staff/repair-queue", "/gcse/biology/aqa/question-bank?item=q1", "https://elevateu.test/gcse/biology/aqa/past-papers", "/gcse/biology/aqa/past-papers#question", "/gcse/biology/aqa/../past-papers", null]) assert.equal(resourceUsagePath(path), null);
});

test("traffic window is 28 inclusive UTC days across a month boundary", () => {
  assert.deepEqual(resourceUsageWindow(new Date("2026-12-21T23:59:59Z")), { from: "2026-11-24", through: "2026-12-21" });
});
