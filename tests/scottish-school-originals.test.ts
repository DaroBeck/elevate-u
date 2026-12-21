import assert from "node:assert/strict";
import test from "node:test";
import { getExactPastPapers } from "../src/lib/paperCatalog";
import data from "../src/lib/paperArchives/addons/scottish-school-originals.json";

test("school archives supplement exact Scottish courses without replacing public modern papers", () => {
  assert.equal(Object.keys(data).length, 12);
  const maths = getExactPastPapers("national-5","mathematics","sqa")!.papers;
  for (const year of [2014,2015,2016,2017,2018,2019]) {
    assert.ok(maths.some(p => p.year === year && p.questionPaper && p.markScheme), String(year));
  }
  assert.ok(maths.some(p => p.year === 2025 && p.questionPaper?.startsWith("https://www.sqa.org.uk/")));
  const higher = getExactPastPapers("higher","mathematics","sqa")!.papers;
  assert.ok(higher.some(p => p.year === 2015 && p.title.includes("Pre-CfE")));
  const physics = getExactPastPapers("higher","physics","sqa")!.papers;
  assert.ok(physics.some(p => p.year === 2019 && p.questionPaper && p.markScheme));
  const n5Physics = getExactPastPapers("national-5","physics","sqa")!.papers;
  assert.ok(n5Physics.some(p => p.year === 2014 && p.questionPaper && p.markScheme));
  assert.ok(higher.some(p => p.year === 2019 && p.questionPaper?.includes("larkhall") && p.markScheme));
  const links = Object.values(data).flatMap(course => course.papers.flatMap(p => Object.entries(p).flatMap(([k,v]) =>
    (k === "questionPaper" || k === "markScheme") && typeof v === "string" ? [v] : [])));
  assert.equal(new Set(links).size, 110);
  assert.ok(links.every(url => new URL(url).protocol === "https:"));
});
