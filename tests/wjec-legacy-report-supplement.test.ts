import assert from "node:assert/strict";
import {test} from "node:test";
import supplement from "../src/lib/paperArchives/addons/wjec-gcse-legacy-reports.json";
import {getExactPastPapers} from "../src/lib/paperCatalog";
import type {PastPaper} from "../src/lib/pastPapers";

test("the verified WJEC examiner reports attach to exact legacy courses without adding questions",()=>{
  const reports=new Set<string>();
  for (const [path,data] of Object.entries(supplement)){
    const [level,subject,board]=path.split("/");
    const archive=getExactPastPapers(level,subject,board);
    assert.ok(archive,path);
    for (const row of data.papers){
      const found: PastPaper[]=archive.papers.filter(item=>item.legacy&&item.session===row.session && item.examinerReport===row.examinerReport && (!("questionPaper" in row)||item.questionPaper===row.questionPaper));
      assert.equal(found.length,1,path+": "+row.session);
      assert.equal(Boolean(found[0].questionPaper),"questionPaper" in row);
      reports.add(row.examinerReport);
    }
  }
  assert.equal(reports.size,5);
});
