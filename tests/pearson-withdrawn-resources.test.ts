import test from "node:test";
import assert from "node:assert/strict";
import gcse from "../src/lib/paperArchives/addons/verified-pearson-withdrawn-gcse.json";
import aea from "../src/lib/paperArchives/addons/verified-pearson-withdrawn-aea.json";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";

test("verified withdrawn Pearson resources resolve only to their exact subjects", () => {
  const added = [...Object.entries(gcse),...Object.entries(aea)];
  for (const [route, resources] of added) {
    const [category,slug] = route.split("/");
    const resolved = getArchiveResourceEntry(category,slug);
    assert.ok(resolved,route);
    assert.equal(new Set(resources.map(record=>record.href)).size,resources.length,route);
    for (const record of resources) {
      assert.match(record.href,/^https:\/\/qualifications\.pearson\.com\/content\/dam\/pdf\/.*\.pdf$/i);
      assert.ok(!record.label.includes("2026"));
      assert.equal(resolved.resources.filter(item=>item.href===record.href).length,1,record.href);
    }
  }
  const history=getArchiveResourceEntry("aea","history")!;
  const exam=history.resources.find(r=>r.href.endsWith("9846_01_que_20090618.pdf"))!;
  assert.ok(isArchiveQuestionPaper(exam));
  assert.match(exam.label,/9846\/01$/);
  assert.ok(!getArchiveResourceEntry("aea","mathematics")?.resources.some(r=>r.href===exam.href));
});

test("the corroborated Pre-U resources use exact Cambridge subject pages", async () => {
  const { default: resources } = await import("../src/lib/paperArchives/addons/verified-cambridge-withdrawn-pre-u.json");
  const entries = Object.entries(resources).filter(([key]) => key.startsWith("pre-u/"));
  assert.ok(entries.length >= 10);
  assert.ok(entries.reduce((n,[,rows])=>n+rows.length,0) >= 14);
  for (const [key,rows] of entries) {
    const [category,slug]=key.split("/");
    assert.equal(category,"pre-u");
    const archived=getArchiveResourceEntry(category,slug);
    assert.ok(archived,key);
    for (const row of rows) {
      assert.match(row.href,/^https:\/\/www\.cambridgeinternational\.org\/Images\//i);
      assert.equal(archived.resources.filter(item=>item.href===row.href).length,1);
    }
  }
});

test("Pearson Diploma materials go only under their verified pathways and named Principal Learning pages", async () => {
  const { default: diplomas }=await import("../src/lib/paperArchives/addons/verified-pearson-withdrawn-diploma.json");
  const { default: principals }=await import("../src/lib/paperArchives/addons/verified-pearson-withdrawn-principal-learning.json");
  const all=[...Object.entries(diplomas),...Object.entries(principals)];
  assert.equal(all.length,15);
  const pdfs=new Set<string>();
  for (const [route,rows] of all) {
    const [category,subject]=route.split("/");
    assert.ok(["14-19-diploma","principal-learning"].includes(category));
    const entry=getArchiveResourceEntry(category,subject);
    assert.ok(entry,route);
    for (const r of rows) {
      assert.match(r.href,/^https:\/\/qualifications\.pearson\.com\/content\/dam\/pdf\//);
      assert.equal(entry.resources.filter(o=>o.href===r.href).length,1);
      pdfs.add(r.href);
    }
  }
  assert.equal(pdfs.size,739);
});

test("Pearson withdrawn GCE links stay inside the exact England archive subject",async()=>{
  const { default: data } = await import("../src/lib/paperArchives/addons/verified-pearson-withdrawn-a-level.json");
  const unique=new Set<string>();
  for (const [path,rows] of Object.entries(data)) {
    const [category,subject]=path.split("/");
    const entry=getArchiveResourceEntry(category,subject);
    assert.ok(entry,path);
    for (const doc of rows){
      assert.match(doc.href,/^https:\/\/qualifications\.pearson\.com\/content\/dam\/pdf\//);
      assert.equal(entry.resources.filter(item=>item.href===doc.href).length,1,doc.href);
      unique.add(doc.href);
    }
  }
  assert.equal(Object.keys(data).length,10);
  assert.equal(unique.size,1619);
});
