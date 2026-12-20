import assert from "node:assert/strict";
import { test } from "node:test";
import { archiveSittingKey, compareArchiveSittings, archiveYearKey, archiveYearLabel, compareTiers, filterArchive, formatClock, hasRecordedScore, paperTimerSeconds, parseExtraTime, readArchiveSelection, secondsRemaining, writeArchiveSelection } from "../src/lib/paperPractice";
import { pastPaperKey } from "../src/lib/pastPapers";
import { legacyFsmqPdfPath } from "../src/lib/legacyFsmqPdf";
import { combineALevelArchives, getPastPapers, tagPaperQualification } from "../src/lib/paperCatalog";

const biologyArchive = getPastPapers("gcse", "biology", "aqa")!;
// The current 8461 papers only; the old 4401/4411 papers are checked in legacySpecs.test.ts.
const biology = { ...biologyArchive, papers: biologyArchive.papers.filter((paper) => !paper.modified && !paper.legacy) };
const all = { group: "", year: "", variant: "", order: "newest" as const };

test("the current Biology archive remains specific to standalone AQA GCSE Biology", () => {
  assert.ok(biology?.papers.length);
  assert.ok(getPastPapers("a-level", "biology", "aqa")?.papers.every(p => !p.code?.startsWith("8461/")));
  const keyed = new Set(biologyArchive.papers.map(pastPaperKey));
  assert.equal(keyed.size, biologyArchive.papers.length);
  for (const year of ["2022", "2023", "2024", "2025"]) {
    assert.deepEqual(filterArchive(biology.papers, { ...all, year }).map((paper) => paper.code),
      ["8461/1F", "8461/1H", "8461/2F", "8461/2H"]);
  }
  // AQA's own files, plus archived copies of the June 2018 papers AQA no longer hosts.
  const official = (url?: string) => url?.startsWith("https://www.aqa.org.uk/files/") ||
    url?.startsWith("https://freeexampapers.com/exam-papers/GCSE/Biology/AQA/8461/");
  assert.ok(biology.papers.every((paper) => paper.durationMinutes === 105 &&
    official(paper.questionPaper) && official(paper.markScheme)));
});

test("archive can combine filters and sort by year in either direction", () => {
  const matched = filterArchive(biology.papers, { ...all, group: "Paper 2", year: "2024", variant: "Higher" });
  assert.deepEqual(matched.map((paper) => paper.code), ["8461/2H"]);
  assert.equal(filterArchive(biology.papers, all)[0].year, 2025);
  assert.equal(filterArchive(biology.papers, { ...all, order: "oldest" })[0].year, 2018);
  assert.equal(filterArchive(biology.papers, { ...all, year: "2017" }).length, 0);
});

test("the timer is deadline-based and stops counting at zero", () => {
  assert.equal(formatClock(105 * 60), "01:45:00");
  assert.equal(secondsRemaining(60001, 1), 60);
  assert.equal(secondsRemaining(60500, 60000), 1);
  assert.equal(secondsRemaining(60000, 75000), 0);
  assert.equal(formatClock(0), "00:00:00");
});

test("extra time extends a verified or explicitly entered base time, not a guess", () => {
  assert.equal(formatClock(paperTimerSeconds(45, "", 25)), "00:56:15");
  assert.equal(formatClock(paperTimerSeconds(105, "60", 50)), "02:37:30");
  assert.equal(formatClock(paperTimerSeconds(undefined, "45", 50)), "01:07:30");
  assert.equal(paperTimerSeconds(undefined, "", 25), 0);
  assert.equal(paperTimerSeconds(undefined, "601", 0), 0);
  assert.equal(paperTimerSeconds(undefined, "50.5", 0), 0);
  assert.equal(paperTimerSeconds(45, "", 999), 2700);
});

test("custom extra time accepts decimals without silently defaulting invalid input", () => {
  assert.equal(parseExtraTime("37.5"), 37.5);
  assert.equal(parseExtraTime("12,5"), 12.5);
  assert.equal(parseExtraTime("0"), 0);
  assert.equal(parseExtraTime("200"), 200);
  for (const invalid of ["", "201", "-1", "Infinity", "1e1", "100%"]) assert.equal(parseExtraTime(invalid), null);
  assert.equal(formatClock(paperTimerSeconds(105, "", 37.5)), "02:24:23");
});

test("shared links restore public filters without sharing completion data", () => {
  const source = new URL("https://example.test/past-papers?keep=1#papers");
  const selection = {
    legacy: false, modified: false, groupBy: "group" as const,
    filters: { group: "Paper 2", year: "June 2024", variant: "Higher", order: "oldest" as const },
  };
  const shared = writeArchiveSelection(source, selection);
  assert.deepEqual(readArchiveSelection(shared.searchParams, biology.papers), selection);
  assert.equal(shared.searchParams.get("keep"), "1");
  assert.equal(shared.hash, "#papers");
  assert.equal(shared.searchParams.has("hideCompleted"), false);
  assert.deepEqual(readArchiveSelection(new URLSearchParams("tier=unknown&paper=bogus&year=0000&sort=bad"), biology.papers).filters, all);
});

test("completion needs a saved score and zero marks counts", () => {
  assert.equal(hasRecordedScore("0"), true);
  assert.equal(hasRecordedScore(""), false);
  assert.equal(hasRecordedScore("NaN"), false);
  assert.equal(hasRecordedScore(undefined), false);
});

test("Level 2 and 3 archives preserve actual specs, with no artificial tiers", () => {
  const archives = [
    getPastPapers("level-3", "additional-maths", "ocr"),
    getPastPapers("level-2", "further-maths", "aqa"),
    getPastPapers("level-2", "additional-maths", "wjec"),
  ];
  for (const archive of archives) {
    assert.ok(archive && archive.papers.length > 0);
    assert.ok(archive.papers.every((paper) => {
      const mainFile = paper.questionPaper ?? paper.markScheme ?? paper.examinerReport;
      const sourcedNonrelease = paper.documentAvailability?.questionPaper;
      return !paper.variant && (mainFile?.startsWith("https://") || legacyFsmqPdfPath(mainFile) ||
        (sourcedNonrelease?.state === "not-released" && sourcedNonrelease.source.startsWith("https://") &&
          paper.extras?.some(extra => extra.url.startsWith("https://"))));
    }));
    assert.equal(new Set(archive.papers.map(pastPaperKey)).size, archive.papers.length);
  }
  assert.ok(archives[0]?.papers.some((paper) => paper.legacy && paper.year === 2018));
  assert.ok(archives[1]?.papers.every((paper) => paper.code?.startsWith("8365/")));
  assert.equal(archives[2]?.papers.filter((paper) => !paper.legacy).length, 6);
});

test("newest sorting uses month within the same year and tier naming follows board order", () => {
  const sample = { ...biology.papers[0], year: 2025, session: "June 2025" };
  const november = { ...sample, session: "November 2025" };
  assert.equal(filterArchive([sample, november], all)[0], november);
  assert.equal(filterArchive([sample, november], { ...all, order: "oldest" })[0], sample);
  assert.deepEqual(["Higher", "Foundation", "Intermediate"].sort(compareTiers), ["Foundation", "Intermediate", "Higher"]);
});

test("an archive with only legacy papers opens on the populated specification", () => {
  const rows = [{ ...biology.papers[0], legacy: true }];
  assert.equal(readArchiveSelection(new URLSearchParams(), rows).legacy, true);
  assert.equal(readArchiveSelection(new URLSearchParams("spec=current"), rows).legacy, false);
});

test("special materials have their own filter and section, not a fake sitting year", () => {
  const exam = { ...biology.papers[0], session: "June 2025", year: 2025 };
  const specimen = { ...exam, session: "Specimen (2026 specification)", year: 2026 };
  const practice = { ...exam, kind: "practice" as const, session: "Practice paper set 2", year: 0 };
  assert.equal(archiveYearKey(specimen), "specimen");
  assert.equal(archiveYearLabel("specimen"), "Specimen");
  assert.deepEqual(filterArchive([exam, specimen, practice], { ...all, year: "specimen" }), [specimen]);
  assert.deepEqual(filterArchive([exam, specimen, practice], { ...all, year: "2026" }), []);
  assert.equal(readArchiveSelection(new URLSearchParams("year=practice"), [exam, specimen, practice]).filters.year, "practice");
});

test("a modified link is only active on the specification containing that version", () => {
  const exam = biology.papers[0];
  const modified = { ...exam, modified: true, legacy: true };
  assert.equal(readArchiveSelection(new URLSearchParams("spec=legacy&modified=1"), [exam, modified]).modified, true);
  assert.equal(readArchiveSelection(new URLSearchParams("modified=1"), [exam, modified]).modified, false);
});

test("exam sittings within the same calendar year filter and sort separately", () => {
  const summer = { ...biology.papers[0], year: 2025, session: "May/June 2025", kind: "past" as const };
  const winter = { ...summer, session: "Nov 2025" };
  const january = { ...summer, session: "January 2025" };
  assert.equal(archiveSittingKey(summer), "June 2025");
  assert.equal(archiveSittingKey(winter), "November 2025");
  assert.deepEqual(filterArchive([winter, summer, january], { ...all, year: "June 2025" }), [summer]);
  assert.deepEqual(filterArchive([winter, summer, january], { ...all, order: "oldest" }), [january, summer, winter]);
  assert.equal(compareArchiveSittings("November 2025", "June 2025", "newest") < 0, true);
  const shared = writeArchiveSelection(new URL("https://example.test/"), {
    legacy: false, modified: false, groupBy: "year", filters: { ...all, year: "November 2025" },
  });
  assert.equal(shared.searchParams.get("session"), "November 2025");
  assert.equal(readArchiveSelection(shared.searchParams, [winter, summer]).filters.year, "November 2025");
  assert.equal(readArchiveSelection(new URLSearchParams("year=2025"), [summer, winter]).filters.year, "November 2025");
});

test("A Level can display AS alongside its papers; AS cannot leak full-level papers", () => {
  const base = biology.papers[0];
  const a = tagPaperQualification({ papers: [{ ...base, questionPaper: "https://example.test/a" }] }, "a-level");
  const as = tagPaperQualification({ papers: [{ ...base, questionPaper: "https://example.test/as" }, { ...base, qualificationLevel: "a-level" }] }, "as-level");
  assert.equal(as?.papers.length, 1);
  const joined = combineALevelArchives(a, as)!;
  assert.deepEqual(joined.papers.map(x => x.qualificationLevel), ["as-level", "a-level"]);
  assert.equal(filterArchive(joined.papers, { ...all, qualification: "a-level" }).length, 1);
  assert.equal(readArchiveSelection(new URLSearchParams("qualification=as-level"), joined.papers).filters.qualification, "as-level");
});

test("representative published AS and A Level archives retain exact stages", () => {
  const as = getPastPapers("as-level", "biology", "ocr-a")!;
  const a = getPastPapers("a-level", "biology", "ocr-a")!;
  assert.ok(as.papers.some(p => p.code === "H020/01"));
  assert.ok(as.papers.every(p => p.qualificationLevel === "as-level" && !p.code?.startsWith("H420/")));
  assert.ok(a.papers.some(p => p.code === "H420/01" && p.durationMinutes === 135));
  assert.ok(a.papers.some(p => p.code === "H020/01" && p.qualificationLevel === "as-level"));
  assert.ok(a.papers.some(p => p.code === "F214" && p.legacy));
  const noStandalone = getPastPapers("as-level", "law", "edexcel-ial");
  assert.ok(noStandalone?.archiveNote?.includes("not a standalone"));
  assert.equal(noStandalone?.papers.length, 0);
});

test("Cambridge IGCSE Biology uses cover-verified times for both grading variants", () => {
  const archive = getPastPapers("igcse", "biology", "cambridge");
  assert.ok(archive);
  const timings = [45, 45, 75, 75, 75, 60];
  const known = archive.papers.filter((paper) => /^(?:0610|0970)\/(?:0[1-6]|[1-6]1)$/.test(paper.code ?? "") &&
    ["June 2024", "Specimen (2023)"].includes(paper.session));
  assert.equal(known.length, 24);
  for (const paper of known) assert.equal(paper.durationMinutes, timings[Number(paper.group.at(-1)) - 1], paper.code);
});

test("Pearson IGCSE switches format separately and distinguishes regional papers and units", async () => {
  const { archiveFamily, archiveFamilyProfile, archivePaperGroup } = await import("../src/lib/paperPractice");
  const key = "igcse/chemistry/edexcel";
  const papers = getPastPapers("igcse", "chemistry", "edexcel")!.papers;
  const profile = archiveFamilyProfile(key, papers)!;
  assert.deepEqual(profile.families, ["linear", "modular"]);
  assert.equal(readArchiveSelection(new URLSearchParams(), papers, key, profile).family, "linear");
  const sitting = papers.filter(p => p.session === "June 2025" && !p.modified);
  const byFormat = (format: "linear" | "modular") => [...new Set(sitting.filter(p => archiveFamily(p, "edexcel") === format).map(p=>archivePaperGroup(p,key)))].sort();
  assert.deepEqual(byFormat("linear"), ["Paper 1", "Paper 1R", "Paper 2", "Paper 2R"]);
  assert.deepEqual(byFormat("modular"), ["Unit 1", "Unit 1R", "Unit 2", "Unit 2R"]);
  const sample = papers.find(p => p.code === "4XCH1")!;
  assert.equal(archivePaperGroup(sample, key), "");
  assert.equal(archiveSittingKey(sample), "sample");
  const configured = readArchiveSelection(new URLSearchParams("format=modular&paper=Unit+2R&session=June+2025"), papers, key, profile);
  assert.equal(configured.filters.group, "Unit 2R");
  assert.equal(writeArchiveSelection(new URL("https://example.test"), configured, false, profile.defaultFamily).searchParams.get("format"),"modular");
});

test("Cambridge IGCSE opens in 9–1 when both grading scales exist and keeps Core and Extended separate", async () => {
  const { archiveFamily, archiveFamilyProfile, archiveTier } = await import("../src/lib/paperPractice");
  const key = "igcse/biology/cambridge";
  const papers = getPastPapers("igcse", "biology", "cambridge")!.papers;
  const profile = archiveFamilyProfile(key, papers)!;
  const selected = readArchiveSelection(new URLSearchParams(), papers, key, profile);
  assert.equal(selected.family, "9-1");
  assert.equal(archiveTier(papers.find(p=>p.code==="0970/21")!,profile),"Extended");
  assert.equal(archiveFamily(papers.find(p=>p.code==="0610/21")!, profile.kind),"a-star-g");
  const oldLink = readArchiveSelection(new URLSearchParams("tier=A*%E2%80%93G+%C2%B7+Core"), papers, key, profile);
  assert.equal(oldLink.family,"a-star-g");
  assert.equal(oldLink.filters.variant,"Core");
  assert.equal(archiveFamilyProfile("o-level/biology/cambridge",papers),undefined);
});
