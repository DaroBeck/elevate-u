import assert from "node:assert/strict";
import { test } from "node:test";
import { getExactPastPapers, getPastPapers } from "../src/lib/paperCatalog";
import { getSpecificationDocs } from "../src/lib/specifications";

test("CCEA official archives are collections, not mislabeled exam sessions", () => {
  const gcse = getExactPastPapers("gcse", "biology", "ccea")!;
  assert.ok(gcse.papers.every(p => p.legacy && p.kind === "past" && !p.questionPaper?.endsWith(".zip")));
  assert.equal(gcse.source?.url, "https://apps.ccea.org.uk/pastpapers/GCSE/biology/biology-gcse.zip");
  assert.ok(gcse.collections?.some(x => x.label.includes("specimen")));
  const as = getExactPastPapers("as-level", "biology", "ccea")!;
  assert.ok(as.source?.label.includes("combined AS and A Level"));
  assert.ok(getSpecificationDocs("gcse", "biology", "ccea").some(x => x.url.includes("/Specifications/")));
});

test("OxfordAQA retains a verified live AS sitting and distinguishes it from specimens", () => {
  const as = getExactPastPapers("as-level", "english-language", "oxfordaqa")!;
  assert.ok(as.papers.some(x => x.session === "January 2021" && x.kind === "past"));
  const full = getPastPapers("a-level", "economics", "oxfordaqa")!;
  assert.ok(full.papers.some(x => x.qualificationLevel === "a-level" && x.kind === "specimen"));
  assert.ok(full.papers.some(x => x.qualificationLevel === "as-level" && x.kind === "specimen"));
});

test("new IB school-based subjects link official guides without inventing exams", () => {
  const docs = getSpecificationDocs("ib", "astronomy", "sl");
  assert.ok(docs.some(d => d.url.endsWith("astronomy-guide-sbs.pdf")));
  const archive = getExactPastPapers("ib", "astronomy", "sl")!;
  assert.equal(archive.papers.length, 0);
  assert.match(archive.archiveNote ?? "", /does not list public sample exam papers/);
});

test("catalogue audit adds verified legacy originals and keeps active syllabuses ahead of future ones", async () => {
  const { getSpecificationDocs } = await import("../src/lib/specifications");
  const { getExactPastPapers } = await import("../src/lib/paperCatalog");
  const chemistry = getExactPastPapers("igcse", "chemistry", "edexcel")!;
  assert.ok(chemistry.papers.some(p=>p.legacy&&p.session==="November 2006"&&p.code==="4335/2H"&&p.questionPaper?.includes("freeexampapers")));
  assert.ok(chemistry.papers.filter(p=>p.session==="May 2005"&&p.legacy).every(p=>p.markScheme===p.examinerReport&&p.markScheme?.includes("269540")));
  const ocr = getExactPastPapers("gcse","mathematics","ocr")!;
  assert.equal(ocr.papers.filter(p=>p.session==="June 2015"&&p.code==="J567/02").length,1);
  assert.match(ocr.papers.find(p=>p.session==="November 2016"&&p.code==="J567/03")?.markScheme ?? "",/462030/);
  const camSpec = getSpecificationDocs("a-level", "biology", "cambridge");
  assert.match(camSpec[0].url, /664560-2025-2027/);
  assert.ok(camSpec.some(d=>d.url.includes("744622-2028")));
  assert.ok(getSpecificationDocs("as-level","accounting","aqa")[0].label.includes("Archived AQA AS"));
  assert.ok(getSpecificationDocs("as-level","law","aqa").some(d=>d.label.includes("not the AS specification")));
  const ccea = getExactPastPapers("gcse","biology","ccea")!;
  assert.equal(ccea.papers.filter(p=>p.legacy&&p.code?.startsWith("GBY")).length,9);
});

test("specific course downloads take priority over landing pages without losing transition syllabuses", async () => {
  const { getSpecificationDocs } = await import("../src/lib/specifications");
  for (const subject of ["english-literature", "history", "hospitality", "religious-studies"]) {
    const docs = getSpecificationDocs("gcse", subject, "ccea");
    assert.match(docs[0].url, /ccea\.org\.uk\/downloads\/docs\/Specifications\/GCSE\/.+-specification-Standard_0\.pdf$/);
    assert.ok(docs.some(d => d.url.includes("/key-stage-4/")));
  }
  for (const stage of ["as-level", "a-level"]) {
    assert.match(getSpecificationDocs(stage,"religious-studies","ccea")[0].url,/\/Specifications\/GCE\//);
    assert.match(getSpecificationDocs(stage,"chinese","oxfordaqa")[0].url,/oxfordaqa-international-alevel-chinese-specification\.pdf$/);
    const business=getSpecificationDocs(stage,"business","aqa");
    assert.ok(business[0].label.includes("7131/7132"));
    assert.ok(business[1].label.includes("7137/7138"));
  }
  assert.match(getSpecificationDocs("igcse","chinese-mandarin-foreign-language","edexcel")[0].url,/9781446944516-ig-chinese\.pdf$/);
  const maths = getSpecificationDocs("igcse", "mathematics", "oxfordaqa");
  assert.ok(maths[0].label.includes("9260") && maths[1].label.includes("9233"));
  const comp = getSpecificationDocs("igcse", "computer-science", "oxfordaqa");
  assert.ok(comp[0].label.includes("9210") && comp[1].label.includes("9212"));
  assert.match(getSpecificationDocs("igcse","additional-mathematics","oxfordaqa")[0].url,/additional-mathematics-specification\.pdf$/);
  assert.ok(!getSpecificationDocs("igcse","additional-mathematics","oxfordaqa").some(d=>d.url.endsWith("-xxxx/")));
  assert.match(getSpecificationDocs("as-level","french","edexcel")[0].label,/AS course was withdrawn/);
});
