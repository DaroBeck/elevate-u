import assert from "node:assert/strict";
import test from "node:test";
import data1 from "../src/lib/paperArchives/addons/ocr-withdrawn-assessments-dec24-1.json";
import data2 from "../src/lib/paperArchives/addons/ocr-withdrawn-assessments-dec24-2.json";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

test("public OCR withdrawn assessment links are indexed precisely and companions are not exams", () => {
  const data = {...data1, ...data2};
  assert.equal(Object.keys(data).length, 10);
  assert.equal(Object.values(data).flat().length, 883);
  for (const [key, links] of Object.entries(data)) {
    const [group, subject] = key.split("/");
    const entry = getArchiveResourceEntry(group, subject);
    assert.ok(entry, key);
    const actual = new Set(entry.resources.map(resource => resource.href.toLowerCase()));
    assert.ok(links.every(r => actual.has(r.href.toLowerCase())), key);
    assert.ok(links.every(r => /^https:\/\/www\.ocr\.org\.uk\/images\//i.test(r.href)), key);
    assert.ok(links.filter(r => r.label.includes("Paper insert or companion")).every(r => !isArchiveQuestionPaper(r)), key);
  }
  const a = getArchiveResourceEntry("legacy-ocr-gcse-pre-reform", "mathematics-a")!;
  const b = getArchiveResourceEntry("legacy-ocr-gcse-pre-reform", "mathematics-b")!;
  assert.ok(a.resources.some(r => r.href.includes("251635-examiners-report")));
  assert.ok(b.resources.some(r => r.href.includes("251636-examiners-report")));
  assert.ok(!a.resources.some(r => r.href.includes("251636-examiners-report")));
  assert.ok(!b.resources.some(r => r.href.includes("251635-examiners-report")));
});

test("the additional Pre-U links preserve the shared principal-language specification and short course distinction", () => {
  for (const subject of ["french", "german", "spanish", "russian", "italian"]) {
    assert.ok(getArchiveResourceEntry("pre-u", subject)?.resources.some(r => r.href.includes("337803-2019-2021-syllabus")));
  }
  const short = getArchiveResourceEntry("pre-u", "french-short-course")!;
  assert.ok(short.resources.some(r => r.href.includes("427085-june-2016-examiner-report")));
  assert.ok(!short.resources.some(r => r.href.includes("337803-2019-2021-syllabus")));
  assert.ok(getArchiveResourceEntry("pre-u", "art-and-design")?.resources.some(r => r.href.includes("707718-june-2022")));
});

test("Cambridge historical syllabus codes retain edition and level separately", () => {
  const base = "legacy-cambridge-international-2021-2024";
  const japanese = getArchiveResourceEntry(base, "igcse-japanese-foreign-language")!;
  assert.equal(japanese.code, "0519");
  assert.ok(japanese.resources.some(r => r.href.includes("569797-november-2020")));
  const computing = getArchiveResourceEntry(base, "international-as-and-a-level-computer-science")!;
  assert.equal(computing.code, "9608");
  assert.ok(computing.record.detail?.includes("9618"));
  assert.ok(computing.resources.some(r => r.href.includes("567265-november-2020")));
});
