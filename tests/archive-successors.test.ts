import assert from "node:assert/strict";
import test from "node:test";
import { archivedQualificationSuccessor as successor } from "../src/lib/withdrawnQualificationSuccessors";
import { archiveResourceCollections, archiveSubjectKey } from "../src/lib/withdrawnQualificationResources";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "../src/lib/subjects";

test("archive links distinguish replacements, pathways and suggested alternatives", () => {
  assert.equal(successor("ap", "ap-physics-b")?.options.length, 2);
  assert.equal(successor("gcse-england", "catering")?.kind, "replacement");
  assert.equal(successor("ib-diploma", "information-technology-in-a-global-society-itgs")?.options.length, 2);
  assert.equal(successor("ib-diploma", "mathematical-studies")?.kind, "pathway");
  assert.equal(successor("cambridge-international", "igcse-physical-science")?.kind, "alternative");
  assert.match(successor("scottish-standard-grade", "biology")?.detail ?? "", /National 5 replaced Credit.*individual subjects may not have continued/);
  assert.equal(successor("domestic-o-level", "physics")?.options[0].href, "/gcse/physics/aqa");
  assert.equal(successor("cse", "mathematics")?.options[0].href, "/gcse/mathematics/aqa");
  assert.equal(successor("pre-u", "mathematics"), undefined);
  assert.equal(successor("fsmq", "foundations-of-advanced-mathematics-mei"), undefined);
  assert.equal(successor("gcse-england", "information-and-communication-technology"), undefined);
  assert.equal(successor("toString", "toString"), undefined);
});

test("every successor shown in the directory has a primary source and valid destination", () => {
  let displayed = 0;
  const directReplacements = new Set<string>();
  for (const group of archiveResourceCollections) {
    for (const subject of group.records) {
      const key = archiveSubjectKey(subject);
      const result = successor(group.id, key);
      if (!result) continue;
      displayed++;
      if (result.kind === "replacement") directReplacements.add(`${group.id}/${key}`);
      assert.ok(result.source.href.startsWith("https://"), key);
      assert.ok(result.options.length, key);
      for (const { href } of result.options) {
        if (href.startsWith("https://")) continue;
        assert.ok(href.startsWith("/") && !href.startsWith("//"), href);
        const [_, level, slug, board] = href.split("/") as [string, Level, string | undefined, string | undefined];
        assert.ok(Object.hasOwn(levelLabels, level), href);
        if (!slug) continue;
        const subjectName = resolveSubjectForLevel(level, slug);
        assert.ok(subjectName, href);
        assert.ok(examBoardsFor(level, subjectName).some(option => option.code === board), href);
      }
    }
  }
  assert.ok(displayed > 100);
  assert.equal(directReplacements.size, 12);
});
