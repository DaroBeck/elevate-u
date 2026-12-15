import assert from "node:assert/strict";
import test from "node:test";
import { learningChecklists } from "../src/lib/learningChecklist";
import { allSubjectsForLevel, examBoardsFor, levelLabels, slugify, type Level } from "../src/lib/subjects";

test("checklist follows exact variant and topic subdivisions", async () => {
  const biology = await learningChecklists("gcse","biology","aqa");
  assert.match(JSON.stringify(biology), /cell structure/i);
  assert.ok(biology.some(item => item.groups.some(g => g.rows.some(r => r.depth > 0))));
  const edexcel = await learningChecklists("igcse","chemistry","edexcel");
  assert.ok(edexcel.some(v => /modular/i.test(v.label)));
  assert.ok(edexcel.some(v => /linear/i.test(v.label)));
});

test("audit checklist coverage, depth and unique rating keys across every catalogue route", async () => {
  const missing:string[]=[];
  let routes=0, detailed=0, rows=0;
  for(const level of Object.keys(levelLabels) as Level[]) {
    for(const name of allSubjectsForLevel(level)) {
      for(const board of examBoardsFor(level,name)) {
        const path=`${level}/${slugify(name)}/${board.code}`;
        routes++;
        const variants=await learningChecklists(level,slugify(name),board.code);
        const all=variants.flatMap(v=>v.groups.flatMap(g=>g.rows));
        const unique=new Set(all.map(x=>x.key));
        assert.equal(unique.size,all.length,path);
        if (!all.length) missing.push(path);
        if(all.some(x=>x.depth>0)) detailed++;
        rows+=all.length;
      }
    }
  }
  console.log({routes,rows,detailed,missing});
  assert.ok(routes>1300);
});
