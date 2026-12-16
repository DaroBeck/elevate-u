import assert from "node:assert/strict";
import test from "node:test";
import { getPastPapers } from "../src/lib/paperCatalog";
import { archiveDefaultOptions, archiveFamilyProfile, filterArchive, readArchiveSelection, writeArchiveSelection } from "../src/lib/paperPractice";
import { questionBankDefaultFormat, questionBankDefaultTier } from "../src/lib/studySubjectDefaults";
import { parseStudy } from "../src/lib/studyWorkspace";
import { parseProgressChange } from "../src/lib/accountProgress";

const biologyKey = "gcse/biology/aqa";
const chemistryKey = "igcse/chemistry/edexcel";
const biology = getPastPapers("gcse", "biology", "aqa")!.papers;
const chemistry = getPastPapers("igcse", "chemistry", "edexcel")!.papers;

test("real courses offer only relevant verified choices", () => {
  assert.deepEqual(archiveDefaultOptions(biologyKey, biology), { tiers:["Foundation","Higher"], formats:[] });
  assert.deepEqual(archiveDefaultOptions(chemistryKey, chemistry), { tiers:[], formats:["linear","modular"] });
  assert.deepEqual(archiveDefaultOptions("a-level/biology/ocr-a", biology), {tiers:[],formats:[]});
});

test("saved Higher opens that tier, but explicit Foundation, all and shared links still work", () => {
  const defaults = { tier:"Higher" } as const;
  const get = (query = "") => readArchiveSelection(new URLSearchParams(query), biology, biologyKey, undefined, defaults);
  const chosen = get();
  assert.equal(chosen.filters.variant,"Higher");
  assert.ok(filterArchive(biology,chosen.filters,biologyKey).every(p => p.variant==="Higher"));
  assert.equal(get("tier=Foundation").filters.variant,"Foundation");
  assert.equal(get("tier=all").filters.variant,"");
  const share = writeArchiveSelection(new URL("https://example.test/past-papers"), get("tier=all"), false, undefined, "portable");
  assert.equal(share.searchParams.get("tier"),"all");
  assert.equal(get(share.search).filters.variant,"");
});

test("saved Modular defaults only to available archives and Linear can be shared or refreshed", () => {
  const profile = archiveFamilyProfile(chemistryKey, chemistry)!;
  const defaults = { format:"modular" } as const;
  const get = (query = "") => readArchiveSelection(new URLSearchParams(query), chemistry, chemistryKey, profile, defaults);
  assert.equal(get().family,"modular");
  assert.equal(get("format=linear").family,"linear");
  assert.equal(get("paper=Paper+1").family,"linear");
  assert.equal(get("paper=Unit+1").family,"modular");
  const override = writeArchiveSelection(new URL("https://example.test/past-papers"), get("format=linear"), false, profile.defaultFamily, defaults);
  assert.equal(override.searchParams.get("format"),"linear");
  assert.equal(get(override.search).family,"linear");
  const share = writeArchiveSelection(new URL("https://example.test/past-papers"), get("format=linear"), false, profile.defaultFamily, "portable");
  assert.equal(share.searchParams.get("format"),"linear");
});

test("stored course defaults round-trip, validate strictly and survive existing account sync codec", () => {
  const subject = {path:"/"+biologyKey,name:"Biology",level:"GCSE",board:"AQA",defaults: {tier:"Higher",format:"invalid"}};
  const [parsed] = parseStudy(JSON.stringify({subjects:[subject]})).subjects;
  assert.deepEqual(parsed.defaults,{tier:"Higher"});
  assert.deepEqual(parseProgressChange({kind:"subject",itemKey:subject.path,revision:0,value:subject})?.value,parsed);
  const [old] = parseStudy(JSON.stringify({subjects:[{...subject,defaults:undefined}]})).subjects;
  assert.equal(old.defaults,undefined);
  assert.equal(questionBankDefaultTier(new URLSearchParams(), ["foundation","higher"], "Higher"),"higher");
  assert.equal(questionBankDefaultTier(new URLSearchParams("tier=foundation"), ["foundation","higher"], "Higher"),"foundation");
  assert.equal(questionBankDefaultTier(new URLSearchParams("tier=all"), ["foundation","higher"], "Higher"),"all");
  assert.equal(questionBankDefaultTier(new URLSearchParams(), ["foundation"], "Higher"),"all");
});


test("bank specification choices restore only on routes with both outlines", () => {
  assert.equal(questionBankDefaultFormat(new URLSearchParams(), ["linear","modular"], "modular"),"modular");
  assert.equal(questionBankDefaultFormat(new URLSearchParams("format=linear"), ["linear","modular"], "modular"),"linear");
  assert.equal(questionBankDefaultFormat(new URLSearchParams("topic=1.1"), ["linear","modular"], "modular"),undefined);
  assert.equal(questionBankDefaultFormat(new URLSearchParams(), ["linear"], "modular"),undefined);
});
