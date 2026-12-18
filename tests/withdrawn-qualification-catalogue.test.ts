import assert from "node:assert/strict";
import { test } from "node:test";
import { archivedQualifications } from "../src/lib/qualificationArchive";
import { matchesArchiveQuery, withdrawalCollections } from "../src/lib/withdrawnQualificationCatalogue";

test("withdrawn records are uniquely named within families and use explicit HTTPS sources", () => {
  assert.equal(new Set(withdrawalCollections.map(group => group.id)).size, withdrawalCollections.length);
  for (const group of withdrawalCollections) {
    assert.ok(group.sources.length);
    assert.equal(new Set(group.records.map(row => row.title)).size, group.records.length);
    for (const link of group.sources) assert.equal(new URL(link.href).protocol, "https:");
    for (const row of group.records) {
      if (row.source) assert.equal(new URL(row.source).protocol, "https:");
      for (const link of row.resources ?? []) assert.equal(new URL(link.href).protocol, "https:");
    }
  }
});

test("withdrawing an exam series or replacing a specification does not archive a still-active qualification", () => {
  const archivedCodes = [...archivedQualifications, ...withdrawalCollections.flatMap(group => group.records)].map(record => record.code);
  for (const active of ["6993","9811","9487","8689","8686","4040","0450","7115"]) {
    assert.ok(!archivedCodes.includes(active), active);
  }
  for (const withdrawn of ["6989","9794","8645","8647","0652","0524"]) assert.ok(archivedCodes.includes(withdrawn), withdrawn);
  assert.ok(!withdrawalCollections.flatMap(group => group.records).some(row => /btec|Italian Language and Culture/i.test(row.title)));
});

test("search finds punctuation variants, family plus subject, and exact codes", () => {
  assert.ok(matchesArchiveQuery("cambridge pre u 9794", ["Cambridge Pre-U","9794","Mathematics"]));
  assert.ok(matchesArchiveQuery("AP Comp AB", ["Advanced Placement", "AP Computer Science AB"]));
  assert.ok(matchesArchiveQuery("  O’Level ", ["O Level"]));
  assert.ok(!matchesArchiveQuery("9811", ["Withdrawn AEA","Physics"]));
});
