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

test("the earliest Scottish Leaving Certificate opens the unaltered 1888 volume at the exact English page", () => {
  const english = getArchiveResourceEntry("scottish-leaving-certificate","english");
  const historic = english?.resources.find(row=>row.label==="1888 question paper · English, Lower Grade");
  assert.equal(historic?.href, "/archive-documents/nls/143841024.pdf#page=3");
  assert.equal(historic?.attribution?.source,"https://deriv.nls.uk/dcn23/1441/3394/144133947.23.pdf#page=3");
  assert.equal(historic?.attribution?.licenceLabel,"Public Domain Mark 1.0");
  assert.equal(Object.keys(data.volumes).length,69);
});

test("publisher evidence distinguishes the missing 1917 volume from the wartime suspension", () => {
  const english = getArchiveResourceEntry("scottish-leaving-certificate", "english");
  assert.match(english?.record.detail ?? "", /1917 papers were published, but we haven’t located a scan/);
  assert.match(english?.record.detail ?? "", /suspended in 1940–1945 and resumed in 1946/);
  assert.ok(english?.group.sources.some(({href}) => href.endsWith("168603496.23.pdf#page=18")));
  assert.equal(english?.group.sources.filter(({href}) => /parliament\.uk/.test(href)).length, 2);
  const sce = getArchiveResourceEntry("scottish-certificate-of-education-historical", "mathematics");
  assert.ok(sce?.group.sources.every(({href}) => !/parliament\.uk/.test(href)));
});

test("1936–1949 originals use local URLs with the correct rights on either side of 1949", () => {
  const maths = getArchiveResourceEntry("scottish-leaving-certificate", "mathematics");
  const examples = [
    [1936, "129599968", 61],
    [1938, "129599970", 57],
    [1939, "129599971", 63],
    [1948, "129599974", 35],
    [1949, "129599975", 31],
  ] as const;
  for (const [year, id, page] of examples) {
    const ref = maths?.resources.find(({href}) => href === `/archive-documents/nls/${id}.pdf#page=${page}`);
    assert.match(ref?.label ?? "", new RegExp(`^${year} question paper · Mathematics`));
    assert.equal(ref?.attribution?.licenceLabel, year < 1949 ? "Public Domain Mark 1.0" : "CC BY 4.0");
    assert.ok(ref?.attribution?.source.endsWith(`#page=${page}`));
  }
});

test("1892–1908 Scottish volumes retain all 595 attributed paper and companion anchors", () => {
  const ids = new Set([
    "129599933", "129599934", "129599935", "129599936",
    "143841027", "143841028", "143841029", "143841030", "143841031",
    "143841032", "143841033", "143841034", "143841035", "143841036",
    "143841037", "143841038", "143841039",
  ]);
  const seen = new Set<string>();
  let papers = 0, companions = 0;
  for (const group of archiveDirectoryEntries().filter(g => g.id.startsWith("scottish-"))) {
    for (const record of group.records) {
      for (const item of getArchiveResourceEntry(group.id, record.subject)?.resources ?? []) {
        const match = /^\/archive-documents\/nls\/(\d+)\.pdf#page=(\d+)$/.exec(item.href);
        if (!match || !ids.has(match[1])) continue;
        seen.add(match[1]);
        assert.equal(item.attribution?.licenceLabel, "Public Domain Mark 1.0");
        assert.ok(item.attribution?.source.endsWith("#page=" + match[2]));
        if (isArchiveQuestionPaper(item)) papers++; else companions++;
      }
    }
  }
  assert.equal(seen.size, ids.size);
  assert.deepEqual([papers, companions], [591, 4]);
});

test("1909–1925 Scottish volumes retain all 596 attributed paper and companion anchors", () => {
  const ids = new Set([
    "129599937", "129599938", "129599939", "129599940",
    "129599941", "129599942", "129599943", "129599944",
    "129599950", "129599951", "129599952", "129599953",
    "129599954", "129599955", "129599956", "129599957",
  ]);
  const seen = new Set<string>();
  let papers = 0, companions = 0;
  for (const group of archiveDirectoryEntries().filter(g => g.id.startsWith("scottish-"))) {
    for (const record of group.records) {
      for (const item of getArchiveResourceEntry(group.id, record.subject)?.resources ?? []) {
        const match = /^\/archive-documents\/nls\/(\d+)\.pdf#page=(\d+)$/.exec(item.href);
        if (!match || !ids.has(match[1])) continue;
        seen.add(match[1]);
        assert.equal(item.attribution?.licenceLabel, "Public Domain Mark 1.0");
        assert.ok(item.attribution?.source.endsWith("#page=" + match[2]));
        if (isArchiveQuestionPaper(item)) papers++; else companions++;
      }
    }
  }
  assert.equal(seen.size, ids.size);
  assert.deepEqual([papers, companions], [553, 43]);
});

test("1926–1947 Scottish volumes retain all 614 attributed paper and companion anchors", () => {
  const ids = new Set([
    "129599958", "129599959", "129599960", "129599961",
    "129599962", "129599963", "129599964", "129599965",
    "129599966", "129599967", "129599969", "129599972",
    "129599973",
  ]);
  const seen = new Set<string>();
  let papers = 0, companions = 0;
  for (const group of archiveDirectoryEntries().filter(g => g.id.startsWith("scottish-"))) {
    for (const record of group.records) {
      for (const item of getArchiveResourceEntry(group.id, record.subject)?.resources ?? []) {
        const match = /^\/archive-documents\/nls\/(\d+)\.pdf#page=(\d+)$/.exec(item.href);
        if (!match || !ids.has(match[1])) continue;
        seen.add(match[1]);
        assert.equal(item.attribution?.licenceLabel, "Public Domain Mark 1.0");
        assert.ok(item.attribution?.source.endsWith("#page=" + match[2]));
        if (isArchiveQuestionPaper(item)) papers++; else companions++;
      }
    }
  }
  assert.equal(seen.size, ids.size);
  assert.deepEqual([papers, companions], [586, 28]);
});
