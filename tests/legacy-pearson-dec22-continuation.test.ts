import assert from "node:assert/strict";
import test from "node:test";
import examMaterials from "../src/lib/paperArchives/addons/legacy-pearson-dec22-exams.json";
import btec from "../src/lib/paperArchives/addons/legacy-pearson-dec22-btec.json";
import records from "../src/lib/paperArchives/addons/legacy-pearson-dec22-subjects.json";
import {archiveDirectoryEntries,archiveSubjectKey,getArchiveResourceEntry,isArchiveQuestionPaper} from "../src/lib/withdrawnQualificationResources";
test("additional legacy Edexcel assessment materials are visible on their exact historical course",()=>{
  const seen=new Set<string>();
  for(const [route,docs] of Object.entries({...examMaterials,...btec})){
    const [category,subject]=route.split("/");
    const entry=getArchiveResourceEntry(category,subject);
    assert.ok(entry,route);
    for(const doc of docs){
      assert.match(doc.href,/^https:\/\/qualifications\.pearson\.com\/.+\.pdf$/i);
      assert.ok(!seen.has(doc.href),doc.href);
      seen.add(doc.href);
      assert.ok(entry.resources.some(v=>v.href===doc.href),doc.href);
      if(/Pearson · (?:Examiner report|Mark scheme|Moderator report|Exemplar material|Exemplification booklet|Resource booklet|Advance information and pre release material|Pre release material|Marking guidelines|Assessment grid) ·/i.test(doc.label)) assert.equal(isArchiveQuestionPaper(doc),false,doc.label);
    }
  }
  assert.ok(seen.size>=9);
});
test("eleven exact superseded specifications form separate archive subjects without replacing current qualifications",()=>{
  const directory=archiveDirectoryEntries();
  let count=0;
  for(const [category,subjects] of Object.entries(records)){
    assert.equal(directory.filter(g=>g.id===category).length,1);
    for(const record of subjects){
      const subject=archiveSubjectKey(record);
      const entry=getArchiveResourceEntry(category,subject);
      assert.equal(entry?.group.classification,"superseded-specification");
      assert.equal(entry?.record.code,record.code);
      assert.ok(entry?.resources.some(r=>r.href===record.resources[0].href),record.title);
      assert.equal(directory.find(g=>g.id===category)?.records.filter(r=>r.subject===subject).length,1);
      count++;
    }
  }
  assert.equal(count,11);
});
