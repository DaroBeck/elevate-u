import { getCourseOverview } from "@/lib/courseOverview";
import { routeVariants } from "@/lib/myExamRouteCatalogue";
import { examBoardsFor, levelLabels, resolveSubjectForLevel, type Level } from "@/lib/subjects";
import type { NextRequest } from "next/server";

export function GET(request:NextRequest) {
  const path=request.nextUrl.searchParams.get("course")??"";
  if(path.length>210 || !/^\/[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+$/.test(path))return Response.json([]);
  const [,level,slug,board]=path.split("/");
  if(!Object.hasOwn(levelLabels,level))return Response.json([]);
  const name=resolveSubjectForLevel(level as Level,slug);
  if(!name||!examBoardsFor(level as Level,name).some(entry=>entry.code===board))return Response.json([]);
  return Response.json(routeVariants(path,getCourseOverview(level,slug,board)).map(({id,code,groups})=>({id,code,groups})),{
    headers:{"Cache-Control":"public, max-age=600"},
  });
}
