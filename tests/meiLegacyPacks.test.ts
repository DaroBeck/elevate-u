import test from "node:test";
import assert from "node:assert/strict";
import { getMeiLegacyPacks } from "../src/lib/paperArchives/meiLegacyPacks";

test("MEI packs are unique, verified sources and chronological eras remain separate", () => {
  const math = getMeiLegacyPacks("a-level/mathematics/ocr-b");
  const further = getMeiLegacyPacks("a-level/further-mathematics/ocr-b");
  const distinct = new Map([...math, ...further].map(pack => [pack.code, pack]));
  assert.equal(new Set(math.map(pack => pack.url)).size, math.length);
  assert.equal(new Set(further.map(pack => pack.url)).size, further.length);
  assert.equal(distinct.size, 46);
  assert.equal([...distinct.values()].reduce((n,pack) => n + pack.sittings, 0), 607);
  for (const pack of distinct.values()) {
    assert.match(pack.url, /^https:\/\/meirezblobs\.blob\.core\.windows\.net\/[^?]+\.zip$/);
    assert.match(pack.source, /^https:\/\/mei\.org\.uk\/resource\/curriculum-(2000|2005)-legacy-/);
    assert.ok(pack.start <= pack.end && pack.sittings > 0);
  }
});

test("MEI legacy packs respect the exact exam board and AS route", () => {
  assert.deepEqual(getMeiLegacyPacks("a-level/mathematics/ocr-a"), []);
  assert.deepEqual(getMeiLegacyPacks("gcse/mathematics/ocr-b"), []);
  const asMath = getMeiLegacyPacks("as-level/mathematics/ocr-b");
  assert.deepEqual(getMeiLegacyPacks("a-level/mathematics/ocr-b", "as-level"), asMath);
  assert.ok(asMath.some(pack => pack.code === "4751"));
  assert.ok(!asMath.some(pack => pack.code === "4754"));
  assert.ok(getMeiLegacyPacks("a-level/mathematics/ocr-b", "a-level").some(pack => pack.code === "4754"));
});
