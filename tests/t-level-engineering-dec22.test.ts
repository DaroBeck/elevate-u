import { strict as assert } from "node:assert";
import { test } from "node:test";
import { getExactPastPapers } from "../src/lib/paperCatalog";
const board = "city-and-guilds";
const design = "t-level-design-and-development-for-engineering-and-manufacturing";
const maintenance = "t-level-maintenance-installation-and-repair-for-engineering-and-manufacturing";
const manufacturing = "t-level-engineering-manufacturing-processing-and-control";
const papers = (subject:string) => getExactPastPapers("level-3", subject, board)!;
test("the exact T Level course archives expose common Core papers and new companion documents", () => {
  for (const subject of [design, maintenance, manufacturing]) {
    const archive = papers(subject);
    assert.ok(archive);
    for (const session of ["Summer 2024", "Autumn 2024", "Summer 2025", "Autumn 2025", "Summer 2026"]) {
      const rows=archive.papers.filter(p => p.session === session && p.code === "8730-031");
      assert.equal(rows.length,1);
      assert.ok(rows[0].questionPaper);
      assert.ok(rows[0].extras?.some(r=>r.label==="Official formula sheet"));
    }
    assert.match(archive.papers.find(p=>p.session==="Summer 2026"&&p.code==="8730-032")?.markScheme??"",/mark-scheme/);
  }
});
test("MIR and EMPC reports and project grids stay on their exact pathways", () => {
  const m = papers(maintenance).collections ?? [], f = papers(manufacturing).collections ?? [];
  assert.equal(m.length,16); assert.equal(f.length,14);
  assert.ok(m.every(r=>/^8730-(?:12|033) |^MIR Practical/.test(r.label)));
  assert.ok(f.every(r=>/^8730-(?:13|034) /.test(r.label)));
  assert.ok(!(papers(design).collections ?? []).some(r=>/^8730-(?:12|033|13|034) /.test(r.label)));
});

test("additional pathways expose documents without editing the primary catalogue", async () => {
  const { tLevelSupplementalResources } = await import("../src/lib/tLevelSupplementalResources");
  assert.equal(tLevelSupplementalResources.length,7);
  for (const entry of tLevelSupplementalResources) {
    assert.ok(entry.docs.length > 3);
    assert.equal(new Set(entry.docs.map(d=>d.url)).size,entry.docs.length);
  }
});
