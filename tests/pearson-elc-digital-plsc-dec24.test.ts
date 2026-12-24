import assert from "node:assert/strict";
import test from "node:test";
import docs from "../src/lib/paperArchives/addons/pearson-elc-digital-plsc-dec24.json";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

test("earlier Pearson ELC, Digital Applications and PLSC documents keep distinct historic routes", () => {
  let count=0;const unique=new Set<string>();
  for (const [key, resources] of Object.entries(docs)) {
    const [group, subject]=key.split("/");
    const entry=getArchiveResourceEntry(group,subject);
    assert.ok(entry?.code,key);
    assert.equal(entry?.group.classification,"superseded-specification");
    for(const item of resources){
      assert.match(item.href,/^https:\/\/qualifications\.pearson\.com\/content\/dam\/pdf\//i);
      assert.doesNotMatch(item.href,/\/secure\/|\.(zip|mp3|wav)$/i);
      assert.equal(entry!.resources.filter(r=>r.href===item.href).length,1,item.href);
      if(/grade boundaries|examiner reports?|marked exemplar|specification(?! and specimen)/i.test(item.label))assert.equal(isArchiveQuestionPaper(item),false,item.label);
      if(/question paper|sample assessment booklet/i.test(item.label))assert.equal(isArchiveQuestionPaper(item),true,item.label);
      unique.add(decodeURIComponent(item.href).toLowerCase());count++;
    }
    if(group==="legacy-pearson-primary-lower-secondary-2011"){
      assert.ok(resources.every(r=>r.label.includes(entry!.code!)));
      assert.equal(resources.filter(r=>/grade boundaries/i.test(r.label)).length,8);
      assert.ok(resources.every(r=>!r.href.includes("/2018/")));
    }
  }
  assert.equal(Object.keys(docs).length,22);
  assert.equal(count,256);
  assert.equal(unique.size,173);
});
test("publisher catalogue mis-tagging does not move newer ELC specimens into older codes", () => {
  const old=getArchiveResourceEntry("legacy-pearson-elc","design-and-technology-earlier-edition")!;
  const newer=getArchiveResourceEntry("legacy-pearson-elc","design-and-technology-2013-edition")!;
  assert.equal(old.code,"8910");assert.equal(newer.code,"8911");
  assert.ok(!old.resources.some(r=>r.href.includes("W029663")));
  assert.ok(newer.resources.some(r=>r.href.includes("W029663")));
  assert.equal(getArchiveResourceEntry("legacy-pearson-elc","science-2013-edition")?.code,"8939");
  assert.equal(getArchiveResourceEntry("legacy-pearson-elc","geography-2012-edition")?.code,"8915");
  assert.equal(getArchiveResourceEntry("legacy-pearson-elc","religious-studies-2012-edition")?.code,"8933");
});
test("Digital Applications unit families remain distinct", () => {
  const early=getArchiveResourceEntry("legacy-pearson-digital-applications","digital-applications-for-it-users-2005-level-2")!;
  const cida=getArchiveResourceEntry("legacy-pearson-digital-applications","level-2-certificate-in-digital-applications-2012")!;
  const dida=getArchiveResourceEntry("legacy-pearson-digital-applications","level-2-diploma-in-digital-applications-2014")!;
  assert.ok(early.resources.every(r=>/grade boundaries/i.test(r.label)));
  assert.ok(!cida.resources.some(r=>r.href.includes("DA205_01_que")));
  assert.ok(dida.resources.some(r=>r.href.includes("DA205_01_que")));
  assert.ok(!dida.resources.some(r=>r.href.includes("DA201_01_que_20140113")));
});
