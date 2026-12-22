import test from "node:test";
import assert from "node:assert/strict";
import {parseStudy,officialPaperLink,studyLink} from "../src/lib/studyWorkspace";
import {accountSubjectPaths,cleanRecentSubjectRemovals} from "../src/lib/subjectLimits";
import {parsePlanner} from "../src/lib/studyPlanner";
import {cleanUsualWeekSlot} from "../src/lib/usualWeek";
import {parseExactResume} from "../src/lib/exactStudyResume";
import {cleanExam} from "../src/lib/examRunway";
import {notebookCoursePath} from "../src/lib/notebook";
import {parsePlanResource} from "../src/lib/planResourceLinks";
import {searchablePlanPapers,searchablePlanTopics} from "../src/lib/planResourceCatalogue";
import {getPastPapers} from "../src/lib/paperCatalog";
import {getCourseOverview} from "../src/lib/courseOverview";
import {buildBankOutline} from "../src/lib/questionBank";
import {getBankSpecificationDetails} from "../src/lib/questionBankSpecDetails";

for(const [level,label] of [["national-5","National 5"],["higher","Higher"],["advanced-higher","Advanced Higher"]]) {
  const path=`/${level}/mathematics/sqa`;
  const subject={path,name:"Mathematics",level:label,board:"Qualifications Scotland"};
  test(`${label} survives My Desk, planner, lesson template, notebook and resume validation`,()=>{
    const recent={subject,href:path+"/past-papers",label:"Past papers",at:100};
    const desk=parseStudy(JSON.stringify({subjects:[subject],recent:[recent],subjectRemovals:[{path,at:100}]}));
    assert.deepEqual(desk.subjects,[subject]); assert.deepEqual(desk.recent,[recent]);
    assert.deepEqual(accountSubjectPaths([{level,subject:"mathematics",board:"sqa"}]),[path]);
    assert.deepEqual(cleanRecentSubjectRemovals([{path,at:100}]),[{path,at:100}]);
    assert.equal(cleanUsualWeekSlot({id:"maths",title:"Maths",day:1,start:"09:00",duration:60,kind:"lesson",color:"blue",week:"both",subjectPath:path})?.subjectPath,path);
    assert.equal(notebookCoursePath(path),path);
    assert.equal(cleanExam({id:"manual-test",title:"School test",date:"2027-01-12",subjectPath:path,done:[]})?.subjectPath,path);
    const href=path+"/learning-checklist?"+new URLSearchParams({topic:JSON.stringify(["spec","group","topic"])});
    const resource={kind:"topic",label:"Topic",href};
    assert.equal(parsePlanResource(resource,path)?.href,href);
    assert.equal(parsePlanResource(resource,"/gcse/mathematics/aqa"),undefined);
    const entry={id:"one",title:"Topic",date:"2027-01-12",time:"17:00",duration:30,subjectKey:path,resourceKind:"topic",sourceHref:href};
    assert.equal(parsePlanner(JSON.stringify([entry]))[0].sourceHref,href);
    assert.equal(parseExactResume(JSON.stringify({kind:"checklist",href,label:"Topic"}))?.href,href);
    assert.equal(studyLink(path+"/past-papers?year=2025",path),path+"/past-papers?year=2025");
  });
  test(`${label} resource picker uses actual official archive and syllabus from that exact course`,async()=>{
    const archive=getPastPapers(level,"mathematics","sqa");
    assert.ok(archive);
    const papers=searchablePlanPapers(path,archive.papers,"");
    assert.ok(papers.length>0);
    for(const paper of papers)assert.ok(parsePlanResource(paper,path));
    assert.ok(archive.papers.some(p=>officialPaperLink(p.questionPaper)));
    const outline=buildBankOutline(getCourseOverview(level,"mathematics","sqa"),level,"mathematics","sqa",await getBankSpecificationDetails(level,"mathematics","sqa"));
    const topics=searchablePlanTopics(path,outline,"");
    assert.ok(topics.length>0);
    for(const topic of topics)assert.ok(parsePlanResource(topic,path));
  });
}
test("Scottish official PDF allowlist does not accept a lookalike domain",()=>{
  assert.equal(officialPaperLink("https://www.sqa.org.uk.example.com/example.pdf"),undefined);
});
