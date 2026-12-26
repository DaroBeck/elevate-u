import { getIndexedQuestionRefs,hasIndexedQuestions } from "@/lib/questionBankIndexed";
import { getQuestionBankPilot } from "@/lib/questionBankPilot";
import { getRolloutQuestionRefs } from "@/lib/questionBankRollout";
import { paperQuestionBankLinks } from "@/lib/paperQuestionBankLinks";
import { examBoardsFor,levelLabels,resolveSubjectForLevel,type Level } from "@/lib/subjects";
import type {NextRequest} from "next/server";

export async function GET(request:NextRequest) {
  const course=request.nextUrl.searchParams.get("course")??"";
  const source=request.nextUrl.searchParams.get("source")??"";
  if(course.length>210||source.length>1600||!/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(course))return Response.json([]);
  const [,level,slug,board]=course.split("/");
  if(!Object.hasOwn(levelLabels,level))return Response.json([]);
  const name=resolveSubjectForLevel(level as Level,slug);
  if(!name||!examBoardsFor(level as Level,name).some(x=>x.code===board))return Response.json([]);
  const get=(l:string)=>hasIndexedQuestions(l,slug,board)?getIndexedQuestionRefs(l,slug,board):[...getQuestionBankPilot(l,slug,board),...getRolloutQuestionRefs(l,slug,board)];
  const rows=get(level);
  if(level==="a-level"&&examBoardsFor("as-level",name).some(x=>x.code===board))rows.push(...get("as-level"));
  return Response.json(paperQuestionBankLinks(rows,source,course));
}
