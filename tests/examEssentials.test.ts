import assert from "node:assert/strict";
import test from "node:test";
import { examEssentials, isOfficialEssentialsSource, officialExamsForPath } from "../src/lib/examEssentials";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { getCourseOverview } from "../src/lib/courseOverview";

test("timetable rows match the exact subject level and exam board only", () => {
  const biology = officialExamsForPath("/gcse/biology/aqa");
  assert.deepEqual(biology.map(r => r.codes), [["8461/1F", "8461/1H"], ["8461/2F", "8461/2H"]]);
  assert.notDeepEqual(officialExamsForPath("/gcse/biology/ocr-a").map(r => r.codes), biology.map(r => r.codes));
  assert.ok(officialExamsForPath("/a-level/biology/aqa").every(r => r.codes.every(code => code.startsWith("7402"))));
  assert.deepEqual(officialExamsForPath("/gcse/biology/aqa/another"), []);
});
test("FSMQ essentials preserve linked OCR formulae sitting and specification requirements", () => {
  const args = ["level-3", "additional-maths", "ocr"] as const;
  const variants = getCourseOverview(...args) ?? [];
  const papers = getExactPastPapers(...args)?.papers ?? [];
  const result = examEssentials("/" + args.join("/"), variants, papers);
  assert.ok(result.materials.some(m => /formulae sheet/i.test(m.label) && /2025/.test(m.sitting) && m.url.startsWith("https://www.ocr.org.uk/")));
  assert.ok(result.briefs.length);
});
test("materials omit legacy, modified, cross-qualification, nonofficial and unofficial file kinds", () => {
  const base = { year: 2025, session: "June 2025", group: "Paper 1", title: "Paper 1" };
  const extras = [{ label: "Data booklet", url: "https://ocr.org.uk/official.pdf" }, { label: "Data booklet", url: "https://ocr.org.uk.example.com/wrong.pdf" }, { label: "Question paper", url: "https://ocr.org.uk/question.pdf" }];
  const result = examEssentials("/a-level/example/ocr-a", [], [
    { ...base, extras },
    { ...base, kind: "specimen", extras: [{ ...extras[0], url: "https://ocr.org.uk/specimen.pdf" }] },
    { ...base, qualificationLevel: "as-level", extras: [{ ...extras[0], url: "https://ocr.org.uk/as.pdf" }] },
    { ...base, legacy: true, extras: [{ ...extras[0], url: "https://ocr.org.uk/legacy.pdf" }] },
    { ...base, modified: true, extras: [{ ...extras[0], url: "https://ocr.org.uk/modified.pdf" }] },
  ]);
  assert.deepEqual(result.materials.map(m => m.url), ["https://ocr.org.uk/official.pdf"]);
  assert.equal(isOfficialEssentialsSource("https://fake.example@ocr.org.uk/official.pdf"), false);
  assert.deepEqual(result.officialExams, []);
  assert.deepEqual(result.briefs, []);
});

test("next sitting is exact, sourced and rolls over by the UK exam date", async () => {
  const {nextOfficialSitting}=await import("../src/lib/examEssentials");
  const path="/gcse/biology/aqa";
  assert.equal(nextOfficialSitting(path,new Date("2026-12-16T08:00:00Z"))?.date,"2027-05-11");
  assert.equal(nextOfficialSitting(path,new Date("2027-05-11T22:59:59Z"))?.date,"2027-05-11");
  assert.equal(nextOfficialSitting(path,new Date("2027-05-11T23:00:00Z"))?.date,"2027-06-10");
  assert.equal(nextOfficialSitting(path,new Date("2027-06-11T12:00:00Z")),undefined);
  assert.equal(nextOfficialSitting("/gcse/biology/no-such-board"),undefined);
});

test("International GCSE dates use the final standard Pearson series and the exact route", async () => {
  const {nextOfficialSitting}=await import("../src/lib/examEssentials");
  const now=new Date("2026-12-16T08:00:00Z");
  assert.equal(nextOfficialSitting("/igcse/biology/edexcel",now)?.date,"2027-05-11");
  assert.equal(nextOfficialSitting("/igcse/chemistry/edexcel",now)?.date,"2027-05-18");
  assert.equal(nextOfficialSitting("/igcse/physics/edexcel",now)?.date,"2027-05-25");
  assert.equal(nextOfficialSitting("/igcse/mathematics/edexcel-a",now)?.date,"2027-05-14");
  assert.equal(nextOfficialSitting("/igcse/mathematics/edexcel-b",now)?.date,"2027-06-07");
  assert.equal(nextOfficialSitting("/igcse/mathematics/edexcel",now),undefined);
  const biology=officialExamsForPath("/igcse/biology/edexcel");
  assert.ok(biology.every(row=>row.codes.some(code=>code.startsWith("4WBI")) && row.sourceUrl.includes("int-gcse-summer-2027-final.pdf")));
  assert.ok(officialExamsForPath("/igcse/mathematics/edexcel-b").every(row=>row.codes.every(code=>code.startsWith("4MB1/"))));
});

test("all imported standard International GCSE rows match a current catalogue route and have unique IDs", async () => {
  const {examBoardsFor,resolveSubjectForLevel}=await import("../src/lib/subjects");
  const {default: data}=await import("../src/lib/examRunway2027.json");
  const rows=data.exams.filter(row=>row.source==="ed-igcse-summer-2027");
  assert.equal(rows.length,25);
  assert.equal(new Set(rows.map(row=>row.id)).size,rows.length);
  assert.equal(new Set(rows.map(row=>row.subjectPath)).size,12);
  for (const row of rows) {
    const [,level,subject,board]=row.subjectPath.split("/");
    assert.equal(level,"igcse");
    const name=resolveSubjectForLevel("igcse",subject);
    assert.ok(name && examBoardsFor("igcse",name).some(b=>b.code===board),row.subjectPath);
  }
});

test("board-published 2027 formula sheets are separate from older exam materials and exact to the course", () => {
  for (const [level, subject, board, code] of [
    ["gcse", "mathematics", "aqa", "8300"], ["level-3", "additional-maths", "ocr", "6993"],
  ]) {
    const variants = getCourseOverview(level, subject, board) ?? [];
    assert.ok(examEssentials(`/${level}/${subject}/${board}`, variants, []).currentMaterials.some(s => s.code === code && s.sitting.includes("2027")),code);
    assert.equal(examEssentials(`/${level}/${subject}/edexcel`, variants, []).currentMaterials.length,0);
  }
  assert.equal(examEssentials("/gcse/biology/aqa", getCourseOverview("gcse", "biology", "aqa") ?? [], []).currentMaterials.length,0);
});
