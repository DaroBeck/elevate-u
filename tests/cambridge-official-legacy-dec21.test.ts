import assert from "node:assert/strict";
import test from "node:test";
import data from "../src/lib/paperArchives/addons/cambridge-official-legacy-dec21.json";
import { getArchiveResourceEntry } from "../src/lib/withdrawnQualificationResources";

test("verified Cambridge legacy assets attach to existing exact subject routes only", () => {
  assert.equal(Object.keys(data).length, 26);
  const urls = new Set<string>();
  for (const [route, docs] of Object.entries(data)) {
    const [group, subject] = route.split("/");
    const found = getArchiveResourceEntry(group, subject);
    assert.ok(found, route);
    for (const doc of docs) {
      assert.match(doc.href, /^https:\/\/www\.cambridgeinternational\.org\/Images\/[^?#]+\.pdf(?:[?#].*)?$/i);
      assert.ok(found.resources.some(r => r.href.toLowerCase() === doc.href.toLowerCase()), route);
      urls.add(doc.href);
    }
  }
  assert.equal(urls.size, 84);
});
