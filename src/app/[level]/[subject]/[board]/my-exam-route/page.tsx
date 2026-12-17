import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { SubjectPageHeading } from "@/components/subjects/SubjectPageHeading";
import { SubjectStudyActions } from "@/components/study/SubjectStudyActions";
import { MyExamRoute } from "@/components/subjects/MyExamRoute";
import { getCourseOverview } from "@/lib/courseOverview";
import { getSpecificationDocs } from "@/lib/specifications";
import { resolveSubjectForLevel, examBoardsFor, type Level, levelLabels } from "@/lib/subjects";
import { isClerkConfigured } from "@/lib/clerk";
import { routeVariants } from "@/lib/myExamRouteCatalogue";
import data from "@/lib/examRunway2027.json";

export const metadata:Metadata={title:"My Exam Route | ElevateU"};
const sources:Record<string,string>=data.sources;
export default async function MyExamRoutePage({params}:{params:Promise<{level:string;subject:string;board:string}>}) {
  const {level,subject,board}=await params;
  if(!Object.hasOwn(levelLabels,level))notFound();
  const courseLevel=level as Level;
  const subjectName=resolveSubjectForLevel(courseLevel,subject);
  const examBoard=subjectName&&examBoardsFor(courseLevel,subjectName).find(b=>b.code===board);
  if(!subjectName||!examBoard)notFound();
  const path="/"+[level,subject,board].join("/");
  const userId=(isClerkConfigured?(await auth()).userId:null)??"visitor";
  const exact=routeVariants(path,getCourseOverview(level,subject,board));
  const specification=getSpecificationDocs(level,subject,board);
  const variants=exact.map(v=>v.sources.length?v:{...v,sources:specification.map(s=>({label:s.label,href:s.url}))});
  const specs=variants.map(v=>({code:v.code,name:v.name})).filter(v=>v.code);
  const dates=data.exams.filter(e=>e.subjectPath===path).map(e=>({codes:e.codes,date:e.date,session:e.session as "AM"|"PM",source:sources[e.source]}));
  return <div className="mx-auto max-w-4xl px-4 py-7 sm:px-5 sm:py-10">
    <SubjectPageHeading resource levelHref={"/"+level} levelLabel={levelLabels[courseLevel]} courseHref={path}
      courseName={subjectName+" · "+examBoard.name} title="My Exam Route" hideExamRoute>
      <SubjectStudyActions subject={{path,name:subjectName,level:levelLabels[courseLevel],board:examBoard.name}} label="My Exam Route" specs={specs}/>
    </SubjectPageHeading>
    <MyExamRoute path={path} userId={userId} variants={variants} dates={dates}/>
  </div>;
}
