import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { getArchiveResourceEntry, isArchiveQuestionPaper } from "../src/lib/withdrawnQualificationResources";
import type { ArchiveResource } from "../src/lib/withdrawnQualificationCatalogue";

const directory=path.join(process.cwd(),"src/lib/paperArchives/addons");
const files=readdirSync(directory).filter(f=>/^pearson-(?:international-supplement|official-companions)-dec24-\d+\.json$/.test(f));

test("exact international legacy supplements and official companions keep distinct assessment types",()=>{
  assert.ok(files.length>=2);
  const seen=new Set<string>();
  for(const file of files){
    const data=JSON.parse(readFileSync(path.join(directory,file),"utf8")) as Record<string,ArchiveResource[]>;
    for(const [key,docs] of Object.entries(data)){
      const [category,subject]=key.split("/");
      const entry=getArchiveResourceEntry(category,subject);
      assert.ok(entry,key);
      for(const doc of docs){
        const url=new URL(doc.href);
        assert.equal(url.hostname,"qualifications.pearson.com");
        assert.match(decodeURIComponent(url.pathname),/^\/content\/dam\/pdf\/.*\.(pdf|zip|mp3)$/i);
        assert.doesNotMatch(url.pathname,/\/secure\//i);
        const normalized=decodeURIComponent(doc.href).toLowerCase();
        assert.ok(!seen.has(normalized),doc.href);
        seen.add(normalized);
        assert.ok(entry.resources.some(resource=>resource.href===doc.href),doc.href);
        if(/Listening audio companion|Paper insert or companion|Marked exemplar|Coursework exemplar|Exam exemplar|Student work and commentary|Raw marks to UMS conversion|Grade boundaries|Examiner feedback|Moderator report/i.test(doc.label.split(" · ")[1]))
          assert.ok(!isArchiveQuestionPaper(doc),doc.label);
        if(url.pathname.toLowerCase().endsWith(".mp3")){
          assert.match(doc.label,/Listening audio companion/);
          assert.doesNotMatch(key,/music|drama/);
          assert.ok(!isArchiveQuestionPaper(doc));
        }
        if(url.pathname.toLowerCase().endsWith(".zip"))assert.ok(!isArchiveQuestionPaper(doc));
      }
    }
  }
});
