import { strict as assert } from "node:assert";
import { test } from "node:test";
import docs from "../src/lib/paperArchives/addons/verified-ocr-official-legacy-dec22.json";
import {getArchiveResourceEntry} from "../src/lib/withdrawnQualificationResources";
test("public OCR examiner reports, erratum and H178 specification are all exposed on matching archived courses", () => {
 const unique = new Set<string>();
 for (const [key, entries] of Object.entries(docs)) {
   const [group, subject] = key.split("/");
   const course = getArchiveResourceEntry(group, subject);
   assert.ok(course, key);
   for (const entry of entries) {
     unique.add(entry.href);
     assert.ok(course.resources.some(r=>r.href===entry.href),entry.href);
   }
 }
 assert.equal(unique.size,15);
});
test("OCR Accounting is a withdrawn subject, not a current award", () => {
 const entry = getArchiveResourceEntry("ocr-withdrawn","accounting-ocr");
 assert.ok(entry);
 assert.equal(entry.record.code,"H011 / H411");
 assert.ok(entry.resources.some(x=>/specification/i.test(x.label)));
 assert.equal(entry.resources.length,14);
});
