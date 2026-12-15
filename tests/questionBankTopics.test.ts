import assert from "node:assert/strict";
import test from "node:test";
import { bankTopicMap } from "../src/lib/questionBankTopics";
import { questionBankRoutes } from "../src/lib/questionBankRoutes";

test("every topic tag in every bank has a title for the hub", async () => {
  for (const route of questionBankRoutes) {
    const map = await bankTopicMap(route.path)!;
    const codes = new Set(Object.values(map.codes).flat());
    assert.ok(codes.size > 10, route.path);
    const missing = [...codes].filter(c => !map.titles[c]);
    assert.deepEqual(missing, [], route.path);
  }
  assert.equal(bankTopicMap("/a-level/history/aqa"), undefined);
});

test("the AS Further Maths list has the withdrawn papers' topics, so its own bank opens them", async () => {
  const map = await bankTopicMap("/as-level/further-mathematics/ocr-b")!;
  assert.equal(map.titles["M6.1"], "Centripetal acceleration and force");
  assert.ok(map.titles["S5.1"]);
  assert.equal(map.elsewhere, undefined);
});
