import { getIndexedQuestionRefs } from "@/lib/questionBankIndexed";
import { getCourseOverview } from "@/lib/courseOverview";
import { buildBankOutline } from "@/lib/questionBank";
import { getBankSpecificationDetails } from "@/lib/questionBankSpecDetails";
import { checklistExtras } from "@/lib/checklistOutlines";
import { getExactPastPapers } from "@/lib/paperCatalog";
import { archiveTier,archiveFamilyProfile,archiveFamily } from "@/lib/paperPractice";
import { pastPaperKey } from "@/lib/pastPapers";
import { examBoardsFor,levelLabels,resolveSubjectForLevel,type Level } from "@/lib/subjects";
import { readinessOutlines,type ReadinessMetadata } from "@/lib/examReadiness";
import type {NextRequest} from "next/server";

export async function GET(request:NextRequest) {
  const course=request.nextUrl.searchParams.get("course")??"";
  if(course.length>210||!/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(course))return Response.json({}, {status:404});
  const [,level,subject,board]=course.split("/");
  if(!Object.hasOwn(levelLabels,level))return Response.json({}, {status:404});
  const name=resolveSubjectForLevel(level as Level,subject);
  if(!name||!examBoardsFor(level as Level,name).some(b=>b.code===board))return Response.json({}, {status:404});
  const outlines=buildBankOutline(getCourseOverview(level,subject,board),level,subject,board,await getBankSpecificationDetails(level,subject,board));
  const archive=getExactPastPapers(level,subject,board);
  const profile=archiveFamilyProfile(course.slice(1),archive?.papers??[]);
  const data:ReadinessMetadata={
    outlines:readinessOutlines(outlines,checklistExtras(course.slice(1),outlines)),
    questions:getIndexedQuestionRefs(level,subject,board).filter(q=>!q.legacySpec&&(!q.era||q.era==="current")).map(q=>({id:q.id,marks:q.marks,tier:q.tier,format:q.qualificationFormat,code:q.paperCode,label:q.paperLabel,qualification:q.qualLevel??level})),
    papers:[...new Map((archive?.papers??[]).filter(p=>!p.legacy&&!p.legacySpec&&!p.modified&&(!p.kind||p.kind==="past")&&!p.assessmentType&&!!p.questionPaper).map(p=>[pastPaperKey(p),{key:pastPaperKey(p),tier:archiveTier(p,profile),code:p.code,label:p.group,qualification:p.qualificationLevel??level,format:profile?.kind==="edexcel"?archiveFamily(p,profile.kind):undefined}])).values()],
  };
  return Response.json(data,{headers:{"Cache-Control":"public, max-age=3600, s-maxage=86400"}});
}
