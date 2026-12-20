import assert from "node:assert/strict";
import test from "node:test";
import legacyAqa from "../src/lib/paperArchives/addons/legacy-aqa-fep.json";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { legacyUnitCode, placeLegacyPapers, type SubjectPastPapers } from "../src/lib/pastPapers";

test("unit codes drop the specification prefix and paper suffix", () => {
  assert.equal(legacyUnitCode("4405/BL1FP"), "BL1F");
  assert.equal(legacyUnitCode("4365/1H"), "43651H");
  assert.equal(legacyUnitCode("PHYA4A"), "PHYA4A");
});

test("legacy papers listed without a specification are placed by unit code", () => {
  const archive: SubjectPastPapers = {
    legacySpecs: [
      { id: "a", name: "Science A", relation: "split", codes: "^(BL|CH|PH)1" },
      { id: "b", name: "Additional Science", relation: "split", codes: "^(BL|CH|PH)2" },
    ],
    papers: [
      { group: "Question paper", year: 2016, session: "June 2016", title: "Biology Unit 2", code: "4408/BL2HP", legacy: true },
      { group: "Question paper", year: 2016, session: "June 2016", title: "Biology Unit 1", code: "4405/BL1FP", legacy: true },
      { group: "Question paper", year: 2016, session: "June 2016", title: "Placed", code: "BL1F", legacy: true, legacySpec: "b" },
      { group: "Question paper", year: 2024, session: "June 2024", title: "Current", code: "8464/B/1F" },
    ],
  };
  const placed = placeLegacyPapers(archive).papers.map(paper => paper.legacySpec);
  assert.deepEqual(placed, ["b", "a", "b", undefined]);
});

test("every archived AQA legacy paper names a specification its course lists", () => {
  const catalog = legacyAqa as Record<string, SubjectPastPapers>;
  for (const [route, archive] of Object.entries(catalog)) {
    const ids = new Set((archive.legacySpecs ?? []).map(spec => spec.id));
    for (const paper of archive.papers) {
      if (paper.legacy) assert.ok(paper.legacySpec && ids.has(paper.legacySpec), `${route} ${paper.session} ${paper.code}`);
      assert.ok(paper.questionPaper || paper.markScheme, `${route} ${paper.session} ${paper.code} has no file`);
      for (const url of [paper.questionPaper, paper.markScheme, paper.examinerReport].filter(Boolean)) {
        assert.match(url!, /^https:\/\/freeexampapers\.com\/exam-papers\/(GCSE|A-Level)\//);
      }
    }
  }
});

test("courses split from two old specifications show both", () => {
  const geography = getExactPastPapers("gcse", "geography", "aqa")!;
  const used = new Set(geography.papers.filter(paper => paper.legacy).map(paper => paper.legacySpec));
  assert.ok(used.has("aqa-9030") && used.has("aqa-9035"));
  assert.equal(geography.legacySpecs?.find(spec => spec.id === "aqa-9030")?.relation, "split");
});

test("existing legacy papers are placed in an old specification", () => {
  const science = getExactPastPapers("gcse", "combined-science", "aqa")!;
  assert.ok(science.papers.filter(paper => paper.legacy).every(paper => paper.legacySpec));
});

test("FSMQ Additional Maths lists the archived 2007 and 2008 papers", () => {
  const fsmq = getExactPastPapers("level-3", "additional-maths", "ocr")!;
  for (const year of [2007, 2008]) {
    const paper = fsmq.papers.find(p => p.year === year && p.questionPaper);
    assert.ok(paper?.markScheme, `June ${year}`);
  }
});
