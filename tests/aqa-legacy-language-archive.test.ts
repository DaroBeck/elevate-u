import assert from "node:assert/strict";
import { test } from "node:test";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import speaking from "../src/lib/paperArchives/addons/aqa-legacy-speaking.json";
import modified from "../src/lib/paperArchives/addons/aqa-legacy-modern-language-modified.json";

test("legacy AQA language archives retain Speaking companions and each modified paper exactly once", () => {
  const urls = new Set<string>();
  let modifiedCount = 0;
  let speakingCount = 0;
  for (const [key, archive] of Object.entries(speaking)) {
    const [, subject] = key.split("/");
    const actual = getExactPastPapers("gcse", subject, "aqa")?.papers ?? [];
    for (const entry of archive.papers) {
      const rows = actual.filter(row => row.markScheme === entry.markScheme);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].legacy, true);
      assert.equal(rows[0].questionPaper, undefined);
      assert.equal(rows[0].examinerReport, entry.examinerReport);
      urls.add(entry.markScheme);
      urls.add(entry.examinerReport);
      speakingCount++;
    }
    for (const entry of modified[key as keyof typeof modified].papers) {
      const rows = actual.filter(row => row.questionPaper === entry.questionPaper);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].legacy, true);
      assert.equal(rows[0].modified, true);
      assert.equal(rows[0].modificationLabel, entry.modificationLabel);
      urls.add(entry.questionPaper);
      modifiedCount++;
    }
  }
  assert.equal(speakingCount, 12);
  assert.equal(modifiedCount, 55);
  assert.equal(urls.size, 79);
  for (const url of urls) assert.match(url, /^https:\/\/filestore\.aqa\.org\.uk\//);
});
