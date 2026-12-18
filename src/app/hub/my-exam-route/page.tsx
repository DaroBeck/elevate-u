import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { MyExamRoute } from "@/components/subjects/MyExamRoute";
import { getCourseOverview } from "@/lib/courseOverview";
import { getSpecificationDocs } from "@/lib/specifications";
import { resolveSubjectForLevel, examBoardsFor, type Level, levelLabels } from "@/lib/subjects";
import { isClerkConfigured } from "@/lib/clerk";
import { routeVariants } from "@/lib/myExamRouteCatalogue";
import data from "@/lib/examRunway2027.json";

export const metadata:Metadata={title:"My Exam Route | ElevateU"};
const sources:Record<string,string>=data.sources;
export default async function MyExamRoutePage({searchParams}:{searchParams:Promise<{course?:string|string[]}>}) {
  const {course}=await searchParams;
  if(typeof course!=="string" || !/^\/[a-z-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(course) || course.length>210)notFound();
  const [,level,subject,board]=course.split("/");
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
  const dates=data.exams.filter(e=>e.subjectPath===path).map(e=>({codes:e.codes,date:e.date,session:e.session as "AM"|"PM",source:sources[e.source]}));
  return <div className="mx-auto max-w-4xl px-4 py-7 sm:px-5 sm:py-10">
    <header className="mb-5">
      <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline" href="/hub?view=subjects">← Student Hub · My Subjects</Link>
      <h1 className="brand-underline mt-2 text-3xl font-bold">My Exam Route</h1>
      <p className="mt-2 text-sm text-secondary">{subjectName} · {levelLabels[courseLevel]} · {examBoard.name}</p>
    </header>
    <MyExamRoute path={path} userId={userId} variants={variants} dates={dates}/>
  </div>;
}
