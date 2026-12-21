import assert from "node:assert/strict";
import { test } from "node:test";
import legacy from "../src/lib/paperArchives/addons/free-exam-papers-legacy-papers.json";
import { getArchiveResourceEntry, isExamMaterial } from "../src/lib/withdrawnQualificationResources";
import { legacyDiscoveryFolders, verifiedLegacySupport } from "../src/lib/paperArchives/freeExamPapersArchive";
import { mergeVerifiedLegacyDocuments } from "../src/lib/paperArchives/mergeLegacyDocuments";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { type PastPaper, pastPaperKey } from "../src/lib/pastPapers";

test("historic document feeds cannot introduce current or incorrectly labelled AS papers", () => {
  const records = legacy as Record<string,PastPaper[]>;
  for (const [route,rows] of Object.entries(records)) {
    for (const row of rows) {
      assert.equal(row.legacy,true,route);
      assert.ok(row.year<2018);
      if (route.startsWith("as-level/")) assert.equal(row.qualificationLevel,"as-level");
      for (const url of [row.questionPaper,row.markScheme,row.examinerReport]) {
        if (url) assert.match(url,/^https:\/\/(?:www\.freeexampapers\.com\/exam-papers\/|www\.ocr\.org\.uk\/Images\/|forbiddenacademic\.weebly\.com\/uploads\/)/);
      }
    }
  }
  assert.ok(getExactPastPapers("gcse","biology","aqa")?.papers.some(p=>p.legacy&&p.code==="BL1FP"&&p.year===2013&&p.questionPaper));
  assert.ok(getExactPastPapers("as-level","psychology","aqa")?.papers.some(p=>p.legacy&&p.code==="PSYA1"));
  assert.ok(!getExactPastPapers("as-level","psychology","aqa")?.papers.some(p=>p.legacy&&p.code==="PSYA3"));
});

test("legacy AQA Biology keeps AS and A2 units, specimens and large-print papers distinct", () => {
  const as = getExactPastPapers("as-level", "biology", "aqa")!.papers.filter(p => p.legacy);
  // The 2410 units only; the older Biology A/B (BYA/BYB) papers sit under their own legacy specs.
  const a = getExactPastPapers("a-level", "biology", "aqa")!.papers.filter(p => p.legacy && /^BIOL/.test(p.code ?? ""));
  assert.ok(as.every(p => /BIOL[12]$|^BIO3X$/.test(p.code ?? "")));   // BIO3X: the 2410 AS EMPA (unit 3)
  assert.ok(a.every(p => /BIOL[45]R?$/.test(p.code ?? "")));
  assert.equal(as.filter(p => p.kind === "specimen" && p.markScheme).length, 2);
  assert.equal(a.filter(p => p.kind === "specimen" && p.markScheme).length, 2);
  assert.equal(as.filter(p => p.modified).length, 2);
  assert.equal(a.filter(p => p.modified).length, 2);
  assert.ok(as.some(p => p.session === "January 2009" && p.code === "BIOL1" && p.examinerReport));
  assert.ok(a.some(p => p.session === "June 2017" && p.code === "BIOL5" && p.questionPaper && p.markScheme));
  assert.ok(getExactPastPapers("a-level", "physics", "ocr-a")!.papers.some(p =>
    p.code === "G484/01" && p.session === "June 2015" && p.examinerReport?.includes("251555")));
});

test("verified attachments fill only exact unambiguous legacy rows and preserve old score keys", () => {
 const original:PastPaper={year:2015,session:"June 2015",group:"B1",title:"Existing title",code:"BL1FP",legacy:true,
   questionPaper:"https://example.org/original.pdf"};
 const newRow={...original,group:"Unit 1",title:"Ignored",questionPaper:"https://example.org/copy.pdf",markScheme:"https://example.org/scheme.pdf"};
 const result=mergeVerifiedLegacyDocuments({papers:[original]},[newRow])!;
 assert.equal(result.papers.length,1);
 assert.equal(pastPaperKey(result.papers[0]),pastPaperKey(original));
 assert.equal(result.papers[0].questionPaper,original.questionPaper);
 assert.equal(result.papers[0].markScheme,newRow.markScheme);
 assert.equal(mergeVerifiedLegacyDocuments({papers:[{...original,legacy:false}]},[newRow])?.papers[0].markScheme,undefined);
 assert.equal(mergeVerifiedLegacyDocuments({papers:[original,{...original,title:"Other"}]},[newRow])?.papers[0].markScheme,undefined);
});

test("source indexes stay separate from verified exam documents and are matched by subject",()=>{
 const physics=getArchiveResourceEntry("pre-u","physics")!;
 const philosophy=getArchiveResourceEntry("pre-u","philosophy-and-theology")!;
 const heritage=getArchiveResourceEntry("pre-u","classical-heritage")!;
 assert.ok(heritage.resources.some(item=>isExamMaterial(item)&&/9786 specimen/.test(item.label)&&!/^1483/.test(item.label)));
 assert.ok(physics.discovery.some(item=>item.href.endsWith("/Physics/")));
 assert.ok(!philosophy.resources.some(item=>item.href.includes("9792_s13")));
 assert.ok(getArchiveResourceEntry("aea","business")?.resources.some(item=>item.href.includes("AEA_Business_9914")));
 assert.ok(!getArchiveResourceEntry("aea","english")?.resources.some(item=>/2007.*(?:question|insert)/i.test(item.label)));
 assert.ok(legacyDiscoveryFolders("a-level/mathematics/ocr-b").length);
 assert.ok(verifiedLegacySupport("as-level/mathematics/ocr-b").some(item=>item.href.includes("82453")));
 assert.equal(legacyDiscoveryFolders("__proto__").length,0);
});
