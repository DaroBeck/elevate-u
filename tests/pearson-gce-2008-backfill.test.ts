import assert from "node:assert/strict";
import { test } from "node:test";
import documents from "../src/lib/paperArchives/addons/pearson-gce-2008-publisher-backfill.json";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import type { PastPaper } from "../src/lib/pastPapers";

test("early Pearson GCE documents only appear on their corresponding exact legacy domestic courses", () => {
  const urls = new Set<string>();
  const norm = (code: string) => code.replace(/[^A-Z0-9]/g,"");
  for (const [route, papers] of Object.entries(documents)) {
    const [level, subject, board] = route.split("/");
    assert.ok(level === "as-level" || level === "a-level");
    assert.equal(board, "edexcel");
    const archive = getExactPastPapers(level, subject, board)?.papers ?? [];
    for (const row of papers as PastPaper[]) {
      assert.equal(row.legacy,true);
      assert.match(row.code ?? "", /^6[A-Z]{2}0[1-6]\/(?:\d{2}|[A-F])$/);
      assert.match(row.session,/^(January|June|November) 20(?:0[89]|1[0-8])$/);
      const exact = archive.filter(p => p.legacy && p.session === row.session && norm(p.code ?? "") === norm(row.code ?? ""));
      assert.equal(exact.length,1,[route,row.session,row.code].join(" "));
      for (const role of ["questionPaper","markScheme","examinerReport"] as const) {
        if (!row[role]) continue;
        assert.equal(exact[0][role],row[role],[route,row.session,row.code,role].join(" "));
        assert.match(row[role],/^https:\/\/qualifications\.pearson\.com\/content\/dam\/pdf\//);
        assert.ok(!urls.has(row[role]),row[role]);
        urls.add(row[role]);
      }
    }
  }
  assert.equal(urls.size, 621);
});
