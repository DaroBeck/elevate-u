import { deferredQualifications } from "../src/lib/qualificationAdditions";
import { isNonEnglishMedium } from "../src/lib/qualificationFamilies";
import assert from "node:assert/strict";
import test from "node:test";
import { getCourseOverview } from "../src/lib/courseOverview";

const pilotRoutes = [
  ["gcse", "biology", "aqa"],
  ["igcse", "biology", "edexcel"],
  ["a-level", "history", "aqa"],
] as const;

test("Course Overview pilots use exact qualification routes and valid paper references", () => {
  for (const [level, subject, board] of pilotRoutes) {
    const variants = getCourseOverview(level, subject, board);
    assert.ok(variants?.length);
    for (const variant of variants) {
      const ids = new Set(variant.assessments.map(paper => paper.id));
      assert.equal(ids.size, variant.assessments.length);
      assert.equal(variant.assessments.reduce((sum, paper) => sum + parseFloat(paper.weight), 0), 100);
      assert.ok(variant.sources.length >= 2);
      for (const topic of variant.topics ?? []) {
        assert.ok(topic.assessedIn.length && topic.assessedIn.every(id => ids.has(id)));
      }
    }
  }
  assert.equal(getCourseOverview("gcse", "chemistry", "not-a-board"), undefined);
  assert.equal(getCourseOverview("gcse", "not-a-subject", "aqa"), undefined);
});

test("Course Overview distinguishes AQA topics, Edexcel linear and modular, and AQA History coursework", () => {
  const [biology] = getCourseOverview("gcse", "biology", "aqa")!;
  assert.equal(biology.requirements[0].items?.length, 10);
  assert.deepEqual(biology.topics?.map(t => t.assessedIn.join("+")), [
    "paper-1", "paper-1", "paper-1", "paper-1", "paper-2", "paper-2", "paper-2",
  ]);
  const [linear, modular] = getCourseOverview("igcse", "biology", "edexcel")!;
  assert.deepEqual([linear.code, modular.code], ["4BI1", "4XBI1"]);
  assert.equal(linear.topics?.length, 5);
  assert.equal(linear.topics?.[1].subtopics?.length, 10);
  assert.equal(modular.topics?.length, 6);
  assert.equal(modular.topics?.[1].subtopics?.length, 7);
  assert.equal(modular.topics?.[2].subtopics?.length, 3);
  assert.deepEqual(modular.assessments.map(a => a.minutes), [100, 100]);

  const [history] = getCourseOverview("a-level", "history", "aqa")!;
  assert.equal(history.assessments[2].weight, "20%");
  assert.deepEqual(history.options?.map(group => group.choices.length), [11, 19]);
  assert.deepEqual(history.options?.flatMap(g => g.choices.filter(o => o.british).map(o => o.code)), [
    "1C", "1D", "1F", "1G", "1J", "2A", "2B", "2D", "2E", "2M", "2S",
  ]);
});

test("the broad first wave matches only real catalogue routes and valid assessment IDs", async () => {
  const { courseOverviewExplicitRoutes } = await import("../src/lib/courseOverview");
  const { allSubjectsForLevel, examBoardsFor, resolveSubjectForLevel, slugify } = await import("../src/lib/subjects");
  const paused = new Set(deferredQualifications.map(row => `${row.level}/${slugify(row.subject)}/${row.board.code}`));
  for (const key of courseOverviewExplicitRoutes) {
    const [level, subject, board] = key.split("/") as [import("../src/lib/subjects").Level, string, string];
    if (isNonEnglishMedium(level, subject) || paused.has(key)) continue;
    const name = resolveSubjectForLevel(level, subject);
    assert.ok(name && examBoardsFor(level, name).some(x => x.code === board), key);
    const variants = getCourseOverview(level, subject, board)!;
    assert.equal(new Set(variants.map(x => x.id)).size, variants.length, key);
    for (const v of variants) {
      assert.ok(v.sources.length && v.sources.every(s => new URL(s.href).protocol === "https:"), key);
      assert.ok(v.assessments.length && (v.topics?.length || v.options?.length), key);
      const ids = new Set(v.assessments.map(a => a.id));
      assert.equal(ids.size, v.assessments.length, key);
      for (const t of v.topics ?? []) assert.ok((t.assessedIn.length > 0 || /not assessed/i.test(t.note ?? "")) && t.assessedIn.every(id=> ids.has(id)), key+" "+t.title);
    }
  }
  assert.ok(allSubjectsForLevel("ib").map(slugify).filter(slug => getCourseOverview("ib", slug, "sl")).length >= 120);
  assert.equal(getCourseOverview("ib", "welsh-a-literature", "hl"), undefined);
  assert.equal(getCourseOverview("ib", "spanish-ab-initio", "hl"), undefined);
  assert.equal(getCourseOverview("ib", "english-a-language-and-literature", "hl")?.[0].assessments.find(a => a.id==="essay")?.weight, "20%");
});

test("newly staged board-specific assessments keep major paths distinct", async () => {
  const { apSubjects, slugify } = await import("../src/lib/subjects");
  assert.ok(apSubjects.every(name => getCourseOverview("ap", slugify(name), "collegeboard")));
  const amerBusiness = getCourseOverview("ap", "ap-business-with-personal-finance", "collegeboard")?.[0];
  assert.ok(amerBusiness?.topics?.some(t => t.number === "5" && !t.assessedIn.length && /not assessed/.test(t.note ?? "")));
  const ocr = getCourseOverview("gcse", "mathematics", "ocr");
  assert.deepEqual(ocr?.[1]?.assessments.map(a => a.code), ["J560/04", "J560/05", "J560/06"]);
  assert.match(ocr?.[1]?.assessments[1].label ?? "", /non-calculator/i);
  const cam = getCourseOverview("a-level", "mathematics", "cambridge");
  assert.deepEqual(cam?.map(v => v.assessments.map(a => a.label.split(" · ")[0])), [
    ["Paper 1", "Paper 3", "Paper 4", "Paper 5"],
    ["Paper 1", "Paper 3", "Paper 5", "Paper 6"],
  ]);
  const physics = getCourseOverview("ib", "physics", "hl")?.[0];
  assert.equal(physics?.assessments.length, 3);
});

test("new international and domestic variants distinguish awarding body and assessment pathways", () => {
  assert.ok(getCourseOverview("a-level", "english-literature", "aqa")?.some(x=>x.code.startsWith("7712")));
  assert.ok(getCourseOverview("a-level", "english-literature", "aqa")?.some(x=>x.code.startsWith("7717")));
  const esl=getCourseOverview("igcse","english-as-2nd-language","cambridge")!;
  assert.equal(esl.find(x=>x.code==="0510")?.assessments[2].weight,"Separately endorsed");
  assert.equal(esl.find(x=>x.code==="0511")?.assessments[2].weight,"25%");
  assert.equal(esl.find(x=>x.code==="0465")?.assessments.length,2);
  const j260=getCourseOverview("gcse","combined-science","ocr-b")!;
  assert.equal(j260[0].assessments[3].weight,"20.8%");
  assert.equal(getCourseOverview("as-level","biology","edexcel-ial")?.[0].assessments.length,3);
  assert.equal(getCourseOverview("a-level","biology","edexcel-ial")?.[0].assessments.length,6);
});

test("Pearson GCSE tier codes and shared-topic maps match the distinct qualifications", () => {
  const [combinedF, combinedH] = getCourseOverview("gcse", "combined-science", "edexcel")!;
  assert.deepEqual(combinedF.assessments.map(p => p.code), ["1SC0/1BF", "1SC0/2BF", "1SC0/1CF", "1SC0/2CF", "1SC0/1PF", "1SC0/2PF"]);
  assert.deepEqual(combinedH.assessments.map(p => p.code), ["1SC0/1BH", "1SC0/2BH", "1SC0/1CH", "1SC0/2CH", "1SC0/1PH", "1SC0/2PH"]);
  assert.ok(combinedF.assessments.every(p => p.minutes === 70 && p.marks === 60));
  assert.ok(combinedH.topics?.every(t => !["Separate chemistry 1", "Separate chemistry 2", "Astronomy", "Static electricity"].includes(t.title)));
  assert.equal(combinedH.topics?.filter(t => t.assessedIn.length === 2).length, 3);
  const [physics] = getCourseOverview("gcse", "physics", "edexcel")!;
  assert.ok(physics.topics?.some(t => t.title === "Astronomy" && t.assessedIn[0] === "physics-1"));
  assert.ok(physics.topics?.some(t => t.title === "Static electricity" && t.assessedIn[0] === "physics-2"));
  const [germanF, germanH] = getCourseOverview("gcse", "german", "edexcel")!;
  assert.deepEqual(germanF.assessments.map(p => p.minutes), [undefined, 45, 45, 75]);
  assert.deepEqual(germanH.assessments.map(p => p.minutes), [undefined, 60, 60, 80]);
  assert.ok(germanH.topics?.every(t => t.assessedIn.length === 4));
  const [cs] = getCourseOverview("gcse", "computer-science", "edexcel")!;
  assert.equal(cs.assessments[1].minutes, 120);
  assert.match(cs.requirements[0].text, /Python 3/);
  const [psych] = getCourseOverview("gcse", "psychology", "ocr")!;
  assert.deepEqual(psych.topics?.find(t => t.title === "Criminal psychology")?.assessedIn, ["p1"]);
  assert.deepEqual(psych.topics?.find(t => t.title === "Research methods")?.assessedIn, ["p1", "p2"]);
});

test("IB core, coursework and science routes keep exact levels and syllabus editions", () => {
  const tok = getCourseOverview("ib", "theory-of-knowledge", "core")?.[0];
  assert.deepEqual(tok?.assessments.map(a => a.weight), ["33%", "67%"]);
  assert.ok(getCourseOverview("ib", "creativity-activity-service", "core")?.[0].requirements[1].items?.length === 7);
  assert.equal(getCourseOverview("ib", "theory-of-knowledge", "sl"), undefined);
  assert.deepEqual(getCourseOverview("ib", "film", "sl")?.[0].assessments.map(a => a.weight), ["30%", "30%", "40%"]);
  assert.equal(getCourseOverview("ib", "theatre", "hl")?.[0].assessments[3]?.weight, "35%");
  assert.equal(getCourseOverview("ib", "dance", "hl")?.find(x => x.id === "dance-2029")?.assessments.length, 4);
  assert.equal(getCourseOverview("ib", "digital-society", "sl")?.[0].assessments.some(a => a.id === "p3"), false);
  assert.equal(getCourseOverview("ib", "environmental-systems-and-societies", "hl")?.[0].assessments[1].marks, 80);
  assert.equal(getCourseOverview("ib", "sports-exercise-and-health-science", "hl")?.[0].assessments[0].minutes, 105);
});

test("IB assessment editions retain different written papers and coursework", () => {
  const [designNew, designOld] = getCourseOverview("ib", "design-technology", "hl")!;
  assert.deepEqual(designNew.assessments.map(p => p.weight), ["25%", "45%", "30%"]);
  assert.deepEqual(designOld.assessments.map(p => p.weight), ["20%", "20%", "20%", "40%"]);
  const [visualSl] = getCourseOverview("ib", "visual-arts", "sl")!;
  const [visualHl] = getCourseOverview("ib", "visual-arts", "hl")!;
  assert.match(visualSl.assessments[1].label, /Connections study/);
  assert.match(visualHl.assessments[1].label, /Artist project/);
  assert.equal(getCourseOverview("ib", "music", "hl")?.[0].assessments.length, 4);
  assert.equal(getCourseOverview("ib", "literature-and-performance", "sl")?.[0].assessments[0].minutes, 105);
  assert.equal(getCourseOverview("ib", "world-religions", "sl")?.[0].assessments[0].marks, 27);
});

test("UK classics and citizenship courses retain exact paper choices and level", () => {
  const [ancient] = getCourseOverview("gcse","ancient-history","ocr")!;
  assert.deepEqual(ancient.assessments.map(p=>p.marks),[105,105]);
  assert.deepEqual(ancient.options?.map(g=>g.choices.length),[3,3]);
  assert.deepEqual(getCourseOverview("gcse","classical-greek","ocr")?.map(v=>v.id),["greek-through-2027","greek-from-2028"]);
  assert.deepEqual(getCourseOverview("as-level","latin","ocr")?.[0].assessments.map(p=>p.code),["H043/01","H043/02"]);
  assert.deepEqual(getCourseOverview("a-level","classical-greek","ocr")?.[0].assessments.map(p=>p.minutes),[105,75,120,120]);
  assert.deepEqual(getCourseOverview("gcse","citizenship-studies","ocr")?.[0].assessments.map(p=>p.marks),[50,100,50]);
  assert.deepEqual(getCourseOverview("gcse","citizenship-studies","edexcel")?.[0].assessments.map(p=>p.marks),[80,80]);
  assert.equal(getCourseOverview("gcse","psychology","edexcel")?.[0].options?.[0].choices.length,5);
});

test("Pearson sixth-form courses distinguish level, specification and optional routes", () => {
  const biologyA = getCourseOverview("a-level", "biology", "edexcel-a")![0];
  const biologyB = getCourseOverview("a-level", "biology", "edexcel-b")![0];
  assert.deepEqual(biologyA.assessments.map(p => p.minutes), [120, 120, 120]);
  assert.deepEqual(biologyB.assessments.map(p => p.minutes), [105, 105, 150]);
  assert.deepEqual(biologyB.topics?.[6].assessedIn, ["p1", "p3"]);
  assert.deepEqual(getCourseOverview("as-level", "physics", "edexcel")![0].assessments.map(p => p.code), ["8PH0/01", "8PH0/02"]);
  const newTestament = getCourseOverview("a-level", "religious-studies", "edexcel")![0];
  assert.match(newTestament.options![0].intro, /Christianity cannot be combined/);
  const chinese = getCourseOverview("a-level", "chinese", "edexcel")![0];
  assert.deepEqual(chinese.options![0].choices.map(o => o.code), ["9CN0/03M", "9CN0/03C"]);
});

test("AQA coursework and Cambridge International route choices retain board-specific requirements", () => {
  const fashion = getCourseOverview("a-level", "design-and-technology-fashion-and-textiles", "aqa")![0];
  assert.equal(fashion.code, "7562");
  assert.deepEqual(fashion.assessments.map(a => a.weight), ["30%", "20%", "50%"]);
  assert.equal(getCourseOverview("a-level", "art-and-design", "aqa")!.length, 6);
  const applied = getCourseOverview("level-3", "applied-general-science", "aqa")!;
  assert.match(applied.find(v => v.code === "1777")!.summary, /closed to new entrants/);
  assert.match(applied.find(v => v.code === "1776")!.name, /withdrawn/);
  assert.equal(getCourseOverview("as-level", "information-technology", "cambridge")![0].assessments.length, 2);
  assert.equal(getCourseOverview("a-level", "information-technology", "cambridge")![0].assessments.length, 4);
  const early = getCourseOverview("as-level", "us-history-to-1877", "cambridge")![0];
  const modern = getCourseOverview("as-level", "us-history-since-1877", "cambridge")![0];
  assert.notEqual(early.code, modern.code);
});

test("international and devolved-nation overviews keep specifications and entries separate", () => {
  const old = getCourseOverview("a-level", "mathematics", "oxfordaqa")!.find(v => v.code === "9660")!;
  const revised = getCourseOverview("a-level", "mathematics", "oxfordaqa")!.filter(v => v.code === "9760");
  assert.equal(old.assessments.length, 4);
  assert.ok(revised.length >= 5 && revised.every(v => v.assessments.length === 6));
  assert.ok(revised.every(v => /2029/.test(v.summary)));
  const english = getCourseOverview("a-level", "english-language", "oxfordaqa")![0];
  assert.equal(english.options?.at(-1)?.choices.length, 2);
  const pearson = getCourseOverview("igcse", "geography", "edexcel")!;
  assert.deepEqual(pearson.map(v => v.code).sort(), ["4GE1", "4XGE1"]);
  assert.equal(getCourseOverview("igcse", "human-biology", "edexcel")!.length, 1);
  assert.ok(getCourseOverview("as-level", "physics", "ccea")?.[0].assessments.length);
  assert.ok(getCourseOverview("a-level", "physics", "wjec")?.[0].assessments.length);
});

test("vocational, regional and domestic course overview options remain distinct", () => {
  const imedia = getCourseOverview("level-2", "creative-imedia", "ocr")!;
  assert.equal(imedia.length, 5);
  assert.ok(imedia.every(v => v.assessments.length === 3 && v.assessments.at(-1)?.weight === "35%"));
  const engineering = getCourseOverview("level-3", "engineering", "ocr")!;
  assert.ok(engineering.some(v => v.code === "H027" && v.assessments.length === 2));
  assert.ok(engineering.some(v => v.code === "H127" && v.assessments.length === 5));
  assert.ok(getCourseOverview("a-level", "design-and-textiles", "cambridge")?.[0].assessments.length);
  assert.ok(getCourseOverview("a-level", "english-literature", "ccea")?.[0].assessments.length);
  assert.ok(getCourseOverview("as-level", "english-language", "ocr")?.[0].assessments.length);
});

test("final overview tranches keep award formats and occupational pathways separate", () => {
  const build = getCourseOverview("level-2", "construction-and-the-built-environment", "wjec")!;
  assert.equal(build.length, 2);
  assert.ok(build.every(v => v.code === "E819" && v.assessments[0].code === "E819U1"));
  const animal = getCourseOverview("level-3", "t-level-animal-care-and-management", "city-and-guilds")!;
  assert.deepEqual(animal.map(v => v.assessments.length), [5, 6]);
  assert.ok(animal.every(v => v.code === "610/4158/0"));
  assert.ok(getCourseOverview("level-2", "business-administration-cambridge-technicals", "ocr")?.length);
  assert.ok(getCourseOverview("a-level", "computer-science", "eduqas")?.length);
  assert.ok(getCourseOverview("as-level", "health-and-social-care", "ccea")?.length);
});

test("IB Marine Science SL uses the syllabus first assessed in 2026", () => {
  const [marine] = getCourseOverview("ib", "marine-science", "sl")!;
  assert.match(marine.summary, /2026/);
  assert.deepEqual(marine.assessments.map(({ minutes, marks, weight }) => [minutes, marks, weight]), [
    [90, 50, "40%"], [90, 50, "40%"], [undefined, 24, "20%"],
  ]);
  assert.deepEqual(marine.topics?.map(t => t.assessedIn), [
    ["p1", "p2"], ["p1", "p2"], ["p1", "p2"], ["p1", "p2"], ["p1", "p2"], ["p1", "p2"], ["ia"],
  ]);
  assert.deepEqual(marine.topics?.slice(0, 6).map(t => t.subtopics?.length), [6, 4, 5, 5, 4, 3]);
  assert.match(marine.sources[0].href, /2026_EN\/SBS\/SBS_MarineScience_EN\.pdf$/);
  assert.equal(getCourseOverview("ib", "marine-science", "hl"), undefined);
});
