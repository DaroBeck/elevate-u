import assert from "node:assert/strict";
import test from "node:test";
import { archiveSubjectKey, getArchiveResourceEntry } from "../src/lib/withdrawnQualificationResources";
import earlier from "../src/lib/paperArchives/addons/pearson-earlier-gce-maths-dec24.json";

test("earlier GCE modular Mathematics units never silently appear under the later 2008 specification", () => {
  const group=earlier[0];
  const record=group.records[0];
  const entry=getArchiveResourceEntry(group.id,archiveSubjectKey(record));
  const later=getArchiveResourceEntry("legacy-pearson-gce-2008","mathematics-modular");
  assert.ok(entry?.resources.length);
  const oldCodes=new Set(["6671","6672","6673","6674","6675","6676","6682","6685","6687","6688"]);
  for (const doc of record.resources) {
    const code=doc.label.match(/\((\d{4})\)/)?.[1];
    const year=Number(doc.label.match(/20\d{2}/)?.[0]);
    assert.ok(code && (year<2009 || oldCodes.has(code)),doc.label);
    assert.ok(entry?.resources.some(r=>r.href===doc.href));
    assert.ok(!later?.resources.some(r=>r.href===doc.href),doc.href);
  }
});
