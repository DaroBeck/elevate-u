import assert from "node:assert/strict";
import test from "node:test";
import { otherQualificationMenus } from "../src/lib/otherQualificationMenu";
import { otherDropdown } from "../src/lib/navigation";
import { addedQualifications, deferredQualifications } from "../src/lib/qualificationAdditions";
import { appliedFamily } from "../src/lib/qualificationFamilies";
import { getSpecificationDocs } from "../src/lib/specifications";
import { allSubjectsForLevel, examBoardsFor, resolveSubjectForLevel, slugify } from "../src/lib/subjects";

test("Other opens separate directories without changing existing course routes", () => {
  assert.deepEqual(otherDropdown.slice(0,4).map(item => item.href), ["/level-2", "/level-3", "/t-levels", "/btecs"]);
  const suites = addedQualifications.filter(row => appliedFamily(row.subject));
  assert.ok(suites.filter(row => appliedFamily(row.subject) === "t-levels").length === 13);
  assert.ok(suites.filter(row => appliedFamily(row.subject) === "btecs").length === 9);
  for (const row of suites) {
    if (row.level !== "level-2" && row.level !== "level-3") continue;
    const slug = slugify(row.subject);
    assert.equal(resolveSubjectForLevel(row.level, slug), row.subject);
    assert.ok(examBoardsFor(row.level, row.subject).some(board => board.code === row.board.code), row.subject);
    assert.ok(getSpecificationDocs(row.level, slug, row.board.code).length, row.subject);
  }
});

test("Gaelic-medium and Welsh-medium first-language courses are out of current browse", () => {
  for (const level of ["national-5", "higher", "advanced-higher"] as const) {
    assert.equal(resolveSubjectForLevel(level, "gaidhlig"), undefined);
    assert.ok(allSubjectsForLevel(level).includes("Gaelic (Learners)"));
  }
  assert.equal(resolveSubjectForLevel("gcse", "cymraeg-language-and-literature"), undefined);
  assert.equal(resolveSubjectForLevel("gcse", "welsh-literature"), undefined);
  assert.equal(resolveSubjectForLevel("gcse", "core-cymraeg"), "Core Cymraeg");
});

test("new English-medium listings have exact routes and official specification links", () => {
  assert.ok(resolveSubjectForLevel("igcse", "american-history-us"));
  for (const row of addedQualifications.filter(row => row.level === "level-2" && /functional skills/i.test(row.subject))) {
    const slug = slugify(row.subject);
    assert.ok(resolveSubjectForLevel("level-2", slug));
    assert.ok(getSpecificationDocs("level-2", slug, row.board.code).length);
  }
});

test("the curated lists hide paused awards but preserve their source rows", () => {
  assert.ok(deferredQualifications.some(row => row.board.code === "ual"));
  assert.ok(deferredQualifications.some(row => row.subject === "Business" && row.board.code === "wjec"));
  assert.ok(deferredQualifications.some(row => row.subject === "Applied General Business" && row.board.code === "aqa"));
  for (const row of deferredQualifications) {
    if (row.level !== "level-2" && row.level !== "level-3") continue;
    assert.ok(!examBoardsFor(row.level,row.subject).some(board=>board.code===row.board.code));
    assert.ok(row.docs.length);
  }
  for (const [level,subject,board] of [
    ["level-2","Further Maths","aqa"],["level-2","Additional Maths","wjec"],
    ["level-2","Functional Skills Mathematics","edexcel"],["level-2","Sport Science","ocr"],
    ["level-3","Additional Maths","ocr"],["level-3","Criminology","wjec"],
    ["level-3","Extended Project","aqa"],["level-3","Core Maths","aqa"],
    ["level-3","Applied Science","ocr"],["gcse","Business","aqa"],["a-level","Business","aqa"],
  ] as const) assert.ok(examBoardsFor(level,subject).some(item=>item.code===board), subject);
});


test("Level 3 follows the requested list and order, with Sport in its own BTEC directory", () => {
  assert.deepEqual(allSubjectsForLevel("level-3").filter(subject => !appliedFamily(subject)), [
    "Additional Maths", "Core Maths B (MEI)", "Criminology", "Extended Project",
    "Medical Science", "Sport", "Core Maths", "Health and Social Care",
    "Engineering", "Human Biology", "Applied Science", "Applied General Science", "AEA Mathematics",
  ]);
  assert.ok(examBoardsFor("level-3", "Sport").some(board => board.code === "wjec"));
  assert.ok(examBoardsFor("level-3", "BTEC Sport (National 2016)").some(board => board.code === "edexcel"));
  for (const slug of ["advanced-skills-baccalaureate-wales", "food-science-and-nutrition",
    "computing-application-development", "it-data-analytics", "cyber-security-and-networks", "childcare",
    "btec-business-national-2016", "btec-computing-national-aaq"]) {
    assert.equal(resolveSubjectForLevel("level-3", slug), undefined, slug);
  }
});

test("Level 2 keeps maths, Functional Skills, applied STEM and sport without niche awards", () => {
  for (const subject of ["Further Maths", "Additional Maths", "Extended Mathematics",
    "Functional Skills Mathematics", "Functional Skills English", "Engineering Design",
    "Sport Studies", "Sport and Coaching Principles", "BTEC Sport (Tech Award)"]) {
    assert.equal(resolveSubjectForLevel("level-2", slugify(subject)), subject);
  }
  for (const subject of ["Creative iMedia", "IT", "ICT", "Child Development", "Enterprise and Marketing",
    "Business and Enterprise (Technical Award)", "Food and Cookery (Technical Award)", "Skills Challenge Certificate",
    "Additional Core Cymraeg", "Performing Arts", "Hospitality and Catering", "BTEC Enterprise (Tech Award)"]) {
    assert.equal(resolveSubjectForLevel("level-2", slugify(subject)), undefined, subject);
  }
});

test("Other expands both applied families and opens exact course pages", () => {
  const tLevels = otherQualificationMenus["/t-levels"]!;
  const btecs = otherQualificationMenus["/btecs"]!;
  assert.equal(tLevels.length, 8);
  assert.equal(btecs.length, 9);
  assert.ok(tLevels.some(course => course.href === "/level-3/t-level-health/edexcel"));
  assert.ok(btecs.some(course => course.href === "/level-2/btec-health-and-social-care-tech-award/edexcel"));
  assert.ok(btecs.some(course => course.href === "/level-3/btec-sport-national-2016/edexcel"));
  assert.ok(!tLevels.some(course => course.href.includes("legacy-cohort")));
  assert.ok(!otherQualificationMenus["/level-2"]!.some(course => course.href.includes("/btec-")));
  assert.ok(!otherQualificationMenus["/level-3"]!.some(course => /\/(t-level-|btec-)/.test(course.href)));
  assert.equal(new Set([...tLevels, ...btecs].map(course => course.href)).size, 17);
  for (const link of [...tLevels, ...btecs]) {
    const [, level, slug, board] = link.href.split("/");
    assert.ok(level === "level-2" || level === "level-3");
    const subject = resolveSubjectForLevel(level, slug);
    assert.ok(subject, link.href);
    assert.ok(examBoardsFor(level, subject).some(item => item.code === board), link.href);
  }
  assert.equal(resolveSubjectForLevel("level-3", "t-level-finance"), undefined);
  assert.ok(getSpecificationDocs("level-3", "t-level-finance", "edexcel").length);
});
