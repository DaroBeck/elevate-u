import assert from "node:assert/strict";
import test from "node:test";
import docs from "../src/lib/paperArchives/addons/pearson-edexcel-certificates-dec24.json";
import {getArchiveResourceEntry,isArchiveQuestionPaper} from "../src/lib/withdrawnQualificationResources";

test("withdrawn domestic Certificates remain separate from International GCSE and have verified exact codes",()=>{
  const unique=new Set<string>();let placements=0;
  for(const [key,resources] of Object.entries(docs)){
    const [group,subject]=key.split("/");
    const entry=getArchiveResourceEntry(group,subject)!;
    assert.ok(entry?.code?.startsWith("K"),key);
    assert.ok(resources.some(r=>/Specification/.test(r.label)),key);
    for(const r of resources){
      assert.ok(r.label.includes("("+entry.code+")"),r.label);
      assert.match(r.href,/^https:\/\/qualifications\.pearson\.com\/content\/dam\/pdf\/(Edexcel%20Certificate|International%20GCSE)\//);
      assert.equal(entry.resources.filter(x=>x.href===r.href).length,1);
      assert.doesNotMatch(r.href,/\/secure\/|\.(zip|mp3|wav)$/i);
      if(/question paper|sample assessment booklet/i.test(r.label))assert.equal(isArchiveQuestionPaper(r),true,r.label);
      if(/mark scheme|examiner report|moderator report|specification erratum/i.test(r.label))assert.equal(isArchiveQuestionPaper(r),false,r.label);
      if(entry.code==="KSC0")assert.doesNotMatch(r.label,/Paper 2/);
      unique.add(r.href);placements++;
    }
  }
  assert.equal(Object.keys(docs).length,13);
  assert.equal(unique.size,264);assert.equal(placements,326);
});
test("different domestic English language paper two is not conflated with International GCSE paper two",()=>{
  const e=getArchiveResourceEntry("legacy-pearson-edexcel-certificates","english-language")!;
  assert.ok(e.resources.some(r=>r.href.includes("KEA0_02_que")));
  assert.ok(!e.resources.some(r=>r.href.includes("4EA0_02_que")));
});
