import { strict as assert } from "node:assert";
import { test } from "node:test";
import igcse from "../src/lib/paperArchives/addons/pearson-international-igcse-dec22.json";
import as from "../src/lib/paperArchives/addons/pearson-international-as-level-dec22.json";
import a from "../src/lib/paperArchives/addons/pearson-international-a-level-dec22.json";
import olderSpecs from "../src/lib/paperArchives/addons/pearson-international-legacy-specs-dec22.json";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import { getSpecificationDocs } from "../src/lib/specifications";
import type { SubjectPastPapers } from "../src/lib/pastPapers";
import { examBoardsFor, resolveSubjectForLevel, type Level } from "../src/lib/subjects";

function files(archive: SubjectPastPapers) {
  return new Set([...archive.papers.flatMap(p=>[p.questionPaper,p.markScheme,p.examinerReport]), ...(archive.collections??[]).map(x=>x.url)].filter(Boolean));
}
test("international archive backfill is on the exact live course routes and retains official companions", () => {
 const resources = {...igcse,...as,...a} as Readonly<Record<string,SubjectPastPapers>>;
 assert.equal(Object.keys(resources).length,44);
 for(const [route, wanted] of Object.entries(resources)){
  const [level,subject,board] = route.split("/");
  const course=resolveSubjectForLevel(level as Level,subject);
  assert.ok(course && examBoardsFor(level as Level,course).some(b=>b.code===board), route);
  const archive=getExactPastPapers(level,subject,board);
  assert.ok(archive,route);
  const realised=files(archive);
  for(const doc of files(wanted))assert.ok(realised.has(doc),route+" "+doc);
 }
 const old = getExactPastPapers("as-level","mathematics","edexcel-ial")!;
 assert.ok(old.papers.some(p=>p.code==="WMA01/01"&&p.legacy&&Boolean(p.questionPaper)));
 const history = getExactPastPapers("as-level","history","edexcel-ial")!;
 assert.ok(history.papers.some(p=>p.code==="WHI01/1B"&&!p.legacy&&Boolean(p.questionPaper)));
});
test("earlier Pearson specifications coexist with their current qualification documents", () => {
 const unique = new Set<string>();
 for (const [route,docs] of Object.entries(olderSpecs)) {
   const [l,s,b] = route.split("/");
   const available = getSpecificationDocs(l,s,b);
   assert.ok(available.some(x=>!docs.some(d=>d.url===x.url)),route+" lost its modern specification");
   for (const doc of docs) {
     unique.add(doc.url);
     assert.ok(available.some(d=>d.url===doc.url),doc.url);
   }
 }
 assert.equal(unique.size,10);
});
