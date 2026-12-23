import test from "node:test";
import assert from "node:assert/strict";
import { apBrowseGroups, ibBrowseGroups, appliedBrowseGroup } from "../src/lib/qualificationBrowseGroups";
import { apSubjects, ibGroups, ibLevelsFor, slugify } from "../src/lib/subjects";
import { groupedOtherCourses, otherQualificationMenus } from "../src/lib/otherQualificationMenu";
import { filterHeaderGroups } from "../src/lib/headerMenuSearch";

test("AP categories preserve the complete exact catalogue once, with maths, computing, history and politics separated", () => {
  const actual = apBrowseGroups.flatMap(group => group.subjects);
  assert.equal(actual.length, new Set(actual).size);
  assert.deepEqual(actual.slice().sort(), [...new Set(apSubjects)].sort());
  assert.ok(apBrowseGroups.find(group => group.name === "Mathematics")?.subjects.includes("AP Calculus BC"));
  assert.ok(apBrowseGroups.find(group => group.name === "Computing & technology")?.subjects.includes("AP Computer Science A"));
  assert.ok(apBrowseGroups.find(group => group.name === "Government & politics")?.subjects.includes("AP United States Government and Politics"));
});
test("IB has six subject groups, the core, and specialist courses; language sections belong to their correct group", () => {
  const groups = ibBrowseGroups();
  assert.equal(groups.length, 8);
  assert.equal(groups[6].name, "DP Core");
  assert.equal(groups[0].sections.length, 3);
  assert.equal(groups[1].sections.length, 3);
  assert.ok(groups[0].sections.some(s => s.subjects.includes("English A Literature")));
  assert.ok(groups[1].sections.some(s => s.subjects.includes("French B")));
  const expected = new Set(ibGroups.flatMap(g => g.subjects.flatMap(s => ibLevelsFor(s.name).map(b => `/ib/${slugify(s.name)}/${b.code}`))));
  const actual = groups.flatMap(group => group.sections.flatMap(s => s.subjects.flatMap(name => ibLevelsFor(name).map(b => `/ib/${slugify(name)}/${b.code}`))));
  assert.equal(actual.length, new Set(actual).size);
  assert.deepEqual(new Set(actual), expected);
});
test("named language search can match its section as well as an exact subject and level", () => {
  const groups = [{key:"g1",label:"Language & Literature",entries:[{label:"English A Literature",section:"Language A — Literature",links:[{label:"SL",href:"/ib/english-a-literature/sl"},{label:"HL",href:"/ib/english-a-literature/hl"}]}]}];
  const result = filterHeaderGroups(groups, "English HL");
  assert.equal(result[0].entries[0].section,"Language A — Literature");
  assert.deepEqual(result[0].entries[0].links,[groups[0].entries[0].links[1]]);
});
test("applied groups retain every exact current route with separate BTEC levels/versions and T Level sectors", () => {
  for (const href of ["/t-levels","/btecs"]) {
    const courses=otherQualificationMenus[href]!;
    const groups=groupedOtherCourses(href,courses);
    assert.deepEqual(groups.flatMap(g=>g.entries.map(c=>c.href)).sort(),courses.map(c=>c.href).sort());
    assert.ok(groups.length>=3);
    assert.ok(groups.every(g=>g.label && g.entries.length));
  }
  assert.equal(appliedBrowseGroup("btecs","BTEC Sport (Tech Award)","level-2"),"Level 2 · Tech Awards");
  assert.equal(appliedBrowseGroup("btecs","BTEC Applied Science (National AAQ)","level-3"),"Level 3 · Nationals (AAQ)");
  assert.equal(appliedBrowseGroup("btecs","BTEC Applied Science (National 2016)","level-3"),"Level 3 · Nationals (2016)");
  assert.equal(appliedBrowseGroup("t-levels","T Level: Science (legacy cohort)","level-3"),"Health, Science & Animal Care");
});
