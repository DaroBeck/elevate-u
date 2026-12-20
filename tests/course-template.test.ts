import { isOfficialResourceOnlyCourse } from "./official-resource-only-courses";
import assert from "node:assert/strict";
import test from "node:test";
import { getCourseOverview } from "../src/lib/courseOverview";
import { courseTemplateFromSyllabus } from "../src/lib/courseTemplate";
import { buildBankOutline } from "../src/lib/questionBank";
import { getBankSpecificationDetails } from "../src/lib/questionBankSpecDetails";
import { flattenCourseLessons } from "../src/lib/course";
import { allSubjectsForLevel, examBoardsFor, levelLabels, OTHER_SUBJECTS_LABEL, slugify } from "../src/lib/subjects";

test("every exact course has a syllabus-based template, not fabricated lessons", async () => {
  const audited = new Set<string>();
  for (const level of Object.keys(levelLabels) as (keyof typeof levelLabels)[]) {
    for (const name of allSubjectsForLevel(level)) {
      if (name === OTHER_SUBJECTS_LABEL) continue;
      const subject = slugify(name);
      for (const { code:board } of examBoardsFor(level,name)) {
        const route = `${level}/${subject}/${board}`;
        if (isOfficialResourceOnlyCourse(route)) continue;
        const template = courseTemplateFromSyllabus(buildBankOutline(getCourseOverview(level, subject, board), level, subject, board,
          await getBankSpecificationDetails(level, subject, board)));
        assert.ok(template.course.topics.length, route);
        assert.equal(flattenCourseLessons(template.course).length, 0, route);
        const ids=template.course.topics.flatMap(section=>[section.id,...section.subtopics.map(chapter=>chapter.id)]);
        assert.equal(new Set(ids).size, ids.length, route+" IDs");
        for (const section of template.course.topics) {
          assert.ok(section.title.trim(), route);
          assert.ok(section.subtopics.length, route);
          assert.ok(section.subtopics.every(chapter=>!!chapter.title.trim()),route+" chapter titles");
        }
        audited.add(route);
      }
    }
  }
  assert.ok(audited.size >= 1414);
  console.log(`Full Course templates verified for ${audited.size} exact course routes`);
});

test("alternative specifications are kept separate and keep nested skills", () => {
  const { course, syllabus } = courseTemplateFromSyllabus([
    {id:"route-1",label:"Linear",groups:[{id:"1",title:"Algebra",topics:[
      {id:"quadratics",title:"Quadratics",children:[{id:"formula",title:"Quadratic formula"}]},
    ]}]},
    {id:"route-2",label:"Modular",groups:[{id:"1",title:"Equations",topics:[{id:"quadratics",title:"Quadratics"}]}]},
  ]);
  assert.deepEqual(course.topics.map(group=>group.title),["Linear · Algebra","Modular · Equations"]);
  const [first,second]=course.topics.map(group=>group.subtopics[0].id);
  assert.notEqual(first,second);
  assert.deepEqual(syllabus[first],[{title:"Quadratic formula",children:[]}]);
  assert.equal(syllabus[second],undefined);
});
