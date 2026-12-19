import assert from "node:assert/strict";
import { test } from "node:test";
import data from "../src/lib/paperArchives/addons/pearson-gcse-international-legacy.json";
import { getExactPastPapers,getPastPapers } from "../src/lib/paperCatalog";
import type { PastPaper } from "../src/lib/pastPapers";

test("Pearson's early public papers are legacy and attach to the exact archived component",()=>{
  const links=new Set<string>();
  for(const [path,rows] of Object.entries(data)){
    const [level,subject,board]=path.split("/");
    const exact=getExactPastPapers(level,subject,board);
    assert.ok(exact,path);
    for(const row of rows){
      assert.equal(row.legacy,true);
      assert.ok(row.year<2020);
      const match: PastPaper[]=exact.papers.filter(p=>p.session===row.session&&p.code===row.code);
      assert.equal(match.length,1,`${path} ${row.session} ${row.code}`);
      if(!("questionPaper" in row))continue;
      assert.match(row.questionPaper,/^https:\/\/qualifications\.pearson\.com\/content\/dam\/pdf\//);
      assert.equal(match[0].questionPaper,row.questionPaper);
      links.add(row.questionPaper);
      if(level==="as-level") assert.equal(getPastPapers("a-level",subject,board)?.papers.filter(p=>p.questionPaper===row.questionPaper).length,1);
      if(level==="as-level") assert.equal(match[0].qualificationLevel,"as-level");
    }
  }
  assert.equal(links.size,37);
});
