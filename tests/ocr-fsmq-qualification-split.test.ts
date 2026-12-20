import test from "node:test";
import assert from "node:assert/strict";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { archiveSittingKey, isExamSitting, readArchiveSelection, writeArchiveSelection } from "../src/lib/paperPractice";
import { pastPaperKey } from "../src/lib/pastPapers";
import { legacyPeriodForFsmqPaper } from "../src/lib/ocrFsmqPeriods";
import { archiveReturnHref, rememberArchiveView } from "../src/lib/archiveReturn";
import { resolveSubjectForLevel } from "../src/lib/subjects";
import { ocrFoundations, ocrFsmqRouting, ocrFoundationsSpecification } from "../src/lib/paperArchives/ocrFsmqRoutes";

test("the archive presents historic 6989 separately from both 6993 specifications", () => {
  const advanced=getExactPastPapers("level-3","additional-maths","ocr")!;
  const intermediate=getExactPastPapers("level-2","foundations-of-advanced-mathematics","ocr")!;
  assert.ok(advanced.papers.every(p=>p.code==="6993/01"));
  assert.ok(intermediate.papers.every(p=>p.code==="6989/01" && p.legacy && p.maxMarks===40));
  assert.equal(intermediate.legacySource?.url,ocrFoundationsSpecification);
  assert.equal(intermediate.papers.filter(p=>p.questionPaper).length,15);
  assert.ok(intermediate.papers.some(p=>p.session==="January 2012"&&p.questionPaper?.includes("79050")&&p.examinerReport?.includes("64431")));
  assert.ok(intermediate.papers.some(p=>p.session==="June 2016"&&p.questionPaper?.includes("407123")&&p.markScheme?.includes("409689")));
  assert.equal(intermediate.papers.filter(p=>p.year===2018).length,2);
  assert.deepEqual(advanced.papers.filter(p=>p.legacy&&!p.modified&&p.questionPaper&&isExamSitting(archiveSittingKey(p))).map(p=>p.year).sort(),
    Array.from({length:16},(_,i)=>2003+i));
  assert.ok(advanced.papers.some(p=>p.legacy&&p.kind==="specimen"&&p.year===2002));
  assert.ok(advanced.papers.some(p=>!p.legacy&&p.year===2019));
  assert.ok(advanced.papers.some(p=>!p.legacy&&p.kind==="practice"&&!p.questionPaper));
  assert.ok(!resolveSubjectForLevel("level-2","foundations-of-advanced-mathematics"));
  assert.equal(ocrFsmqRouting.find(era=>era.key==="foundations")?.href,ocrFoundations+"/past-papers");
  assert.equal(readArchiveSelection(new URLSearchParams(),intermediate.papers).legacy,true);
  assert.equal(readArchiveSelection(new URLSearchParams("spec=legacy"),advanced.papers).legacy,true);
  assert.equal(readArchiveSelection(new URLSearchParams("spec=current"),advanced.papers).legacy,false);
});


test("both FSMQs split their legacy dates without changing paper identities or other archives", () => {
  const advance = getExactPastPapers("level-3","additional-maths","ocr")!.papers;
  const foundations = getExactPastPapers("level-2","foundations-of-advanced-mathematics","ocr")!.papers;
  const advancedKey = "level-3/additional-maths/ocr";
  const foundationKey = "level-2/foundations-of-advanced-mathematics/ocr";
  const url = new URL("https://elevate-u.example/" + advancedKey + "/past-papers");
  const years = (band: string) => advance.filter(p => !p.modified && p.kind !== "specimen" && legacyPeriodForFsmqPaper(p) === band).map(p=>p.year).sort();
  assert.deepEqual(years("2003-2008"), [2003,2004,2005,2006,2007,2008]);
  assert.deepEqual(years("2009-2018"), Array.from({length:10},(_,i)=>2009+i));
  assert.equal(legacyPeriodForFsmqPaper(advance.find(p=>p.year===2002)!),"2003-2008");
  const oldLink = readArchiveSelection(new URLSearchParams("spec=legacy&year=2008"),advance,advancedKey);
  assert.equal(oldLink.legacyPeriod,"2003-2008");
  assert.equal(oldLink.filters.year,"June 2008");
  const saved = writeArchiveSelection(url,oldLink);
  assert.equal(saved.searchParams.get("period"),"2003-2008");
  assert.equal(readArchiveSelection(saved.searchParams,advance,advancedKey).legacyPeriod,"2003-2008");
  const mismatch = readArchiveSelection(new URLSearchParams("spec=legacy&period=2003-2008&year=2018&modified=1"),advance,advancedKey);
  assert.equal(mismatch.filters.year,"");
  assert.equal(mismatch.modified,false);
  const legacyFocus = new URLSearchParams({focusPaper:pastPaperKey(advance.find(p=>p.year===2003)!)});
  assert.equal(readArchiveSelection(legacyFocus,advance,advancedKey).legacyPeriod,"2003-2008");
  assert.equal(readArchiveSelection(new URLSearchParams("spec=legacy&session=specimen"),advance,advancedKey).legacyPeriod,"2003-2008");
  const earlyFoundations = readArchiveSelection(new URLSearchParams("period=2003-2008"),foundations,foundationKey);
  assert.ok(earlyFoundations.legacy && earlyFoundations.legacyPeriod==="2003-2008");
  assert.equal(readArchiveSelection(new URLSearchParams("spec=current"),foundations,foundationKey).legacy,true);
  assert.equal(legacyPeriodForFsmqPaper(foundations.find(p=>p.session==="January 2007")!),"2003-2008");
  assert.equal(readArchiveSelection(new URLSearchParams("spec=current&period=2003-2008"),advance,advancedKey).legacyPeriod,undefined);
  const unrelated = readArchiveSelection(new URLSearchParams("spec=legacy&period=2003-2008"),advance,"gcse/maths/aqa");
  assert.equal(unrelated.legacyPeriod,undefined);
  const fake = new Map<string,string>();
  const store = { setItem:(k:string,v:string)=>fake.set(k,v),getItem:(k:string)=>fake.get(k)??null };
  rememberArchiveView(store,"/"+advancedKey,saved.searchParams);
  assert.match(archiveReturnHref(store,"/"+advancedKey),/period=2003-2008/);
});

test("6989 publisher backfill retains a single row per exact sitting and keeps the erratum beside the question paper", () => {
  const archive = getExactPastPapers("level-2", "foundations-of-advanced-mathematics", "ocr")!.papers;
  assert.equal(new Set(archive.map(paper => paper.session)).size, archive.length);
  assert.equal(archive.length, 20);
  const summer2012 = archive.find(paper => paper.session === "June 2012");
  assert.match(summer2012?.questionPaper ?? "", /130159-/);
  assert.match(summer2012?.markScheme ?? "", /170834-/);
  assert.match(summer2012?.examinerReport ?? "", /67146-/);
  assert.deepEqual(archive.find(paper => paper.session === "June 2018")?.extras, [{
    label: "OCR erratum for question 38",
    url: "https://www.ocr.org.uk/Images/537611-question-paper-6989-01-foundations-of-advanced-mathematics-erratum.pdf",
  }]);
  const advanced = getExactPastPapers("level-3", "additional-maths", "ocr")!.papers;
  assert.ok(!advanced.some(paper => paper.extras?.some(extra => /537611-/.test(extra.url))));
});
