import assert from "node:assert/strict";
import { test } from "node:test";
import { getExactPastPapers, getPastPapers } from "../src/lib/paperCatalog";
import { getSpecificationDocs } from "../src/lib/specifications";

test("CCEA official collections stay separate from individually verified exam sittings", () => {
  const gcse = getExactPastPapers("gcse", "biology", "ccea")!;
  assert.ok(gcse.papers.every(p => (p.kind === undefined || p.kind === "past") && /^(June|November) \d{4}$/.test(p.session) && !p.questionPaper?.endsWith(".zip")));
  assert.ok(gcse.papers.some(p => p.legacy));
  assert.ok(gcse.papers.some(p => !p.legacy && p.session === "June 2025" && p.code === "GBL11"));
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
  assert.equal(getSpecificationDocs("as-level","accounting","aqa").length, 0);
  assert.equal(getSpecificationDocs("as-level","law","aqa").length, 0);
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
    assert.match(business[0].label, stage === "as-level" ? /7137/ : /7138/);
    if (stage === "as-level") assert.ok(!business.some(d=>d.label.includes("7131")));
  }
  assert.match(getSpecificationDocs("igcse","chinese-mandarin-foreign-language","edexcel")[0].url,/9781446944516-ig-chinese\.pdf$/);
  const maths = getSpecificationDocs("igcse", "mathematics", "oxfordaqa");
  assert.ok(maths[0].label.includes("9260") && maths[1].label.includes("9233"));
  const comp = getSpecificationDocs("igcse", "computer-science", "oxfordaqa");
  assert.ok(comp[0].label.includes("9210") && comp[1].label.includes("9212"));
  assert.match(getSpecificationDocs("igcse","additional-mathematics","oxfordaqa")[0].url,/additional-mathematics-specification\.pdf$/);
  assert.ok(!getSpecificationDocs("igcse","additional-mathematics","oxfordaqa").some(d=>d.url.endsWith("-xxxx/")));
  assert.equal(getSpecificationDocs("as-level","french","edexcel").length, 0);
});

test("verified Pearson IAL variants stay separate, in the right stage, and outbound-only", () => {
  const as = getExactPastPapers("as-level", "mathematics", "edexcel-ial")!;
  const a = getExactPastPapers("a-level", "mathematics", "edexcel-ial")!;
  const further = getExactPastPapers("a-level", "further-mathematics", "edexcel-ial")!;
  const variants = [...as.papers, ...a.papers, ...further.papers].filter(p => p.questionPaperOutboundOnly);
  assert.equal(variants.length, 9);
  assert.equal(new Set(variants.map(p => p.questionPaper)).size, 8);
  assert.ok(variants.every(p => p.questionPaper?.startsWith("https://qualifications.pearson.com/")));
  assert.ok(as.papers.some(p => p.code === "WMA11/01A" && p.qualificationLevel === "as-level"));
  assert.ok(as.papers.some(p => p.code === "WMA11/01R" && p.session === "June 2024"));
  assert.ok(a.papers.some(p => p.code === "WMA13/01A" && p.qualificationLevel === "a-level"));
  assert.ok(further.papers.some(p => p.code === "WFM02/01A"));
});

test("IB lists only verified levels while linking each named language to its shared guide", async () => {
  const { examBoardsFor, resolveSubjectForLevel, allSubjectsForLevel, slugify } = await import("../src/lib/subjects");
  for (const name of ["Food Science and Technology","Bemba A Literature","Sinhala A Literature","Arabic ab initio","Hebrew B"]) {
    assert.deepEqual(examBoardsFor("ib",name).map(b=>b.code),["sl"],name);
    assert.ok(getSpecificationDocs("ib",slugify(name),"sl").some(d=>/\.pdf/i.test(d.url)),name);
  }
  assert.deepEqual(examBoardsFor("ib","French B").map(b=>b.code),["sl","hl"]);
  assert.deepEqual(examBoardsFor("ib","Latin").map(b=>b.code),["sl","hl"]);
  assert.equal(resolveSubjectForLevel("ib","swahili-a-literature"),"Kiswahili A Literature");
  assert.equal(resolveSubjectForLevel("ib","information-technology-in-a-global-society-itgs"),undefined);
  assert.equal(resolveSubjectForLevel("ib","tigrinya-a-literature"),undefined);
  assert.equal(getSpecificationDocs("ib","food-science-and-technology","hl").length,0);
  const all=allSubjectsForLevel("ib");
  assert.equal(new Set(all.map(slugify)).size,all.length);
  assert.ok(all.length>150);
  assert.ok(getSpecificationDocs("ib","english-a-literature","hl")[0].label.startsWith("Shared IB framework"));
  assert.equal(getExactPastPapers("ib","english-a-literature","hl")?.papers.length,0);
});

test("withdrawn Edexcel AS Art and Design leaves the A Level course and source archive intact", async () => {
  const historical = await import("../src/lib/paperArchives/archived-as-spec-downloads.json");
  assert.match(historical.default["as-level/art-and-design/edexcel"][0].url, /8FA0\.pdf$/);
  assert.deepEqual(getSpecificationDocs("as-level", "art-and-design", "edexcel"), []);
  assert.match(getSpecificationDocs("a-level", "art-and-design", "edexcel")[0].url, /gce-a-level-art-and-design-specification-issue-4\.pdf$/);
});

test("reviewed catalogue lists active routes, retains regional cohorts and includes BTECs", async () => {
  const { allSubjectsForLevel, examBoardsFor, levelLabels, resolveSubjectForLevel, slugify, OTHER_SUBJECTS_LABEL } = await import("../src/lib/subjects");
  const { currentQualificationAdditions, retiredQualifications } = await import("../src/lib/currentQualifications");
  const routes = new Set<string>();
  for (const level of Object.keys(levelLabels) as (keyof typeof levelLabels)[]) {
    for (const name of allSubjectsForLevel(level)) {
      if (name === OTHER_SUBJECTS_LABEL) continue;
      const slug = slugify(name);
      assert.equal(resolveSubjectForLevel(level, slug), name);
      const options = examBoardsFor(level, name);
      assert.ok(options.length, `${level}/${slug}`);
      for (const { code } of options) {
        const route = `${level}/${slug}/${code}`;
        assert.ok(!routes.has(route), route);
        routes.add(route);
        assert.ok(getSpecificationDocs(level, slug, code).some(doc => URL.canParse(doc.url)), route);
      }
    }
  }
  for (const row of retiredQualifications) {
    assert.ok(!routes.has(row.route), row.route);
    assert.ok(URL.canParse(row.source));
  }
  const { isNonEnglishMedium, isPausedQualification } = await import("../src/lib/qualificationFamilies");
  for (const row of currentQualificationAdditions) {
    if (isNonEnglishMedium(row.level, slugify(row.subject)) || isPausedQualification(row.level,row.subject,row.board.code)) continue;
    assert.ok(routes.has(`${row.level}/${slugify(row.subject)}/${row.board.code}`), row.subject);
  }
  assert.ok(!routes.has("level-2/btec-animal-care-tech-award/edexcel"));
  assert.ok(routes.has("level-2/btec-sport-tech-award/edexcel"));
  assert.ok(routes.has("o-level/arabic/cambridge"));
  assert.ok(routes.has("a-level/food-studies/cambridge"));
  assert.ok(routes.has("as-level/health-and-social-care-and-childcare/wjec"));
  assert.ok(routes.has("igcse/arabic-9-1/cambridge"));
  assert.ok(!routes.has("igcse/physical-science/cambridge"));
  assert.ok(!routes.has("ib/religion-and-society/sl"));
  assert.match(getSpecificationDocs("a-level","urdu","cambridge")[0].label,/9866/);
  assert.match(getSpecificationDocs("gcse","religious-studies","ocr")[1].label,/J125/);
});

test("official download buttons replace course-page fallbacks for WJEC and legacy T Levels", () => {
  const routes = [
    ["level-2", "event-operations", "wjec"],
    ["level-2", "global-business-communication-german", "wjec"],
    ["level-2", "global-business-communication-spanish", "wjec"],
    ["level-2", "tourism-vocational-award", "wjec"],
    ["level-3", "t-level-building-services-engineering-for-construction-legacy-cohort", "city-and-guilds"],
    ["level-3", "t-level-onsite-construction-legacy-cohort", "city-and-guilds"],
    ["level-3", "t-level-design-surveying-and-planning-for-construction-legacy-cohort", "edexcel"],
    ["level-3", "t-level-digital-production-design-and-development-legacy-cohort", "edexcel"],
    ...["digital-business-services", "digital-support-services", "education-and-early-years",
      "health", "healthcare-science", "science"].map(s => ["level-3", `t-level-${s}-legacy-cohort`, "ncfe"]),
  ];
  for (const [level, subject, board] of routes) {
    const [primary] = getSpecificationDocs(level, subject, board);
    assert.match(primary?.url ?? "", /\.pdf(?:[?#]|$)/i, subject);
    assert.match(primary?.label ?? "", /specification/i, subject);
  }
  for (const level of ["as-level", "a-level"]) {
    const docs = getSpecificationDocs(level, "life-and-health-sciences", "ccea");
    assert.match(docs[0].url, /Standard_2\.pdf$/);
    assert.ok(!docs.some(d => d.url.endsWith("Standard_0.pdf")));
  }
  for (const level of ["sl", "hl"]) {
    const docs = getSpecificationDocs("ib", "history", level);
    assert.match(docs[0].url, /history-guide\.pdf$/);
    assert.match(docs[1].url, /history-guide-en-2028\.pdf$/);
    assert.ok(!docs.some(d => d.url.includes("xmltwo.ibo.org")));
  }
});

test("regional Cambridge syllabus links lead to the public year selector", async () => {
  const { getQualificationNote } = await import("../src/lib/currentQualifications");
  const docs = getSpecificationDocs("as-level", "urdu", "cambridge");
  assert.match(docs[0].label, /Cambridge syllabus downloads/);
  assert.match(docs[0].url, /learning\.cambridgeinternational\.org\/classroom\/course\//);
  assert.match(getQualificationNote("as-level","urdu","cambridge")?.text ?? "", /select the syllabus for your exam year/);
});
