import { isOfficialResourceOnlyCourse } from "./official-resource-only-courses";
import assert from "node:assert/strict";
import { test } from "node:test";
import data from "../src/lib/examRunway2027.json";
import { emptyRunway, mergeRunway, type BoardExam } from "../src/lib/examRunway";
import { aqaLiteraturePath, applyExamRoutesToRunway, examRoutePaperCodes, meiAPath, meiASPath, meiRouteKind, paperMatchesExamRoute, parseExamRoutes, type SavedExamRoute } from "../src/lib/myExamRoute";
import { routeVariants } from "../src/lib/myExamRouteCatalogue";
import { getPastPapers } from "../src/lib/paperCatalog";
import { exactCoverageCourses } from "../src/lib/courseCoverageCatalogue";
import { getCourseOverview } from "../src/lib/courseOverview";

const fixture:SavedExamRoute={version:1,variant:"h645",papers:["Y431","Y434","Y435"],choices:{}};

test("OCR MEI paper choices enforce published combinations and handle extra valid options",()=>{
  assert.equal(meiRouteKind(meiAPath,["Y421","Y432"]),"Route A");
  assert.equal(meiRouteKind(meiAPath,["Y422","Y431","Y434"]),"Route B");
  assert.equal(meiRouteKind(meiAPath,fixture.papers),"Route C");
  assert.equal(meiRouteKind(meiAPath,["Y421","Y431","Y432"]),undefined);
  assert.equal(meiRouteKind(meiAPath,["Y421","Y422","Y434"]),undefined);
  assert.equal(meiRouteKind(meiAPath,["Y431","Y434","Y434"]),undefined);
  assert.equal(meiRouteKind(meiASPath,["Y411","Y413"]),"AS Level route");
  assert.equal(meiRouteKind(meiASPath,["Y411","Y420"]),undefined);
  assert.equal(examRoutePaperCodes(meiASPath,fixture),undefined);
});

test("current route archive filter matches exact paper codes and keeps the full archive available",()=>{
  const codes=examRoutePaperCodes(meiAPath,fixture)!;
  assert.deepEqual([...codes],["Y420","Y431","Y434","Y435"]);
  assert.ok(paperMatchesExamRoute({code:" y420 ",qualificationLevel:"a-level"},meiAPath,codes));
  assert.ok(!paperMatchesExamRoute({code:"Y420",qualificationLevel:"as-level"},meiAPath,codes));
  assert.ok(!paperMatchesExamRoute({code:"Y420",legacy:true},meiAPath,codes));
  assert.ok(!paperMatchesExamRoute({code:"Y421"},meiAPath,codes));
  assert.ok(!paperMatchesExamRoute({code:"OCR-Y431"},meiAPath,codes));
  assert.ok(paperMatchesExamRoute({code:"Y431/01"},meiAPath,codes));
  const archive=getPastPapers("a-level","further-mathematics","ocr-b")!.papers;
  const selected=archive.filter(p=>paperMatchesExamRoute(p,meiAPath,codes));
  assert.ok(selected.length>0&&selected.length<archive.length);
  assert.deepEqual(new Set(selected.map(p=>p.code)),new Set(["Y420/01","Y431/01","Y434/01","Y435/01"]));
});

test("Runway applies a saved exact route without changing personal dates, prep or previously hidden rows",()=>{
  const rows=data.exams as BoardExam[];
  const hidden=rows.find(r=>r.subjectPath===meiAPath&&r.codes.includes("Y434"))!;
  const edited=rows.find(r=>r.subjectPath===meiAPath&&r.codes.includes("Y435"))!;
  const unselected=rows.find(r=>r.subjectPath===meiAPath&&r.codes.includes("Y421"))!;
  const manual={id:"my-mock",title:"Mock",date:"2027-02-01",time:"15:00",done:[]};
  const overrides=[{id:edited.id,title:edited.title,date:"2027-07-09",time:"10:15",detailsEdited:true,done:["topics"]}];
  const state={...emptyRunway,selected:[unselected.id],hidden:[hidden.id],manual:[manual],overrides};
  const filtered=applyExamRoutesToRunway(state,rows,{[meiAPath]:fixture},[meiAPath]);
  assert.equal(state.selected[0],unselected.id);
  assert.equal(filtered.manual,state.manual);
  assert.equal(filtered.overrides,state.overrides);
  assert.equal(filtered.hidden,state.hidden);
  assert.equal(applyExamRoutesToRunway(state,rows,{[meiAPath]:fixture},[]),state);
  const visible=mergeRunway(filtered,rows,[meiAPath]);
  assert.ok(visible.some(r=>r.exam.id==="my-mock"));
  assert.ok(!visible.some(r=>[hidden.id,unselected.id].includes(r.exam.id)));
  assert.deepEqual(visible.find(r=>r.exam.id===edited.id)?.exam,overrides[0]);
});

test("catalogue exposes verified AQA literature choices and both MEI course codes",()=>{
  const get=(path:string)=>{
    const [,level,slug,board]=path.split("/");
    return routeVariants(path,getCourseOverview(level,slug,board));
  };
  const lit=get(aqaLiteraturePath)[0];
  assert.equal(lit.code,"8702");
  assert.deepEqual(lit.groups.map(g=>g.label),["Shakespeare","19th-century novel","Modern text","Poetry cluster"]);
  assert.ok(lit.groups[0].choices.some(c=>c.label==="Macbeth"));
  assert.ok(lit.groups[2].choices.some(c=>c.label==="Leave Taking"));
  assert.ok(lit.groups[3].choices.some(c=>c.label==="Worlds and Lives"));
  assert.ok(!lit.groups[3].choices.some(c=>c.label==="Conflict"));
  assert.ok(get(meiAPath)[0].assessments.some(a=>a.code==="Y420"));
  assert.ok(get(meiASPath)[0].assessments.some(a=>a.code==="Y410"));
});

test("stored routes reject malformed and off-site entries",()=>{
  assert.deepEqual(parseExamRoutes(JSON.stringify({[meiAPath]:fixture})),{[meiAPath]:fixture});
  assert.deepEqual(parseExamRoutes('{"__proto__":{"version":1,"variant":"h645"},"/a-level/further-mathematics/ocr-b":null}'),{});
  assert.deepEqual(parseExamRoutes("[bad]"),{});
});

test("every exact catalogue course supplies an assessment model, with no invented fallback needed",()=>{
  const catalogue=exactCoverageCourses();
  assert.ok(catalogue.length>=1400);
  for (const course of catalogue) {
    if (isOfficialResourceOnlyCourse(course.path)) continue;
    assert.ok(routeVariants(course.path,getCourseOverview(course.level,course.slug,course.board)).some(v=>v.assessments.length>0),course.path);
  }
});
