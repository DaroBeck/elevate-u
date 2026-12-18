import assert from "node:assert/strict";
import { test } from "node:test";
import data from "../src/lib/paperArchives/addons/nls-scottish-exam-index.json";
import type { ArchiveResource } from "../src/lib/withdrawnQualificationCatalogue";
import {
  archiveDirectoryEntries, getArchiveResourceEntry, isArchiveQuestionPaper, isExamMaterial,
} from "../src/lib/withdrawnQualificationResources";

test("original NLS page references point to indexed PDF volumes and exact in-range pages", () => {
  const volumes = data.volumes as unknown as Record<string, [number, string, number]>;
  const subjects = data.subjects as unknown as Record<string, Record<string, [string, number, string, 0 | 1][]>>;
  assert.ok(Object.keys(volumes).length >= 55);
  for (const [year, url, pages] of Object.values(volumes)) {
    assert.ok(year >= 1888 && year <= 1963);
    assert.match(url, /^https:\/\/deriv\.nls\.uk\/dcn23\/\d+\/\d+\/\d+\.23\.pdf$/);
    assert.ok(Number.isInteger(pages) && pages >= 8);
  }
  const routes = archiveDirectoryEntries().filter(group => group.id in subjects);
  assert.equal(routes.length, 3);
  assert.ok(routes.reduce((sum, group) => sum + group.records.length, 0) >= 80);
  for (const group of routes) {
    for (const record of group.records) {
      const entry = getArchiveResourceEntry(group.id, record.subject);
      assert.ok(entry && entry.resources.length > 0);
      const raw = subjects[group.id][record.title];
      assert.equal(raw.length, entry.resources.length);
      assert.equal(new Set(entry.resources.map(row => row.href)).size, entry.resources.length);
      for (const [index, [id, page, heading, type]] of raw.entries()) {
        const [year, href, pages] = volumes[id];
        assert.ok(page >= 1 && page <= pages);
        assert.ok(heading.trim());
        const resource: ArchiveResource = entry.resources[index];
        assert.match(resource.label, new RegExp(`^${year} `));
        assert.equal(isExamMaterial(resource), true);
        assert.equal(isArchiveQuestionPaper(resource), type === 0);
        if (resource.href.startsWith("/archive-documents/nls/")) {
          assert.equal(resource.href, `/archive-documents/nls/${id}.pdf#page=${page}`);
          assert.equal(resource.attribution?.source, `${href}#page=${page}`);
          assert.ok(resource.attribution?.licenceLabel);
        } else {
          assert.equal(resource.href, `${href}#page=${page}`);
        }
      }
    }
  }
});

test("historic French and Mathematics are not mapped to current or mixed qualifications", () => {
  const french = getArchiveResourceEntry("scottish-leaving-certificate", "french");
  assert.ok(french?.resources.some((resource) =>
    resource.label === "1889 question paper · French, Second Grade" && resource.href.endsWith("#page=23")));
  const maths = getArchiveResourceEntry("scottish-certificate-of-education-historical", "mathematics");
  assert.ok(maths?.resources.some((resource) =>
    /1963 question paper · Mathematics, Ordinary Grade/.test(resource.label) && resource.href.endsWith("#page=75")));
  assert.ok(maths?.resources.every((resource) => /^196[23] /.test(resource.label)));
});
