import test from "node:test";
import assert from "node:assert/strict";
import rows from "../src/lib/paperArchives/btec-current-suites.json";

test("Pearson UK BTEC directory covers the published Tech Award and AAQ subject sets", () => {
  assert.equal(rows.filter(row => row.level === "level-2").length, 12);
  assert.equal(rows.filter(row => row.level === "level-3").length, 8);
  assert.equal(new Set(rows.map(row => row.subject)).size, rows.length);
  for (const row of rows) {
    assert.match(row.subject, /^BTEC /);
    assert.equal(row.language, "English");
    assert.equal(row.board.code, "edexcel");
    assert.equal(new URL(row.docs[0].url).hostname, "qualifications.pearson.com");
  }
  assert.equal(rows.filter(row => row.level === "level-3" && row.format.startsWith("Certificate /")).length, 4);
});
