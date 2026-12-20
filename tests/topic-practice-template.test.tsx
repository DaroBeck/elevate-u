import { isOfficialResourceOnlyCourse } from "./official-resource-only-courses";
import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { TopicPracticeCatalogue } from "../src/components/topical/TopicPracticeCatalogue";
import { getCourseOverview } from "../src/lib/courseOverview";
import { buildBankOutline } from "../src/lib/questionBank";
import { getBankSpecificationDetails } from "../src/lib/questionBankSpecDetails";
import { allSubjectsForLevel, examBoardsFor, levelLabels, OTHER_SUBJECTS_LABEL, slugify } from "../src/lib/subjects";
import { fsmqPracticeMetadata } from "../src/lib/topicPracticeFsmq";

async function outline(level:string,subject:string,board:string) {
  return buildBankOutline(getCourseOverview(level,subject,board),level,subject,board,
    await getBankSpecificationDetails(level,subject,board));
}

test("every exact course renders a board-specific Topic Practice template without placeholder worksheets",async()=>{
  const routes=new Set<string>();
  for(const level of Object.keys(levelLabels) as (keyof typeof levelLabels)[]){
    for(const name of allSubjectsForLevel(level)){
      if(name===OTHER_SUBJECTS_LABEL)continue;
      for(const board of examBoardsFor(level,name)){
        const subject=slugify(name);
        const route=`${level}/${subject}/${board.code}`;
        if (isOfficialResourceOnlyCourse(route)) continue;
        const variants=await outline(level,subject,board.code);
        assert.ok(variants[0]?.groups.length,route);
        const html=renderToStaticMarkup(<TopicPracticeCatalogue outlines={variants} packs={[]}/>);
        assert.match(html,/Syllabus topics/,route);
        assert.match(html,/<summary\b/,route);
        assert.equal((html.match(/No worksheets published yet\./g)??[]).length,1,route);
        assert.doesNotMatch(html,/No worksheet yet|Download PDF|Worked solutions/,route);
        if(variants.length>1)assert.equal((html.match(/<option\b/g)??[]).length,variants.length,route);
        routes.add(route);
      }
    }
  }
  assert.ok(routes.size>=1414);
  console.log(`Topic Practice template rendered for ${routes.size} exact course routes`);
});

test("the FSMQ catalogue groups worksheet and exam documents with their own worked solutions",async()=>{
  const variants=await outline("level-3","additional-maths","ocr");
  const html=renderToStaticMarkup(<TopicPracticeCatalogue outlines={variants} packs={fsmqPracticeMetadata}/>);
  assert.match(html,/aria-label="Worksheet worked solutions: Simplifying algebraic fractions"/);
  assert.match(html,/aria-label="Exam-style worked solutions: Simplifying algebraic fractions"/);
  assert.match(html,/No worksheet yet/);
  assert.doesNotMatch(html,/No worksheets published yet|Pilot:/);
});


test("each pack has an initially collapsed preview immediately below its own controls",async()=>{
  const variants=await outline("level-3","additional-maths","ocr");
  const html=renderToStaticMarkup(<TopicPracticeCatalogue outlines={variants} packs={fsmqPracticeMetadata}/>);
  for(const pack of fsmqPracticeMetadata){
    const controlled=new RegExp('aria-expanded="false" aria-controls="([^"]+-'+pack.key+')"','g');
    const controls=[...html.matchAll(controlled)];
    assert.equal(controls.length,4,pack.key);
    const id=controls[0][1];
    const rowEnd=html.indexOf("</li>",controls[0].index);
    for(const control of controls) assert.ok(control.index<rowEnd,pack.key);
    const preview=html.indexOf('id="'+id+'" hidden=""',controls.at(-1)!.index);
    assert.ok(preview>0 && preview<rowEnd,pack.key+" preview is inside its pack");
  }
  assert.doesNotMatch(html,/Loading PDF|Download PDF|Back to topics/);
});
