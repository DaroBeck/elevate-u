import assert from "node:assert/strict";
import test from "node:test";
import backfill from "../src/lib/paperArchives/addons/pearson-gcse-pre-reform-publisher-backfill.json";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import type { PastPaper } from "../src/lib/pastPapers";
import { examBoardsFor, resolveSubjectForLevel } from "../src/lib/subjects";

const fields = ["questionPaper", "markScheme", "examinerReport"] as const;
const identity = (p: PastPaper) => `${p.session}|${p.code?.replace(/[^a-z0-9]/gi,"").toUpperCase()}`;

test("verified pre-reform PDFs are visible on their exact active Edexcel subject archives", () => {
  const urls = new Set<string>();
  for (const [key, rows] of Object.entries(backfill as Record<string, PastPaper[]>)) {
    const [level, slug, board] = key.split("/");
    assert.equal(level,"gcse");
    const subject = resolveSubjectForLevel("gcse",slug);
    assert.ok(subject, key);
    assert.ok(examBoardsFor("gcse",subject).some(option=>option.code===board),key);
    const catalogue = getExactPastPapers(level,slug,board);
    assert.ok(catalogue,key);
    const seen = new Set<string>();
    for (const row of rows) {
      assert.equal(row.legacy,true);
      assert.ok(!row.modified && (!row.kind || row.kind==="past"));
      assert.ok(row.year<2020 && row.year>=2009);
      assert.match(row.session,new RegExp(`^(January|March|May|June|October|November|December) ${row.year}$`));
      const id=identity(row);
      assert.ok(!seen.has(id),`${key} ${id}`);
      seen.add(id);
      const matches: PastPaper[]=catalogue.papers.filter(p=>p.legacy && !p.modified && identity(p)===id);
      assert.equal(matches.length,1,`${key} ${id}`);
      assert.ok(matches[0].questionPaper,`${key} ${id} companion without question paper`);
      for (const field of fields) {
        const url=row[field];
        if (!url) continue;
        assert.match(url,/^https:\/\/qualifications\.pearson\.com\/content\/dam\/pdf\/gcse\/.+\.pdf$/i);
        assert.ok(!urls.has(url),url);
        urls.add(url);
        assert.equal(matches[0][field],url,`${key} ${id} ${field}`);
      }
    }
  }
  assert.ok(urls.size >= 100,"A substantive verified tranche must be present");
});
