import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { getGradeBoundaryNotice } from "../src/lib/gradeBoundaryNotices";
import { getGradeBoundarySeries, groupGradeBoundarySittings, type GradeBoundarySeries } from "../src/lib/gradeBoundarySeries";

test("OCR FSMQ archive keeps cancelled sittings distinct from historical boundaries", () => {
  const series = getGradeBoundarySeries("level-3", "additional-maths", "ocr");
  assert.ok(series);
  assert.equal(series.code, "6993/01");
  assert.equal(series.maxMark, 100);
  assert.equal(series.sittings.length, 8);
  assert.deepEqual(series.sittings.filter(row => "unavailable" in row).map(row => row.sitting), ["June 2021", "June 2020"]);
  assert.deepEqual(series.sittings[0], {
    sitting: "June 2026", marks: [81, 74, 67, 60, 54, 0],
    source: "https://www.ocr.org.uk/Images/760862-core-maths-extended-project-and-fsmq-grade-boundaries-june-2026.pdf",
  });
  assert.deepEqual(series.sittings[1], {
    sitting: "June 2025", marks: [67, 60, 53, 47, 41, 0],
    source: "https://www.ocr.org.uk/Images/739510-core-maths-extended-project-and-fsmq-grade-boundaries-june-2025.pdf",
  });
  for (const row of series.sittings) if ("marks" in row) {
    assert.equal(row.marks.length, series.grades.length);
    assert.equal(row.marks.at(-1), 0);
    assert.ok(row.marks.every((mark, i) => mark !== null && mark <= (row.marks[i - 1] ?? series.maxMark)));
  }
  assert.equal(getGradeBoundarySeries("level-2", "additional-maths", "wjec")?.code, "5322Q0");
  assert.equal(readFileSync(`public${series.summaryPdf}`).subarray(0, 5).toString(), "%PDF-");
});

test("OCR GCSE qualification boundaries use exact codes, sittings and tier labels", () => {
  const maths = getGradeBoundarySeries("gcse", "mathematics", "ocr")!;
  assert.equal(maths.sittings.filter(r => Number(r.sitting.slice(-4)) >= 2019).length, 26);
  assert.ok(maths.sittings.some(row => row.sitting === "June 2018"));
  const june = maths.sittings.filter(r => "marks" in r).filter(r => r.sitting === "June 2026");
  assert.deepEqual(june.map(r=>r.tier), ["Foundation","Higher"]);
  assert.deepEqual(june[0].marks.slice(0,6), [null,null,null,null,183,133]);
  assert.equal(june[1].marks[0],264);
  const bioA = getGradeBoundarySeries("gcse", "biology", "ocr-a")!;
  const bioB = getGradeBoundarySeries("gcse", "biology", "ocr-b")!;
  assert.deepEqual([bioA.code,bioB.code],["J247","J257"]);
  assert.ok(getGradeBoundarySeries("gcse","english-literature","ocr")?.sittings.some(r=>"marks" in r&&r.maxMark===120));
  const combined = getGradeBoundarySeries("gcse","combined-science","ocr-a")!;
  assert.equal(combined.grades.length,18);
  assert.deepEqual(combined.grades.slice(0,3),["9-9","9-8","8-8"]);
  assert.equal(getGradeBoundarySeries("gcse","history","ocr-b")?.code,"J411");
  assert.equal(readFileSync(`public${maths.summaryPdf}`).subarray(0,5).toString(), "%PDF-");
});

test("published OCR Foundation and Higher values stay in separate groups", () => {
  const maths = getGradeBoundarySeries("gcse", "mathematics", "ocr")!;
  const [foundation, higher] = groupGradeBoundarySittings(maths);
  assert.equal(foundation.tier, "Foundation");
  assert.equal(higher.tier, "Higher");
  assert.equal(foundation.scale, "raw");
  assert.ok(foundation.rows.some(row => row.sitting === "November 2025"));
  assert.equal(getGradeBoundarySeries("level-3", "additional-maths", "ocr")?.boardName, "OCR");
});

test("scale, tier and assessment option keep distinct boundaries apart", () => {
  const row = { sitting: "June 2026", marks: [170, 140], source: "https://www.wjec.co.uk/" };
  const series: GradeBoundarySeries = {
    title: "Fixture only", code: "TEST", maxMark: 200, grades: ["A", "B"], summaryPdf: "/fixture.pdf", sittings: [
      { ...row, tier: "Higher" },
      { ...row, tier: "Intermediate" },
      { ...row, tier: "Foundation" },
      { ...row, tier: "Foundation", option: "Option two" },
      { ...row, tier: "Foundation", scale: "ums" },
    ],
  };
  assert.deepEqual(groupGradeBoundarySittings(series).map(({tier, option, scale, rows}) => [tier, option, scale, rows.length]), [
    ["Foundation", undefined, "raw", 1],
    ["Foundation", undefined, "ums", 1],
    ["Intermediate", undefined, "raw", 1],
    ["Higher", undefined, "raw", 1],
    ["Foundation", "Option two", "raw", 1],
  ]);
});

test("official GCSE boards keep sittings, options and mark scales distinct", () => {
  const aqa = getGradeBoundarySeries("gcse", "mathematics", "aqa")!;
  const juneHigher = aqa.sittings.find(r => "marks" in r && r.sitting === "June 2026" && r.tier === "Higher");
  assert.ok(juneHigher && "marks" in juneHigher);
  assert.equal(juneHigher.marks[0], 219);
  assert.equal(aqa.sittings.some(r => r.sitting === "November 2026"), false);

  const pearson = getGradeBoundarySeries("gcse", "english-language", "edexcel")!;
  assert.deepEqual(groupGradeBoundarySittings(pearson).map(g => g.option).sort(), [
    "English Language (1EN0)", "English Language 2.0 (1EN2)",
  ]);
  const wjec = getGradeBoundarySeries("gcse", "mathematics", "wjec")!;
  assert.ok(groupGradeBoundarySittings(wjec).some(g => g.tier === "Intermediate"));
  const ccea = getGradeBoundarySeries("gcse", "combined-science", "ccea")!;
  assert.ok(groupGradeBoundarySittings(ccea).some(g => g.scale === "ums" && g.grades[0] === "A*A*"));
  assert.equal(readFileSync(`public${ccea.summaryPdf}`).subarray(0, 5).toString(), "%PDF-");

  assert.equal(getGradeBoundarySeries("gcse", "latin", "wjec"), undefined);
  assert.equal(getGradeBoundaryNotice("gcse", "latin", "wjec")?.action.href, "/gcse/latin/eduqas/grade-boundaries");
  assert.match(getGradeBoundaryNotice("gcse", "mathematics-and-numeracy-double-award", "wjec")?.message ?? "", /November 2026/);
});

test("International thresholds use exact option, scale and qualification level", () => {
  const biology = getGradeBoundarySeries("igcse", "biology", "cambridge")!;
  assert.ok(groupGradeBoundarySittings(biology).some(g => g.scale === "scaled" && g.grades[0] === "9"));
  assert.ok(groupGradeBoundarySittings(biology).some(g => g.scale === "scaled" && g.grades[0] === "A*"));
  const pearson = getGradeBoundarySeries("igcse", "chemistry", "edexcel")!;
  assert.deepEqual(new Set(groupGradeBoundarySittings(pearson).map(g => g.scale)), new Set(["raw", "ums"]));
  const as = getGradeBoundarySeries("as-level", "accounting", "cambridge")!;
  const a = getGradeBoundarySeries("a-level", "accounting", "cambridge")!;
  assert.ok(as.sittings.every(r => !("marks" in r) || (r.grades ?? as.grades)[0].toUpperCase() === "A"));
  assert.equal(a.grades[0], "A*");
  assert.ok(getGradeBoundarySeries("o-level", "accounting", "cambridge")?.sittings.some(r => r.sitting === "June 2026"));
});

test("fixed awarding rules are not represented as exam sittings or single A-star cutoffs", () => {
  const oxford = getGradeBoundarySeries("a-level", "mathematics", "oxfordaqa")!;
  assert.ok(oxford.sittings.every(r => /specification UMS/i.test(r.sitting)));
  assert.ok(oxford.notes?.some(n => n.includes("216 UMS") && n.includes("P2 plus M2 or S2")));
  assert.ok(oxford.notes?.some(n => n.includes("144 UMS") && n.includes("Pure 3 and Pure 4")));
  assert.equal(oxford.grades.includes("A*"), false);
  const ccea = getGradeBoundarySeries("a-level", "further-mathematics", "ccea")!;
  assert.match(ccea.notes?.join(" ") ?? "", /216\/240 UMS/);
  assert.ok(getGradeBoundarySeries("a-level", "english-literature", "ocr")?.sittings.some(r =>
    "marks" in r && r.sitting === "November 2021" && r.scale === "scaled" && r.marks.includes(93.3)));
  assert.match(getGradeBoundaryNotice("level-3", "t-level-health", "ncfe")?.message ?? "", /industry placement/);
  assert.match(getGradeBoundaryNotice("ib", "biology", "hl")?.message ?? "", /coordinator/);
  assert.match(getGradeBoundaryNotice("ap", "ap-biology", "collegeboard")?.message ?? "", /differ between versions/);
});

test("new CCEA evidence preserves exact awards and first-sitting notes", () => {
  const double = getGradeBoundarySeries("gcse", "combined-science", "ccea")!;
  const june = double.sittings.find(r => r.sitting === "June 2026");
  assert.ok(june && "marks" in june);
  assert.equal(june.option, "Double Award");
  assert.deepEqual(june.marks.slice(0, 3), [541, 510, 480]);
  assert.equal(june.scale, "ums");
  const digital = getGradeBoundarySeries("gcse", "digital-technology", "ccea")!;
  assert.deepEqual(digital.sittings.filter(r => r.sitting === "June 2026").map(r => "marks" in r ? r.option : null), [
    "Multimedia (G9582)", "Programming (G9583)",
  ]);
  assert.match(getGradeBoundaryNotice("igcse", "business", "cambridge")?.message ?? "", /March 2027.*June 2027/);
  assert.match(getGradeBoundaryNotice("igcse", "global-skills-projects", "oxfordaqa")?.message ?? "", /first assessment was May\/June 2026/);
});

test("regional O Level archive is the exact syllabus and never labelled current", () => {
  const design = getGradeBoundarySeries("o-level", "design-and-communication", "cambridge")!;
  assert.equal(design.code, "7048");
  assert.deepEqual(design.sittings.map(r => r.sitting), ["November 2017", "November 2016", "November 2015", "November 2014"]);
  assert.match(design.notes?.[0] ?? "", /Historical archive only/);
  assert.match(getGradeBoundaryNotice("o-level", "french", "cambridge")?.message ?? "", /3014/);
});

test("CCEA historical GCSE tables preserve different 2022 grading routes", () => {
  const economics = getGradeBoundarySeries("gcse", "economics", "ccea")!;
  const latest = economics.sittings.find(r => r.sitting === "June 2025");
  assert.ok(latest && "marks" in latest);
  assert.deepEqual(latest.marks.slice(0, 3), [132, 112, 95]);
  const movingImage = getGradeBoundarySeries("gcse", "moving-image-arts", "ccea")!;
  const year = movingImage.sittings.filter(r => r.sitting === "June 2022");
  assert.deepEqual(year.map(r => "marks" in r ? [r.option, r.scale, r.maxMark, r.marks[0]] : null), [
    ["Standard grading", "scaled", 200, 170],
    ["Alternative grading", "raw", 160, 136],
  ]);
});

test("OCR single-assessment AS qualifications and Cambridge historical codes stay exact", () => {
  const geology = getGradeBoundarySeries("as-level", "geology", "ocr")!;
  const latest = geology.sittings.find(r => r.sitting === "June 2026");
  assert.ok(latest && "marks" in latest);
  assert.deepEqual(latest.marks, [75, 65, 55, 46, 37, 0]);
  assert.match(geology.notes?.[0] ?? "", /100%/);
  const art = getGradeBoundarySeries("as-level", "art-and-design", "ocr")!;
  assert.equal(art.sittings.filter(r => r.sitting === "June 2026").length, 6);
  assert.equal(art.sittings.some(r => "marks" in r && r.sitting === "June 2026" && r.option?.startsWith("H206")), false);
  const telugu = getGradeBoundarySeries("as-level", "telugu", "cambridge")!;
  assert.equal(telugu.code, "8690");
  assert.ok(telugu.sittings.every(r => "marks" in r && r.maxMark === 100));
  assert.match(telugu.notes?.[0] ?? "", /Historical archive only/);
  const food = getGradeBoundarySeries("a-level", "food-studies", "cambridge")!;
  assert.equal(food.sittings.filter(r => r.sitting === "November 2019").length, 2);
  assert.match(getGradeBoundaryNotice("as-level", "us-government-and-politics", "cambridge")?.message ?? "", /2028/);
});
