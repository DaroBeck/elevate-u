import assert from "node:assert/strict";
import { test } from "node:test";
import business from "../src/lib/paperArchives/addons/verified-pearson-withdrawn-business-20261220.json";
import preU from "../src/lib/paperArchives/addons/verified-cambridge-pre-u-2012-20261220.json";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

test("Pearson withdrawn Business pathways keep their own 45 unique documents and 15 complete papers", () => {
  const urls = new Set<string>();
  let papers = 0;
  for (const [key, documents] of Object.entries(business)) {
    const [cat, subject] = key.split("/");
    const entry = getArchiveResourceEntry(cat, subject);
    assert.ok(entry);
    const code = subject === "business-communications" ? "5BS04" : "5BS05";
    for (const item of documents) {
      assert.match(item.label, new RegExp(code + "/01"));
      assert.equal(entry.resources.filter(row => row.href === item.href).length, 1);
      if (isArchiveQuestionPaper(item)) papers++;
      urls.add(item.href);
    }
  }
  assert.deepEqual([urls.size, papers], [45, 15]);
});

test("Cambridge 2012 papers and candidate inserts use exact subject routes without counting aliases", () => {
  const urls = new Set<string>();
  let papers = 0;
  for (const [key, documents] of Object.entries(preU)) {
    const [cat, subject] = key.split("/");
    const entry = getArchiveResourceEntry(cat, subject);
    assert.ok(entry);
    for (const item of documents) {
      assert.equal(entry.resources.filter(row => row.href === item.href).length, 1);
      if (/June 2012.*question paper/.test(item.label) && isArchiveQuestionPaper(item)) papers++;
      if (item.label.includes("paper insert")) assert.equal(isArchiveQuestionPaper(item), false);
      if (item.label.includes("1348/01")) assert.equal(entry.code, "1348");
      urls.add(item.href);
    }
  }
  assert.equal(Object.keys(preU).length, 9);
  assert.deepEqual([urls.size, papers], [21, 17]);
});
